// Optional browser tests: see README for installing Playwright and Chromium.
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { createServer } = require('node:net')
const { chromium, webkit } = require('playwright')

async function withDevServer(test) {
  const listener = createServer()
  await new Promise((resolve, reject) => {
    listener.once('error', reject)
    listener.listen(0, '127.0.0.1', resolve)
  })
  const { port } = listener.address()
  await new Promise((resolve) => listener.close(resolve))
  const host = 'http://127.0.0.1:' + port
  const child = spawn(process.execPath, ['dev.mjs', '--port', String(port)], { stdio: 'inherit' })
  try {
    const end = Date.now() + 5000
    while (!await fetch(host).then((r) => r.ok, () => false)) {
      if (Date.now() > end) throw Error('Development server did not start')
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    await test(host)
  } finally {
    child.kill()
  }
}

// Use elapsed time and ordinary timer callbacks, even when the page's wall clock is simulated.
async function pauseTestClock(page) {
  const now = Date.now()
  await page.clock.install({ time: new Date(now) })
  await page.clock.pauseAt(new Date(now + 1000))
}
async function testProgress(browser, host) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  ctx.setDefaultTimeout(6000)
  try {
    const page = await ctx.newPage()
    const today = Math.floor((Date.now() + 25200000) / 86400000)
    const timeKey = 't' + today
    await pauseTestClock(page)
    await page.addInitScript(() => {
      localStorage.clear()
      window.markCalls = 0
      const instantiate = WebAssembly.instantiate.bind(WebAssembly)
      WebAssembly.instantiate = async (...args) => {
        const result = await instantiate(...args)
        const exports = result.instance.exports
        return { ...result, instance: { exports: { ...exports, mark: (...args) => {
          window.markCalls++
          return exports.mark(...args)
        } } } }
      }
    })
    let reads = 0
    await page.route('**/state', (route) => {
      if (route.request().method() === 'POST') return route.fulfill({ json: { ok: true } })
      const first = ++reads === 1
      return route.fulfill({ json: { resume: 1, e1: first ? 100 : 850, [timeKey]: first ? 120 : 400 } })
    })
    await page.goto(host + '/#day-1')
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    assert.equal(await page.evaluate(() => window.markCalls), 180)
    await page.locator('[data-btn="start"]').click()
    await page.clock.runFor(8100)
    await page.waitForFunction(() => document.querySelector('#time')?.textContent === '28:12')
    const refreshed = page.waitForResponse((r) => r.url() === host + '/state' && r.request().method() === 'GET')
    await page.locator('[data-btn="sync"]').click()
    await refreshed
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    const saved = page.waitForRequest((r) => r.url() === host + '/state' && r.method() === 'POST')
    await page.locator('[data-btn="pause"]').click()
    assert.deepEqual((await saved).postDataJSON(), { resume: 1, e1: 850, [timeKey]: 408 })
    assert.equal(await page.locator('#time').textContent(), '15:50')
    assert.equal(await page.evaluate(() => window.markCalls), 180, 'A clock-only change must not rewrite the Wasm completion calendar')
    await ctx.clock.resume()
    await page.close()

    for (const mode of ['stale-timer', 'local-completion', 'remote-completion']) {
      const page = await ctx.newPage()
      const queued = mode === 'local-completion' ? { d1: today, e1: 0, resume: 0 } : { e1: 120, resume: 1, s0: 1, [timeKey]: 110 }
      const remote = mode === 'remote-completion' ? { d1: today, e1: 0, resume: 0, [timeKey]: 400 } : { e1: 850, resume: 1, [timeKey]: 400 }
      await page.addInitScript((pending) => {
        localStorage.setItem('ting.state', JSON.stringify(pending))
        localStorage.setItem('ting.pending', JSON.stringify(pending))
      }, queued)
      await page.route('**/state', (route) => route.fulfill({
        json: route.request().method() === 'POST' ? { ok: true } : remote,
      }))
      const posted = page.waitForRequest((r) => r.url() === host + '/state' && r.method() === 'POST')
      await page.goto(host + '/#day-1')
      const expected = mode === 'local-completion' ? queued : mode === 'remote-completion' ? { s0: 1 } : { resume: 1, s0: 1 }
      assert.deepEqual((await posted).postDataJSON(), expected)
      if (mode === 'stale-timer') await page.getByRole('button', { name: 'Học tiếp · 15:50' }).waitFor()
      else await page.getByRole('button', { name: 'Bỏ đánh dấu' }).waitFor()
      await page.close()
    }
    console.log('OK: newer synced timers and first completions survive offline replay; local time, explicit completion and daily totals are preserved')

    const bulk = await ctx.newPage()
    const bulkPending = { e1: 0 }
    for (let id = 0; id < 240; id++) {
      bulkPending['s' + id] = 1
      bulkPending['r' + id] = 0
    }
    for (let offset = 0; offset < 25; offset++) bulkPending['t' + (today - offset)] = 60
    bulkPending.d1 = today
    await bulk.addInitScript((pending) => {
      localStorage.clear()
      localStorage.setItem('ting.state', JSON.stringify(pending))
      localStorage.setItem('ting.pending', JSON.stringify(pending))
    }, bulkPending)
    const posted = []
    await bulk.route('**/state', (route) => {
      if (route.request().method() === 'GET') return route.fulfill({ json: { e1: 850 } })
      posted.push(route.request().postDataJSON())
      return route.fulfill({ json: { ok: true } })
    })
    const flushed = bulk.waitForResponse((response) => response.request().method() === 'POST' && posted.length === 2)
    await bulk.goto(host + '/#day-1')
    await flushed
    assert.equal(posted[0].d1, today)
    assert.equal(posted[0].e1, 0)
    assert.equal(Object.keys(posted[0]).length, 500)
    await bulk.close()
    console.log('OK: a long offline backlog sends completion and timer reset together')

    const retry = await ctx.newPage()
    await retry.addInitScript(() => {
      localStorage.clear()
      // Model an older browser without AbortSignal.timeout and shorten the deadline for this test.
      Object.defineProperty(AbortSignal, 'timeout', { value: undefined, configurable: true })
      const original = window.setTimeout.bind(window)
      window.setTimeout = (callback, delay, ...args) => original(callback, delay === 9000 ? 500 : delay, ...args)
    })
    let attempts = 0
    let release
    const stuck = new Promise((resolve) => { release = resolve })
    await retry.route('**/state', async (route) => {
      if (route.request().method() === 'GET') return route.fulfill({ json: {} })
      if (++attempts === 1) {
        await stuck
        return route.abort().catch(() => {})
      }
      return route.fulfill({ json: { ok: true } })
    })
    try {
      await retry.goto(host + '/#day-1')
      await retry.getByText('Đã đồng bộ với tài khoản').waitFor()
      await retry.locator('main [data-btn="save"]').first().click()
      const failed = retry.getByRole('button', { name: 'Đang lưu trên thiết bị · Thử đồng bộ lại' })
      await failed.waitFor()
      assert.deepEqual(await retry.evaluate(() => Object.fromEntries(Object.keys(localStorage)
        .filter((key) => key.startsWith('ting.notebook.'))
        .map((key) => [key.split('.')[2], JSON.parse(localStorage.getItem(key))]))), { s0: 1, r0: 0 })
      release()
      await failed.click()
      await retry.getByText('Đã đồng bộ với tài khoản').waitFor()
      assert.equal(attempts, 2)
      assert.deepEqual(await retry.evaluate(() => JSON.parse(localStorage.getItem('ting.pending'))), {})
      assert.equal(await retry.evaluate(() => Object.keys(localStorage).some((key) => key.startsWith('ting.notebook.'))), false)
      console.log('OK: a stalled save times out and can retry on browsers without AbortSignal.timeout')
    } finally {
      release()
    }

    const blocked = await ctx.newPage()
    await blocked.addInitScript(() => {
      localStorage.clear()
      const save = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (key.startsWith('ting.')) throw new DOMException('Storage not writable', 'QuotaExceededError')
        return save.call(this, key, value)
      }
    })
    let online = false
    let sent = null
    await blocked.route('**/state', (route) => {
      if (!online) return route.fulfill({ status: 503, body: '' })
      if (route.request().method() === 'POST') {
        sent = route.request().postDataJSON()
        return route.fulfill({ json: { ok: true } })
      }
      return route.fulfill({ json: {} })
    })
    await blocked.goto(host + '/#day-1')
    await blocked.getByText('Đang lưu trên thiết bị · Thử đồng bộ lại').waitFor()
    await blocked.locator('main [data-btn="save"]').first().click()
    await blocked.getByText('Chưa lưu trên thiết bị. Đang thử đồng bộ.').waitFor()
    const notSaved = blocked.getByRole('button', { name: 'Chưa lưu được tiến độ · Thử đồng bộ lại' })
    await notSaved.waitFor()
    online = true
    await notSaved.click()
    await blocked.getByText('Đã đồng bộ với tài khoản').waitFor()
    assert.deepEqual(sent, { s0: 1, r0: 0 })
    console.log('OK: blocked local storage is reported honestly and pending progress still syncs when online')
  } finally {
    await ctx.close()
  }
}

async function testCache(browser, host) {
  // No route mocks: Playwright routing would disable the HTTP cache.
  const ctx = await browser.newContext()
  try {
    const page = await ctx.newPage()
    for (const visit of ['cold', 'warm']) {
      await page.goto(host + '/?visit=' + visit)
      await page.locator('[data-btn="start"]').waitFor()
      await page.getByText('Đã đồng bộ với tài khoản').waitFor()
      await page.evaluate(() => document.fonts.ready)
      const loaded = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => {
        const url = new URL(entry.name)
        return { path: url.pathname, version: url.searchParams.get('v'), transferred: entry.transferSize }
      }))
      const assets = loaded.filter((x) => x.version)
      assert.ok(assets.length >= 10, 'The actual browser should use the versioned asset graph')
      assert.equal(new Set(assets.map((x) => x.path)).size, assets.length, 'Preloads and consumers must use the same URL')
      assert.ok(loaded.some((x) => x.path === '/state' && !x.version && x.transferred > 0), 'Progress should still hit the network')
      if (visit === 'warm') assert.equal(assets.filter((x) => x.transferred > 0).length, 0)
      console.log(visit + ': ' + assets.filter((x) => x.transferred > 0).length + '/' + assets.length + ' static resources sent bytes')
    }
  } finally {
    await ctx.close()
  }
}

async function testOlderSafariStorageSync(browser, host) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })
  ctx.setDefaultTimeout(6000)
  try {
    const page = await ctx.newPage()
    await pauseTestClock(page)
    await page.addInitScript(() => { delete Object.hasOwn })
    await page.route('**/state', (route) => route.fulfill({
      json: route.request().method() === 'POST' ? { ok: true } : {},
    }))
    await page.goto(host + '/#day-1')
    const synced = page.getByRole('button', { name: 'Đã đồng bộ với tài khoản' })
    await synced.waitFor()
    const post = page.waitForRequest((r) => r.url() === host + '/state' && r.method() === 'POST')
    await page.getByRole('button', { name: 'Lưu vào sổ tay' }).first().click()
    assert.deepEqual((await post).postDataJSON(), { s0: 1, r0: 0 })
    await synced.waitFor()
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('ting.pending'))), {})
    await page.locator('[data-btn="start"]').click()
    await page.clock.runFor(8100)
    await page.waitForFunction(() => document.querySelector('#time')?.textContent === '29:52')
    const checkpoint = page.waitForRequest((r) => r.url() === host + '/state' && r.method() === 'POST')
    await page.locator('[data-btn="pause"]').click()
    const timerWrite = await checkpoint
    assert.equal(timerWrite.postDataJSON().e1, 8)
    assert.equal(timerWrite.headers()['x-ting-timer-bases'], '{"e1":0}')
    await synced.waitFor()
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('ting.pending'))), {})
    console.log('OK: a browser without Object.hasOwn can still sync bookmarks and timer checkpoints')
  } finally {
    await ctx.close()
  }
}

async function testCompletionRace(browser, host) {
  // No route mocks: another writer and the browser use the same local SQLite account.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })
  ctx.setDefaultTimeout(6000)
  try {
    const page = await ctx.newPage()
    const today = Math.floor((Date.now() + 25200000) / 86400000)
    await pauseTestClock(page)
    await page.goto(host + '/#day-1')
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    await page.locator('[data-btn="start"]').click()
    const otherDevice = await fetch(host + '/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Ting': '1' },
      body: JSON.stringify({ d1: today, e1: 0, resume: 0 }),
    })
    assert.ok(otherDevice.ok)
    await page.clock.runFor(8100)
    await page.waitForFunction(() => document.querySelector('#time')?.textContent === '29:52')
    const saved = page.waitForResponse((r) => r.url() === host + '/state' && r.request().method() === 'POST')
    const refresh = page.waitForResponse((r) => r.url() === host + '/state' && r.request().method() === 'GET')
    await page.locator('[data-btn="pause"]').click()
    const response = await saved
    assert.equal(response.request().headers()['x-ting-timer-bases'], '{"e1":0}')
    assert.deepEqual(await response.json(), { ok: true, refresh: true })
    assert.deepEqual(await (await refresh).json(), { d1: today, e1: 0, resume: 0, ['t' + today]: 8 })
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    await page.getByRole('button', { name: 'Lưu và thoát' }).click()
    await page.getByRole('button', { name: 'Ôn lại' }).waitFor()
    console.log('OK: a checkpoint from an older active tab does not reopen a lesson completed elsewhere')
  } finally {
    await ctx.close()
  }
}

async function testHero(browser, host) {
  for (const density of [2, 3]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: density, isMobile: true })
    try {
      const page = await ctx.newPage()
      const asset = density === 2 ? '/taipei-small.webp' : '/taipei.webp'
      const response = page.waitForResponse((r) => new URL(r.url()).pathname === asset)
      await page.goto(host)
      await page.locator('.hero').waitFor()
      const loaded = await response
      assert.equal(loaded.status(), 200)
      await loaded.finished()
      const images = await page.evaluate(() => performance.getEntriesByType('resource')
        .map((entry) => new URL(entry.name).pathname).filter((path) => path.startsWith('/taipei')))
      assert.deepEqual(images, [asset], 'Only the appropriate density image should be downloaded')
    } finally {
      await ctx.close()
    }
  }
  console.log('OK: 2× phones use the smaller hero, while 3× phones retain the original')
}

async function testPhraseSearch(browser, host) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })
  ctx.setDefaultTimeout(6000)
  try {
    const page = await ctx.newPage()
    await page.goto(host + '/#lookup')
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    const query = page.getByRole('searchbox', { name: 'Tra câu' })
    const results = page.locator('#lookupRows .savedRow')
    for (const [input, line] of [
      ['火車站', 'Cho hỏi đi đến ga tàu hỏa thế nào?'],
      ['請問，怎麼去火車站', 'Cho hỏi đi đến ga tàu hỏa thế nào?'],
      ['地鐵站', 'Ga tàu điện ngầm ở đâu?'],
      ['di4 tie3 zhan4', 'Ga tàu điện ngầm ở đâu?'],
      ['三號線', 'Đi tuyến số ba.'],
      ['3号线', 'Đi tuyến số ba.'],
      ['２號站臺', 'Sân ga số hai.'],
      ['12点以前', 'Trước mười hai giờ trưa.'],
      ['120块', 'Một trăm hai mươi tệ.'],
      ['280块', 'Tổng cộng 280 tệ.'],
      ['280', 'Tổng cộng 280 tệ.'],
      ['廣州', 'Hai vé đi Quảng Châu.'],
      ['無糖', 'Không đường, cảm ơn.'],
      ['餐廳', 'Trong nhà hàng.'],
      ['ni3 hao3', 'Xin chào, mời quý khách vào!'],
      ['lv3 you2', 'Bạn đến du lịch à?'],
      ['ga tau hoa', 'Cho hỏi đi đến ga tàu hỏa thế nào?'],
    ]) {
      await query.fill(input)
      await page.getByText(line, { exact: true }).first().waitFor()
      assert.ok((await results.count()) < 12, 'Search must actually filter for ' + input)
    }
    for (const invalid of ['?!🚉', '3号站台', '2点以前', '20号站台']) {
      await query.fill(invalid)
      assert.equal(await results.count(), 0, 'Numbered signs must not match a different number: ' + invalid)
    }
    for (const [input, hint] of [
      ['臺北車站', 'ga chính Đài Bắc'], ['請問，怎麼去台北車站', 'ga chính Đài Bắc'],
      ['捷運站', 'dìtiězhàn'], ['月臺', 'zhàntái'], ['內用', 'zài zhèlǐ chī'], ['外帶', 'dǎbāo'],
    ]) {
      await query.fill(input)
      assert.equal(await results.count(), 0, 'Recognition notes must not play a different phrase')
      assert.ok((await page.locator('#lookupCount').innerText()).includes(hint))
    }
    await query.fill('火车站')
    const row = results.filter({ hasText: 'Cho hỏi đi đến ga tàu hỏa thế nào?' }).first()
    await row.getByRole('button', { name: 'Lưu vào sổ tay' }).click()
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    await query.fill('3号线')
    const numbered = results.filter({ hasText: 'Đi tuyến số ba.' }).first()
    await numbered.getByRole('button', { name: 'Lưu vào sổ tay' }).click()
    await page.getByText('Đã đồng bộ với tài khoản').waitFor()
    await page.evaluate(() => { location.hash = '#book' })
    const book = page.getByRole('searchbox', { name: 'Tìm trong sổ tay' })
    await book.fill('３號線')
    const numberedBookmark = page.locator('#savedList .savedRow').filter({ hasText: 'Đi tuyến số ba.' })
    await numberedBookmark.getByRole('button', { name: 'Bỏ lưu' }).click()
    await book.fill('火車站')
    await page.getByText('Cho hỏi đi đến ga tàu hỏa thế nào?', { exact: true }).waitFor()
    const savedRow = page.locator('#savedList .savedRow').first()
    await savedRow.locator('.listen').click()
    await savedRow.locator('.listen.playing').waitFor()
    await savedRow.getByRole('button', { name: 'Bỏ lưu' }).click()
    assert.equal(await savedRow.locator('.listen.playing').count(), 1, 'Removing a bookmark should not cut off its active clip')
    await page.getByRole('heading', { name: 'Lưu câu bạn muốn ôn' }).waitFor()
    console.log('OK: lookup and notebook match Chinese sign text, numbered Pinyin, and Vietnamese')
    console.log('OK: removing a notebook result waits for its audio to finish')
  } finally {
    await ctx.close()
  }
}

async function testNotebookPlayback(browser, host) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  ctx.setDefaultTimeout(6000)
  let release
  const stalled = new Promise((resolve) => { release = resolve })
  try {
    const page = await ctx.newPage()
    const state = { s0: 1, s1: 1, s82: 1 }
    await page.route('**/state', (route) => {
      if (route.request().method() === 'GET') return route.fulfill({ json: state })
      Object.assign(state, route.request().postDataJSON())
      return route.fulfill({ json: { ok: true } })
    })
    await page.route('**/voice/revised/82-*.mp3', async (route) => {
      await stalled
      await route.continue().catch(() => {})
    })
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        window.clip = this
        return play.call(this)
      }
    })
    await page.goto(host + '/#book')
    const search = page.getByRole('searchbox', { name: 'Tìm trong sổ tay' })
    await search.fill('h')
    const rows = page.locator('#savedList .savedRow')
    const save = (id) => rows.locator(`[data-btn="save"][data-i="${id}"]`)
    const audio = rows.locator('[data-btn="audio"][data-i="82"]')
    const pending = page.waitForRequest('**/voice/revised/82-*.mp3')
    await audio.tap()
    await pending
    await search.focus()
    await save(0).evaluate((button) => button.click())
    assert.equal(await save(0).count(), 0, 'A stalled clip must not delay another row’s removal')
    assert.equal(await search.evaluate((input) => document.activeElement === input), true)
    assert.equal(await page.locator('.reviewhead h2').textContent(), 'Có 2 câu đến lúc ôn')
    assert.match(await page.locator('[data-btn="filter"]').textContent(), /Tất cả \(2\)/)
    release()
    await page.waitForFunction(() => window.clip.currentTime > 0.05 && !window.clip.paused)
    await save(1).tap()
    assert.equal(await rows.count(), 1)
    assert.equal(await search.inputValue(), 'h')
    assert.equal(await page.locator('.reviewhead h2').textContent(), 'Có 1 câu đến lúc ôn')
    assert.match(await page.locator('[data-btn="filter"]').textContent(), /Tất cả \(1\)/)
    assert.equal(await audio.evaluate((button) => button.classList.contains('playing') && !window.clip.paused), true)
    console.log('OK: removing other notebook rows updates counts without interrupting loading or playing audio')
  } finally {
    release()
    await ctx.close()
  }
}

async function testSharedNotebook(browser, host) {
  const synced = (page) => page.getByText('Đã đồng bộ với tài khoản')
  const retry = (page) => page.getByText(/Thử đồng bộ lại/)
  const filter = async (page, text) => {
    await page.getByRole('searchbox', { name: 'Tra câu' }).fill(text)
    return page.locator('#lookupRows .savedRow').first()
  }
  const toggle = async (page, text, kept) => {
    const row = await filter(page, text)
    await row.getByRole('button', { name: kept ? 'Lưu vào sổ tay' : 'Bỏ lưu' }).click()
    await row.getByRole('button', { name: kept ? 'Bỏ lưu' : 'Lưu vào sổ tay' }).waitFor()
  }
  for (const kind of ['distinct', 'opposite', 'older request in flight', 'serialize opposite posts', 'older request times out']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    ctx.setDefaultTimeout(5500)
    let letOlderPost
    const holdOlderPost = new Promise((resolve) => { letOlderPost = resolve })
    let enterOlderPost
    const olderPostEntered = new Promise((resolve) => { enterOlderPost = resolve })
    try {
      let offline = false
      const hold = kind === 'older request in flight' || kind === 'serialize opposite posts' || kind === 'older request times out'
      let remote = {}
      const requests = []
      await ctx.route('**/state', async (route) => {
        if (offline) return route.fulfill({ status: 503 })
        if (route.request().method() === 'GET') return route.fulfill({ json: remote })
        const value = route.request().postDataJSON()
        requests.push(value)
        if (hold && requests.length === 1) {
          enterOlderPost()
          await holdOlderPost
          if (kind === 'older request times out') return route.abort().catch(() => {})
        }
        Object.assign(remote, value)
        return route.fulfill({ json: { ok: true } })
      })
      const first = await ctx.newPage(), second = await ctx.newPage()
      if (kind === 'older request times out') await first.addInitScript(() => {
        const timeout = window.setTimeout.bind(window)
        window.setTimeout = (callback, duration, ...args) => timeout(callback, duration === 9000 ? 1000 : duration, ...args)
      })
      for (const page of [first, second]) {
        await page.goto(host + '/#lookup')
        await synced(page).waitFor()
      }
      if (kind === 'serialize opposite posts' && !await first.evaluate(() => !!navigator.locks?.request)) continue
      offline = !hold
      await first.bringToFront()
      await toggle(first, '地铁站', true)
      if (hold) await olderPostEntered
      else await retry(first).waitFor()
      await second.bringToFront()
      if (kind !== 'distinct') await second.reload()
      await toggle(second, kind === 'distinct' ? '二号站台' : '地铁站', kind === 'distinct')
      let timeKey
      if (kind === 'distinct') {
        // A stale tab writes the normal progress snapshot as well as its
        // own bookmark before it alone reconnects.
        await pauseTestClock(second)
        await second.goto(host + '/#day-1')
        await retry(second).waitFor()
        await second.locator('[data-btn="start"]').click()
        await second.clock.runFor(2300)
        await second.locator('[data-btn="pause"]').click()
        await retry(second).waitFor()
        timeKey = await second.evaluate(() => 't' + Math.floor((Date.now() + 25200000) / 86400000))
      }
      if (kind === 'older request times out') {
        await synced(second).waitFor()
        letOlderPost()
      } else if (kind === 'serialize opposite posts') {
        // Keep both tabs online: the actual second network write must not
        // overtake the held first write and leave the remote bookmark stale.
        await second.waitForTimeout(150)
        assert.equal(requests.length, 1)
        letOlderPost()
        await synced(second).waitFor()
      } else if (hold) {
        await second.close()
        letOlderPost()
        await synced(first).waitFor()
      } else {
        await retry(second).waitFor()
        await first.close()
        offline = false
        await second.evaluate(() => window.dispatchEvent(new Event('online')))
        await synced(second).waitFor()
      }
      assert.deepEqual(remote, kind === 'distinct'
        ? { s80: 1, r80: 0, s111: 1, r111: 0, e1: 2, resume: 1, [timeKey]: 2 }
        : { s80: 0, r80: 0 }, kind)
      const survivor = kind === 'older request in flight' ? first : second
      await survivor.locator('nav a[href="#book"]').click()
      if (kind === 'distinct') {
        await survivor.getByText('Ga tàu điện ngầm ở đâu?', { exact: true }).waitFor()
        await survivor.getByText('Sân ga số hai.', { exact: true }).waitFor()
      } else await survivor.getByRole('heading', { name: 'Lưu câu bạn muốn ôn' }).waitFor()
      assert.equal(await survivor.evaluate(() => Object.keys(localStorage)
        .some((key) => key.startsWith('ting.notebook.'))), false)
    } finally {
      letOlderPost()
      await ctx.close()
    }
  }
  console.log('OK: same-browser offline bookmarks, newer removals and held acknowledgements preserve intent')
}

async function testGuestStorage(browser, host) {
  for (const mode of ['sync', 'local']) {
    const ctx = await browser.newContext()
    ctx.setDefaultTimeout(5000)
    try {
      let stateRequests = 0
      await ctx.route(host + '/**', async (route) => {
        const url = new URL(route.request().url())
        if (url.pathname === '/state') {
          stateRequests++
          return route.fulfill({ status: 403 })
        }
        if (url.pathname !== '/') return route.continue()
        const response = await route.fetch()
        return route.fulfill({ response, body: (await response.text()).replace('<html lang="vi">', `<html lang="vi" data-cloudflare="${mode}">`) })
      })
      const page = await ctx.newPage()
      await pauseTestClock(page)
      await page.addInitScript(() => {
        localStorage.setItem('ting.state', '{"s10":1}')
        localStorage.setItem('ting.pending', '{"s10":1}')
        window.diskWritable = false
        const save = Storage.prototype.setItem
        Storage.prototype.setItem = function (key, value) {
          if (!window.diskWritable && key.startsWith('ting.')) throw new DOMException('Storage not writable', 'QuotaExceededError')
          return save.call(this, key, value)
        }
      })
      await page.goto(host + '/#day-1')
      await page.locator('main [data-btn="save"][data-i="0"]').click()
      const warning = page.getByRole('button', { name: /Chưa lưu được tiến độ/ })
      await warning.waitFor()
      await warning.click()
      assert.equal(stateRequests, 0, 'Do not navigate away with progress still only in memory')
      await page.evaluate(() => { window.diskWritable = true })
      await page.locator('main [data-btn="save"][data-i="1"]').click()
      const pending = await page.evaluate(() => JSON.parse(localStorage.getItem('ting.pending')))
      assert.deepEqual(pending, { s10: 1, s0: 1, r0: 0, s1: 1, r1: 0 })
      if (mode === 'local') {
        await page.locator('[data-btn="start"]').click()
        await page.clock.runFor(3000)
        await page.waitForFunction(() => document.querySelector('#time')?.textContent === '29:57')
        await page.getByRole('button', { name: 'Đang lưu trên thiết bị' }).click()
        await page.clock.runFor(5100)
        await page.waitForFunction(() => document.querySelector('#time')?.textContent === '29:52')
      }
      assert.equal(stateRequests, 0)
    } finally {
      await ctx.close()
    }
  }
  console.log('OK: both guest modes preserve unsaved edits, recover when storage resumes, and avoid account traffic')
}

withDevServer(async (host) => {
  const useWebKit = process.env.TING_BROWSER === 'webkit'
  const browser = await (useWebKit ? webkit : chromium).launch(useWebKit ? {} : {
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
    args: ['--no-sandbox'],
  })
  try {
    await testProgress(browser, host)
    await testOlderSafariStorageSync(browser, host)
    await testCompletionRace(browser, host)
    await testHero(browser, host)
    await testPhraseSearch(browser, host)
    await testNotebookPlayback(browser, host)
    await testSharedNotebook(browser, host)
    await testGuestStorage(browser, host)
    // WebKit's resource timing implementation reports cached transfer sizes differently.
    if (!useWebKit) await testCache(browser, host)
  } finally {
    await browser.close()
  }
}).catch((err) => { console.error(err); process.exitCode = 1 })
