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
function addAsset(path, type, data) {
  const etag = '"' + createHash('sha256').update(data).digest('base64url') + '"'
  assets[path] = { type, etag, size: data.length, base64: data.toString('base64') }
}
const nAudio = 244 + situations.extra.length
for (let id = 0; id < nAudio; id++) {
  const data = fs.readFileSync('clips/' + id + '.mp3')
  if (data.length < 950) throw Error('Bad speech clip ' + id)
  addAsset('/voice/' + id + '.mp3', 'audio/mpeg', data)
}
// Progress and bookmarks use fixed IDs. Reject drift between replaced clips
// and transcripts. Keep unversioned URLs usable by tabs with the legacy course.
const revisions = JSON.parse(fs.readFileSync('clips/mainland.json', 'utf8')).clips
const phrases = [...topics.flatMap((topic) => topic.pairs.flat()), null, null, null, null, ...situations.extra]
const clipVersions = {}
for (const [id, { text, pinyin, sha256 }] of Object.entries(revisions)) {
  const data = fs.readFileSync('clips/mainland/' + id + '.mp3')
  const hash = createHash('sha256').update(data).digest('hex')
  if (phrases[id]?.[0] !== text || phrases[id]?.[1] !== pinyin || hash !== sha256)
    throw Error('Check audio and transcript for clip ' + id)
  const revision = sha256.slice(0, 16)
  clipVersions[id] = revision
  addAsset('/voice/revised/' + id + '-' + revision + '.mp3', 'audio/mpeg', data)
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
  let data = fs.readFileSync('web/' + f)
  if (f === 'player.js')
    data = Buffer.from(data.toString().replace('{/*__TING_AUDIO__*/}', JSON.stringify(clipVersions)))
  addAsset('/' + f, type, data)
}
addAsset('/course.json', 'application/json', Buffer.from(JSON.stringify(topics)))
// All startup references in one release use the same fingerprint. A rebuild with
// the same web and lesson inputs keeps URLs stable, regardless of file mtimes.
const webPaths = Object.keys(assets).filter((path) => !path.startsWith('/voice/')).sort()
const assetVersion = createHash('sha256')
  .update(JSON.stringify(webPaths.map((path) => [path, assets[path].etag])))
  .digest('base64url')
const releasePath = '/release-' + assetVersion
for (const path of webPaths) {
  const file = assets[path]
  if (!['text/html', 'text/css', 'text/javascript'].includes(file.type)) continue
  const source = Buffer.from(file.base64, 'base64').toString('utf8')
  let content = cloudflare
    ? source.replace(/(?:\.\/|\/)([\w.-]+)\?v=__TING_RELEASE__/g, (_, name) => releasePath + '/' + name)
    : source.replaceAll('__TING_RELEASE__', assetVersion)
  if (cloudflare && path === '/index.html') {
    const mode = process.argv.includes('--local-only') ? 'local' : 'sync'
    content = content.replace('<html lang="vi">', `<html lang="vi" data-cloudflare="${mode}">`)
  }
  if (content !== source) addAsset(path, file.type, Buffer.from(content))
}
if (cloudflare) {
  // Exact versioned paths let the static assets router attach an immutable cache
  // policy without applying it to unversioned assets, HTML, or account progress.
  fs.rmSync('dist/public', { recursive: true, force: true })
  fs.mkdirSync('dist/public/voice/revised', { recursive: true })
  fs.mkdirSync('dist/public' + releasePath, { recursive: true })
  for (const [path, file] of Object.entries(assets)) {
    const data = Buffer.from(file.base64, 'base64')
    fs.writeFileSync('dist/public' + path, data)
    if (!['audio/mpeg', 'text/html', 'text/plain'].includes(file.type)) {
      fs.writeFileSync('dist/public' + releasePath + path, data)
    }
  }
  const immutable = '/*\n  Cache-Control: private, max-age=31536000, immutable\n'
  fs.writeFileSync('dist/public/_headers', releasePath + immutable + '/voice/revised' + immutable)
  process.exit(0)
}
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
  'const assetVersion=' + JSON.stringify(assetVersion) + ';\nconst assets=' + JSON.stringify(assets) + ';\n' + fs.readFileSync('worker.js', 'utf8'),
)
