import assert from 'node:assert/strict'
import fs from 'node:fs'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import worker from './cloudflare.js'

const read = (path) => fs.readFileSync('dist/public/' + path)
assert.match(read('index.html').toString(), /data-cloudflare/)
assert.equal(JSON.parse(read('course.json')).length, 30)
assert.equal(JSON.parse(read('situations.json')).scenes.length, 12)
assert.ok(WebAssembly.validate(read('course.wasm')))
for (let i = 0; i < 270; i++) {
  assert.deepEqual(read('voice/' + i + '.mp3'), fs.readFileSync('clips/' + i + '.mp3'))
}

const env = {
  TEAM_DOMAIN: 'https://team.example.test',
  POLICY_AUD: 'test-app',
  OWNER_EMAIL: 'owner@example.test',
  DB: {
    prepare() {
      return {
        bind(owner) {
          assert.equal(owner, env.OWNER_EMAIL)
          return { all: () => ({ results: [{ item: 'resume', val: 4 }] }) }
        },
      }
    },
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
function request(token, query = '') {
  const headers = { 'oai-authenticated-user-id': env.OWNER_EMAIL }
  if (token) headers['Cf-Access-Jwt-Assertion'] = token
  return worker.fetch(new Request('https://example.test/state' + query, { headers }), env)
}
assert.equal((await request()).status, 403)
assert.equal((await request(await identity('other@example.test'))).status, 403)
assert.equal((await request(await identity(env.OWNER_EMAIL, 'other-app'))).status, 403)
const owner = await identity(env.OWNER_EMAIL)
const login = await request(owner, '?login')
assert.equal(login.status, 303)
assert.equal(login.headers.get('location'), '/?sync=1')
assert.deepEqual(await (await request(owner)).json(), { resume: 4 })
console.log('OK: Cloudflare assets, Access identity, login redirect and owner progress')
