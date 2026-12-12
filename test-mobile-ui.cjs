// Optional browser checks: see README to install Playwright.
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { createServer } = require('node:net')
const { chromium, webkit } = require('playwright')

async function withDevServer(fn) {
  const address = createServer()
  await new Promise((resolve, reject) => address.once('error', reject).listen(0, '127.0.0.1', resolve))
  const { port } = address.address()
  await new Promise((resolve) => address.close(resolve))
  const host = 'http://127.0.0.1:' + port
  const app = spawn(process.execPath, ['dev.mjs', '--port', String(port)], { stdio: 'inherit' })
  try {
    const deadline = Date.now() + 5000
    while (!await fetch(host).then((r) => r.ok, () => false)) {
      if (Date.now() >= deadline) throw Error('Development server did not start')
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    await fn(host)
  } finally {
    app.kill()
  }
}

async function openView(page, host, hash, anchor) {
  await page.goto(host + '/#' + hash)
  await page.locator(anchor).first().waitFor()
  await page.evaluate(() => document.fonts.ready)
}
async function target(locator, label, minWidth = 44, minHeight = 44) {
  const control = locator.first()
  await control.waitFor()
  const rect = await control.boundingBox()
  assert.ok(rect.width >= minWidth - 0.1 && rect.height >= minHeight - 0.1,
    label + ' has ' + rect.width.toFixed(1) + ' × ' + rect.height.toFixed(1) + ' CSS px')
}
async function noOverflow(page, label) {
  const widths = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    nav: document.querySelector('nav').scrollWidth - document.querySelector('nav').clientWidth,
    cramped: Array.from(document.querySelectorAll('.streak, .cal button, nav a'))
      .filter((el) => el.scrollWidth - el.clientWidth > 1).map((el) => el.textContent.trim()),
  }))
  assert.ok(widths.doc <= 1 && widths.nav <= 1 && !widths.cramped.length,
    label + ' must not scroll sideways or overlap adjacent labels: ' + JSON.stringify(widths))
}

const rgb = (style) => style.match(/[\d.]+/g)?.slice(0, 3).map(Number) || []
function ratio(a, b) {
  const lum = (colors) => rgb(colors).map((channel) => channel / 255)
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((total, channel, index) => total + channel * [0.2126, 0.7152, 0.0722][index], 0)
  const x = lum(a), y = lum(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
async function solidContrast(page, selector, minimum, border = false) {
  const colors = await page.locator(selector).first().evaluate((el, border) => {
    const style = getComputedStyle(el)
    let backdrop = el
    while (getComputedStyle(backdrop).backgroundColor === 'rgba(0, 0, 0, 0)' && backdrop.parentElement) {
      backdrop = backdrop.parentElement
    }
    return [border ? style.borderTopColor : style.color, getComputedStyle(backdrop).backgroundColor]
  }, border)
  assert.ok(ratio(...colors) >= minimum, selector + ' contrast: ' + ratio(...colors).toFixed(2))
}

async function mobile(browser, host, width) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 320 ? 568 : 740 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  try {
    const today = Math.floor((Date.now() + 25200000) / 86400000)
    const dayOfMonth = new Date(today * 86400000).getUTCDate()
    const other = today + (dayOfMonth > 1 ? -1 : 1)
    const progress = { s0: 1, s82: 1, d6: today, ['t' + other]: 120 }
    await ctx.route('**/state', (route) => route.fulfill({ json: route.request().method() === 'GET' ? progress : { ok: true } }))
    const page = await ctx.newPage()
    const by = (action) => page.locator('[data-btn="' + action + '"]')
    await openView(page, host, 'day-5', '.hero')
    for (const [locator, label] of [
      [by('profile'), 'profile'],
      [by('sequence'), 'whole dialogue'],
      [by('slow'), 'speed'],
      [by('record'), 'record'],
      [by('audio'), 'listen'],
      [by('save'), 'bookmark'],
      [page.locator('nav a.on'), 'selected tab'],
    ]) await target(locator, label)
    await solidContrast(page, '.hero .primary', 4.5)
    await solidContrast(page, '.hero .badge', 4.5)
    await solidContrast(page, '.person', 4.5)
    await solidContrast(page, 'nav .on', 4.5)
    assert.ok(await page.locator('nav .on').evaluate((el) => parseFloat(getComputedStyle(el, '::after').height) >= 2))
    assert.equal(await by('start').evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
    await noOverflow(page, width + ' lesson')

    await by('record').first().tap()
    const dialog = page.locator('dialog[open]')
    await target(dialog.locator('[data-btn="close"]'), 'recorder close')
    await target(dialog.locator('[data-btn="line"]'), 'recorder line')
    await dialog.locator('[data-btn="close"]').tap()
    await dialog.waitFor({ state: 'hidden' })

    await by('start').tap()
    await target(by('pause'), 'timer pause')
    await target(page.locator('.session [data-btn="stop"]'), 'close the study session')
    await target(by('mode'), 'study mode')
    await by('pause').tap()
    await page.locator('.session [data-btn="stop"]').first().tap()

    await openView(page, host, 'lookup', '.lookupText')
    await solidContrast(page, '.lookupText', 3, true)
    await page.locator('.lookupText').fill('火車站')
    await page.getByText('Cho hỏi đi đến ga tàu hỏa thế nào?', { exact: true }).first().waitFor()
    await target(by('sample'), 'lookup practice')
    await noOverflow(page, width + ' lookup')

    await openView(page, host, 'talk-1', '.questionBubble')
    await target(by('prompt'), 'reveal transcript')
    const controlsOverlap = await page.locator('.questionBubble').evaluate((el) => {
      const a = el.querySelector('.miniActions').getBoundingClientRect()
      const b = el.querySelector('[data-btn="prompt"]').getBoundingClientRect()
      return Math.min(a.right, b.right) > Math.max(a.left, b.left) &&
        Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top)
    })
    assert.equal(controlsOverlap, false, 'Reveal must not overlap playback or bookmark')
    await noOverflow(page, width + ' travel dialogue')

    await openView(page, host, 'bar', '.cal')
    await target(by('calendar'), 'calendar navigation')
    // A seven-column calendar is intentionally denser horizontally.
    await target(by('date'), 'calendar day', 24, 44)
    const marker = (kind) => page.locator('.cal button.' + kind).first().evaluate((el) => {
      const style = getComputedStyle(el, '::after')
      return { radius: style.borderRadius, stroke: style.borderRightWidth, content: style.content }
    })
    const partial = await marker('partial'), done = await marker('done')
    assert.equal(partial.radius, '50%', 'Partially studied dates have a dot')
    assert.equal(done.stroke, '2px', 'Completed dates have a check, not only a different color')
    assert.notEqual(partial.content, 'none')
    assert.notEqual(done.content, 'none')
    await page.emulateMedia({ forcedColors: 'active' })
    if (await page.evaluate(() => matchMedia('(forced-colors: active)').matches)) {
      const selectedOutline = await page.locator('.cal [aria-pressed="true"]').evaluate((el) => getComputedStyle(el).outlineWidth)
      assert.equal(selectedOutline, '2px', 'Selected calendar date remains marked with system colors')
      assert.equal((await marker('partial')).stroke, '3px', 'Partial day dot survives system colors')
    }
    await page.emulateMedia({ forcedColors: null })

    await openView(page, host, 'map', '.picker a')
    await target(page.locator('.picker a'), 'lesson day')
    await openView(page, host, 'book', '#savedList')
    await target(by('filter'), 'notebook filter')
    await solidContrast(page, '.search', 3, true)

    // Text-only enlargement exercises scalable text without changing the viewport.
    if (width === 320) {
      await page.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%' })
      })
      for (const [hash, anchor] of [
        ['day-5', '.hero'], ['lookup', '.lookupText'], ['talk-1', '.questionBubble'],
        ['bar', '.cal'], ['map', '.picker a'], ['book', '#savedList'],
      ]) {
        await page.goto(host + '/?' + hash + '#' + hash) // Full reload so the enlargement init script runs.
        await page.locator(anchor).first().waitFor()
        await page.evaluate(() => document.fonts.ready)
        await noOverflow(page, hash + ' at 200% text')
        const safe = await by('sync').first().evaluate(async (button) => {
          button.scrollIntoView({ block: 'end' })
          button.focus({ preventScroll: true })
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          return {
            focused: document.activeElement === button,
            controlBottom: button.getBoundingClientRect().bottom,
            navTop: document.querySelector('nav').getBoundingClientRect().top,
          }
        })
        assert.ok(safe.focused && safe.controlBottom <= safe.navTop + 1,
          'The fixed navigation must not cover focused page controls: ' + hash + ' ' + JSON.stringify(safe))
      }
      await openView(page, host, 'day-5', '.hero')
      for (const action of ['profile', 'record']) {
        await by(action).first().tap()
        const extra = await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)
        assert.ok(extra <= 1, action + ' dialog should not scroll sideways at 200% text: ' + extra)
        await dialog.locator('[data-btn="close"]').tap()
        await dialog.waitFor({ state: 'hidden' })
      }
      await by('start').tap()
      await target(page.locator('.session [data-btn="stop"]'), 'close the study session at 200%')
      await noOverflow(page, 'study session at 200% text')
    }
  } finally {
    await ctx.close()
  }
}

async function desktopHeaderAtScale(browser, host) {
  const page = await browser.newPage()
  try {
    await openView(page, host, 'day-5', '.hero')
    for (const width of [721, 748, 900, 1100, 1366]) {
      await page.setViewportSize({ width, height: 760 })
      for (const scale of ['100%', '200%']) {
        await page.evaluate(async (size) => {
          document.documentElement.style.fontSize = size
          await document.fonts.ready
        }, scale)
        await noOverflow(page, 'tablet/desktop header at ' + width + ' px / ' + scale)
        const fit = await page.locator('header .bar').evaluate((bar) => {
          const frame = bar.getBoundingClientRect()
          const elements = [...bar.querySelectorAll('.logo, nav a, #profile button')]
          return elements.every((el) => {
            const box = el.getBoundingClientRect()
            const hit = document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2)
            return box.left >= frame.left - 1 && box.right <= frame.right + 1 &&
              box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1 && el.contains(hit)
          })
        })
        assert.equal(fit, true, 'Header controls must remain visible and hit-testable at ' + width + ' px / ' + scale)
      }
    }
    await page.setViewportSize({ width: 721, height: 760 })
    await page.getByRole('button', { name: 'Hồ sơ và cài đặt' }).click()
    await page.getByRole('dialog').waitFor()
    console.log('OK: header links and profile stay visible from 721 px through desktop at 200% text')
  } finally {
    await page.close()
  }
}

withDevServer(async (host) => {
  const useWebKit = process.env.TING_BROWSER === 'webkit'
  const browser = await (useWebKit ? webkit : chromium).launch(useWebKit ? {} : {
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
    args: ['--no-sandbox'],
  })
  try {
    for (const width of [320, 390]) await mobile(browser, host, width)
    await desktopHeaderAtScale(browser, host)
    console.log('OK: mobile touch targets, 200% text reflow, fixed navigation, representative contrast and reduced motion')
  } finally {
    await browser.close()
  }
}).catch((err) => { console.error(err); process.exitCode = 1 })
