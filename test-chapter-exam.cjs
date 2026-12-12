// Uses the actual Tīng route with real MP3 and simulated device-speech events.
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { createServer } = require('node:net')
const { chromium, webkit } = require('playwright')
async function freePort() {
  const server = createServer()
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  await new Promise((resolve) => server.close(resolve))
  return port
}
async function suite() {
  const port = await freePort(), host = 'http://127.0.0.1:' + port
  const child = spawn(process.execPath, ['dev.mjs', '--port', String(port)], { stdio: 'inherit' })
  let browser
  try {
    for (let tries = 0; !await fetch(host).then((r) => r.ok, () => false); tries++) {
      if (tries > 50) throw Error('Development server did not start')
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    const useWebKit = process.env.TING_BROWSER === 'webkit'
    browser = await (useWebKit ? webkit : chromium).launch(useWebKit ? {} : {
      executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ['--no-sandbox'],
    })
    const page = await browser.newPage({ viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true })
    const errors = []
    page.setDefaultTimeout(8000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.addInitScript(() => {
      localStorage.setItem('ting.deviceVoice', 'true')
      window.tts = []
      window.voices = ['zh-TW', 'zh-CN']
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
      Object.defineProperty(window, 'speechSynthesis', { value: {
        speak(u) { window.tts.push(u) }, cancel() {}, getVoices: () => window.voices.map((lang) => ({ lang })),
      } })
    })
    await page.goto(host + '/#day-6')
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    await page.getByRole('button', { name: 'Đánh dấu đã học' }).click()
    const modal = page.getByRole('dialog')
    await modal.getByRole('link', { name: 'Thi cuối chủ đề' }).click()
    await page.waitForURL('**/#chapter-1')
    const initial = await (await page.request.get(host + '/state')).json()
    assert.ok(initial.d6 > 0)
    assert.equal(initial.x1, undefined)
    const lazy = page.waitForRequest('**/chapter-exam.js?v=*')
    await page.getByRole('button', { name: 'Bắt đầu thi' }).click()
    await lazy
    const choices = page.locator('#chapterChoices')
    const listen = page.locator('[data-btn="chapterListen"]')
    assert.equal(await choices.isVisible(), false)
    await page.route('**/voice/**', (route) => route.abort())
    await page.evaluate(() => { window.voices = ['zh-TW'] })
    await listen.click()
    await page.getByText(/Chưa nghe được câu này/).waitFor()
    assert.equal(await choices.isVisible(), false)
    assert.equal(await page.evaluate(() => window.tts.length), 0)
    await page.unroute('**/voice/**')
    await listen.click()
    await choices.waitFor({ state: 'visible' }) // bundled playback completed, even without a device voice
    await page.evaluate(() => { window.voices = ['zh-TW', 'zh-CN']; window.tts = [] })
    await listen.click()
    await listen.click() // cancel; a stale completion must not advance the attempt.
    await page.evaluate(() => { const u = window.tts[0]; u.onstart(); u.onend() })
    assert.equal(await page.getByText('Câu 1/8').isVisible(), true)
    await page.getByRole('link', { name: 'Về ngày 6' }).click()
    assert.equal((await (await page.request.get(host + '/state')).json()).x1, undefined)
    await page.getByRole('link', { name: 'Thi cuối chủ đề' }).click()
    await page.getByText('Câu 1/8').waitFor()
    const course = await (await page.request.get(host + '/course.json')).json()
    const rows = course[0].pairs.flat()
    async function solve(rightCount) {
      for (let i = 0; i < 8; i++) {
        await page.getByText('Câu ' + (i + 1) + '/8', { exact: true }).waitFor()
        assert.equal(await page.locator('.chapterCard [lang]').count(), 0)
        if (i) assert.equal(await choices.isVisible(), false)
        if (i === 4) assert.equal(await page.getByText('PHẦN 2 · CHỌN CÂU ĐÁP').isVisible(), true)
        await listen.click()
        const spoken = await page.evaluate(() => {
          const u = window.tts.at(-1)
          if (!u || u.lang !== 'zh-CN') throw Error('Expected Mainland voice')
          u.onstart()
          return u.text
        })
        if (i) assert.equal(await choices.isVisible(), false)
        await page.evaluate(() => window.tts.at(-1).onend())
        await choices.waitFor({ state: 'visible' })
        const id = rows.findIndex((entry) => entry[0] === spoken)
        assert.ok(id >= 0)
        const right = i < 4 ? id : id + 1
        if (i < 4) assert.equal(id % 2, 1)
        else assert.equal(id % 2, 0)
        assert.equal(await choices.getByRole('button').count(), 4)
        const correct = choices.locator('[data-btn="chapterChoose"][data-i="' + right + '"]')
        assert.equal(await correct.count(), 1)
        const other = choices.locator('[data-btn="chapterChoose"]:not([data-i="' + right + '"])').first()
        await (i < rightCount ? correct : other).click()
        assert.equal(await page.locator('#chapterResult').count(), 0)
        await choices.locator('[data-btn="chapterAdvance"]').click()
      }
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.evaluate(() => { document.documentElement.style.fontSize = '' })
    const saved = page.waitForResponse((r) => r.url() === host + '/state' && r.request().method() === 'POST')
    await solve(6)
    await saved
    await page.getByText('Đúng 6/8 câu').waitFor()
    assert.equal(await page.locator('.chapterReview li').count(), 2)
    assert.equal(await page.locator('.chapterReview').getByRole('button', { name: 'Nghe câu đáp' }).count(), 2)
    assert.equal(await page.locator('#chapterResult').evaluate((el) => el === document.activeElement), true)
    assert.deepEqual(await (await page.request.get(host + '/state')).json(), { ...initial, x1: 6 })
    await page.getByRole('button', { name: 'Thi lại' }).click()
    await solve(0)
    await page.getByText('Đúng 0/8 câu').waitFor()
    await page.getByText('Điểm tốt nhất: 6/8.', { exact: true }).waitFor()
    await page.goto(host + '/#map')
    await page.getByText('Tốt nhất: 6/8', { exact: true }).waitFor()
    for (let n = 1; n <= 30; n++) {
      await page.goto(host + '/#chapter-' + n)
      await page.getByRole('button', { name: /Bắt đầu thi|Thi lại/ }).click()
      await page.getByText('Câu 1/8').waitFor()
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(await (await page.request.get(host + '/state')).json(), { ...initial, x1: 6 })
    console.log('OK: chapter entry points, all 30 topics, timed audio gate, no transcript before submit, result/replay, retake best and independent progress')
  } finally {
    await browser?.close()
    child.kill()
  }
}
suite().catch((e) => { console.error(e); process.exitCode = 1 })
