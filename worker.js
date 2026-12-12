function assetBytes(file) {
  if (file.bytes) return file.bytes
  if (Uint8Array.fromBase64) {
    file.bytes = Uint8Array.fromBase64(file.base64)
  } else {
    const binary = atob(file.base64)
    file.bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) file.bytes[i] = binary.charCodeAt(i)
  }
  return file.bytes
}

const bestChapterKey = (key) => /^x(?:[1-9]|[12]\d|30)$/.test(key)
function valid(k, v) {
  if (!Number.isInteger(v) || v < 0) return false
  if (bestChapterKey(k)) return v <= 8
  if (/^q[1-9][0-9]{0,2}$/.test(k)) {
    const d = Number(k.slice(1))
    return d <= 180 && v <= ((d - 1) % 6 < 4 ? 2 : 8)
  }
  if (/^h[1-9][0-9]{4}$/.test(k)) return v <= 4095
  if (/^[sr][0-9]{1,3}$/.test(k)) {
    const id = Number(k.slice(1))
    return (id < 240 || (id >= 244 && id < 270)) && v <= (k[0] === 'r' ? 1000005 : 1)
  }
  if (/^m[0-9]{1,3}$/.test(k)) return Number(k.slice(1)) < 240 && v <= 100000
  if (/^c[0-9]{1,2}$/.test(k)) return Number(k.slice(1)) < 12 && v <= 100000
  if (k === 'resume') return v <= 180
  if (/^t[1-9][0-9]{4}$/.test(k)) return v <= 86400
  const m = /^([de])(\d{1,3})$/.exec(k)
  return !!m && Number.isInteger(v) && v >= 0 && +m[2] > 0 && +m[2] <= 180 && v <= (m[1] === 'e' ? 1800 : 100000)
}
function readTimerBases(request, changes) {
  const header = request.headers.get('x-ting-timer-bases')
  if (!header) return {}
  if (header.length > 4096) return null
  try {
    const bases = JSON.parse(header)
    return bases && typeof bases === 'object' && !Array.isArray(bases) &&
      Object.entries(bases).every(([key, day]) => /^e[1-9]\d{0,2}$/.test(key) && Object.hasOwn(changes, key) &&
        Number.isInteger(day) && day >= 0 && day <= 100000) ? bases : null
  } catch {
    return null
  }
}
function prepareProgressWrite(db, owner, key, value, changes, bases) {
  if (bestChapterKey(key)) {
    // Signal a refresh if an old tab/offline retake tried to reduce the best score.
    return { guarded: true, statement: db.prepare(
      'INSERT INTO learning(owner,item,val) VALUES(?,?,?) ON CONFLICT(owner,item) DO UPDATE SET val=excluded.val WHERE excluded.val >= learning.val',
    ).bind(owner, key, value) }
  }
  const lesson = key.startsWith('e') ? key.slice(1) : key === 'resume' && value ? String(value) : ''
  const completionKey = 'd' + lesson
  const completes = lesson && changes[completionKey] > 0
  const checkpoint = lesson && !completes ? bases['e' + lesson] : undefined
  // A server-side maximum protects against writes racing between tabs.
  // An explicit completion can reset the timer, followed by a new offline review.
  const retainMax = key.startsWith('t') || (key.startsWith('e') && !completes)
  const update = retainMax ? 'MAX(learning.val,excluded.val)' : 'excluded.val'
  const conflict = ' ON CONFLICT(owner,item) DO UPDATE SET val=' + update
  if (checkpoint === undefined) {
    return { guarded: false, statement: db.prepare('INSERT INTO learning(owner,item,val) VALUES(?,?,?)' + conflict).bind(owner, key, value) }
  }
  return {
    guarded: true,
    statement: db.prepare(
      'INSERT INTO learning(owner,item,val) SELECT ?1,?2,?3 WHERE COALESCE((SELECT val FROM learning WHERE owner=?1 AND item=?4),0)=?5' + conflict,
    ).bind(owner, key, value, completionKey, checkpoint),
  }
}
function orderedProgressEntries(rows, changes) {
  const completed = []
  const paired = new Set()
  for (const [key, value] of rows) {
    if (!key.startsWith('e')) continue
    const day = 'd' + key.slice(1)
    if (!(changes[day] > 0)) continue
    completed.push([day, changes[day]], [key, value])
    paired.add(day).add(key)
  }
  // With pairs first, each even-sized D1 batch commits both halves together.
  return completed.concat(rows.filter(([key]) => !paired.has(key)))
}
export async function handleProgress(req, db, uid) {
  if (!uid) return new Response('Sign in', { status: 401 })
  if (req.method === 'POST') {
    if (req.headers.get('content-type') !== 'application/json' || req.headers.get('x-ting') !== '1')
      return new Response(null, { status: 403 })
    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body)) return new Response(null, { status: 400 })
    const rows = Object.entries(body)
    if (!rows.length || rows.length > 600 || rows.some(([k, v]) => !valid(k, v)))
      return new Response(null, { status: 400 })
    const bases = readTimerBases(req, body)
    if (!bases) return new Response(null, { status: 400 })
    let refresh = false
    const ordered = orderedProgressEntries(rows, body)
    for (let i = 0; i < ordered.length; i += 60) {
      const batch = ordered.slice(i, i + 60).map(([key, value]) => prepareProgressWrite(db, uid, key, value, body, bases))
      const results = await db.batch(batch.map(({ statement }) => statement))
      if (batch.some(({ guarded }, index) => guarded && results[index].meta.changes === 0)) refresh = true
    }
    return Response.json(refresh ? { ok: true, refresh: true } : { ok: true }, { headers: { 'cache-control': 'no-store' } })
  }
  const { results } = await db.prepare('SELECT item,val FROM learning WHERE owner=?').bind(uid).all()
  return Response.json(Object.fromEntries(results.map((r) => [r.item, r.val])), {
    headers: { 'cache-control': 'no-store' },
  })
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    if (url.pathname === '/state') {
      const uid = req.headers.get('oai-authenticated-user-id')
      return handleProgress(req, env.DB, uid)
    }
    const file = assets[url.pathname === '/' ? '/index.html' : url.pathname]
    if (!file) return new Response('Không tìm thấy', { status: 404 })
    const audio = file.type === 'audio/mpeg'
    const versioned = file.type !== 'text/html' && url.searchParams.get('v') === assetVersion
    const headers = {
      'Content-Type': file.type + (file.type.startsWith('text/') ? '; charset=utf-8' : ''),
      'Cache-Control': audio
        ? url.pathname.startsWith('/voice/revised/') ? 'private, max-age=31536000, immutable' : 'private, max-age=604800'
        : versioned ? 'private, max-age=31536000, immutable' : 'private, no-cache',
      ETag: file.etag,
    }
    const tags = req.headers.get('If-None-Match')
    if (tags && (req.method === 'GET' || req.method === 'HEAD')) {
      const matches = tags.split(',').some((tag) => tag.trim().replace(/^W\//, '') === file.etag)
      if (tags === '*' || matches) return new Response(null, { status: 304, headers })
    }
    if (audio) headers['Accept-Ranges'] = 'bytes'
    const ifRange = req.headers.get('If-Range')
    const range = audio && (!ifRange || ifRange === file.etag) && req.headers.get('Range')
    let start = 0,
      end = file.size - 1
    if (range) {
      const m = /^bytes=([0-9]*)-([0-9]*)$/.exec(range)
      if (m?.[1]) {
        start = Number(m[1])
        if (m[2]) end = Math.min(end, Number(m[2]))
      } else if (m?.[2]) start = Math.max(0, file.size - Number(m[2]))
      else start = file.size
      if (start > end)
        return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + file.size } })
      headers['Content-Range'] = `bytes ${start}-${end}/${file.size}`
    }
    headers['Content-Length'] = String(end - start + 1)
    const body = req.method === 'HEAD' ? null : assetBytes(file).subarray(start, end + 1)
    return new Response(body, { status: range ? 206 : 200, headers })
  },
}
