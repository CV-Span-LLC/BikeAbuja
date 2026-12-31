// One small server: the game at /, the admin portal at /hub/, and the anonymous counts at /api/t.
// Start with: npm start (real), or npm run demo (made-up figures, this computer only). Needs Node 24 or newer, nothing else to install.
import { visitor } from './visitor.js'
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs'
import { join, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { openDb } from './db.js'
import { collect } from './collect.js'
import { adminApi, Stop } from './admin.js'
import { limiter } from './auth.js'
import { makeSeo, PICTURE_MAX } from './seo.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ico': 'image/x-icon' }

export function start({ file, port, host = '127.0.0.1', demo = false, proxy = false, geo = '', publicUrl = '', lock = null, quiet = false }) {
  const db = openDb(file), forceHttps = publicUrl.startsWith('https:')
  if (demo && !['127.0.0.1', 'localhost'].includes(host)) throw new Error('The demo only runs on this computer.')
  let setupCode = null
  if (!db.get('SELECT 1 FROM admins')) setupCode = process.env.SETUP_CODE?.toUpperCase() || randomBytes(6).toString('hex').toUpperCase().replace(/(.{4})(?=.)/g, '$1-')
  const seo = makeSeo(db, publicUrl), api = adminApi(db, { demo, setupCode, seo, publicUrl, changed: () => loadPages() }), busy = limiter(240, 60e3), guesses = limiter(20, 60e3)

  // files are read once and kept, squeezed where that helps
  const files = new Map()
  const addDir = (dir, at) => { if (existsSync(dir)) for (const f of readdirSync(dir, { recursive: true })) { const p = join(dir, f); if (statSync(p).isFile() && !/(^|\/)\./.test(f)) addFile(p, at + f.replaceAll('\\', '/')) } }
  // a file asked for with the mark of its contents (?v=, from tools/squeeze.mjs) never changes, so browsers may keep it for good
  const put = (url, type, body) => { const f = { body, type, tag: '"' + createHash('sha1').update(body).digest('base64url') + '"', gz: /text|json|svg|xml/.test(type) ? gzipSync(body, { level: 9 }) : null, keep: /\/assets\//.test(url) }; files.set(url, f); return f }
  let game = null // the game's own page, before the search details go in
  const addFile = (p, url) => {
    let body = readFileSync(p); const ext = extname(p), type = TYPES[ext]; if (!type) return
    if (url === '/index.html') { game = body.toString(); return }
    const f = put(url, type, body); if (url.endsWith('/index.html')) files.set(url.slice(0, -10), f)
  }
  addDir(join(ROOT, 'dist'), '/')
  // the pages search engines read, made again when an owner changes them in the hub
  let lost
  const loadPages = () => { lost = Buffer.from(seo.missing()); for (const k of files.keys()) if (k.startsWith('/share-')) files.delete(k); for (const [url, type, body] of seo.files()) put(url, type, Buffer.from(body)); if (game) put('/', 'text/html; charset=utf-8', Buffer.from(seo.home(game).replace('</title>', '</title>\n<meta name="ride-count" content="/api/t">'))) }
  loadPages(); const main = publicUrl ? new URL(publicUrl).host : ''
  // which version of the hub's files is being served. An open hub page compares it and refreshes itself after an update
  let hub = ''; const loadAdmin = () => { addDir(join(ROOT, 'admin'), '/hub/'); hub = createHash('sha1').update([...files].filter(([k]) => k.startsWith('/hub/')).map(([k, f]) => k + f.tag).join()).digest('hex').slice(0, 12) }; loadAdmin()

  const HEAD = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' }
  const PORTAL = { ...HEAD, 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex, nofollow', 'Cross-Origin-Opener-Policy': 'same-origin', 'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" }
  // the lock on the game: null is open, '' is shut to everyone, anything else is the password (any user name). The portal has its own sign-in
  const sha = t => createHash('sha256').update(t).digest(), key = lock ? sha(lock) : null
  const allowed = req => { const m = /^Basic (.+)$/i.exec(req.headers.authorization || ''); if (!key || !m) return false; const t = Buffer.from(m[1], 'base64').toString(); return timingSafeEqual(sha(t.slice(t.indexOf(':') + 1)), key) }
  const readBody = (req, max) => new Promise((ok, no) => {
    let n = 0; const parts = []
    req.on('data', d => { n += d.length; if (n > max) { no(new Stop(413, 'Too much was sent.')); req.destroy() } else parts.push(d) })
    req.on('end', () => { try { const v = JSON.parse(Buffer.concat(parts).toString() || '{}'); v && typeof v === 'object' ? ok(v) : no(new Stop(400, 'That could not be read.')) } catch { no(new Stop(400, 'That could not be read.')) } }); req.on('error', no)
  })
  const server = createServer(async (req, res) => {
    let portal = false
    const send = (code, body, head) => { res.writeHead(code, head); res.end(req.method === 'HEAD' ? undefined : body) }
    try {
      const url = new URL(req.url, 'http://x'), path = decodeURIComponent(url.pathname)
      portal = path === '/hub' || path.startsWith('/hub/') || path.startsWith('/api/admin/')
      const ip = visitor(req.headers, req.socket.remoteAddress, proxy)
      const https = forceHttps || proxy && req.headers['x-forwarded-proto'] === 'https', wide = https ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}
      if (path === '/healthz') return send(200, 'ok', { 'Content-Type': 'text/plain' })
      // visit reports pass: the game sends them without the password, and they give nothing away
      if (lock !== null && !portal && path !== '/api/t' && !allowed(req)) {
        const head = { ...HEAD, ...wide, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }
        if (!lock) return send(503, 'This game is not open yet.', head)
        if (req.headers.authorization && guesses.hit(ip)) return send(429, 'Too many wrong passwords. Wait a minute, then try again.', head)
        return send(401, 'This is a private preview. Ask for the password.', { ...head, 'WWW-Authenticate': 'Basic realm="Bike Abuja private preview", charset="UTF-8"' })
      }
      if (path === '/api/t') {
        if (req.method !== 'POST') return send(405, '', HEAD)
        if (busy.hit(ip)) return send(429, '', HEAD)
        const m = await readBody(req, 32768), o = req.headers.origin
        if (o && new URL(o).host !== req.headers.host) return send(403, '', HEAD)
        collect(db, m, req.headers, geo); return send(204, undefined, { ...HEAD, 'Cache-Control': 'no-store' })
      }
      if (path.startsWith('/api/admin/')) {
        const ctx = { req, ip, https, host: req.headers.host }
        const out = await api(ctx, path.slice(11), url.searchParams, () => readBody(req, path === '/api/admin/search/picture' ? PICTURE_MAX + 1000 : path === '/api/admin/search' ? 65536 : path === '/api/admin/me/photo' ? 131072 : 16384))
        const head = { ...PORTAL, ...wide, 'X-Hub': hub, 'Cache-Control': ctx.cache || 'no-store' }; if (ctx.cookie) head['Set-Cookie'] = ctx.cookie
        if (ctx.type) return send(200, out, { ...head, 'Content-Type': ctx.type })
        if (ctx.file) return send(200, out, { ...head, 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${ctx.file}"` })
        return send(200, JSON.stringify(out), { ...head, 'Content-Type': 'application/json' })
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, '', HEAD)
      // one address for each page, so search engines do not see copies
      if (!portal && main && req.headers.host === 'www.' + main) return send(301, '', { ...HEAD, ...wide, Location: publicUrl + '/' + url.pathname.replace(/^\/+/, '') + url.search })
      if (path === '/index.html') return send(301, '', { ...HEAD, ...wide, Location: '/' + url.search })
      if (!portal && !files.has(path) && files.has(path + '/')) return send(301, '', { ...HEAD, ...wide, Location: path + '/' + url.search })
      if (path === '/hub') return send(302, '', { Location: '/hub/' })
      if (portal && process.env.PORTAL_DEV) loadAdmin()
      const f = files.get(path)
      if (!f && game && /text\/html/.test(req.headers.accept || '')) return send(404, lost, { ...HEAD, ...wide, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
      if (!f) return send(404, path === '/' ? 'The game is not built yet. Run npm run build, then start the server again.' : 'Not found', { ...HEAD, 'Content-Type': 'text/plain' })
      const head = { ...(portal ? PORTAL : HEAD), ...(!portal && f.type.startsWith('text/html') && !seo.read().open ? { 'X-Robots-Tag': 'noindex' } : {}), ...wide, 'Content-Type': f.type, ETag: f.tag, 'Cache-Control': lock !== null ? 'private, no-cache' : f.keep || url.searchParams.get('v') === f.tag.slice(1, 11) ? 'public, max-age=31536000, immutable' : 'no-cache', Vary: 'Accept-Encoding' }
      if (req.headers['if-none-match'] === f.tag) return send(304, undefined, head)
      if (f.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) return send(200, f.gz, { ...head, 'Content-Encoding': 'gzip' })
      send(200, f.body, head)
    } catch (e) {
      if (res.headersSent) return res.destroy()
      const known = e instanceof Stop, code = known ? e.code : e instanceof URIError ? 400 : 500; if (code === 500) console.error(e)
      send(code, JSON.stringify({ error: known ? e.message : 'Something went wrong on the server. Try again.', ...e.more }), { ...(portal ? { ...PORTAL, 'X-Hub': hub } : HEAD), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    }
  })
  server.requestTimeout = 20000; server.headersTimeout = 10000
  const daily = setInterval(() => db.purge(), 864e5); daily.unref(); if (!demo) db.purge()
  const watch = setInterval(() => { try { api.check() } catch (e) { console.error(e) } }, 6e4); watch.unref(); if (!demo) api.check()
  return new Promise(ok => server.listen(port, host, () => {
    const at = `http://localhost:${server.address().port}`
    if (!quiet) { console.log(`Game:  ${publicUrl || at}/\nAdmin: ${publicUrl || at}/hub/`); if (setupCode) console.log(`\nFirst time here. Open the admin page and enter this setup code: ${setupCode}\n`) }
    ok({ server, db, at, setupCode, stop: () => new Promise(r => { clearInterval(daily); clearInterval(watch); server.closeAllConnections(); server.close(() => { db.close(); r() }) }) })
  }))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const demo = process.argv.includes('--demo'), env = process.env
  if (demo) process.env.PORTAL_DEV ||= '1' // the demo picks up edits to the hub without a restart
  if (demo) await (await import('./demo.js')).makeDemo(join(ROOT, 'server-data/demo.db'))
  // online, the game stays shut until it has a password or is opened on purpose
  const local = demo || !env.HOST || ['127.0.0.1', 'localhost', '::1'].includes(env.HOST), lock = env.GAME_PASSWORD || (local || env.GAME_OPEN === '1' ? null : '')
  if (lock === '') console.log('The game is shut: set GAME_PASSWORD to share it privately, or GAME_OPEN=1 to open it to everyone.')
  const run = await start({ file: demo ? join(ROOT, 'server-data/demo.db') : env.DATA_FILE || join(ROOT, 'server-data/ride.db'), port: Number(env.PORT) || (demo ? 8097 : 8096), host: demo ? '127.0.0.1' : env.HOST || '127.0.0.1', demo, proxy: env.TRUST_PROXY === '1', geo: env.GEO_HEADERS || '', publicUrl: (env.PUBLIC_URL || '').replace(/\/$/, ''), lock })
  if (demo) (await import('./demo.js')).demoRiders(run.db)
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(0))
}
