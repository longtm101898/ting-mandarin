import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import worker from './dist/server/index.js'
const db = new DatabaseSync(':memory:')
db.exec(fs.readFileSync('drizzle/0000_learning.sql', 'utf8'))
const DB = {
  prepare(sql) {
    const stmt = db.prepare(sql)
    return {
      bind(...params) {
        return { exec: () => stmt.run(...params), all: () => ({ results: stmt.all(...params) }) }
      },
    }
  },
  batch(rows) {
    rows.forEach((q) => q.exec())
  },
}
const request = (id, v) =>
  worker.fetch(
    new Request('https://example.test/state', {
      headers: { 'content-type': 'application/json', 'x-ting': '1', 'oai-authenticated-user-id': id },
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
