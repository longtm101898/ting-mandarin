import fs from 'node:fs'
import { createHash } from 'node:crypto'
const goals = fs
  .readFileSync('goals.txt', 'utf8')
  .trim()
  .split('\n')
  .map((l) => l.split('|'))
if (goals.length !== 30 || goals.some((g) => g.length !== 4)) throw Error('Missing goal')
const topics = fs
  .readFileSync('course.txt', 'utf8')
  .trim()
  .split('#')
  .slice(1)
  .map((t, i) => {
    const [head, ...rows] = t.trim().split('\n'),
      [title, scene, tip] = head.split('|')
    if (!tip || rows.length !== 4) throw Error(head)
    const pairs = rows.map((r) => {
      const a = r.split('|')
      if (a.length !== 6) throw Error(r)
      return [a.slice(0, 3), a.slice(3)]
    })
    return { title, scene, tip, pairs, goals: goals[i] }
  })
if (topics.length !== 30) throw Error('Missing topic')
const situations = JSON.parse(fs.readFileSync('situations.json', 'utf8'))
const assets = {}
const cloudflare = process.argv.includes('--cloudflare')
if (cloudflare) {
  fs.rmSync('dist/public', { recursive: true, force: true })
  fs.mkdirSync('dist/public/voice', { recursive: true })
}
function addAsset(path, type, data) {
  if (cloudflare) {
    if (path === '/index.html') {
      const mode = process.argv.includes('--local-only') ? 'local' : 'sync'
      data = data.toString().replace('<html lang="vi">', `<html lang="vi" data-cloudflare="${mode}">`)
    }
    fs.writeFileSync('dist/public' + path, data)
    return
  }
  const etag = '"' + createHash('sha256').update(data).digest('base64url') + '"'
  assets[path] = { type, etag, size: data.length, base64: data.toString('base64') }
}
const nAudio = 244 + situations.extra.length
for (let id = 0; id < nAudio; id++) {
  const data = fs.readFileSync('clips/' + id + '.mp3')
  if (data.length < 950) throw Error('Bad speech clip ' + id)
  addAsset('/voice/' + id + '.mp3', 'audio/mpeg', data)
}
addAsset('/situations.json', 'application/json', Buffer.from(JSON.stringify(situations)))
for (const f of fs.readdirSync('web')) {
  let type = {
    html: 'text/html',
    css: 'text/css',
    js: 'text/javascript',
    woff2: 'font/woff2',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    wasm: 'application/wasm',
    txt: 'text/plain',
  }[f.split('.').at(-1)]
  addAsset('/' + f, type, fs.readFileSync('web/' + f))
}
addAsset('/course.json', 'application/json', Buffer.from(JSON.stringify(topics)))
if (cloudflare) process.exit(0)
fs.mkdirSync('dist/server', { recursive: true })
if (fs.existsSync('.openai/hosting.json')) {
  fs.mkdirSync('dist/.openai', { recursive: true })
  fs.copyFileSync('.openai/hosting.json', 'dist/.openai/hosting.json')
} else {
  fs.rmSync('dist/.openai/hosting.json', { force: true })
}
fs.cpSync('drizzle', 'dist/drizzle', { recursive: true })
fs.writeFileSync(
  'dist/server/index.js',
  'const assets=' + JSON.stringify(assets) + ';\n' + fs.readFileSync('worker.js', 'utf8'),
)
