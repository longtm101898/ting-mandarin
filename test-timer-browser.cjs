const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { createServer } = require('node:net')
const { chromium, webkit } = require('playwright')

const startTime = Date.parse('2026-12-12T16:58:00Z')
const dayKey = 't' + Math.floor((startTime + 25200000) / 86400000)
const jump = 40 * 60 * 1000

async function testTimer(browser, host) {
  async function withLesson(run, initial = {}) {
    const ctx = await browser.newContext()
    try {
      const page = await ctx.newPage()
      page.setDefaultTimeout(5000)
      await page.clock.install({ time: new Date(startTime) })
      await page.clock.pauseAt(new Date(startTime + 1000))
      const posts = []
      const remote = { ...initial }
      await page.route('**/state', (route) => {
        if (route.request().method() === 'GET') return route.fulfill({ json: remote })
        const changes = route.request().postDataJSON()
        posts.push(changes)
        Object.assign(remote, changes)
        return route.fulfill({ json: { ok: true } })
      })
      await page.goto(host + '/#day-1')
      const synced = page.getByText('Đã đồng bộ với tài khoản')
      await synced.waitFor()
      await page.evaluate(() => {
        const systemNow = Date.now.bind(Date)
        window.wallOffset = 0
        Date.now = () => systemNow() + window.wallOffset
      })
      await page.locator('[data-btn="start"]').click()
      const time = () => page.locator('#time').innerText()
      const control = (name) => page.getByRole('button', { name, exact: true })
      const advance = (ms) => page.clock.runFor(ms)
      const assertCheckpoint = async (seconds, total = seconds) => {
        await synced.waitFor()
        assert.equal(remote.e1, seconds)
        assert.equal(remote[dayKey] ?? 0, total)
        assert.equal(remote.d1, undefined, 'No timer path automatically marks the day done')
        assert.ok(Object.keys(remote).filter((k) => /^t\d+$/.test(k)).every((k) => k === dayKey), 'A jumped wall date cannot move credited study')
      }
      const syncElapsed = async (seconds) => {
        remote.e1 = seconds
        const read = page.waitForResponse((r) => r.url() === host + '/state' && r.request().method() === 'GET')
        await page.evaluate(() => window.dispatchEvent(new Event('online')))
        await read
        await synced.waitFor()
      }
      await run({ page, time, control, advance, assertCheckpoint, posts, syncElapsed })
    } finally {
      await ctx.close()
    }
  }

  for (const offset of [jump, -jump]) {
    await withLesson(async ({ page, time, control, advance, assertCheckpoint, posts }) => {
      await advance(2400)
      assert.equal(await time(), '29:58')
      assert.equal(posts.length, 0, 'Two seconds remain below the periodic checkpoint threshold')
      await page.evaluate((delta) => { window.wallOffset = delta }, offset)
      await advance(400)
      await control('Tiếp tục').waitFor()
      assert.equal(await time(), '29:58')
      await assertCheckpoint(2)
      await page.evaluate(() => { window.wallOffset = 0 })
      await control('Tiếp tục').click()
      await advance(2250)
      assert.equal(await time(), '29:56')
      await control('Tạm dừng').click()
      await assertCheckpoint(4)
      await page.reload()
      await page.getByRole('button', { name: 'Học tiếp · 29:56', exact: true }).waitFor()
    })
  }

  await withLesson(async ({ page, time, control, advance, assertCheckpoint }) => {
    await advance(2400)
    assert.equal(await time(), '29:58')
    // Playwright fastForward advances both clocks while firing each timer at most once,
    // like suspension on a platform where performance.now advances through sleep.
    await page.clock.fastForward(jump)
    await control('Tiếp tục').waitFor()
    assert.equal(await time(), '29:58')
    await assertCheckpoint(2)
  })

  for (const signal of ['manual', 'visibilitychange', 'freeze', 'pagehide']) {
    await withLesson(async ({ page, time, control, advance, assertCheckpoint }) => {
      await advance(2400)
      assert.equal(await time(), '29:58')
      // Deliver the stop before the next periodic sample catches the jump.
      await page.evaluate(({ signal, jump }) => {
        window.wallOffset = jump
        if (signal === 'manual') return
        if (signal === 'pagehide') return window.dispatchEvent(new Event(signal))
        if (signal === 'visibilitychange') Object.defineProperty(document, 'hidden', { configurable: true, value: true })
        document.dispatchEvent(new Event(signal))
      }, { signal, jump })
      if (signal === 'manual') await control('Tạm dừng').click()
      await control('Tiếp tục').waitFor()
      assert.equal(await time(), '29:58')
      await assertCheckpoint(2)
    })
  }

  await withLesson(async ({ page, time, control, assertCheckpoint }) => {
    await page.evaluate((delta) => { window.wallOffset = delta }, jump)
    await control('Tạm dừng').click() // No trusted heartbeat since start.
    assert.equal(await time(), '30:00')
    await assertCheckpoint(0)
  })

  await withLesson(async ({ page, time, control, advance, assertCheckpoint }) => {
    // Delayed but plausible heartbeat, with stable clocks. The timer stays running.
    await page.clock.fastForward(2800)
    assert.equal(await time(), '29:58')
    await control('Tạm dừng').waitFor()
    await advance(2400)
    assert.equal(await time(), '29:55')
    await control('Tạm dừng').click()
    await assertCheckpoint(5)
  })

  await withLesson(async ({ page, time, advance, assertCheckpoint }) => {
    assert.equal(await time(), '00:01')
    await advance(1300)
    await page.getByRole('heading', { name: 'Đã đủ 30 phút' }).waitFor()
    assert.equal(await time(), '00:00')
    await assertCheckpoint(1800, 1)
  }, { e1: 1799, resume: 1 })

  console.log('OK: wall jumps, suspension/lifecycle races, resume/reload, jitter and earned completion preserve study time')

  async function assertMeter(page, seconds) {
    const width = await page.locator('.timerline div').evaluate((el) => parseFloat(el.style.width))
    assert.ok(Math.abs(width - seconds / 18) < 0.002, 'Progress meter must show the captured elapsed time')
  }
  const freeze = (page) => page.evaluate(() => document.dispatchEvent(new Event('freeze')))

  await withLesson(async ({ page, time, control, advance, assertCheckpoint, syncElapsed }) => {
    await advance(2400)
    assert.equal(await time(), '18:58')
    await control('Tạm dừng').focus()
    await syncElapsed(690)
    await freeze(page)
    assert.equal(await time(), '18:30')
    await assertMeter(page, 690)
    assert.equal(await control('Tiếp tục').evaluate((el) => el === document.activeElement), true)
    await assertCheckpoint(690, 2)
  }, { e1: 660, resume: 1 })

  async function whileAudioLoads(page, check) {
    let release
    const loading = new Promise((done) => { release = done })
    await page.route('**/voice/**', async (route) => {
      await loading
      await route.continue().catch(() => {})
    })
    try {
      const audio = page.getByRole('button', { name: 'Nghe câu', exact: true })
      await audio.focus()
      const originalAudio = await audio.elementHandle()
      const request = page.waitForRequest('**/voice/**')
      await audio.press('Space')
      await request
      await check()
      assert.equal(await originalAudio.evaluate((el) => el.isConnected && document.activeElement === el &&
        el.classList.contains('playing')), true, 'The timer must not replace or stop the current audio')
    } finally {
      release()
    }
  }

  for (const viaSync of [true, false]) {
    await withLesson(async ({ page, time, advance, assertCheckpoint, syncElapsed }) => {
      await whileAudioLoads(page, async () => {
        if (viaSync) {
          await syncElapsed(1800)
          await freeze(page)
        } else {
          await advance(1200)
        }
        assert.equal(await time(), '00:00')
        await assertMeter(page, 1800)
        assert.equal(await page.locator('[data-btn="pause"]').count(), 0)
        await assertCheckpoint(1800, viaSync ? 0 : 1)
      })
    }, { e1: viaSync ? 1790 : 1799, resume: 1 })
  }

  await withLesson(async ({ page, time, control, syncElapsed }) => {
    await control('Tạm dừng').focus()
    await syncElapsed(1800)
    await freeze(page)
    assert.equal(await time(), '00:00')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'time', 'Keep focus when the focused timer control is removed')
  }, { e1: 1790, resume: 1 })
  console.log('OK: synced pause and finished timer repaint without replacing active audio or losing keyboard focus')
}

async function main() {
  const listener = createServer()
  await new Promise((resolve) => listener.listen(0, '127.0.0.1', resolve))
  const port = listener.address().port
  await new Promise((resolve) => listener.close(resolve))
  const host = 'http://127.0.0.1:' + port
  const child = spawn(process.execPath, ['dev.mjs', '--port', String(port)], { stdio: 'inherit' })
  let browser
  try {
    for (let i = 0; !(await fetch(host).then((r) => r.ok, () => false)); i++) {
      if (i > 50) throw Error('Development server did not start')
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    const useWebKit = process.env.TING_BROWSER === 'webkit'
    browser = await (useWebKit ? webkit : chromium).launch(useWebKit ? {} : {
      executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ['--no-sandbox'],
    })
    await testTimer(browser, host)
  } finally {
    await browser?.close()
    child.kill()
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1 })
