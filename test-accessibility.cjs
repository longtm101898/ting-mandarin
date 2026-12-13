// Optional browser checks. See README for Playwright setup and TING_BROWSER=webkit.
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { createServer } = require('node:net')
const { chromium, webkit } = require('playwright')

async function startServer() {
  const listener = createServer()
  await new Promise((resolve, reject) => {
    listener.once('error', reject)
    listener.listen(0, '127.0.0.1', resolve)
  })
  const { port } = listener.address()
  await new Promise((resolve) => listener.close(resolve))
  const host = 'http://127.0.0.1:' + port
  const child = spawn(process.execPath, ['dev.mjs', '--port', String(port)], { stdio: 'inherit' })
  for (let i = 0; i < 50; i++) {
    if (await fetch(host).then((r) => r.ok, () => false)) return { host, child }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  child.kill()
  throw Error('Development server did not start')
}

async function testKeyboard(page, host) {
  const press = (selector) => page.locator(selector).first().press('Enter')
  const focused = (selector) => page.waitForFunction((s) => document.activeElement?.matches(s), selector)
  await page.goto(host + '/#day-1')
  await page.getByText('Đã đồng bộ với tài khoản').waitFor()
  await page.keyboard.press('Tab')
  await focused('.skipLink')
  assert.equal(await page.locator('.skipLink').evaluate((link) => getComputedStyle(link).clipPath), 'none')
  await page.keyboard.press('Enter')
  await focused('main')
  assert.equal(page.url(), host + '/#day-1', 'Skipping navigation must not replace the lesson route')
  await page.keyboard.press('Tab')
  await focused('[data-btn="start"]')
  await page.keyboard.press('Enter')
  await focused('main')
  await page.getByRole('timer', { name: 'Thời gian còn lại' }).waitFor()
  await press('[data-btn="pause"]')
  await focused('[data-btn="pause"][aria-label="Tiếp tục"]')
  await press('[data-btn="mode"][data-i="1"]')
  await focused('[data-btn="mode"][data-i="1"][aria-pressed="true"]')
  const masked = page.locator('.sheet [data-i="1"][data-btn="audio"]')
  assert.equal(await masked.getAttribute('aria-describedby'), null, 'Do not expose a hidden answer')
  await press('[data-btn="show"]')
  await focused('.sheet [data-i="1"][data-btn="audio"]')
  assert.equal(await masked.getAttribute('aria-describedby'), 'pinyin-1')
  await page.locator('#pinyin-1[lang="zh-Latn"]').waitFor()
  const hear = async () => {
    assert.equal(await page.locator('[data-btn="choose"]:visible').count(), 0)
    await press('.question [data-btn="audio"]')
    await page.locator('[data-btn="choose"]').first().waitFor()
    await focused('.question [data-btn="audio"]')
    await page.keyboard.press('Tab')
    await focused('[data-btn="choose"]')
  }
  await press('[data-btn="mode"][data-i="2"]')
  await hear()
  await press('[data-btn="choose"]')
  await focused('[data-btn="advance"][aria-describedby="scoreVerdict scoreMeaning"]')
  await page.keyboard.press('Enter')
  await focused('.question [data-btn="audio"]')
  assert.match(await page.locator('#questionPrompt').textContent(), /2\/2/)
  await hear()
  await press('[data-btn="choose"]')
  await press('[data-btn="advance"]')
  await focused('.result h2')
  await press('[data-btn="stop"]')
  await focused('[data-btn="start"]')
  console.log('OK: keyboard skip, practice, masked answers and quiz feedback preserve focus')

  await press('[data-btn="record"]')
  const dialog = page.getByRole('dialog', { name: 'Luyện nói' })
  await dialog.waitFor()
  await focused('dialog [data-btn="close"]')
  await press('dialog [data-btn="line"][data-i="0"]')
  await focused('dialog [data-btn="line"][data-i="0"][aria-pressed="true"]')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: () => Promise.reject(new Error('Permission denied')) },
    })
    if (!window.MediaRecorder) window.MediaRecorder = class {}
  })
  await press('dialog [data-btn="mic"]')
  await dialog.getByRole('button', { name: 'Thử lại' }).waitFor()
  await focused('dialog [data-btn="mic"]')
  await page.keyboard.press('Escape')
  await focused('[data-btn="record"]')
  await press('[data-btn="profile"]')
  await page.getByRole('dialog', { name: /Hồ sơ/ }).waitFor()
  await press('dialog [data-btn="voiceMode"]')
  await focused('dialog [data-btn="voiceMode"]')
  await page.keyboard.press('Escape')
  await focused('[data-btn="profile"]')
  console.log('OK: named dialogs, sample change, microphone retry and Escape return focus correctly')

  await press('nav a[href="#map"]')
  await focused('main')
  await page.locator('main .tabs').waitFor()
  assert.match(await page.title(), /Lộ trình/)
  await press('[data-btn="month"][data-i="1"]')
  await focused('[data-btn="month"][data-i="1"][aria-pressed="true"]')
  assert.equal(await page.locator('.tabs [aria-pressed="true"]').count(), 1)
  await press('[data-btn="month"][data-i="0"]')
  await press('.picker [href="#day-1"][aria-label^="Ngày 01"]')
  await page.locator('.hero').waitFor()
  await focused('main')
  await press('nav a[href="#bar"]')
  await press('[data-btn="calendar"][data-i="-1"]')
  await focused('[data-btn="calendar"][data-i="-1"]')
  await press('[data-btn="date"]')
  await focused('[data-btn="date"][aria-pressed="true"]')
  await press('[data-btn="calendar"][data-i="1"]')
  await focused('[data-btn="date"][aria-pressed="true"]')
  await page.locator('[data-btn="date"][aria-current="date"]').waitFor()
  console.log('OK: routes have descriptive titles, selected lessons and predictable calendar focus')
}

async function testPlayback(page, host) {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      window.clip = this
      const task = play.call(this)
      window.settled = task.catch(() => {})
      return task
    }
    window.spoken = 0
    Object.defineProperty(window, 'speechSynthesis', {
      value: { getVoices: () => [], cancel() {}, speak() { window.spoken++ } },
    })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class {} })
  })
  await page.goto(host + '/#day-5')
  await page.getByText('Đã đồng bộ với tài khoản').waitFor()
  const play = page.locator('[data-btn="sequence"]')
  await play.press('Enter')
  await page.waitForFunction(() => !window.clip.paused && window.clip.currentTime > 0.05)
  await page.locator('[data-btn="profile"]').press('Enter')
  await page.locator('dialog [data-btn="slow"]').press('Enter')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !window.clip.paused && window.clip.playbackRate === 0.7 && window.clip.currentTime > 0.25)
  assert.equal(await play.getAttribute('aria-pressed'), 'true')
  await play.press('Enter')
  console.log('OK: closing settings after changing speed does not silence the dialogue')

  let release
  const gate = new Promise((resolve) => { release = resolve })
  await page.route('**/voice/revised/82-*.mp3', async (route) => {
    await gate
    await route.fulfill({ status: 503 }).catch(() => {})
  })
  await page.goto(host + '/#lookup')
  const query = page.getByRole('searchbox', { name: 'Tra câu' })
  await query.waitFor()
  const count = await page.locator('#lookupCount[role="status"]').elementHandle()
  await query.fill('huo che zhan')
  const pending = page.waitForRequest('**/voice/revised/82-*.mp3')
  await page.locator('[data-btn="audio"][data-i="82"]').press('Enter')
  await pending
  await query.fill('ni hao')
  release()
  await page.evaluate(() => window.settled)
  await page.waitForFunction(() => !document.querySelector('[data-sound="82"]') && window.clip.paused)
  assert.equal(await count.evaluate((node) => node === document.querySelector('#lookupCount')), true)
  assert.match(await count.textContent(), /câu phù hợp/)
  assert.equal(await page.evaluate(() => window.spoken), 0)
  assert.equal(await query.evaluate((input) => document.activeElement === input), true)
  assert.equal(await page.locator('h1').innerText(), 'Tra câu')
  const meanings = async (text) => {
    await query.fill(text)
    return page.locator('#lookupRows .meaning').allTextContents()
  }
  assert.deepEqual(await meanings('đắt quá'), [])
  assert.deepEqual(await meanings('dat qua'), ['Rồi, tôi đặt qua mạng.'])
  assert.deepEqual(await meanings('tôi không hiểu'), ['Xin lỗi, tôi nghe không hiểu.'])
  assert.deepEqual(await meanings('nhà vệ sinh'), ['Cho hỏi nhà vệ sinh ở đâu?'])
  assert.deepEqual(await meanings('đặt qua'), ['Rồi, tôi đặt qua mạng.'])
  assert.deepEqual(await meanings('tôi khong hiểu'), ['Xin lỗi, tôi nghe không hiểu.'])
  assert.deepEqual(await meanings('nhà v'), ['Cho hỏi nhà vệ sinh ở đâu?'])
  assert.deepEqual(await meanings('rẻ'), [])
  assert.ok((await meanings('ở đâu')).every((meaning) => meaning.toLowerCase().includes('ở đâu')))
  assert.notEqual((await meanings('nǐ hǎo')).length, 0)
  assert.deepEqual(await meanings('tàu hoả'), await meanings('tàu hỏa'))
  assert.notEqual((await meanings('tàu hoả')).length, 0)
  console.log('OK: filtering retains the live count and cancels a delayed clip from a removed row')
  console.log('OK: accented Vietnamese queries match exactly and separated words still find a sentence')
}

async function testAbout(page, host) {
  const open = page.locator('.status a[href="#about"]')
  const lesson = page.locator('#aboutGuide .primary')
  const sample = page.locator('#aboutGuide [data-btn="audio"]')
  const requests = []
  page.on('request', (r) => requests.push([new URL(r.url()).pathname, r.method()]))
  await page.route('**/state', (route) => route.fulfill({ json: { resume: 7, e7: 432 } }))
  await page.goto(host + '/#day-9')
  await page.locator('.status').getByText('Đã đồng bộ với tài khoản').waitFor()
  assert.equal(requests.some(([path]) => path === '/about.js'), false)
  await open.press('Enter')
  await lesson.waitFor()
  assert.equal(await page.title(), 'Giới thiệu Tīng')
  assert.equal(await page.locator('main:focus').count(), 1)
  assert.equal(await page.locator('nav a').count(), 5)
  assert.deepEqual(await page.locator('.aboutSteps li span').allTextContents(), ['5 phút', '10 phút', '10 phút', '5 phút'])
  assert.equal(await page.locator('#aboutGuide [lang="zh-Hans"]').textContent(), '请问，车站在哪里？')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true)
  const clip = page.waitForResponse('**/voice/4.mp3')
  await sample.press('Enter')
  assert.ok((await clip).ok())
  await lesson.press('Enter')
  await open.waitFor()
  assert.equal(new URL(page.url()).hash, '#day-9', 'A specific lesson can differ from the saved checkpoint')
  await page.locator('[data-btn="profile"]').press('Enter')
  await page.locator('dialog .aboutLink').press('Enter')
  await lesson.waitFor()
  assert.equal(await page.locator('dialog[open]').count(), 0)
  assert.equal(requests.filter(([path]) => path === '/about.js').length, 1)
  assert.deepEqual(requests.filter(([path]) => path === '/state'), [['/state', 'GET']])
  for (const link of ['Xem lộ trình', 'Thử một tình huống']) {
    await page.getByRole('link', { name: link, exact: true }).press('Enter')
    await page.waitForURL((url) => url.hash === (link === 'Xem lộ trình' ? '#map' : '#talk'))
    await page.goBack()
    await lesson.waitFor()
    assert.equal(await lesson.getAttribute('href'), '#day-9', 'Back must restore this guide entry’s original lesson')
  }
  await page.reload()
  await lesson.waitFor()
  assert.equal(await lesson.getAttribute('href'), '#day-9')
  await page.goto(host + '/?fresh-guide#about')
  await lesson.waitFor()
  assert.equal(await lesson.getAttribute('href'), '#home', 'A fresh guide link has no originating lesson')
  await lesson.press('Enter')
  await page.locator('.hero').waitFor()
  assert.match(await page.locator('[data-btn="start"]').textContent(), /22:48/)
  await page.locator('[data-btn="start"]').press('Enter')
  await page.locator('[role="timer"]').waitFor()
  assert.equal(await page.locator('main .aboutLink').count(), 0)
  console.log('OK: lazy About guide, sample audio, keyboard access and lesson return')
}

async function testEnlargedText(page, host) {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.route('**/state', (route) => route.fulfill({
    json: route.request().method() === 'GET' ? { s0: 1, s1: 1, s82: 1 } : { ok: true },
  }))
  await page.goto(host + '/#day-1')
  await page.getByText('Đã đồng bộ với tài khoản').waitFor()
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
    return document.fonts.ready
  })
  const press = (selector) => page.locator(selector).first().press('Enter')
  async function checkFocus(selector) {
    const exposed = await page.evaluate(async (selector) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const active = document.activeElement
      if (!active.matches(selector)) return false
      const box = active.getBoundingClientRect(), toast = document.querySelector('#toast')
      const navTop = document.querySelector('nav').getBoundingClientRect().top
      const strip = active.closest('.tabs')?.getBoundingClientRect()
      if (strip && (box.left < strip.left - 1 || box.right > strip.right + 1)) return false
      if (active.matches('input') && (box.top < 0 || box.bottom > navTop)) return false
      const top = Math.max(0, box.top), bottom = Math.min(navTop, box.bottom)
      const notice = toast.getBoundingClientRect()
      return top < bottom && (!toast.textContent || notice.bottom < bottom || notice.top > top ||
        notice.left >= box.right || notice.right <= box.left)
    }, selector)
    assert.equal(exposed, true, 'The focused control must remain visible: ' + selector)
  }
  await press('[data-btn="start"]')
  await press('[data-btn="stop"]')
  await checkFocus('[data-btn="start"]')
  await page.goto(host + '/#talk-1')
  await press('[data-btn="say"]')
  await press('[data-btn="nextTurn"]')
  await checkFocus('.questionBubble .listen')
  await page.goto(host + '/#map')
  await page.locator('.tabs button').first().focus()
  for (const key of ['Tab', 'Tab', 'Shift+Tab']) {
    await page.keyboard.press(key)
    await checkFocus('.tabs button')
  }
  await page.goto(host + '/#lookup')
  await page.locator('.travelTitle a').press('Tab')
  await checkFocus('.lookupText')
  await page.goto(host + '/#book')
  const audio = '[data-btn="audio"][data-i="82"]'
  const save = (i) => `#savedList [data-btn="save"][data-i="${i}"]`
  await press(audio)
  await press(save(0))
  await checkFocus(save(1))
  await press(audio)
  await press(save(1))
  await checkFocus(save(82))
  await press(save(82))
  await checkFocus('.empty a')
  console.log('OK: enlarged-text controls stay visible and notebook removal moves focus to an adjacent row')
}

async function main() {
  const { host, child } = await startServer()
  const useWebKit = process.env.TING_BROWSER === 'webkit'
  let browser
  try {
    browser = await (useWebKit ? webkit : chromium).launch(useWebKit ? {} : {
      executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
      args: ['--no-sandbox'],
    })
    for (const width of [1280, 390]) {
      const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: width < 500, hasTouch: width < 500 })
      ctx.setDefaultTimeout(6000)
      try {
        await ctx.route('**/state', (route) => route.fulfill({ json: route.request().method() === 'POST' ? { ok: true } : {} }))
        await testKeyboard(await ctx.newPage(), host)
        await testPlayback(await ctx.newPage(), host)
        if (width === 390) await testEnlargedText(await ctx.newPage(), host)
        await testAbout(await ctx.newPage(), host)
      } finally {
        await ctx.close()
      }
    }
  } finally {
    await browser?.close()
    child.kill()
  }
}
main().catch((err) => { console.error(err); process.exitCode = 1 })
