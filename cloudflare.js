import { createRemoteJWKSet, jwtVerify } from 'jose'
import { handleProgress } from './worker.js'

// Workers Static Assets uses an internal router that does not forward ctx.access.
let keys, issuer
async function ownerEmail(request, env) {
  const token = request.headers.get('Cf-Access-Jwt-Assertion')
  if (!token || !env.TEAM_DOMAIN || !env.POLICY_AUD || !env.OWNER_EMAIL) return
  if (issuer !== env.TEAM_DOMAIN) {
    keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', env.TEAM_DOMAIN))
    issuer = env.TEAM_DOMAIN
  }
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer,
      audience: env.POLICY_AUD,
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'email'],
    })
    const email = payload.email.toLowerCase()
    if (email === env.OWNER_EMAIL.toLowerCase()) return email
  } catch {
    return
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname !== '/state') return new Response(null, { status: 404 })
    const email = await ownerEmail(request, env)
    if (!email) {
      return new Response('Cần đăng nhập để đồng bộ.', {
        status: 403,
        headers: { 'Cache-Control': 'no-store' },
      })
    }
    if (request.method === 'GET' && url.searchParams.has('login')) {
      return new Response(null, {
        status: 303,
        headers: { Location: '/?sync=1', 'Cache-Control': 'no-store' },
      })
    }
    return handleProgress(request, env.DB, email)
  },
}
