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

function valid(k, v) {
  if (!Number.isInteger(v) || v < 0) return false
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
export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    if (url.pathname === '/state') {
      const uid = req.headers.get('oai-authenticated-user-id')
      if (!uid) return new Response('Sign in', { status: 401 })
      if (req.method === 'POST') {
        if (req.headers.get('content-type') !== 'application/json' || req.headers.get('x-ting') !== '1')
          return new Response(null, { status: 403 })
        const body = await req.json().catch(() => null)
        if (!body || typeof body !== 'object' || Array.isArray(body)) return new Response(null, { status: 400 })
        const rows = Object.entries(body)
        if (!rows.length || rows.length > 600 || rows.some(([k, v]) => !valid(k, v)))
          return new Response(null, { status: 400 })
        for (let i = 0; i < rows.length; i += 60)
          await env.DB.batch(
            rows
              .slice(i, i + 60)
              .map(([k, v]) =>
                env.DB.prepare(
                  'INSERT INTO learning(owner,item,val) VALUES(?,?,?) ON CONFLICT(owner,item) DO UPDATE SET val=excluded.val',
                ).bind(uid, k, v),
              ),
          )
        return Response.json({ ok: true })
      }
      const { results } = await env.DB.prepare('SELECT item,val FROM learning WHERE owner=?').bind(uid).all()
      return Response.json(Object.fromEntries(results.map((r) => [r.item, r.val])), {
        headers: { 'cache-control': 'no-store' },
      })
    }
    const file = assets[url.pathname === '/' ? '/index.html' : url.pathname]
    if (!file) return new Response('Không tìm thấy', { status: 404 })
    const audio = file.type === 'audio/mpeg'
    const headers = {
      'Content-Type': file.type + (file.type.startsWith('text/') ? '; charset=utf-8' : ''),
      'Cache-Control': audio ? 'private, max-age=604800' : 'private, no-cache',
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
