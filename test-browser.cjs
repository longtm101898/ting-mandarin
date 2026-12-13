// Optional browser regression: npm install --no-save --package-lock=false playwright
// Then run: npx playwright install chromium && node test-browser.cjs
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { createServer } = require('node:net')
const { createServer: createHttpServer } = require('node:http')
const { chromium, webkit } = require('playwright')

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

async function testListening(browser, host) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  try {
    const lesson = await ctx.newPage()
    lesson.setDefaultTimeout(6000)
    await lesson.addInitScript(() => {
      window.Audio = new Proxy(window.Audio, {
        construct(target, args) {
          const clip = new target(...args)
          window.studyClip = clip
          return clip
        },
      })
    })
    for (const day of [1, 5]) {
      await lesson.goto(host + '/#day-' + day)
      await lesson.getByText('Đã đồng bộ với tài khoản').waitFor()
      await lesson.locator('[data-btn="start"]').click()
      await lesson.getByRole('button', { name: 'Nghe mẫu', exact: true }).click()
      await lesson.evaluate(() => window.scrollTo(0, 0))
      const positions = await lesson.evaluate(() => {
        const bottom = (selector) => document.querySelector(selector).getBoundingClientRect().bottom
        const top = (selector) => document.querySelector(selector).getBoundingClientRect().top
        return [bottom('.sheet .sequence'), bottom('.sheet [data-btn="record"]'), top('.sheet .phrases'), top('nav')]
      })
      assert.ok(Math.max(...positions.slice(0, 2)) <= Math.min(...positions.slice(2)), 'Controls must be above the phrases and bottom navigation')
    }
    const sequence = lesson.locator('.sheet [data-btn="sequence"]')
    const button = await sequence.elementHandle()
    await sequence.click()
    await lesson.waitForFunction(() => !window.studyClip.paused && window.studyClip.currentTime > 0.02)
    const clock = lesson.locator('.session [data-btn="pause"]')
    for (const label of ['Tiếp tục', 'Tạm dừng']) {
      await clock.tap()
      assert.equal(await clock.getAttribute('aria-label'), label)
      assert.equal(await button.evaluate((el) => el.isConnected && el.getAttribute('aria-pressed') === 'true' &&
        !window.studyClip.paused), true, 'Toggling the study timer must preserve current playback')
    }
    const saved = lesson.locator('.sheet .pair [data-btn="save"]').first()
    const id = Number(await saved.getAttribute('data-i'))
    const wrote = lesson.waitForResponse((r) => r.url() === host + '/state' && r.request().method() === 'POST' && r.ok())
    await saved.click()
    await wrote
    assert.equal(await saved.getAttribute('aria-pressed'), 'true')
    assert.equal(await lesson.evaluate(async (id) => (await (await fetch('/state')).json())['s' + id], id), 1)
    await lesson.getByRole('button', { name: 'Ẩn nghĩa' }).click()
    const meaning = lesson.locator('.sheet .phrase .meaning').first()
    assert.equal(await meaning.isVisible(), false)
    assert.equal(await lesson.locator('.sheet .phrase .py').first().isVisible(), true)
    await lesson.getByRole('button', { name: 'Hiện nghĩa' }).click()
    assert.equal(await meaning.isVisible(), true)
    await saved.click()
    assert.equal(await saved.getAttribute('aria-pressed'), 'false')
    assert.equal(await button.evaluate((el) => el === document.querySelector('.sheet .sequence')), true)
    assert.equal(await sequence.getAttribute('aria-pressed'), 'true', 'Saving and hiding meanings should not stop playback')
    await lesson.getByRole('button', { name: 'Đóng vai' }).click()
    assert.equal(await sequence.count(), 0)
    const masked = lesson.locator('.sheet [data-btn="show"]')
    const count = await masked.count()
    assert.ok(count > 0)
    await lesson.getByRole('button', { name: 'Ẩn nghĩa' }).click()
    assert.equal(await masked.count(), count, 'Toggling meanings must not reveal roleplay answers')
    await lesson.getByRole('button', { name: 'Kiểm tra', exact: true }).click()
    assert.equal(await sequence.count(), 0)
    await lesson.getByRole('button', { name: 'Nghe câu', exact: true }).waitFor()
    console.log('OK: audio controls fit on mobile and playback survives saving and hiding meanings')

    const audio = await ctx.newPage()
    await audio.addInitScript(() => {
      window.audioEvents = []
      window.Audio = new Proxy(window.Audio, {
        construct(target, args) {
          const el = new target(...args)
          window.lessonPlayer = el
          for (const event of ['playing', 'ended']) {
            el.addEventListener(event, () => window.audioEvents.push({ event, path: new URL(el.currentSrc).pathname, time: performance.now() }))
          }
          return el
        },
      })
    })
    await audio.goto(host + '/#day-1')
    const play = audio.locator('[data-btn="sequence"]').first()
    await play.waitFor()
    const [first, second] = (await play.getAttribute('data-list')).split(',').map((id) => '/voice/' + id + '.mp3')
    let requests = 0
    const match = '**' + second
    const delayClip = async (route) => {
      requests++
      await new Promise((resolve) => setTimeout(resolve, 370))
      await route.continue().catch(() => {})
    }
    await audio.route(match, delayClip)
    const pace = audio.locator('[data-btn="slow"]').first()
    await play.click()
    await audio.waitForFunction(() => window.lessonPlayer.currentTime > 0.1)
    await pace.click()
    assert.equal(await play.getAttribute('aria-pressed'), 'true')
    assert.equal(await audio.evaluate(() => {
      const p = window.lessonPlayer
      return !p.paused && p.currentTime >= 0.1 && Math.abs(p.playbackRate - 0.7) < 0.001
    }), true, 'Slowing down must not restart the current clip')
    await audio.waitForFunction(() => window.audioEvents.some((e) => e.event === 'ended'))
    await pace.click() // Back to 1× during the pause, without losing the buffered second line.
    await audio.waitForFunction((path) => window.audioEvents.some((e) => e.path === path && e.event === 'playing'), second)
    assert.equal(await audio.evaluate(() => window.lessonPlayer.playbackRate), 1)
    const gap = await audio.evaluate(([first, second]) => window.audioEvents.find((e) => e.path === second && e.event === 'playing').time - window.audioEvents.find((e) => e.path === first && e.event === 'ended').time, [first, second])
    assert.ok(gap >= 900 && gap < 1250, 'Expected the configured pause without waiting for the whole download: ' + gap)
    assert.equal(requests, 1, 'The warmed clip should not need a second request')
    console.log('Dialogue gap with a 370 ms delayed MP3 response:', Math.round(gap), 'ms')

    await audio.reload()
    await play.waitFor()
    const upcoming = audio.waitForRequest((r) => new URL(r.url()).pathname === second)
    await pace.click()
    await play.click()
    await upcoming
    await play.click()
    await audio.waitForTimeout(1900)
    assert.equal(await audio.evaluate((path) => window.audioEvents.some((e) => e.path === path && e.event === 'playing'), second), false)
    assert.equal(await play.getAttribute('aria-pressed'), null)
    console.log('OK: stopping in the slow-mode pause cancels the queued clip')
  } finally {
    await ctx.close()
  }
}

async function testDialogueFallback(browser, host) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(6500)
  try {
    // Two consecutive missing lines exercise both play() rejection and a failed prefetch.
    const firstTwo = /\/voice\/[01]\.mp3(\?|$)/
    await page.route(firstTwo, (route) => route.fulfill({ status: 503 }))
    await page.addInitScript(() => {
      window.spoken = []
      window.dialogueVoices = ['zh-TW', 'zh-CN']
      Object.defineProperty(window, 'speechSynthesis', { value: {
        getVoices: () => window.dialogueVoices.map((lang) => ({ lang })),
        speak: (u) => { window.spoken.push(u) },
        cancel() {},
      } })
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        window.clip = this
        return play.call(this)
      }
    })
    await page.goto(host + '/#day-5')
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    const play = page.locator('.sequence')
    const saved = await page.evaluate(() => JSON.stringify(localStorage))
    await play.tap()
    await page.waitForFunction(() => window.spoken.length === 1)
    assert.equal(await play.getAttribute('aria-pressed'), 'true')
    assert.equal(await play.textContent(), 'Dừng phát')
    assert.equal(await page.locator('[data-sound].playing').getAttribute('data-sound'), '0')
    await page.evaluate(() => {
      const first = window.spoken[0]
      first.onstart()
      first.onend()
      first.onend() // A late event must not skip the next line.
    })
    await page.waitForFunction(() => window.spoken.length === 2)
    assert.deepEqual(await page.evaluate(() => window.spoken.map((u) => u.text)), ['你好，欢迎光临', '你好，谢谢'])
    assert.equal(await page.locator('[data-sound].playing').getAttribute('data-sound'), '1')
    await page.evaluate(() => {
      window.spoken[0].onerror({ error: 'synthesis-failed' })
      window.spoken[1].onstart()
      window.spoken[1].onend()
    })
    await page.waitForFunction(() => window.clip.currentSrc.endsWith('/voice/2.mp3') && window.clip.currentTime > 0.05)
    assert.equal(await play.getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('dialog[open]').count(), 0)
    await play.tap()

    await play.tap()
    await page.waitForFunction(() => window.spoken.length === 3)
    await play.tap()
    await page.evaluate(() => {
      window.spoken[2].onstart()
      window.spoken[2].onend()
    })
    await page.waitForTimeout(1200)
    assert.equal(await page.evaluate(() => window.spoken.length), 3)
    assert.equal(await page.locator('.playing').count(), 0)

    await play.tap()
    await page.waitForFunction(() => window.spoken.length === 4)
    await page.evaluate(() => window.spoken[3].onend()) // No start: don't count this line as heard.
    await page.getByRole('dialog', { name: 'Nghe phát âm' }).waitFor()
    assert.equal(await play.getAttribute('aria-pressed'), null)
    await page.keyboard.press('Escape')

    // An actual MP3 can finish before fallback and the following recording can still play.
    await page.unroute(firstTwo)
    const missingSecond = /\/voice\/1\.mp3(\?|$)/
    await page.route(missingSecond, (route) => route.fulfill({ status: 503 }))
    await play.tap()
    await page.waitForFunction(() => window.clip.currentSrc.endsWith('/voice/0.mp3') && window.clip.currentTime > 0.05)
    await page.waitForFunction(() => window.spoken.length === 5)
    assert.equal(await page.locator('[data-sound].playing').getAttribute('data-sound'), '1')
    assert.equal(await page.evaluate(() => window.spoken[4].lang), 'zh-CN', 'Never prefer the listed Taiwan voice')
    await page.evaluate(() => {
      window.spoken[4].onstart()
      window.spoken[4].onend()
    })
    await page.waitForFunction(() => window.clip.currentSrc.endsWith('/voice/2.mp3') && window.clip.currentTime > 0.05)
    await play.tap()

    await page.evaluate(() => { window.dialogueVoices = ['zh-TW'] })
    const requested = []
    page.on('request', (request) => requested.push(new URL(request.url()).pathname))
    await play.tap()
    await page.getByRole('dialog', { name: 'Nghe phát âm' }).waitFor()
    assert.equal(await play.getAttribute('aria-pressed'), null)
    assert.equal(await page.locator('.playing').count(), 0)
    assert.equal(await page.evaluate(() => window.spoken.length), 5)
    assert.ok(!requested.includes('/voice/2.mp3'), 'Do not skip a line or fetch the next when both sources fail')
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage)), saved)
    console.log('OK: dialogue playback alternates MP3 and Mainland speech; cancellation, silent speech and Taiwan-only failure never skip lines')
  } finally {
    await page.close()
  }
}

async function testConversationStorage(browser, host) {
  const page = await browser.newPage({ viewport: { width: 390, height: 740 }, isMobile: true, hasTouch: true })
  try {
    await page.addInitScript(() => {
      window.blockSceneWrite = true
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (window.blockSceneWrite && key.startsWith('ting.scenario.')) throw new DOMException('Full', 'QuotaExceededError')
        return write.call(this, key, value)
      }
    })
    await page.goto(host + '/#talk-6')
    const turn = (n) => page.getByText('Lượt ' + n + ' / 5', { exact: true })
    const leave = () => page.locator('.sceneLinks a[href="#talk"]').click()
    const scene = page.locator('.travelTile[href="#talk-6"]')
    const next = async () => {
      await page.locator('.answerIdea').first().click()
      await page.getByRole('button', { name: 'Lượt tiếp theo', exact: true }).click()
    }
    const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('ting.scenario.5')))
    await turn(1).waitFor()
    await next()
    await turn(2).waitFor()
    await page.getByText(/Chỉ giữ lượt này trong tab hiện tại/).waitFor()
    assert.equal(await stored(), null)
    await leave()
    await scene.getByText('Tiếp tục lượt 2/5').waitFor()
    await scene.click()
    await turn(2).waitFor()

    // Recover storage and verify the normal durable path still resumes.
    await page.evaluate(() => { window.blockSceneWrite = false })
    await next()
    await turn(3).waitFor()
    assert.equal((await stored()).length, 2)
    await leave()
    await scene.click()
    await turn(3).waitFor()

    // Failed attempts to clear should not resurrect previously saved turns in this tab.
    await page.evaluate(() => { window.blockSceneWrite = true })
    for (const n of [2, 1]) {
      await page.getByRole('button', { name: 'Lượt trước', exact: true }).click()
      await turn(n).waitFor()
    }
    assert.equal((await stored()).length, 2)
    await leave()
    assert.equal(await scene.getByText(/Tiếp tục lượt/).count(), 0)
    await scene.click()
    await turn(1).waitFor()
    console.log('OK: conversations resume in the same tab despite blocked storage and clear no longer resurrects old turns')
  } finally {
    await page.close()
  }
}

async function testMarketTurn(browser, host) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  })
  ctx.setDefaultTimeout(6500)
  try {
    const page = await ctx.newPage()
    const errors = [], assets = [], progress = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.pathname.endsWith('/market-art.js')) assets.push(url)
      if (url.pathname === '/state') progress.push(request.method())
    })
    const remote = { resume: 9, e9: 120, q9: 1, s12: 1 }
    await page.route('**/state', (route) => route.fulfill({ json: remote }))
    await page.addInitScript(() => {
      window.clips = []
      window.Audio = new Proxy(window.Audio, {
        construct(target, args) {
          const el = new target(...args)
          el.addEventListener('ended', () => window.clips.push(new URL(el.currentSrc).pathname))
          return el
        },
      })
    })
    const press = (name) => page.locator(`[data-btn="market${name}"]`).press('Enter')
    const heard = (id) => page.waitForFunction((id) => window.clips.some((path) => path === '/voice/' + id + '.mp3' ||
      path.startsWith('/voice/revised/' + id + '-')), id)
    const panel = page.locator('.market')
    const picture = panel.getByRole('checkbox', { name: 'Hiện minh họa' })
    const start = page.locator('[data-btn="start"]')
    await page.goto(host)
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    const saved = await page.evaluate(() => JSON.stringify(localStorage))
    assert.equal(await page.locator('.phrases').isVisible(), true)
    await press('Open')
    await heard(12)
    await press('Hint')
    assert.match(await panel.innerText(), /Zài zhèlǐ chī háishi dǎbāo\?/)
    await press('Hint')
    assert.equal(await panel.getByRole('status').count(), 1)
    assert.equal(await page.locator('.phrases').count(), 0)
    assert.equal(await panel.locator('[lang]:visible, .marketChoices, #marketPicture').count(), 0)
    await picture.uncheck()
    await press('Choices')
    assert.equal(await page.evaluate(() => document.activeElement.dataset.btn), 'marketReply')
    await page.keyboard.press('Enter')
    await heard(13)
    assert.equal(assets.length, 0, 'No art before a reply or in text mode')
    const outcome = await panel.innerText()
    assert.match(outcome, /khay/)
    assert.match(outcome, /Zài zhèlǐ chī\./)
    const loading = gate()
    await page.route('**/market-art.js*', async (route) => {
      await loading.until
      await route.continue()
    })
    await picture.check()
    await picture.uncheck()
    await picture.check()
    loading.release()
    const art = page.locator('#marketPicture svg')
    await art.waitFor()
    assert.equal(await panel.innerText(), outcome)
    assert.equal(await art.locator('.stallServe').evaluate((el) => getComputedStyle(el).animationName), 'none')
    assert.equal(await panel.locator('.playing').count(), 0, 'Toggling art does not replay audio')
    for (const [id, line, result] of [
      [249, 'Qǐng bāng wǒ dǎbāo.', 'hộp'],
      [251, 'Zài lái yì bēi chá.', 'ly trà'],
      [15, 'Bú yòng le, xièxie.', 'phiếu gọi món'],
    ]) {
      await press(id === 251 ? 'Preview' : 'Retry')
      if (id === 251) await heard(14)
      assert.equal(await panel.locator('[lang]:visible, .marketChoices, #marketPicture').count(), 0)
      await press('Choices')
      await page.locator(`[data-btn="marketReply"][data-i="${id}"]`).tap()
      await heard(id)
      assert.equal(await panel.locator('[lang="zh-Latn"]').innerText(), line)
      assert.ok((await page.locator('#marketOutcome').innerText()).includes(result))
      assert.equal(await art.isVisible(), true)
    }
    assert.match(await panel.innerText(), /Xem trước ngày 10/)
    assert.equal(await page.evaluate(() => location.hash), '')
    assert.match(await start.innerText(), /Học tiếp · 28:00/)
    await page.keyboard.press('Escape')
    assert.equal(await page.evaluate(() => document.activeElement.dataset.btn), 'marketOpen')
    assert.equal(await page.locator('.phrases').isVisible(), true)
    assert.equal(assets.length, 1)
    assert.deepEqual(progress, ['GET'])
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage)), saved)

    await page.goto(host + '/#day-10')
    await page.getByText('NGÀY 10 / 180').waitFor()
    await page.route('**/voice/14.mp3', (route) => route.abort())
    await press('Open')
    await page.getByText(/Chưa phát được câu hỏi/).waitFor()
    await press('Hint')
    assert.match(await panel.innerText(), /Hái yào bié de ma\?/)
    assert.equal(await panel.locator('.marketChoices').count(), 0)
    await press('Choices')
    await page.keyboard.press('Enter')
    remote.e10 = 300
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
    await page.getByText('Học tiếp · 25:00').waitFor()
    assert.equal(await page.evaluate(() => document.activeElement.id), 'marketOutcome')
    await press('Close')
    await page.locator('nav [href="#home"]').tap()
    await page.getByText('NGÀY 09 / 180').waitFor()
    await press('Open')
    await start.tap()
    assert.match(await page.locator('#time').innerText(), /^(28:00|27:59)$/)
    assert.equal(await panel.count(), 0)
    assert.deepEqual(errors, [])
    console.log('OK: optional market turns play all six clips, preserve progress and leave the real lesson available')
  } finally {
    await ctx.close()
  }
}

async function testTeaPractice(browser, host) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  })
  ctx.setDefaultTimeout(6000)
  try {
    const page = await ctx.newPage()
    const errors = [], assets = [], progress = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.pathname.endsWith('/tea-practice.js')) assets.push(url)
      if (url.pathname === '/state') progress.push(request.method())
    })
    await page.goto(host)
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    const panel = page.locator('#teaPractice')
    const toggle = panel.locator('summary')
    assert.equal(await panel.count(), 0)
    await page.locator('nav [href="#talk"]').tap()
    await page.locator('.travelTile[href="#talk-1"]').tap()
    for (let turn = 0; turn < 4; turn++) {
      await page.locator('.answerIdea').nth(1).tap()
      assert.equal(await panel.count(), 0, 'No answer hints during the dialogue')
      await page.locator('[data-btn="nextTurn"]').tap()
    }
    await toggle.waitFor()
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    assert.equal(assets.length, 0)
    assert.deepEqual(progress, ['GET', 'POST'])
    const saved = await page.evaluate(() => JSON.stringify(localStorage))
    const sequence = page.locator('.sceneResult .sequence')
    // Exercise first-open layout with large text, not just resizing an already mounted form.
    await page.setViewportSize({ width: 320, height: 568 })
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    await sequence.tap()
    await toggle.press('Enter')
    const model = panel.locator('[lang="zh-Latn"]')
    const original = 'Wǒ yào yì bēi hóngchá, dà bēi, wú táng, qù bīng, xièxie.'
    assert.equal(await model.textContent(), original)
    assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'Large text must fit on first open')
    await page.evaluate(() => { document.documentElement.style.fontSize = '' })
    await page.setViewportSize({ width: 390, height: 844 })
    assert.equal(assets.length, 1)
    assert.match(assets[0].search, /^\?v=[\w-]{43}$/)
    assert.equal(await panel.locator('#teaCup').evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowLeft')
    assert.equal(await model.locator('em').textContent(), 'nǎichá')
    await panel.getByRole('button', { name: 'Ẩn câu mẫu' }).tap()
    await panel.getByRole('radio', { name: 'Ít đá' }).tap()
    assert.equal(await model.count(), 0)
    assert.match(await panel.getByRole('status').innerText(), /trà sữa cỡ lớn, không đường, ít đá/)
    await panel.getByRole('button', { name: 'Xem lại câu mẫu' }).tap()
    assert.match(await model.textContent(), /nǎichá, dà bēi, wú táng, shǎo bīng/)
    await toggle.tap()
    assert.equal(await sequence.getAttribute('aria-pressed'), 'true', 'Practice must not interrupt playback')
    await sequence.tap()
    await toggle.tap()
    assert.match(await model.textContent(), /nǎichá/)
    await panel.getByRole('button', { name: 'Về món vừa gọi' }).tap()
    assert.equal(await model.textContent(), original)
    for (const [width, height] of [[320, 568], [390, 844], [1280, 800]]) {
      await page.setViewportSize({ width, height })
      for (const size of ['100%', '200%']) {
        await page.evaluate((size) => { document.documentElement.style.fontSize = size }, size)
        assert.ok(await panel.evaluate((el) =>
          ![el, ...el.querySelectorAll('summary, div, label, button, form')].some((node) => node.scrollWidth > node.clientWidth + 1) &&
          [...el.querySelectorAll('summary, input, button')].every((node) => node.getBoundingClientRect().height >= 44)
        ), 'Tea controls should fit at ' + width + 'px with ' + size + ' text')
      }
    }
    assert.equal(assets.length, 1)
    assert.deepEqual(progress, ['GET', 'POST'])
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage)), saved)
    await page.locator('[data-btn="repeatScene"]').tap()
    await page.locator('.questionBubble').waitFor()
    assert.equal(await panel.count(), 0)
    assert.deepEqual(errors, [])
    console.log('OK: optional tea counter follows the four answers without spoiling questions or changing playback or progress')
  } finally {
    await ctx.close()
  }
}

async function testMainlandPractice(browser, host) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true })
  page.setDefaultTimeout(7000)
  try {
    const state = { resume: 61, e61: 330, q61: 1, m80: 20500, s80: 1, r80: 205011, s255: 1, c5: 20500 }
    const posts = []
    await page.route('**/state', (route) => {
      if (route.request().method() === 'GET') return route.fulfill({ json: state })
      posts.push(route.request().postDataJSON())
      return route.fulfill({ json: { ok: true } })
    })
    await page.addInitScript(() => {
      window.voices = ['zh-TW', 'zh-Hant', 'zh-SG', 'zh-CN']
      window.speech = []
      Object.defineProperty(window, 'speechSynthesis', { value: {
        getVoices: () => window.voices.map((lang) => ({ lang })),
        speak(u) { window.speech.push([u.lang, u.text]); u.onstart(); u.onend() },
        cancel() {},
      } })
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
    })
    await page.goto(host)
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    const hear = page.locator('[data-btn="audio"][data-i="80"]')
    const profile = page.locator('[data-btn="profile"]')
    const toggle = async () => {
      await profile.click()
      await page.locator('[data-btn="voiceMode"]').click()
      await page.keyboard.press('Escape')
    }
    const playClip = async () => {
      const request = page.waitForRequest('**/voice/revised/80-*.mp3')
      await hear.click()
      assert.match((await request).url(), /\/voice\/revised\/80-[0-9a-f]{16}\.mp3$/)
      await page.waitForFunction(() => !document.querySelector('.playing'))
    }
    await playClip() // bundled playback by default
    await toggle()
    assert.equal(await page.evaluate(() => localStorage.getItem('ting.deviceVoice')), 'true')
    await hear.click()
    await page.evaluate(() => { window.voices = ['zh-TW', 'zh-Hans-SG', 'cmn-Hans-CN'] })
    await hear.click()
    await page.evaluate(() => { window.voices = ['zh-TW', 'cmn-Hant-TW'] })
    await playClip()
    await toggle()
    assert.equal(await page.evaluate(() => localStorage.getItem('ting.deviceVoice')), 'false')
    await page.route('**/voice/revised/80-*.mp3', (route) => route.abort())
    await page.evaluate(() => { window.voices = ['zh-TW', 'zh_CN'] })
    await hear.click()
    await page.waitForFunction(() => window.speech.length === 3)
    await page.evaluate(() => { window.voices = [] })
    await hear.click()
    await page.getByRole('dialog', { name: 'Nghe phát âm' }).waitFor()
    await page.keyboard.press('Escape')
    assert.deepEqual(await page.evaluate(() => window.speech), [
      ['zh-CN', '地铁站在哪里'], ['cmn-Hans-CN', '地铁站在哪里'], ['zh-CN', '地铁站在哪里'],
    ])
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('ting.state'))), state)
    assert.deepEqual(posts, [])
    // Already-completed learners keep their badge. An old in-progress walk is a valid prefix.
    await page.goto(host + '/#talk')
    await page.locator('[href="#talk-6"]').getByText('Đã luyện').waitFor()
    await page.evaluate(() => {
      localStorage.setItem('ting.scenario.5', JSON.stringify([[104, 255], [106, 256], [257, 108]]))
    })
    await page.locator('[href="#talk-6"]').click()
    await page.getByText('Lượt 4 / 5').waitFor()
    const reply = (id) => page.locator('[data-btn="say"][data-i="' + id + '"]').click()
    const next = () => page.locator('[data-btn="nextTurn"]').click()
    await reply(110)
    await next()
    await page.getByText('Lượt 5 / 5').waitFor()
    await page.locator('[data-btn="prompt"]').click()
    await page.getByText('Èr hào zhàntái.', { exact: true }).waitFor()
    assert.deepEqual(posts, [], 'No grade or completion until the last reply')
    await reply(71)
    await next()
    await page.getByText('Đã luyện 5 lượt').waitFor()
    assert.equal(await page.locator('.sceneResult [data-list]').getAttribute('data-list'), '104,255,106,256,257,108,109,110,111,71')
    await page.locator('main').getByText('Đã đồng bộ với tài khoản').waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem('ting.scenario.5')), '[]')
    assert.equal(posts.length, 1)
    assert.deepEqual(Object.keys(posts[0]).sort(), ['c5', 'h' + posts[0].c5])
    assert.equal(posts[0]['h' + posts[0].c5], 1 << 5)
    console.log('OK: Mainland voices, cached clip revisions, progress and railway scene resume')
  } finally {
    await page.close()
  }
}

async function testVoiceAndMic(browser, host) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  ctx.setDefaultTimeout(6000)
  try {
    const page = await ctx.newPage()
    await page.clock.install()
    await page.addInitScript(() => {
      if (location.protocol !== 'http:') return
      localStorage.setItem('ting.deviceVoice', 'true')
      Object.defineProperty(window, 'speechSynthesis', { value: {
        getVoices: () => [{ lang: 'zh-TW' }, { lang: 'zh-CN' }],
        speak: (u) => { window.utterance = u },
        cancel() {}, // Some devices don't fire an error on cancel.
      } })
      window.SpeechSynthesisUtterance = class {}
      Object.defineProperty(navigator, 'mediaDevices', { value: {
        getUserMedia: () => new Promise((resolve, reject) => {
          window.deny = reject
          window.grant = () => resolve({ getTracks: () => [{ stop() { window.released = true } }] })
        }),
      } })
      window.MediaRecorder = class {
        constructor(stream) { this.stream = stream; window.rec = this }
        start() { this.state = 'recording' }
        stop() { this.state = 'inactive'; queueMicrotask(() => this.onstop()) }
      }
    })
    await page.goto(host + '/#day-5')
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    const line = page.locator('.pair [data-btn="audio"]').last()
    const sequence = page.locator('[data-btn="sequence"]').first()
    await line.click()
    assert.equal(await page.evaluate(() => window.utterance.voice.lang), 'zh-CN')
    await sequence.click()
    await page.clock.fastForward(4600)
    assert.equal(await sequence.getAttribute('aria-pressed'), 'true', 'Cancelled speech must not play over a new dialogue')
    await page.evaluate(() => window.utterance.onerror({ error: 'synthesis-failed' }))
    assert.equal(await sequence.getAttribute('aria-pressed'), 'true', 'Ignore late speech errors')
    await line.click()
    const fallback = page.waitForRequest(host + '/voice/' + await line.getAttribute('data-i') + '.mp3')
    await page.clock.fastForward(4600)
    await fallback
    console.log('OK: only the current device voice can fall back to a clip')

    await page.locator('[data-btn="record"]').click()
    const mic = page.locator('[data-btn="mic"]')
    const sample = page.locator('#sample')
    await mic.click()
    assert.equal(await sample.isDisabled(), true, 'Do not capture the lesson while waiting for microphone permission')
    await page.evaluate(() => window.deny())
    await mic.waitFor()
    assert.equal(await sample.isEnabled(), true)
    await mic.click()
    await page.evaluate(() => window.grant())
    await page.locator('[data-btn="micstop"]').waitFor()
    await page.locator('dialog [data-btn="slow"]').click()
    assert.equal(await page.locator('[data-btn="micstop"]').isVisible(), true, 'Changing sample speed must not replace the recorder')
    await page.evaluate(() => window.rec.onerror())
    await mic.waitFor()
    assert.equal(await sample.isEnabled(), true)
    assert.equal(await page.evaluate(() => window.released), true)
    assert.match(await page.locator('#micNote').textContent(), /gián đoạn/)
    console.log('OK: microphone denial and recording errors release the mic and restore sample playback')
  } finally {
    await ctx.close()
  }
}

function gate() {
  let release
  const until = new Promise((resolve) => { release = resolve })
  return { release, until }
}

async function testQuiz(browser, host) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  ctx.setDefaultTimeout(6000)
  try {
    const page = await ctx.newPage()
    const initial = { q15: 1, e15: 1500, m20: 20000, m21: 20000 }
    await page.route('**/state', (r) => r.fulfill({ json: r.request().method() === 'GET' ? initial : { ok: true } }))
    await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { value: null }))
    const delayed = gate()
    await page.route('**/voice/*', async (r) => {
      await delayed.until
      await r.fulfill({ status: 503 }).catch(() => {})
    })
    await page.goto(host + '/#day-15')
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    await page.locator('[data-btn="start"]').click()
    const listen = page.locator('.question [data-btn="audio"]')
    const picks = page.locator('.option:visible')
    const next = page.locator('[data-btn="advance"]')
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('ting.state')))
    assert.doesNotMatch(await page.locator('main').innerText(), /Phân biệt 15|Nghe số và giá tiền|Mẹo giao tiếp/)
    const old = page.waitForRequest('**/voice/*')
    await listen.click()
    await old
    assert.equal(await picks.count(), 0, 'A pending request is not playback')
    await listen.click()
    delayed.release()
    await listen.click()
    await page.getByText(/Chưa phát được câu này/).waitFor()
    assert.equal(await picks.count(), 0)
    const skipped = 'm' + await listen.getAttribute('data-i')
    await page.locator('[data-btn="skipQuiz"]').press('Enter')
    await next.press('Enter')
    await page.unroute('**/voice/*')
    await listen.click()
    await picks.first().waitFor()
    assert.deepEqual((await picks.allInnerTexts()).sort(), ['120', '15', '50'])
    await picks.first().click()
    await next.click()
    assert.match(await page.locator('.result').innerText(), /không tính điểm/)
    assert.equal((await state()).q15, 1, 'No new grade for a skipped attempt')
    assert.equal((await state())[skipped], 20000, 'A skipped prompt never changes the mistake deck')
    await page.locator('.result button').click()
    for (let i = 0; i < 2; i++) {
      const id = await listen.getAttribute('data-i')
      await listen.click()
      await picks.first().waitFor()
      const value = id === '20' ? '50' : '15'
      await page.getByRole('button', { name: value, exact: true }).click()
      await next.click()
    }
    assert.equal((await state()).q15, 2)
    await page.getByRole('heading', { name: 'Đúng 2/2 câu', exact: true }).waitFor()
    assert.doesNotMatch(await page.locator('.result').innerText(), /Đã lưu điểm/,
      'Results display the score without claiming a durable save')
    await page.close()
    console.log('OK: interrupted, failed and skipped audio cannot earn a score; retry tests 15 vs 50')

    const voice = await ctx.newPage()
    await voice.addInitScript(() => {
      localStorage.setItem('ting.deviceVoice', 'true')
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
      window.quizVoices = ['zh-TW']
      Object.defineProperty(window, 'speechSynthesis', { value: {
        getVoices: () => window.quizVoices.map((lang) => ({ lang })),
        cancel() {}, speak(u) { window.utterance = u },
      } })
    })
    await voice.goto(host + '/#day-6')
    await voice.getByText('Đã đồng bộ với tài khoản').waitFor()
    await voice.locator('[data-btn="start"]').click()
    const voiceMedia = '**/voice/**'
    await voice.route(voiceMedia, (route) => route.abort())
    const bundledAttempt = voice.waitForRequest(voiceMedia)
    await voice.locator('.question [data-btn="audio"]').click()
    await bundledAttempt
    await voice.getByText(/Chưa phát được câu này/).waitFor()
    assert.equal(await voice.locator('.option:visible').count(), 0)
    assert.equal(await voice.evaluate(() => Boolean(window.utterance)), false, 'A Taiwan-only device cannot unlock the quiz')
    await voice.unroute(voiceMedia)
    await voice.evaluate(() => { window.quizVoices.push('zh-CN') })
    const blocked = await voice.evaluate(() => {
      const play = () => document.querySelector('.question [data-btn="audio"]').click()
      for (const error of ['interrupted', 'canceled']) {
        play()
        window.utterance.onstart()
        window.utterance.onerror({ error })
        window.utterance.onend()
        if (!document.querySelector('#quizOptions').hidden) return false
      }
      play()
      const stale = window.utterance
      stale.onstart()
      document.querySelector('[data-btn="mode"][data-i="1"]').click()
      document.querySelector('[data-btn="mode"][data-i="2"]').click()
      stale.onend()
      return document.querySelector('#quizOptions').hidden
    })
    assert.ok(blocked, 'Canceled and superseded utterances cannot unlock a quiz')
    // Exercise the real page, quiz generator and handlers; synthesize only speech events.
    const checked = await voice.evaluate(async () => {
      const rows = (await (await fetch('/course.json')).json()).flatMap((topic) => topic.pairs.flat())
      const $ = (selector) => document.querySelector(selector)
      let count = 0
      for (let d = 1; d <= 180; d++) {
        await new Promise((resolve) => {
          window.addEventListener('hashchange', resolve, { once: true })
          location.hash = 'day-' + d
        })
        const ids = [...document.querySelectorAll('.phrases .pair')].map((el) => +el.dataset.sound)
        $('[data-btn="start"]').click()
        $('[data-btn="mode"][data-i="2"]').click()
        for (let n = 0; n < ids.length; n++) {
          const audio = $('.question [data-btn="audio"]')
          const id = +audio.dataset.i
          $('.option')?.click()
          audio.click()
          window.utterance.onstart()
          if (!$('#quizOptions').hidden || window.utterance.text !== rows[id][0] ||
              window.utterance.lang !== 'zh-CN') throw Error('Playback ' + d)
          window.utterance.onend()
          const options = [...document.querySelectorAll('.option')]
          const labels = options.map((el) => el.textContent.trim())
          const choices = options.map((el) => +el.dataset.i)
          if ($('#quizOptions').hidden || !ids.includes(id) || !choices.includes(id) ||
              new Set(labels).size !== 3 || choices.some((i) => Math.floor(i / 8) !== Math.floor(id / 8)) ||
              (ids.length === 2 && !ids.every((i) => choices.includes(i))) ||
              (ids.length === 8 && ![20, 21].includes(id) && choices.some((i) => i % 2 !== id % 2)) ||
              [[19, 21], [59, 61], [177, 179]].some((pair) => pair.every((i) => choices.includes(i)))) {
            throw Error('Choices for day ' + d + ': ' + labels)
          }
          options[choices.indexOf(id)].click()
          if ($('#scoreVerdict')?.textContent !== 'Đúng rồi!') throw Error('Verdict ' + d)
          $('[data-btn="advance"]').click()
          count++
        }
        if (JSON.parse(localStorage.getItem('ting.state'))['q' + d] !== ids.length) throw Error('Score ' + d)
      }
      return count
    })
    assert.equal(checked, 720)
    await voice.route('**/course.json*', async (route) => {
      const response = await route.fetch()
      const data = await response.json()
      for (const [a, b] of data[0].pairs) {
        a[2] = 'Một.'
        b[2] = 'MỘT!'
      }
      await route.fulfill({ response, json: data })
    })
    await voice.reload()
    await voice.goto(host + '/#day-1')
    await voice.getByText('Đã đồng bộ với tài khoản').waitFor()
    await voice.locator('[data-btn="start"]').click()
    await voice.locator('[data-btn="mode"][data-i="2"]').click()
    await voice.getByText(/chưa có đủ lựa chọn/).waitFor()
    assert.equal(await voice.locator('.option').count(), 0, 'No quiz points from duplicate choices')
    assert.ok(await voice.locator('[data-btn="skipQuiz"]').isVisible())
    console.log('OK: all 180 daily and review quizzes require completed playback and use distinct topic choices')
  } finally {
    await ctx.close()
  }
}

async function testResilience(browser, host) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  ctx.setDefaultTimeout(6000)
  await ctx.addInitScript(() => { localStorage.clear() })
  await ctx.clock.install()
  try {
    for (const [boundary, heading, time] of [[300, 'Nghe và nhại', '24:'], [900, 'Luyện đối đáp', '14:'], [1500, 'Tự kiểm tra', '04:'], [1800, 'Đã đủ 30 phút', '00:']]) {
      const page = await ctx.newPage()
      await page.route('**/state', (route) => route.fulfill({
        json: route.request().method() === 'POST' ? { ok: true } : { resume: 1, e1: boundary - 25 },
      }))
      await page.goto(host + '/#day-1')
      await page.getByText('Đã đồng bộ với tài khoản').waitFor({ timeout: 5000 })
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000))
      await page.locator('[data-btn="start"]').click()
      await page.getByRole('button', { name: 'Nghe mẫu', exact: true }).click()
      const playing = page.locator('.sheet [data-btn="sequence"]')
      await playing.click()
      // Advance through ordinary timer heartbeats, not a wall-clock jump.
      await page.clock.runFor(26600)
      await page.waitForFunction((time) => document.querySelector('#time')?.textContent.startsWith(time), time, { timeout: 2500 })
        .catch(async (err) => { throw Error('Timer did not advance at ' + boundary + ' s: ' + await page.locator('#time').textContent(), { cause: err }) })
      assert.equal(await playing.getAttribute('aria-pressed'), 'true', 'The stage transition must not stop the current audio')
      await page.clock.resume()
      await page.getByRole('heading', { name: heading, exact: true }).waitFor({ timeout: 10000 })
      if (boundary === 900) assert.equal(await page.getByRole('button', { name: 'Đóng vai' }).getAttribute('aria-pressed'), 'true')
      if (boundary === 1500) assert.equal(await page.getByRole('button', { name: 'Kiểm tra', exact: true }).getAttribute('aria-pressed'), 'true')
      if (boundary === 1800) assert.equal(await page.locator('[data-btn="pause"]').count(), 0)
      await page.close()
    }
    console.log('OK: audio survives all four timer stage boundaries, including completion')

    const late = await ctx.newPage()
    const assessment = gate()
    const today = Math.floor((Date.now() + 25200000) / 86400000)
    await late.route('**/state', async (route) => {
      await assessment.until
      await route.fulfill({ json: Object.fromEntries([1, 2, 3, 4, 5].map((id) => ['d' + id, today])) })
    })
    await late.goto(host + '/#home')
    await late.getByText('NGÀY 01 / 180', { exact: true }).waitFor({ timeout: 4500 })
    assessment.release()
    await late.getByText('NGÀY 06 / 180', { exact: true }).waitFor({ timeout: 3000 })
    assert.equal(await late.locator('.phrases [data-btn="show"]').count(), 4)
    assert.equal(await late.locator('.grid [data-btn="sequence"]').count(), 0)
    await late.close()
    console.log('OK: late progress updates keep assessment answers masked')

    const recorder = await ctx.newPage()
    const remote = gate()
    await recorder.addInitScript(() => {
      window.samplePlayer = null
      window.Audio = new Proxy(window.Audio, {
        construct(target, args) {
          const el = new target(...args)
          if (!args.length) window.samplePlayer = el
          return el
        },
      })
    })
    await recorder.route('**/state', async (route) => {
      await remote.until
      await route.fulfill({ json: { s0: 1, r0: (today + 7) * 10 + 3, e1: 800, resume: 1 } })
    })
    await recorder.goto(host + '/#day-1')
    await recorder.locator('main [data-btn="record"]').click()
    await recorder.locator('dialog #sample').click()
    await recorder.waitForFunction(() => !window.samplePlayer.paused)
    await recorder.getByRole('button', { name: 'A', exact: true }).click()
    assert.equal(await recorder.evaluate(() => window.samplePlayer.paused), true)
    assert.equal(await recorder.locator('dialog #sample').getAttribute('data-i'), '0')
    remote.release()
    await recorder.getByText('Đã đồng bộ với tài khoản').waitFor({ timeout: 4000 })
    assert.equal(await recorder.locator('main [data-btn="save"][data-i="0"]').getAttribute('aria-pressed'), 'true')
    await recorder.locator('dialog [data-btn="close"]').click()
    await recorder.getByRole('button', { name: 'Học tiếp · 16:40' }).waitFor({ timeout: 3000 })
    await recorder.close()
    console.log('OK: switching recording samples stops old audio and closing the dialog applies pending progress')

    const queued = await ctx.newPage()
    const post = gate()
    let reads = 0
    await queued.route('**/state', async (route) => {
      if (route.request().method() === 'POST') {
        await post.until
        return route.fulfill({ json: { ok: true } })
      }
      reads++
      return route.fulfill({ json: reads === 1 ? {} : { s0: 1, e1: 200, resume: 1 } })
    })
    await queued.goto(host + '/#day-1')
    await queued.getByText('Đã đồng bộ với tài khoản').waitFor({ timeout: 5000 })
    const pending = queued.waitForRequest((r) => r.url() === host + '/state' && r.method() === 'POST')
    await queued.locator('main [data-btn="save"]').first().click()
    await pending
    await queued.locator('[data-btn="sync"]').click()
    post.release()
    await queued.getByRole('button', { name: 'Học tiếp · 26:40' }).waitFor({ timeout: 3000 })
    assert.equal(reads, 2)
    console.log('OK: a refresh queued during a progress write still fetches the latest state')
  } finally {
    await ctx.close()
  }
}

async function testOptionalSync(browser, host) {
  const context = await browser.newContext()
  context.setDefaultTimeout(5000)
  const page = await context.newPage()
  let requests = 0
  const remote = { d1: 20500 }
  // Use a real redirect; WebKit's route.fulfill cannot synthesize redirects.
  const app = createHttpServer(async (req, res) => {
    try {
      const url = new URL(req.url, host)
      if (url.pathname === '/state') {
        requests++
        if (url.searchParams.has('login')) {
          res.writeHead(303, { location: '/?sync=1' })
          return res.end()
        }
        if (req.method === 'POST') {
          let body = ''
          for await (const chunk of req) body += chunk
          Object.assign(remote, JSON.parse(body))
        }
        res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' })
        return res.end(JSON.stringify(req.method === 'POST' ? { ok: true } : remote))
      }
      const response = await fetch(url)
      const headers = Object.fromEntries(response.headers)
      if (url.pathname === '/') {
        const body = (await response.text()).replace('<html lang="vi">', '<html lang="vi" data-cloudflare>')
        headers['content-length'] = Buffer.byteLength(body)
        res.writeHead(response.status, headers)
        return res.end(body)
      }
      res.writeHead(response.status, headers)
      res.end(Buffer.from(await response.arrayBuffer()))
    } catch (error) {
      res.writeHead(500)
      res.end(String(error))
    }
  })
  await new Promise((resolve, reject) => {
    app.once('error', reject)
    app.listen(0, '127.0.0.1', resolve)
  })
  const publicHost = 'http://127.0.0.1:' + app.address().port
  try {
    await page.goto(publicHost)
    const other = await context.newPage()
    await other.goto(publicHost + '/#day-2')
    const secondBookmark = other.locator('main [data-btn="save"]').first()
    const secondId = await secondBookmark.getAttribute('data-i')
    const bookmark = page.locator('main [data-btn="save"]').first()
    const id = await bookmark.getAttribute('data-i')
    assert.notEqual(id, secondId)
    await bookmark.click()
    await secondBookmark.click()
    await other.close()
    await page.reload()
    await page.locator('main [data-btn="save"].saved').first().waitFor()
    assert.equal(requests, 0)
    await page.getByText('Đăng nhập để đồng bộ').click()
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    assert.equal(remote['s' + id], 1)
    assert.equal(remote['s' + secondId], 1)
    assert.match(await page.locator('main .badge').first().innerText(), /NGÀY 02/)
  } finally {
    await context.close()
    await new Promise((resolve) => app.close(resolve))
  }
  console.log('OK: public learning stays local until login, then merges bookmarks with remote progress')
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
    const useWebKit = process.env.TING_BROWSER === 'webkit'
    browser = await (useWebKit ? webkit : chromium).launch(useWebKit ? {} : {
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
    await lookup.locator('.lookup [data-btn="slow"]').click()
    assert.equal(await list.locator('.savedRow').count(), 36)
    assert.equal(await first.evaluate((el) => el === document.querySelector('#lookupRows .savedRow')), true)
    await lookup.getByRole('searchbox', { name: 'Tra câu' }).fill('ca phe')
    assert.ok((await list.locator('.savedRow').count()) > 0)
    assert.ok((await list.locator('.savedRow').count()) <= 12)
    console.log('OK: lookup adds 24 rows without replacing existing results, and resets after a search')
    await ctx.close()
    await testQuiz(browser, host)
    await testOptionalSync(browser, host)
    await testListening(browser, host)
    await testDialogueFallback(browser, host)
    await testConversationStorage(browser, host)
    await testVoiceAndMic(browser, host)
    await testMainlandPractice(browser, host)
    await testResilience(browser, host)
    await testMarketTurn(browser, host)
    await testTeaPractice(browser, host)
  } finally {
    await browser?.close()
    server.kill()
  }
}
main().catch((err) => { console.error(err); process.exitCode = 1 })
