// Optional browser regression: npm install --no-save --package-lock=false playwright
// Then run: npx playwright install chromium && node test-browser.cjs
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { createServer } = require('node:net')
const { chromium } = require('playwright')

async function nextPort() {
  const listener = createServer()
  await new Promise((resolve, reject) => {
    listener.once('error', reject)
    listener.listen(0, '127.0.0.1', resolve)
  })
  const { port } = listener.address()
  await new Promise((resolve) => listener.close(resolve))
  return port
}

async function main() {
  const port = await nextPort()
  const host = 'http://127.0.0.1:' + port
  const server = spawn(process.execPath, ['dev.mjs', '--port', String(port)], { stdio: 'inherit' })
  let browser
  try {
    const limit = Date.now() + 5000
    for (;;) {
      if (await fetch(host).then((r) => r.ok, () => false)) break
      if (Date.now() > limit) throw Error('Development server did not start')
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
      args: ['--no-sandbox'],
    })
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true, hasTouch: true, deviceScaleFactor: 3,
    })
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.setDefaultTimeout(6000)
    const day = Math.floor((Date.now() + 25200000) / 86400000)
    let release, requested
    const gate = new Promise((resolve) => { release = resolve })
    const requestSeen = new Promise((resolve) => { requested = resolve })
    await page.route('**/state', async (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      requested()
      await gate
      await route.fulfill({ json: { d1: day } })
    })
    const started = Date.now()
    await page.goto(host + '/#day-1')
    await requestSeen
    await page.locator('[data-btn="start"]').waitFor({ timeout: 1700 })
    console.log('Direct lesson ready with /state deliberately held:', Date.now() - started, 'ms')
    assert.deepEqual(await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth]), [390, 390])
    await page.locator('[data-btn="start"]').click()
    await page.getByText('Đang tải tiến độ. Bạn vẫn có thể nghe câu mẫu.').waitFor()
    assert.equal(await page.locator('.session').count(), 0, 'Do not write progress before initial hydration')
    const completed = page.getByRole('button', { name: 'Bỏ đánh dấu' })
    assert.equal(await completed.count(), 0)
    const sequence = page.locator('[data-btn="sequence"]').first()
    await sequence.click()
    await page.locator('[data-btn="sequence"].playing').waitFor()
    const stateReceived = page.waitForResponse((r) => r.url() === host + '/state')
    release()
    await stateReceived
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    assert.equal(await sequence.getAttribute('aria-pressed'), 'true', 'Sync should not cut off the active clip')
    await completed.waitFor({ timeout: 10000 })
    assert.equal(await sequence.getAttribute('aria-pressed'), null, 'The update appears after playback has stopped')
    assert.deepEqual(errors, [])
    console.log('OK: progress sync updates completion after the dialogue finishes')

    const home = await ctx.newPage()
    await home.route('**/state', (route) => route.fulfill({ json: { resume: 7, e7: 125 } }))
    await home.goto(host)
    const start = home.locator('[data-btn="start"]')
    await start.waitFor()
    assert.match(await home.locator('main .badge').first().innerText(), /NGÀY 07/)
    assert.match(await start.innerText(), /Học tiếp · 27:55/)
    console.log('OK: the homepage resumes the server-selected lesson and time')

    const resume = await ctx.newPage()
    let releaseResume
    const resumeGate = new Promise((resolve) => { releaseResume = resolve })
    await resume.route('**/state', async (route) => {
      await resumeGate
      await route.fulfill({ json: { resume: 1, e1: 850 } })
    })
    await resume.goto(host + '/#day-1')
    // Even after the display timeout, wait for the first read before starting a timer.
    await resume.waitForTimeout(2700)
    const resumeStart = resume.locator('[data-btn="start"]')
    await resumeStart.click()
    await resume.getByText('Đang tải tiến độ. Bạn vẫn có thể nghe câu mẫu.').waitFor()
    await resume.locator('[data-btn="sequence"]').first().click()
    await resume.locator('[data-btn="sequence"].playing').waitFor()
    releaseResume()
    await resume.getByText('Đã đồng bộ với tài khoản').waitFor()
    await resumeStart.click()
    assert.match(await resume.locator('#time').innerText(), /^15:(49|50)$/)
    console.log('OK: starting during a deferred redraw uses the latest synced time')

    const lookup = await ctx.newPage()
    await lookup.goto(host + '/#lookup')
    const list = lookup.locator('#lookupRows')
    await list.waitFor()
    assert.equal(await list.locator('.savedRow').count(), 12)
    const first = await list.locator('.savedRow').first().elementHandle()
    await lookup.getByRole('button', { name: 'Xem thêm', exact: true }).click()
    assert.equal(await list.locator('.savedRow').count(), 36)
    assert.equal(await first.evaluate((el) => el === document.querySelector('#lookupRows .savedRow')), true)
    await lookup.getByRole('searchbox', { name: 'Tra câu' }).fill('ca phe')
    assert.ok((await list.locator('.savedRow').count()) > 0)
    assert.ok((await list.locator('.savedRow').count()) <= 12)
    console.log('OK: lookup adds 24 rows without replacing existing results, and resets after a search')
  } finally {
    await browser?.close()
    server.kill()
  }
}
main().catch((err) => { console.error(err); process.exitCode = 1 })
