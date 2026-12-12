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
      await run({ page, time, control, advance, assertCheckpoint, posts })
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
