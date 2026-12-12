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
async function checkChapterFocus(page, id) {
  assert.equal(await page.locator(id).evaluate((heading) => {
    const box = heading.getBoundingClientRect()
    return document.activeElement === heading && box.top >= -1 &&
      box.bottom <= Math.min(innerHeight, document.querySelector('nav').getBoundingClientRect().top)
  }), true, 'The focused chapter heading must be visible above mobile navigation')
}
async function testSharedChapterScores(browser, host) {
  const course = await (await fetch(host + '/course.json')).json()
  const remote = async () => await (await fetch(host + '/state')).json()
  const focus = async (page, heading) => {
    await page.bringToFront()
    await page.getByText(heading, { exact: true }).waitFor()
  }
  async function complete(page, number, correct) {
    await focus(page, 'Câu 1/8')
    const chapter = course[number - 1].pairs.flat()
    for (let i = 0; i < 8; i++) {
      await page.locator('[data-btn="chapterListen"]').click()
      const text = await page.evaluate(() => {
        const u = window.utterance
        u.onstart()
        u.onend()
        return u.text
      })
      const id = chapter.findIndex((row) => row[0] === text) + (number - 1) * 8 + (i < 4 ? 0 : 1)
      await page.locator('[data-btn="chapterChoose"]' +
        (correct ? '[data-i="' + id + '"]' : ':not([data-i="' + id + '"])')).first().click()
      await page.locator('[data-btn="chapterAdvance"]').click()
    }
    await page.getByText('Đúng ' + (correct ? 8 : 0) + '/8 câu').waitFor()
  }
  async function tabs(ctx, number) {
    const pages = [await ctx.newPage(), await ctx.newPage()]
    for (const page of pages) {
      await page.goto(host + '/#chapter-' + number)
      await page.getByText('Đã đồng bộ với tài khoản').waitFor()
      await page.getByRole('button', { name: 'Bắt đầu thi' }).click()
      await page.getByText('Câu 1/8', { exact: true }).waitFor()
    }
    return pages
  }
  for (const number of [2, 3]) {
    const ctx = await browser.newContext()
    try {
      await ctx.addInitScript(() => {
        localStorage.setItem('ting.deviceVoice', 'true')
        window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
        Object.defineProperty(window, 'speechSynthesis', { value: {
          getVoices: () => [{ lang: 'zh-CN' }], cancel() {}, speak(u) { window.utterance = u },
        } })
      })
      const [winner, stale] = await tabs(ctx, number)
      const key = 'x' + number
      const unavailable = (route) => route.abort('internetdisconnected')
      const waitOffline = (page) => page.getByText('Đang lưu trên thiết bị · Thử đồng bộ lại').waitFor()
      const waitOnline = async (page) => {
        await page.evaluate(() => window.dispatchEvent(new Event('online')))
        await page.getByText('Đã đồng bộ với tài khoản').waitFor()
      }
      if (number === 2) {
        // Neither tab can post. The stale lower result and an unrelated bookmark
        // both happen while the winning tab has not sent its score.
        await winner.route('**/state', unavailable)
        await stale.route('**/state', unavailable)
        await complete(winner, number, true)
        await waitOffline(winner)
        await complete(stale, number, false)
        await stale.getByText('Điểm tốt nhất: 8/8.').waitFor()
        await stale.getByRole('link', { name: 'Về ngày 12' }).click()
        const bookmark = stale.locator('[data-btn="save"]').first()
        const bookKey = 's' + await bookmark.getAttribute('data-i')
        await bookmark.click()
        await waitOffline(stale)
        assert.deepEqual(await stale.evaluate(([score, book]) => {
          const pending = JSON.parse(localStorage.getItem('ting.pending'))
          const operation = Object.keys(localStorage).find((key) => key.startsWith('ting.notebook.' + book + '.'))
          return [pending[score], JSON.parse(localStorage.getItem(operation))]
        }, [key, bookKey]), [8, 1])
        await winner.close()
        await stale.unroute('**/state', unavailable)
        await waitOnline(stale)
        assert.equal((await remote())[bookKey], 1)
      } else {
        // Keep stale tab's 0 in flight while the winner queues 8 on this browser.
        // The 0 acknowledgement must not erase that higher, still-unsent value.
        let release, entered
        const gate = new Promise((resolve) => { release = resolve })
        const inFlight = new Promise((resolve) => { entered = resolve })
        await stale.route('**/state', async (route) => {
          if (route.request().method() === 'POST' && route.request().postDataJSON()[key] === 0) {
            entered()
            await gate
          }
          await route.continue()
        })
        await winner.route('**/state', unavailable)
        try {
          await complete(stale, number, false)
          await inFlight
          await complete(winner, number, true)
          await waitOffline(winner)
          await winner.close()
        } finally {
          release()
        }
        await stale.getByText('Đã đồng bộ với tài khoản').waitFor()
        await stale.getByText('Điểm tốt nhất: 8/8.', { exact: true }).waitFor()
      }
      assert.equal((await remote())[key], 8, 'The only surviving tab must sync the best score')
      assert.equal(await stale.evaluate((key) => Object.keys(localStorage)
        .some((name) => name.startsWith('ting.chapterOutbox.' + key + '.')), key), false)
    } finally {
      await ctx.close()
    }
  }
  console.log('OK: stale offline tabs, unrelated writes and lower in-flight acknowledgements preserve the best chapter score')
}
async function testChapterLoadRetry(browser, host) {
  const page = await browser.newPage()
  try {
    await page.clock.install()
    await page.clock.pauseAt(new Date(Date.now() + 1000))
    const urls = []
    await page.route(/\/chapter-exam\.js(?:\?|$)/, (route) => {
      urls.push(new URL(route.request().url()))
      return urls.length === 1 ? route.abort('failed') : route.continue()
    })
    await page.goto(host + '/#chapter-1')
    const start = page.getByRole('button', { name: 'Bắt đầu thi', exact: true })
    await start.click()
    await page.getByText('Chưa tải được câu hỏi. Thử lại nhé.', { exact: true }).waitFor()
    assert.equal(await start.isEnabled(), true)
    await start.click()
    await page.getByText('Câu 1/8', { exact: true }).waitFor()
    assert.equal(urls.length, 2)
    assert.equal(urls[0].pathname, urls[1].pathname)
    assert.equal(urls[0].searchParams.get('v'), urls[1].searchParams.get('v'))
    assert.ok(urls[1].searchParams.has('retry'))
    assert.equal(await page.locator('#toast').textContent(), '')
    console.log('OK: chapter module retries after a failed request and clears the obsolete notice')
  } finally {
    await page.close()
  }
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
        if (i && rightCount) await checkChapterFocus(page, '#chapterPrompt')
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
        const advance = choices.locator('[data-btn="chapterAdvance"]')
        if (i === 0 && rightCount) {
          await page.emulateMedia({ forcedColors: 'active' })
          if (await page.evaluate(() => matchMedia('(forced-colors: active)').matches)) {
            await advance.focus()
            const marker = (option) => option.evaluate((el) => {
              const style = getComputedStyle(el, '::after')
              return [style.visibility, style.borderRightWidth, style.borderBottomWidth]
            })
            assert.deepEqual(await marker(correct), ['visible', '2px', '2px'])
            assert.equal((await marker(other))[0], 'hidden')
            assert.equal(await advance.evaluate((el) => el === document.activeElement), true)
          }
          await page.emulateMedia({ forcedColors: null })
        }
        await advance.click()
      }
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    const saved = page.waitForResponse((r) => r.url() === host + '/state' && r.request().method() === 'POST')
    await solve(6)
    await saved
    await page.getByText('Đúng 6/8 câu').waitFor()
    await checkChapterFocus(page, '#chapterResult')
    await page.evaluate(() => { document.documentElement.style.fontSize = '' })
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
    const month = (n) => page.getByRole('button', { name: 'Tháng ' + n, exact: true })
    const mapLink = page.locator('.chapterNav').getByRole('link', { name: 'Lộ trình', exact: true })
    const travelChapter = page.getByRole('link', { name: 'Thi cuối chủ đề Một ngày tự đi du lịch', exact: true })
    await month(6).click()
    assert.equal(await page.getByRole('link', { name: /^Thi cuối chủ đề .+/ }).count(), 5)
    assert.equal(await page.getByRole('link', { name: 'Thi cuối chủ đề', exact: true }).count(), 0)
    await travelChapter.click()
    await mapLink.click()
    await travelChapter.waitFor()
    assert.equal(await month(6).getAttribute('aria-pressed'), 'true')
    await travelChapter.click()
    await page.goBack()
    await travelChapter.waitFor()
    assert.equal(await month(6).getAttribute('aria-pressed'), 'true')
    await page.goto(host + '/?map-return#chapter-30')
    await mapLink.click()
    await travelChapter.waitFor()
    assert.equal(await month(6).getAttribute('aria-pressed'), 'true')
    await page.goto(host + '/?map-fresh#map')
    await month(1).waitFor()
    assert.equal(await month(1).getAttribute('aria-pressed'), 'true')
    for (let n = 1; n <= 30; n++) {
      await page.goto(host + '/#chapter-' + n)
      await page.getByRole('button', { name: /Bắt đầu thi|Thi lại/ }).click()
      await page.getByText('Câu 1/8').waitFor()
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(await (await page.request.get(host + '/state')).json(), { ...initial, x1: 6 })
    console.log('OK: chapter entry points, all 30 topics, timed audio gate, no transcript before submit, result/replay, retake best and independent progress')
    await page.close()
    await testSharedChapterScores(browser, host)
    await testChapterLoadRetry(browser, host)
  } finally {
    await browser?.close()
    child.kill()
  }
}
suite().catch((e) => { console.error(e); process.exitCode = 1 })
