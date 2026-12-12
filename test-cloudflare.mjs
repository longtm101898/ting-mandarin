import assert from 'node:assert/strict'
import fs from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import worker from './cloudflare.js'

const read = (path) => fs.readFileSync('dist/public/' + path)
const index = read('index.html').toString()
assert.match(index, /data-cloudflare="(sync|local)"/)
assert.ok(!index.includes('__TING_RELEASE__'))
const release = /src="\/(release-[A-Za-z0-9_-]{43})\/app\.js"/.exec(index)?.[1]
assert.ok(release)
assert.equal(read('_headers').toString(), '/' + release + '/*\n  Cache-Control: private, max-age=31536000, immutable\n/voice/revised/*\n  Cache-Control: private, max-age=31536000, immutable\n')
const app = read(release + '/app.js').toString()
for (const dependency of ['player.js', 'scene-art.js', 'course.json', 'course.wasm', 'situations.json']) {
  const path = '/' + release + '/' + dependency
  assert.ok(index.includes(path) && app.includes(path), dependency)
  assert.deepEqual(read(release + '/' + dependency), read(dependency))
}
for (const lazy of ['tea-practice.js', 'market-art.js', 'about.js', 'chapter-exam.js']) {
  assert.ok(!index.includes(lazy))
  assert.ok(app.includes("import('/" + release + "/" + lazy + "')"))
  assert.deepEqual(read(release + '/' + lazy), read(lazy))
}
const styles = read(release + '/style.css').toString()
for (const path of ['manrope-latin-wght-normal.woff2', 'taipei.webp', 'taipei-small.webp']) {
  assert.ok(styles.includes('/' + release + '/' + path), path)
  assert.deepEqual(read(release + '/' + path), read(path))
}
const player = read(release + '/player.js').toString()
for (const [id, { sha256 }] of Object.entries(JSON.parse(fs.readFileSync('clips/mainland.json', 'utf8')).clips)) {
  const revision = sha256.slice(0, 16)
  assert.ok(player.includes(JSON.stringify(id) + ':"' + revision + '"'))
  const revised = read('voice/revised/' + id + '-' + revision + '.mp3')
  assert.deepEqual(revised, fs.readFileSync('clips/mainland/' + id + '.mp3'))
  assert.notDeepEqual(revised, read('voice/' + id + '.mp3'))
}
assert.equal(JSON.parse(read('course.json')).length, 30)
assert.equal(JSON.parse(read('situations.json')).scenes.length, 12)
assert.ok(WebAssembly.validate(read('course.wasm')))
for (let i = 0; i < 270; i++) {
  assert.deepEqual(read('voice/' + i + '.mp3'), fs.readFileSync('clips/' + i + '.mp3'))
}

const db = new DatabaseSync(':memory:')
db.exec(fs.readFileSync('drizzle/0000_learning.sql', 'utf8'))
db.prepare('INSERT INTO learning(owner,item,val) VALUES(?,?,?)').run('owner@example.test', 'resume', 4)
const env = {
  TEAM_DOMAIN: 'https://team.example.test',
  POLICY_AUD: 'test-app',
  OWNER_EMAIL: 'owner@example.test',
  DB: {
    prepare(sql) {
      const statement = db.prepare(sql)
      return {
        bind(owner, ...values) {
          assert.equal(owner, env.OWNER_EMAIL)
          return {
            all: () => ({ results: statement.all(owner, ...values) }),
            run: () => ({ meta: statement.run(owner, ...values) }),
          }
        },
      }
    },
    batch(statements) { return statements.map((statement) => statement.run()) },
  },
}
const { privateKey, publicKey } = await generateKeyPair('RS256')
const key = await exportJWK(publicKey)
globalThis.fetch = async (url) => {
  assert.equal(String(url), env.TEAM_DOMAIN + '/cdn-cgi/access/certs')
  return Response.json({ keys: [key] })
}
function identity(email, audience = env.POLICY_AUD) {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer(env.TEAM_DOMAIN)
    .setAudience(audience)
    .setExpirationTime('5m')
    .sign(privateKey)
}
function request(token, query = '', changes, bases) {
  const headers = { 'oai-authenticated-user-id': env.OWNER_EMAIL }
  if (token) headers['Cf-Access-Jwt-Assertion'] = token
  if (changes) Object.assign(headers, { 'content-type': 'application/json', 'x-ting': '1' })
  if (bases) headers['x-ting-timer-bases'] = JSON.stringify(bases)
  return worker.fetch(new Request('https://example.test/state' + query, {
    headers, method: changes ? 'POST' : 'GET', body: changes ? JSON.stringify(changes) : undefined,
  }), env)
}
assert.equal((await request()).status, 403)
assert.equal((await request(await identity('other@example.test'))).status, 403)
assert.equal((await request(await identity(env.OWNER_EMAIL, 'other-app'))).status, 403)
const owner = await identity(env.OWNER_EMAIL)
const login = await request(owner, '?login')
assert.equal(login.status, 303)
assert.equal(login.headers.get('location'), '/?sync=1')
assert.deepEqual(await (await request(owner)).json(), { resume: 4 })
await request(owner, '', { e4: 720, resume: 4 }, { e4: 0 })
await request(owner, '', { d4: 20800, e4: 0, resume: 0 })
const stale = await request(owner, '', { e4: 735, resume: 4 }, { e4: 0 })
assert.deepEqual(await stale.json(), { ok: true, refresh: true })
const progress = await request(owner)
assert.equal(progress.headers.get('cache-control'), 'no-store')
assert.deepEqual(await progress.json(), { d4: 20800, e4: 0, resume: 0 })
console.log('OK: Cloudflare versioned assets, Access identity, login redirect and guarded progress')
