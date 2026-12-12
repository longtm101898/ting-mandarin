import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import worker from './dist/server/index.js'
const db = new DatabaseSync(':memory:')
db.exec(fs.readFileSync('drizzle/0000_learning.sql', 'utf8'))
const batches = []
const DB = {
  prepare(sql) {
    const stmt = db.prepare(sql)
    return {
      bind(...params) {
        return { key: params[1], exec: () => stmt.run(...params), all: () => ({ results: stmt.all(...params) }) }
      },
    }
  },
  batch(rows) {
    batches.push(rows.map(({ key }) => key))
    return rows.map((query) => ({ meta: query.exec() }))
  },
}
const request = (id, v, bases) =>
  worker.fetch(
    new Request('https://example.test/state', {
      headers: { 'content-type': 'application/json', 'x-ting': '1', 'oai-authenticated-user-id': id, ...(bases && { 'x-ting-timer-bases': JSON.stringify(bases) }) },
      method: v ? 'POST' : 'GET',
      body: v ? JSON.stringify(v) : undefined,
    }),
    { DB },
  )
assert.equal((await request('')).status, 401)
assert.equal((await request('a', { d181: 22 })).status, 400)
assert.equal((await request('a', { d180: 20800, s0: 1, e25: 128 })).status, 200)
await request('a', { s0: 0, e25: 156 })
assert.deepEqual(await (await request('a')).json(), { s0: 0, d180: 20800, e25: 156 })
assert.deepEqual(await (await request('b')).json(), {})
assert.equal((await request('chapter', { x0: 1 })).status, 400)
assert.equal((await request('chapter', { x31: 1 })).status, 400)
assert.equal((await request('chapter', { x1: 9 })).status, 400)
assert.equal((await request('chapter', { x01: 3 })).status, 400)
assert.equal((await request('chapter', { x1: 0, x30: 8, q6: 4 })).status, 200)
assert.equal((await request('chapter', { x1: 5 })).status, 200)
assert.deepEqual(await (await request('chapter', { x1: 2 })).json(), { ok: true, refresh: true })
assert.deepEqual(await (await request('chapter')).json(), { x1: 5, x30: 8, q6: 4 })
assert.deepEqual(await (await request('chapter', { x2: 0 })).json(), { ok: true })
assert.equal((await (await request('chapter')).json()).x2, 0)
assert.deepEqual(await (await request('b')).json(), {})
console.log('OK: chapter best score validates, stores zero, stays separate from quizzes and cannot be reduced by a stale write')

await request('timer-test', { e1: 850, t20800: 500 })
await request('timer-test', { e1: 120, t20800: 10 })
await request('timer-test', { e1: 0 })
assert.deepEqual(await (await request('timer-test')).json(), { e1: 850, t20800: 500 })
await request('timer-test', { e1: 0, d1: 20800, resume: 0 })
assert.deepEqual(await (await request('timer-test')).json(), { e1: 0, d1: 20800, resume: 0, t20800: 500 })
await request('timer-test', { e1: 40, resume: 1 })
assert.equal((await (await request('timer-test')).json()).e1, 40, 'A new review after completion can start its own timer')
await request('timer-test', { e1: 850 })
await request('timer-test', { d1: 20800, e1: 55, resume: 1 })
assert.equal((await (await request('timer-test')).json()).e1, 55, 'An offline completion and a new review can arrive together')
await request('timer-test', { resume: 2 })
const staleTimer = await request('timer-test', { e1: 900, resume: 1, t20800: 510 }, { e1: 0 })
assert.deepEqual(await staleTimer.json(), { ok: true, refresh: true })
assert.deepEqual(await (await request('timer-test')).json(), { e1: 55, d1: 20800, resume: 2, t20800: 510 })
assert.equal((await request('timer-test', { e1: 70 }, { e2: 20800 })).status, 400)
assert.deepEqual(await (await request('timer-test', { e1: 70, resume: 1 }, { e1: 20800 })).json(), { ok: true })
assert.equal((await (await request('timer-test')).json()).e1, 70)
await request('bulk', { e1: 850 })
const beforeBulk = batches.length
const bulk = { e1: 0, ...Object.fromEntries(Array.from({ length: 80 }, (_, index) => ['s' + index, 1])), d1: 20800 }
assert.equal((await request('bulk', bulk)).status, 200)
assert.ok(batches.slice(beforeBulk).some((batch) => batch.includes('e1') && batch.includes('d1')))
assert.equal((await (await request('bulk')).json()).e1, 0)
const get = (f, options) => worker.fetch(new Request('https://example.test/' + f, options), {})
for (const path of ['', 'app.js', 'course.json', 'course.wasm', 'taipei.webp', 'voice/0.mp3']) {
  const response = await get(path)
  const etag = response.headers.get('etag')
  assert.ok(etag)
  const size = (await response.arrayBuffer()).byteLength
  const metadata = await get(path, { method: 'HEAD' })
  assert.equal(metadata.body, null)
  assert.equal(metadata.headers.get('content-length'), String(size))
  const cached = await get(path, { headers: { 'If-None-Match': '"old", W/' + etag } })
  assert.equal(cached.status, 304)
  assert.equal(cached.body, null)
  assert.equal(cached.headers.get('etag'), etag)
  assert.equal((await get(path, { headers: { 'If-None-Match': '"old"' } })).status, 200)
}
assert.equal((await request('a')).headers.get('cache-control'), 'no-store')
console.log('OK: static asset revalidation, HEAD and private progress')
const html = await (await get('')).text()
const version = /\/app\.js\?v=([A-Za-z0-9_-]{43})"/.exec(html)?.[1]
assert.ok(version)
assert.ok(!html.includes('__TING_RELEASE__'))
for (const path of ['app.js', 'player.js', 'scene-art.js', 'style.css', 'logo.svg', 'taipei.webp', 'taipei-small.webp', 'course.json', 'course.wasm', 'situations.json', 'manrope-latin-wght-normal.woff2']) {
  const canonical = await get(path + '?v=' + version)
  assert.equal(canonical.headers.get('cache-control'), 'private, max-age=31536000, immutable')
  assert.equal(canonical.headers.get('etag'), (await get(path)).headers.get('etag'))
  assert.equal((await get(path + '?v=stale')).headers.get('cache-control'), 'private, no-cache')
  assert.equal((await get(path)).headers.get('cache-control'), 'private, no-cache')
}
const heroBytes = +(await get('taipei.webp?v=' + version)).headers.get('content-length')
const smallHeroBytes = +(await get('taipei-small.webp?v=' + version)).headers.get('content-length')
assert.ok(smallHeroBytes > 0 && smallHeroBytes <= heroBytes * 0.5)
assert.equal((await get('?v=' + version)).headers.get('cache-control'), 'private, no-cache')
assert.equal((await get('voice/0.mp3?v=' + version)).headers.get('cache-control'), 'private, max-age=604800')
const client = await (await get('app.js?v=' + version)).text()
for (const dependency of ['player.js', 'scene-art.js', 'course.json', 'course.wasm', 'situations.json']) {
  assert.ok(client.includes(dependency + '?v=' + version) && html.includes(dependency + '?v=' + version), dependency)
}
for (const lazy of ['tea-practice.js', 'market-art.js', 'about.js', 'chapter-exam.js']) {
  assert.ok(!html.includes(lazy))
  assert.ok(client.includes("import('./" + lazy + "?v=" + version + "')"))
  assert.equal((await get(lazy + '?v=' + version)).headers.get('cache-control'), 'private, max-age=31536000, immutable')
}
assert.ok(client.includes("fetch('/state',"))
console.log('OK: release-matched static URLs are immutable; HTML, state, audio and older URLs keep their existing policies')
const data = await (await get('course.json')).json()
const {
  instance: { exports: core },
} = await WebAssembly.instantiate(await (await get('course.wasm')).arrayBuffer())
for (let day = 1; day <= 180; day++) {
  assert.equal(core.next(), day)
  for (let i = 0; i < 4; i++) assert.ok(data[core.topic(day)].pairs[core.pair(day, i) % 4])
  core.mark(day, 20000 + day)
}
assert.equal(core.streak(20180), 180)
assert.equal(core.count(0, 180), 180)
assert.equal(core.next(), 0)
console.log('OK: 180 days, storage, input checks, separate profiles, WASM')
assert.equal(core.longest(), 180)
assert.equal(core.review(20600, 0, 1), 206011)
assert.equal(core.due(20600, 206011), 0)
assert.equal(core.due(20601, 206011), 1)
assert.equal(core.review(20601, 206011, 1), 206042)
assert.equal(core.review(20601, 206011, 0), 206010)
assert.equal((await request('a', { resume: 181 })).status, 400)
assert.equal((await request('a', { r240: 1 })).status, 400)
assert.equal((await request('a', { t20500: 86401 })).status, 400)
assert.equal((await request('a', { t20500: 700, resume: 28, r239: 205011 })).status, 200)
assert.equal((await request('a', { t20500: 120 })).status, 200)
assert.deepEqual(await (await request('a')).json(), {
  s0: 0,
  d180: 20800,
  e25: 156,
  t20500: 700,
  resume: 28,
  r239: 205011,
})
assert.equal(new Set(data.flatMap((t) => t.goals)).size, 120)
console.log('OK: goals, review, calendar and session data')
assert.equal((await request('a', { q1: 3 })).status, 400)
assert.equal((await request('a', { q180: 9 })).status, 400)
assert.equal((await request('a', { q180: 8, q1: 0 })).status, 200)
assert.equal((await (await request('a')).json()).q1, 0)
for (let day = 1; day <= 180; day++) {
  const num = core.mode(day) < 4 ? 1 : 4
  const ids = Array.from({ length: num }, (_, i) => core.pair(day, i))
  assert.equal(new Set(ids).size, num)
  for (const id of ids) assert.equal(Math.floor(id / 4), core.topic(day))
}
console.log('OK: listening scores and daily lesson assignment')

const travel = await (await get('situations.json')).json()
const phrases = [...data.flatMap((t) => t.pairs.flat()), null, null, null, null, ...travel.extra]
assert.equal(travel.scenes.length, 12)
assert.equal(phrases.length, 270)
assert.doesNotMatch(JSON.stringify([data, travel]), /内用|外带|捷运|台北|台中|月台|淡水|Đài Bắc|Đài Trung|Đạm Thủy|Nhiêu Hà/)
assert.deepEqual(travel.scenes[1].turns[1], [12, 13, 249])
assert.deepEqual(travel.scenes[5].turns.slice(-2), [[109, 110], [111, 71]])
const updates = JSON.parse(fs.readFileSync('clips/mainland.json', 'utf8')).clips
assert.deepEqual(Object.keys(updates).map(Number), [12, 13, 80, 82, 83, 105, 106, 110, 111, 209, 249, 255, 256, 269])
const player = await (await get('player.js?v=' + version)).text()
for (const [id, { text, sha256 }] of Object.entries(updates)) {
  assert.equal(phrases[id][0], text)
  const hash = sha256.slice(0, 16)
  assert.ok(player.includes(JSON.stringify(id) + ':"' + hash + '"'))
  const clip = await get('voice/revised/' + id + '-' + hash + '.mp3')
  assert.equal(clip.status, 200)
  assert.equal(clip.headers.get('cache-control'), 'private, max-age=31536000, immutable')
  assert.equal(createHash('sha256').update(Buffer.from(await clip.arrayBuffer())).digest('hex'), sha256)
  const legacy = await get('voice/' + id + '.mp3')
  const legacyBytes = Buffer.from(await legacy.arrayBuffer())
  assert.deepEqual(legacyBytes, fs.readFileSync('clips/' + id + '.mp3'))
  assert.notEqual(createHash('sha256').update(legacyBytes).digest('hex'), sha256)
}
console.log('OK: Mainland lesson, station dialogue and versioned MP3s match the recorded transcripts')
assert.deepEqual(
  travel.scenes.flatMap((s) => s.topics).sort((a, b) => a - b),
  Array.from({ length: 30 }, (_, i) => i + 1),
)
for (const s of travel.scenes) {
  assert.ok(s.turns.length >= 4)
  for (const turn of s.turns) {
    assert.ok(turn.length >= 2)
    for (const id of turn) assert.ok(phrases[id]?.every(Boolean))
  }
}
for (const [i, p] of phrases.entries()) {
  const file = await get('voice/' + i + '.mp3')
  assert.equal(file.status, 200)
  assert.equal(file.headers.get('Content-Type'), 'audio/mpeg')
  const audio = new Uint8Array(await file.arrayBuffer())
  assert.ok(audio.length > 1700, 'Too short: ' + i)
  assert.equal(new TextDecoder().decode(audio.slice(0, 3)), 'ID3')
}
const chunk = async (range) =>
  worker.fetch(new Request('https://example.test/voice/0.mp3', { headers: { range } }), {})
const head = await chunk('bytes=0-1')
assert.equal(head.status, 206)
assert.equal((await head.arrayBuffer()).byteLength, 2)
assert.equal((await (await chunk('bytes=-64')).arrayBuffer()).byteLength, 64)
assert.equal((await chunk('bytes=100000-')).status, 416)
const stale = await get('voice/0.mp3', { headers: { Range: 'bytes=0-1', 'If-Range': '"old"' } })
assert.equal(stale.status, 200)
assert.deepEqual(Buffer.from(await stale.arrayBuffer()), fs.readFileSync('clips/0.mp3'))
assert.equal((await request('a', { m239: 20556, c11: 20556, s269: 1, r269: 205561 })).status, 200)
for (const invalid of [{ m240: 1 }, { c12: 10 }, { s270: 1 }, { r270: 0 }])
  assert.equal((await request('a', invalid)).status, 400)
assert.deepEqual(await (await request('b')).json(), {})
console.log('OK: 270 audio files, media requests, 12 dialogues and review history')

assert.equal((await request('a', { h20800: 4095 })).status, 200)
assert.equal((await request('a', { h20800: 4096 })).status, 400)
