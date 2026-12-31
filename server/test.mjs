import test from 'node:test'; import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, existsSync, readdirSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'; import { openDb } from './db.js'
import { blocksAll } from './seo.js'; import { start } from './index.js'; import { totp, passwordProblem } from './auth.js'; import { PLACES, BIKES, HIDDEN, roadLines } from './catalog.js'; import { collect } from './collect.js'; import { stats, readFilter } from './stats.js'; import { makeAlerts } from './alerts.js'
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'
const A = 'harmattan-mango-lorry-3', B = 'evening-jabi-kettle-8', C = 'seven-okada-lantern-2'
const srv = await start({ file: ':memory:', port: 0, quiet: true }); test.after(() => srv.stop())
function browser() {
  let jar = ''
  const call = async (path, method = 'GET', body, head = {}) => { const r = await fetch(srv.at + '/api/admin/' + path, { method, headers: { 'x-portal': '1', cookie: jar, 'content-type': 'application/json', ...head }, body: body && JSON.stringify(body) }); const c = r.headers.get('set-cookie'); if (c) { jar = c.split(';')[0]; call.cookie = c } const t = await r.text(); let d; try { d = JSON.parse(t) } catch { d = t } return { status: r.status, d, head: r.headers } }
  return call
}
const report = (m, ua = UA, head = {}) => fetch(srv.at + '/api/t', { method: 'POST', body: typeof m === 'string' ? m : JSON.stringify(m), headers: { 'user-agent': ua, 'content-type': 'text/plain', ...head } })
const V = 'a'.repeat(24), S1 = 'b'.repeat(24), base = { v: V, s: S1, q: 1, i: { tz: 'Africa/Lagos', lang: 'en-NG', screen: '400x800', touch: true, ref: 'x.com' } }
const owner = browser(), admin = browser(), viewer = browser()
const count = t => srv.db.get(`SELECT count(*) n FROM ${t}`).n

test('names in the game and the portal match', () => {
  const src = readFileSync(new URL('../src/starts.js', import.meta.url), 'utf8'), start = /const START=(\[\[.*?\]\]);/s.exec(src)[1].replaceAll("'", '"')
  for (const [k, n] of JSON.parse(start)) assert.equal(PLACES[k], n)
  const cy = readFileSync(new URL('../src/cycles.js', import.meta.url), 'utf8'); for (const k in BIKES) assert.match(cy, new RegExp(k + ":\\{name:'" + BIKES[k].split(' (')[0]))
})
test('files that never change may be kept, everything else is asked for again', async () => {
  const get = (p, h = {}) => fetch(srv.at + p, { headers: h }), how = r => r.headers.get('cache-control')
  const page = await get('/', { accept: 'text/html' }); assert.equal(how(page), 'no-cache')
  const code = /assets\/[\w-]+\.js/.exec(await page.text())[0]; assert.match(how(await get('/' + code)), /immutable/)
  const plain = await get('/data/city.json'), mark = plain.headers.get('etag').slice(1, 11); assert.equal(how(plain), 'no-cache')
  assert.match(how(await get('/data/city.json?v=' + mark)), /immutable/); assert.equal(how(await get('/data/city.json?v=0123456789')), 'no-cache')
  const keep = await get('/keep.js'); assert.equal(keep.status, 200); assert.equal(how(keep), 'no-cache'); assert.match(keep.headers.get('content-type'), /javascript/)
})
test('setup needs the code, then closes', async () => {
  const me = { name: 'Ada', email: 'ada@demo.test', password: A }
  assert.equal((await owner('setup', 'POST', { ...me, code: 'WRONG' })).status, 403)
  assert.equal((await owner('setup', 'POST', { ...me, code: srv.setupCode, password: 'short' })).status, 400)
  assert.equal((await owner('setup', 'POST', { ...me, code: srv.setupCode, password: 'kq7-vmz' })).status, 400); assert.equal(passwordProblem('kq7-vmzt', 'ada@demo.test', 'Ada'), null)
  assert.equal((await owner('setup', 'POST', { ...me, code: srv.setupCode, password: 'ada-lovelace-99x' })).status, 200) // three letters are too short to count as a name
  srv.db.run("DELETE FROM admins"); assert.equal((await owner('setup', 'POST', { ...me, code: srv.setupCode })).status, 200)
  assert.match(owner.cookie, /HttpOnly; SameSite=Strict/)
  assert.equal((await browser()('setup', 'POST', { ...me, email: 'x@demo.test', code: srv.setupCode })).status, 409)
})
test('nothing opens without signing in', async () => {
  const no = browser(); for (const p of ['stats/overview', 'live', 'me', 'team', 'export', 'settings', 'activity', 'options', 'map']) assert.equal((await no(p)).status, 401, p)
  assert.equal((await no('settings/erase', 'POST', { password: A })).status, 401)
})
test('requests from other sites are refused', async () => {
  assert.equal((await owner('settings', 'PATCH', { collect: true }, { 'x-portal': '' })).status, 403)
  assert.equal((await owner('settings', 'PATCH', { collect: true }, { origin: 'https://evil.example' })).status, 403)
  assert.equal((await report({ ...base, v: 'f'.repeat(24), s: 'e'.repeat(24) }, UA, { origin: 'https://evil.example' })).status, 403); assert.equal(count('sessions'), 0)
})
const R = {}
test('invitations work once and roles hold', async () => {
  const inv = async (by, email, role) => (await by('team/invite', 'POST', { email, role }))
  for (const r of (await owner('team')).d.roles) R[r.name] = String(r.id)
  const l = await inv(owner, 'bola@demo.test', R.Admin), t = l.d.link.split('/').pop()
  assert.equal((await admin('link/check', 'POST', { token: t })).d.role, 'Admin')
  assert.equal((await admin('link/use', 'POST', { token: t, name: 'Bola', password: B })).status, 200)
  assert.equal((await browser()('link/use', 'POST', { token: t, name: 'Eve', password: B })).status, 404)
  assert.equal((await inv(admin, 'boss@demo.test', 'owner')).status, 403)
  const v = await inv(admin, 'chi@demo.test', R.Viewer); assert.equal((await viewer('link/use', 'POST', { token: v.d.link.split('/').pop(), name: 'Chi', password: C })).status, 200)
  assert.equal((await viewer('stats/overview')).status, 200)
  for (const [p, m] of [['export'], ['settings'], ['activity'], ['team/invite', 'POST'], ['team/1', 'DELETE']]) assert.equal((await viewer(p, m, m ? {} : undefined)).status, 403, p)
  const ids = Object.fromEntries((await owner('team')).d.people.map(p => [p.name, p.id]))
  assert.equal((await admin('team/' + ids.Ada, 'DELETE', {})).status, 403); assert.equal((await admin('team/' + ids.Ada + '/reset', 'POST', {})).status, 403)
  assert.equal((await admin('team/' + ids.Chi, 'PATCH', { role: 'owner' })).status, 403); assert.equal((await admin('settings', 'PATCH', { keep_days: 90 })).status, 403)
  assert.equal((await owner('team/' + ids.Ada, 'DELETE', {})).status, 400)
  assert.equal(JSON.stringify((await owner('team')).d).includes('s1$'), false)
})
test('a super admin makes roles, and each opens only what it says', async () => {
  const mk = (by, name, perms) => by('roles', 'POST', { name, perms }), seo = { search: 2, places: 1 }, eve = browser(), code = async (p, m, b) => (await eve(p, m, b)).status
  assert.equal((await mk(admin, 'Mine', seo)).status, 403); assert.equal((await mk(owner, 'Empty', {})).status, 400); assert.equal((await mk(owner, 'viewer', seo)).status, 409); assert.equal((await mk(owner, 'Super admin', seo)).status, 409)
  const id = (await mk(owner, 'Marketing', { ...seo, activity: 9, constructor: 2 })).d.id, r = (await owner('team')).d.roles.find(r => r.id === id); assert.equal(r.perms.activity, 1); assert.equal(r.perms.live, 0); assert.equal(Object.hasOwn(r.perms, 'constructor'), false)
  assert.equal((await admin('team/invite', 'POST', { email: 'eve@demo.test', role: String(id) })).status, 403) // it can change search, an Admin cannot
  const l = await owner('team/invite', 'POST', { email: 'eve@demo.test', role: String(id) }); assert.equal((await owner('roles/' + id, 'DELETE', {})).status, 409)
  const me = (await eve('link/use', 'POST', { token: l.d.link.split('/').pop(), name: 'Eve', password: C })).d.me; assert.equal(me.super, false); assert.equal(me.perms.search, 2)
  for (const p of ['stats/places', 'options', 'map', 'search', 'activity', 'me']) assert.equal(await code(p), 200, p)
  for (const p of ['stats/overview', 'stats/health', 'live', 'export', 'settings', 'team']) assert.equal(await code(p), 403, p)
  assert.equal(await code('search', 'PATCH', { share: 'game' }), 200); assert.equal(await code('settings', 'PATCH', { collect: false }), 403); assert.equal(await code('settings/erase', 'POST', { password: C }), 403); assert.equal(await code('roles/' + id, 'PATCH', { name: 'Marketing', perms: { settings: 2 } }), 403)
  assert.equal((await owner('roles/' + id, 'PATCH', { name: 'Marketing', perms: { live: 1, team: 2 } })).status, 200) // takes effect without signing in again
  assert.equal(await code('live'), 200); assert.equal(await code('search'), 403)
  const ppl = (await eve('team')).d.people, who = n => ppl.find(p => p.name === n).id
  assert.equal(await code('team/' + who('Chi'), 'PATCH', { active: false }), 403); assert.equal(await code('team/' + who('Ada') + '/reset', 'POST', {}), 403); assert.equal(await code('team/' + who('Eve'), 'PATCH', { role: 'owner' }), 400)
  assert.equal((await owner('team/' + who('Eve'), 'DELETE', {})).status, 200); assert.equal(await code('me'), 401); assert.equal((await owner('roles/' + id, 'DELETE', {})).status, 200)
})
test('people from before roles keep the access they had', () => {
  const f = join(mkdtempSync(join(tmpdir(), 'ride-')), 'old.db'), old = new DatabaseSync(f)
  old.exec(`CREATE TABLE admins(id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN('owner','admin','viewer')), pass TEXT NOT NULL, pass_at INTEGER NOT NULL, totp TEXT, totp_new TEXT, totp_step INTEGER NOT NULL DEFAULT 0, recovery TEXT NOT NULL DEFAULT '[]', active INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL, seen INTEGER)`)
  for (const r of ['owner', 'admin', 'viewer']) old.prepare('INSERT INTO admins(email,name,role,pass,pass_at,created) VALUES(?,?,?,?,1,1)').run(r + '@demo.test', r, r, 'x'); old.close()
  const now = d => d.all('SELECT a.name, a.role, r.name is_now FROM admins a LEFT JOIN roles r ON r.id=a.role_id ORDER BY a.id').map(r => Object.values(r).join())
  let d = openDb(f); const want = ['owner,owner,', 'admin,viewer,Admin', 'viewer,viewer,Viewer']; assert.deepEqual(now(d), want); d.close(); d = openDb(f); assert.deepEqual(now(d), want); assert.equal(d.get('SELECT count(*) n FROM roles').n, 2); d.close()
})
test('search settings: only owners change them, and the page follows', async () => {
  const home = async () => (await fetch(srv.at + '/')), viewerNo = await viewer('search'); assert.equal(viewerNo.status, 403); assert.equal((await admin('search', 'PATCH', { open: false })).status, 403)
  const tag = '<meta name="google-site-verification" content="abcDEF_123-abcDEF_123-abcDEF" />'
  assert.equal((await owner('search', 'PATCH', { title: 'short' })).status, 400); assert.equal((await owner('search', 'PATCH', { google: '"><script>' })).status, 400); assert.equal((await owner('search', 'PATCH', { share: 'constructor' })).status, 400)
  assert.equal((await owner('search', 'PATCH', { title: 'Ride <b>"Abuja"</b> & more by bike', share: 'jabi', google: tag })).status, 200)
  let t = await (await home()).text(); assert.ok(t.includes('<title>Ride &lt;b&gt;&quot;Abuja&quot;&lt;/b&gt; &amp; more by bike</title>')); assert.ok(t.includes('content="abcDEF_123-abcDEF_123-abcDEF"')); assert.ok(t.includes('jabi-lake-mall-abuja.jpg')); assert.ok(t.includes('name="ride-count"'))
  await owner('search', 'PATCH', { open: false }); let r = await home(); assert.match(r.headers.get('x-robots-tag'), /noindex/); assert.match(await r.text(), /name="robots" content="noindex"/); assert.match((await fetch(srv.at + '/places/wuse-market/')).headers.get('x-robots-tag'), /noindex/)
  await owner('search', 'PATCH', { open: true, title: '', google: '', share: 'game' }); r = await home(); assert.equal(r.headers.get('x-robots-tag'), null); t = await r.text(); assert.ok(t.includes('<title>Bike Abuja: Free 3D')); assert.ok(!t.includes('google-site-verification'))
  assert.equal((await owner('search/check', 'POST')).status, 400)
})
test('an owner can upload a share picture', async () => {
  const jpg = readFileSync(new URL('../public/ui/places/wuse-market-abuja.jpg', import.meta.url)), up = b => ({ picture: 'data:image/jpeg;base64,' + b.toString('base64') }), im = async () => /og:image" content="https:\/\/bikeabuja\.com([^"]*)/.exec(await (await fetch(srv.at + '/')).text())[1]
  assert.equal((await admin('search/picture', 'POST', up(jpg))).status, 403); assert.equal((await owner('search', 'PATCH', { share: 'own' })).status, 400)
  const small = Buffer.from(jpg), at = small.indexOf(Buffer.from([2, 0x76, 4, 0xb0])); small.writeUInt16BE(99, at)
  for (const bad of [Buffer.from('<svg onload=alert(1)>'.repeat(20)), jpg.subarray(0, 900), small]) assert.equal((await owner('search/picture', 'POST', up(bad))).status, 400)
  const a = await owner('search/picture', 'POST', up(jpg)); assert.equal(a.status, 200); const u = await im(); assert.equal(u, `/share-${a.d.own}.jpg`)
  const r = await fetch(srv.at + u); assert.equal(r.headers.get('content-type'), 'image/jpeg'); assert.deepEqual(Buffer.from(await r.arrayBuffer()), jpg)
  const b = await owner('search/picture', 'POST', up(readFileSync(new URL('../public/ui/places/jabi-lake-mall-abuja.jpg', import.meta.url)))); assert.notEqual(a.d.own, b.d.own); assert.equal((await fetch(srv.at + u)).status, 404)
  await owner('search', 'PATCH', { share: 'game' }); assert.match(await im(), /bike-abuja-game/); await owner('search', 'PATCH', { share: 'logo' }); assert.equal(await im(), '/ui/places/bike-abuja.jpg'); assert.equal((await owner('search', 'PATCH', { share: 'own' })).status, 200); await owner('search', 'PATCH', { share: 'game' })
})
test('the hub says which version it is, even when it refuses', async () => {
  const a = (await owner('state')).head.get('x-hub'), b = (await browser()('team')); assert.match(a, /^[0-9a-f]{12}$/); assert.equal(b.status, 401); assert.equal(b.head.get('x-hub'), a)
})
test('the Google tag goes on every page, and only a super admin sets it', async () => {
  const paste = `<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-ABC1234"></script>\n<script>\n  window.dataLayer = window.dataLayer || [];\n</script>`, get = async p => (await fetch(srv.at + p, { headers: { accept: 'text/html' } })).text(), set = (by, tag) => by('search', 'PATCH', { tag })
  const id = (await owner('roles', 'POST', { name: 'Search', perms: { search: 2 } })).d.id, l = await owner('team/invite', 'POST', { email: 'sam@demo.test', role: String(id) }), sam = browser(); await sam('link/use', 'POST', { token: l.d.link.split('/').pop(), name: 'Sam', password: C })
  assert.equal((await set(sam, paste)).status, 403); assert.equal((await owner('search')).d.tag, ''); assert.equal((await sam('search', 'PATCH', { share: 'game' })).status, 200)
  for (const bad of ['hello', '<script>alert(1)</script>', "GTM-ABC'+alert(1)", 'gtm-abc1234']) assert.equal((await set(owner, bad)).status, 400, bad)
  assert.equal((await set(owner, paste)).status, 200); assert.equal((await owner('search')).d.tag, 'GTM-ABC1234')
  for (const p of ['/', '/places/', '/places/wuse-market/', '/about/', '/nothing-here']) { const t = await get(p); assert.match(t, /<head>\n<script>\(function/, p); assert.equal(t.split('gtm.js?id=GTM-ABC1234').length, 2, p) }
  assert.match(await get('/privacy/'), /also uses a Google tag/); assert.ok(!(await get('/hub/')).includes('googletagmanager'))
  await set(owner, 'G-ABCDE12345'); assert.match(await get('/'), /gtag\('config','G-ABCDE12345'\).*gtag\/js\?id=G-ABCDE12345/)
  await set(owner, ''); for (const p of ['/', '/privacy/', '/nothing-here']) assert.ok(!/googletagmanager|also uses a Google tag/.test(await get(p)), p)
  const who = (await owner('team')).d.people.find(p => p.name === 'Sam').id; await owner('team/' + who, 'DELETE', {}); await owner('roles/' + id, 'DELETE', {})
})
test('header code goes on every page, and only real header code is taken', async () => {
  const get = async p => (await fetch(srv.at + p, { headers: { accept: 'text/html' } })).text(), set = (by, header) => by('search', 'PATCH', { header })
  const code = `<!-- Pixel $& $1 -->\n<meta name="msvalidate.01" content="A>B">\n<script>if (1 < 2) { window.x = "<b>" }</script>\n<noscript><img src="https://example.com/p.gif"></noscript>\n<link rel="preconnect" href="https://example.com">`
  assert.equal((await set(admin, code)).status, 403)
  for (const bad of ['hello', '<div>hi</div>', '<script>open', '</head><body>', '<meta name="a" content="b', '<!-- open', '<img src=x>', '<script>' + 'a'.repeat(10001) + '</script>']) assert.equal((await set(owner, bad)).status, 400, bad.slice(0, 30))
  assert.equal((await set(owner, code)).status, 200); assert.equal((await owner('search')).d.header, code)
  for (const p of ['/', '/places/', '/places/wuse-market/', '/bikes/', '/about/', '/nothing-here']) { const t = await get(p); assert.equal(t.split(code + '\n</head>').length, 2, p) }
  assert.match(await get('/privacy/'), /tools from other companies/); assert.ok(!(await get('/hub/')).includes('msvalidate'))
  await owner('search', 'PATCH', { tag: 'GTM-ABC1234' }); assert.equal((await set(owner, '<script src="https://www.googletagmanager.com/gtm.js?id=GTM-ABC1234"></script>')).status, 400); await owner('search', 'PATCH', { tag: '' })
  assert.equal((await set(owner, '<script>/*' + '"'.repeat(9900) + '*/</script>')).status, 200)
  await set(owner, ''); assert.ok(!/msvalidate|tools from other/.test(await get('/') + await get('/privacy/')))
})
test('credits, about and the legal pages are complete, and written without dashes', async () => {
  const { LEGAL } = await import('../src/legal.js'), { KEYS } = await import('../src/keys.js'), { FEATURES } = await import('./catalog.js')
  const get = async p => { const r = await fetch(srv.at + p); assert.equal(r.status, 200, p); return r.text() }, map = await get('/sitemap.xml')
  for (const f of LEGAL) { const x = f({ google: true, other: true }), t = await get(x.path); assert.match(map, new RegExp(x.path)); for (const [h, words] of x.sections) assert.ok(t.includes(`<h2>${h}</h2><div>`), h); assert.ok(!/[\u2013\u2014]| - |undefined|href=""/.test(x.name + x.desc + x.intro + x.sections.flat().join(' ')), x.path) }
  const credits = await get('/credits/'), models = readFileSync(new URL('../public/cars/LICENSE.txt', import.meta.url), 'utf8').match(/https:\/\/sketchfab\S+/g)
  assert.equal(models.length, 38); for (const m of models) assert.ok(credits.includes(m), m)
  const how = await get('/how-to-play/'); for (const [, what] of KEYS) assert.ok(how.includes(what), what)
  const game = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); for (const [, n] of game.matchAll(/count\.event\('([a-z]+)'/g)) assert.ok(FEATURES[n], n)
  await owner('settings', 'PATCH', { keep_days: 180 }); assert.match(await get('/privacy/'), /after 6 months/); await owner('settings', 'PATCH', { keep_days: 395 }); assert.match(await get('/privacy/'), /after 13 months/)
})
test('pausing someone signs them out at once', async () => {
  const id = (await owner('team')).d.people.find(p => p.name === 'Chi').id
  await owner('team/' + id, 'PATCH', { active: false }); assert.equal((await viewer('me')).status, 401); assert.equal((await viewer('login', 'POST', { email: 'chi@demo.test', password: C })).status, 401)
  await owner('team/' + id, 'PATCH', { active: true }); assert.equal((await viewer('login', 'POST', { email: 'chi@demo.test', password: C })).status, 200)
})
test('changing a password signs other devices out', async () => {
  const two = browser(); await two('login', 'POST', { email: 'bola@demo.test', password: B }); assert.equal((await two('me')).status, 200)
  assert.equal((await admin('me/password', 'POST', { current: 'nope', next: 'river-basket-orange-5' })).status, 403)
  assert.equal((await admin('me/password', 'POST', { current: B, next: 'river-basket-orange-5' })).status, 200)
  assert.equal((await two('me')).status, 401); assert.equal((await admin('me')).status, 200)
})
test('reset links: one use, and two-step still applies', async () => {
  const s = (await viewer('me/two-step/start', 'POST', { password: C })).d.secret, step = Math.floor(Date.now() / 30000)
  const codes = (await viewer('me/two-step/on', 'POST', { code: totp(s, step) })).d.codes; assert.equal(codes.length, 8)
  const x = browser(), who = { email: 'chi@demo.test', password: C }
  assert.equal((await x('login', 'POST', who)).d.needCode, true); assert.equal((await x('login', 'POST', { ...who, code: totp(s, step) })).status, 401, 'a used code is refused')
  assert.equal((await x('login', 'POST', { ...who, code: codes[0] })).status, 200); assert.equal((await browser()('login', 'POST', { ...who, code: codes[0] })).status, 401)
  const id = (await owner('team')).d.people.find(p => p.name === 'Chi').id, t = (await owner(`team/${id}/reset`, 'POST', {})).d.link.split('/').pop(), y = browser()
  assert.deepEqual((await y('link/use', 'POST', { token: t, password: 'paper-goat-window-6' })).d, { signIn: true }); assert.equal((await y('me')).status, 401); assert.equal((await x('me')).status, 401)
  assert.equal((await y('link/use', 'POST', { token: t, password: 'paper-goat-window-7' })).status, 404)
})
test('guessing passwords is stopped', async () => {
  const e = browser(); for (let i = 0; i < 5; i++) assert.equal((await e('login', 'POST', { email: 'ada@demo.test', password: 'wrong' + i })).status, 401)
  assert.equal((await e('login', 'POST', { email: 'ada@demo.test', password: A })).status, 429)
})
test('visits are counted, junk is not', async () => {
  assert.equal((await report({ ...base, ready: true, load: 6200, a: 20, rs: 15, rd: 90, area: 'Maitama', bike: 'bmx', areas: { Maitama: [15, 90], Atlantis: [15, 90], __proto__: [1, 1] }, streets: { 'Shehu Shagari Way': [10, 60], '<b>x</b>': [10, 60] }, bikes: { bmx: [15, 90, 8], tank: [9, 9, 9] }, riders: { girl: [15, 90], robot: [9, 9], constructor: [9, 9] }, cells: { '1,-30': 15, '900,900': 15 }, rides: [{ place: 'hilton', bike: 'bmx' }, { place: 'moon', bike: 'bmx' }], events: { bell: 3, 'rider:boy': 1, 'rider:robot': 1, 'time:Night': 1, 'time:<x>': 1, constructor: 5, hack: 5 }, errors: [{ m: 'Oops <script>', at: 'index.js' }] })).status, 204)
  const s = srv.db.get('SELECT * FROM sessions'); assert.deepEqual([s.country, s.device, s.os, s.browser, s.active, s.rides, s.ref, s.ready], ['NG', 'Phone', 'Android', 'Chrome', 20, 1, 'x.com', 1])
  assert.deepEqual([count('areas'), count('streets'), count('bikes'), count('riders'), count('cells'), count('events'), count('errors')], [1, 1, 1, 1, 1, 3, 1])
  await report({ ...base, a: 20 }); assert.equal(srv.db.get('SELECT active FROM sessions').active, 20, 'the same report twice counts once')
  await report({ ...base, q: 2, a: 99999, rs: 99999, rd: 9e9 }); const t = srv.db.get('SELECT * FROM sessions'); assert.ok(t.active <= 36 && t.dist <= 90 + 16 * 22, 'time cannot be made up')
  await report({ ...base, v: 'c'.repeat(24), q: 3, a: 5 }); assert.equal(srv.db.get('SELECT seq FROM sessions').seq, 2, 'nobody can add to another person’s visit')
  await report({ ...base, s: 'd'.repeat(24) }, 'Googlebot/2.1'); assert.equal(count('sessions'), 1)
  for (const m of ['nonsense', '[]', 'null', '{"v":1}']) assert.ok((await report(m)).status < 500); assert.equal((await report('x'.repeat(40000)).catch(() => ({ status: 413 }))).status, 413)
  await report({ ...base, s: 'd'.repeat(24), a: 10 }); assert.equal(srv.db.get('SELECT again FROM sessions WHERE id=?', 'd'.repeat(24)).again, 1)
  const o = (await owner('stats/overview')).d; assert.deepEqual([o.now.visitors, o.now.sessions, o.now.rides, o.areas[0].name, o.bikes[0].name], [1, 2, 1, 'Maitama', 'Garki 20 (BMX)'])
  const w = (await owner('stats/bikes')).d; assert.deepEqual([w.riders.map(r => [r.name, r.sessions]), w.ridden, w.swapped.map(r => [r.name, r.n])], [[['Girl', 1]], 1, [['Boy', 1]]])
  assert.equal((await owner('stats/overview?country=GH')).d.now.sessions, 0); assert.equal((await owner('live')).d.on, 2)
  assert.equal(JSON.stringify(srv.db.all('SELECT * FROM sessions')).includes('127.0.0.1'), false, 'no player address is stored')
})
test('counting can be switched off, and data erased', async () => {
  await owner('settings', 'PATCH', { collect: false }); await report({ ...base, s: 'e'.repeat(24) }); assert.equal(count('sessions'), 2); await owner('settings', 'PATCH', { collect: true })
  await report({ ...base, v: '9'.repeat(24), s: '8'.repeat(24), i: { ...base.i, source: '=HYPERLINK("http://x")' } }); assert.doesNotMatch((await owner('export')).d, /(^|,|\n)"?[=+@]/, 'a download cannot carry spreadsheet formulas'); srv.db.run('DELETE FROM sessions WHERE id=?', '8'.repeat(24))
  const c = await owner('export'); assert.match(c.head.get('content-type'), /csv/); assert.equal(c.d.trim().split('\r\n').length, 3)
  srv.db.run('UPDATE sessions SET started=started-200*86400000 WHERE id=?', S1); await owner('settings', 'PATCH', { keep_days: 90 }); assert.equal(count('sessions'), 1); assert.equal(count('rides') + count('riders'), 0)
  assert.equal((await owner('settings/erase', 'POST', { password: 'wrong' })).status, 403); assert.equal((await owner('settings/erase', 'POST', { password: A })).status, 200); assert.equal(count('sessions') + count('visitors'), 0); assert.ok(count('admins') === 3)
})
test('a locked-out owner can be rescued from the server', async () => {
  const { rescue } = await import('./rescue.js'); assert.equal(rescue(srv.db, 'nobody@demo.test'), null)
  const t = rescue(srv.db, 'ada@demo.test').split('/').pop(); assert.equal((await owner('me')).status, 401)
  assert.equal((await owner('link/use', 'POST', { token: t, password: 'copper-river-stool-4' })).status, 200); assert.equal((await owner('me')).status, 200)
})
test('pages come with safe headers, and private files stay private', async () => {
  const r = await fetch(srv.at + '/hub/'); assert.match(r.headers.get('content-security-policy'), /default-src 'none'/); assert.equal(r.headers.get('x-frame-options'), 'DENY'); assert.match(r.headers.get('x-robots-tag'), /noindex/)
  assert.match(await (await fetch(srv.at + '/')).text(), /name="ride-count"/)
  for (const p of ['/admin', '/admin/', '/server-data/demo.db', '/server/demo-login.json', '/hub/../server/db.js', '/hub/%2e%2e/package.json', '/hub/..%2fpackage.json', '/package.json']) assert.equal((await fetch(srv.at + p)).status, 404, p)
})
test('every file of the built game is served', { skip: !existsSync(new URL('../dist/index.html', import.meta.url)) }, async () => {
  const files = readdirSync(new URL('../dist/', import.meta.url), { recursive: true, withFileTypes: true }).filter(f => f.isFile() && !f.name.startsWith('.')), root = new URL('../dist', import.meta.url).pathname
  assert.ok(files.length > 100)
  for (const f of files) { const p = join(f.parentPath, f.name).slice(root.length), r = await fetch(srv.at + p, { method: 'HEAD' }); assert.equal(r.status, 200, p) }
})
test('the game can be locked, and the portal keeps its own sign-in', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lock-')), run = (lock, n) => start({ file: join(dir, n + '.db'), port: 0, quiet: true, lock }), as = p => ({ headers: { authorization: 'Basic ' + Buffer.from('x:' + p).toString('base64') } })
  const s = await run('paper:goat', 'a'), shut = await run('', 'b')
  try {
    const no = await fetch(s.at + '/'); assert.equal(no.status, 401); assert.match(no.headers.get('www-authenticate'), /^Basic/); assert.equal((await fetch(s.at + '/data/any.bin')).status, 401); assert.equal((await fetch(s.at + '/api/t', { method: 'POST', body: JSON.stringify(base), headers: { 'user-agent': UA } })).status, 204); assert.equal(s.db.get('SELECT count(*) n FROM sessions').n, 1, 'visits count behind the lock')
    assert.notEqual((await fetch(s.at + '/', as('paper:goat'))).status, 401); assert.equal((await fetch(s.at + '/healthz')).status, 200); assert.equal((await fetch(s.at + '/hub/')).status, 200)
    let last; for (let i = 0; i < 25; i++) last = (await fetch(s.at + '/', as('no' + i))).status; assert.equal(last, 429)
    assert.equal((await fetch(shut.at + '/')).status, 503); assert.equal((await fetch(shut.at + '/', as(''))).status, 503); assert.equal((await fetch(shut.at + '/hub/')).status, 200)
  } finally { await s.stop(); await shut.stop() }
})

test('a visitor behind Cloudflare is told apart, and nobody else can pretend to be one', async () => {
  const { visitor } = await import('./visitor.js'), h = (xff, cf) => ({ 'x-forwarded-for': xff, 'cf-connecting-ip': cf })
  assert.equal(visitor(h('172.70.1.2', '105.112.0.9'), '10.0.0.1', true), '105.112.0.9')
  assert.equal(visitor(h('2606:4700::5', '105.112.0.9'), '10.0.0.1', true), '105.112.0.9')
  assert.equal(visitor(h('8.8.8.8', '105.112.0.9'), '10.0.0.1', true), '8.8.8.8')
  assert.equal(visitor(h('172.70.1.2, 8.8.8.8', '1.1.1.1'), '10.0.0.1', true), '8.8.8.8')
  assert.equal(visitor(h('172.70.1.2', 'nonsense'), '10.0.0.1', true), '172.70.1.2')
  assert.equal(visitor(h('172.70.1.2', '105.112.0.9'), '127.0.0.1', false), '127.0.0.1')
  assert.equal(visitor({}, '10.0.0.1', true), '10.0.0.1')
})

test('the car sizes the game knows from the start match the car files', async () => {
  const { gunzipSync } = await import('node:zlib'), dir = new URL('../public/cars/', import.meta.url)
  const { SIZE, FIRST, LATER } = await import('../src/cars.js'), all = [...FIRST, ...LATER()]
  assert.deepEqual(Object.keys(SIZE).sort(), all.sort())
  for (const k of all) {
    let b = readFileSync(new URL(k + '.bin', dir)); if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b)
    const h = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()); assert.deepEqual(SIZE[k], [h.L, h.W, h.H], k)
  }
})

test('the packed crowd is the same crowd', async () => {
  const { unpackPerson } = await import('../src/crowd.js')
  const open = p => { const b = new Uint8Array(readFileSync(new URL(p, import.meta.url))), L = new DataView(b.buffer).getUint32(0, true); return { b, h: JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + L))), o: 4 + L } }
  const src = open('../tools/source/people.bin'), packs = ['first', 'more'].map(k => open(`../public/people/${k}.bin`)), take = (K, at, n) => new K(src.b.slice(src.o + at, src.o + at + n * K.BYTES_PER_ELEMENT).buffer)
  assert.deepEqual(packs.flatMap(p => p.h.fit.map(f => f.name)).sort(), src.h.fit.map(f => f.name).sort())
  for (const p of packs) for (const f of p.h.fit) f.lod.forEach((l, li) => {
    const s = src.h.fit.find(q => q.name === f.name).lod[li], u = unpackPerson(p.b, p.o + l.at, l.n, l.i), idx = take(Uint16Array, s.idx, s.i), pos = take(Float32Array, s.pos, s.n * 3)
    assert.equal(l.n, s.n); assert.equal(l.i, s.i)
    const four = [['nor', Int8Array, 4], ['uv', Uint16Array, 2], ['bi', Uint8Array, 4], ['bw', Uint8Array, 4], ['fd', Int8Array, 4]].map(([k, K, c]) => [u[k], take(K, s[k], s.n * c), c])
    let worst = 0, wrong = 0
    for (let i = 0; i < s.i; i++) { const a = u.idx[i], b = idx[i]; for (let j = 0; j < 3; j++) worst = Math.max(worst, Math.abs(u.pos[a * 3 + j] - pos[b * 3 + j])); for (const [x, y, c] of four) for (let j = 0; j < c; j++) if (x[a * c + j] !== y[b * c + j]) wrong++ }
    assert.equal(wrong, 0, f.name); assert.ok(worst < .0001, f.name + ' ' + worst)
  })
})

test('weak devices are recognised, good ones are left alone', async () => {
  globalThis.localStorage ??= { getItem: () => null, setItem() {} }
  const { weakBy } = await import('../src/light.js')
  for (const a of [['Google SwiftShader', 8, 8], ['ANGLE (Intel, Intel(R) HD Graphics 4000 Direct3D11)', 8, 4], ['Mali-T860', 4, 8], ['Adreno (TM) 506', 4, 8], ['ANGLE (Intel, Intel(R) UHD Graphics 600)', 4, 4], ['Apple GPU', undefined, 2]]) assert.ok(weakBy(...a), a[0])
  for (const a of [['ANGLE (Apple, ANGLE Metal Renderer: Apple M1)', 8, 8], ['Apple GPU', undefined, 6], ['ANGLE (NVIDIA GeForce RTX 3060)', 8, 12], ['Adreno (TM) 740', 8, 8], ['Mali-G78', 8, 8], ['ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)', 8, 8], ['', undefined, undefined]]) assert.ok(!weakBy(...a), a[0])
})
test('search engines: pages, links, pictures and structured details', { skip: !existsSync(new URL('../dist/index.html', import.meta.url)) && 'build the game first' }, async () => {
  const page = async (p, head = { accept: 'text/html' }) => { const r = await fetch(srv.at + p, { headers: head, redirect: 'manual' }); return { code: r.status, to: r.headers.get('location'), robots: r.headers.get('x-robots-tag'), type: r.headers.get('content-type'), t: await r.text() } }
  const map = await page('/sitemap.xml'), locs = [...map.t.matchAll(/<loc>https:\/\/bikeabuja\.com([^<]*)<\/loc>/g)].map(m => m[1]); assert.match(map.type, /xml/); assert.equal(locs.length, 30); assert.equal(new Set(locs).size, 30)
  const names = new Set, words = new Set, links = new Set, pics = new Set([...map.t.matchAll(/<image:loc>https:\/\/bikeabuja\.com([^<]*)/g)].map(m => m[1]))
  for (const p of locs) {
    const { code, t, robots } = await page(p); assert.equal(code, 200, p); assert.equal(robots, null)
    const title = /<title>(.*?)<\/title>/.exec(t)[1], desc = /<meta name="description" content="(.*?)">/.exec(t)[1]
    assert.ok(title.length >= 20 && title.length <= 62, `${p} title ${title.length}`); assert.ok(desc.length >= 90 && desc.length <= 162, `${p} description ${desc.length}`)
    assert.ok(!names.has(title) && !words.has(desc), p); names.add(title); words.add(desc)
    assert.equal(t.match(/<h1/g).length, 1, p); assert.equal(t.match(/rel="canonical"/g).length, 1); assert.ok(t.includes(`<link rel="canonical" href="https://bikeabuja.com${p}">`), p); assert.ok(!t.includes('<!--seo'), p)
    const g = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(t)[1])['@graph']; assert.ok(g.some(x => x['@type'] === 'WebSite')); if (p !== '/') assert.equal(g.find(x => x['@type'] === 'BreadcrumbList').itemListElement.at(-1).item, 'https://bikeabuja.com' + p)
    for (const [, a] of t.matchAll(/href="(\/[^"#]*)"/g)) links.add(a); for (const [, a] of t.matchAll(/(?:src|content)="(?:https:\/\/bikeabuja\.com)?(\/[^"]*\.(?:webp|jpg|png))"/g)) pics.add(a)
    for (const [, a] of t.matchAll(/srcset="([^"]*)"/g)) for (const u of a.split(',')) if (u.includes('/ui/')) pics.add(u.trim().split(' ')[0])
    for (const [i] of t.matchAll(/<img [^>]*>/g)) assert.match(i, / alt="/, p)
  }
  for (const a of [...links, ...pics]) assert.equal((await fetch(srv.at + a, { redirect: 'manual' })).status, 200, a)
  for (const k of Object.keys(PLACES).filter(k => k !== 'map' && k !== 'hidden')) assert.ok(links.has('/?from=' + k), k)
  const { HIDDEN_NAMES } = { HIDDEN_NAMES: [...readFileSync(new URL('../src/hidden.js', import.meta.url), 'utf8').matchAll(/\bn(?:ame)?:'([^']+)'/g)].map(m => m[1]) }; for (const p of locs) { const { t } = await page(p); for (const n of HIDDEN_NAMES) assert.ok(!t.includes(n), `${p} gives away ${n}`) }
  const rb = await page('/robots.txt'); assert.match(rb.t, /Sitemap: https:\/\/bikeabuja\.com\/sitemap\.xml/); assert.ok(!rb.t.includes('hub')); assert.equal(blocksAll(rb.t), false); assert.equal(blocksAll('User-agent: *\nDisallow: /'), true); assert.equal(blocksAll('User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /'), false)
  assert.equal((await page('/places')).to, '/places/'); assert.equal((await page('/index.html?utm_source=x')).to, '/?utm_source=x')
  const no = await page('/nowhere'); assert.equal(no.code, 404); assert.match(no.t, /There is no road here/); assert.match(no.t, /content="noindex"/); assert.match((await page('/nowhere.js', {})).type, /plain/)
  assert.match((await page('/hub/')).robots, /noindex/); assert.equal((await page('/favicon.ico')).code, 200); assert.equal(JSON.parse((await page('/site.webmanifest')).t).name, 'Bike Abuja')
})
test('www leads to the main address', async () => {
  const w = await start({ file: ':memory:', port: 0, quiet: true, publicUrl: 'https://ride.example' }), { request } = await import('node:http')
  const go = (path, host) => new Promise(ok => request(w.at + path, { headers: { host } }, r => { r.resume(); ok([r.statusCode, r.headers.location]) }).end())
  assert.deepEqual(await go('/places/?a=1', 'www.ride.example'), [301, 'https://ride.example/places/?a=1']); assert.deepEqual(await go('//evil.example/x', 'www.ride.example').then(r => r[1].startsWith('https://ride.example/')), true)
  assert.equal((await go('/robots.txt', 'ride.example'))[0], 200); assert.equal((await go('/healthz', 'www.ride.example'))[0], 200); await w.stop()
})

test('streets on the hub map lie where the game has them', () => {
  const { box, roads } = roadLines(); let lo = 1e9, hi = -1e9; for (const r of roads) for (let i = 1; i < r.length; i += 2) { lo = Math.min(lo, r[i]); hi = Math.max(hi, r[i]) }
  assert.ok(lo <= box[0] && hi >= box[1] && Math.abs(lo + hi - box[0] - box[1]) < 600, `${lo} to ${hi}`)
})
test('what happens on the road is counted, and made-up values are not', () => {
  const db = openDb(':memory:'), now = Date.now(), V2 = 'e'.repeat(24), S2 = 'f'.repeat(24), head = { 'user-agent': UA }
  collect(db, { v: V2, s: S2, q: 1, i: { tz: 'Africa/Lagos' }, a: 5, at: [100.4, -200], ready: true, events: { 'found:suya': 1, 'found:gold': 1, 'hit:car': 2, 'hit:': 1, red: 1, 'visit:wash': 1, 'light:on': 1, found: 1 } }, head, '', now)
  assert.deepEqual(db.all('SELECT name, value, n FROM events ORDER BY name, value').map(r => ({ ...r })), [{ name: 'found', value: 'suya', n: 1 }, { name: 'hit', value: 'car', n: 2 }, { name: 'light', value: 'on', n: 1 }, { name: 'red', value: '', n: 1 }, { name: 'visit', value: 'wash', n: 1 }])
  const S = stats(db), f = readFilter(new URLSearchParams()), m = S.pages.moments(f); assert.equal(m.found.length, 12); assert.equal(m.found[0].key, 'suya'); assert.equal(m.now.hit.n, 2); assert.equal(m.before.hit.n, 0)
  const l = S.live().list[0]; assert.deepEqual([l.x, l.z], [100, -200]); assert.ok(!S.pages.behaviour(f).features.some(r => /Bumped|red light/.test(r.name)))
  const src = readFileSync(new URL('../src/hidden.js', import.meta.url), 'utf8'); for (const k in HIDDEN) assert.ok(src.includes(`{k:'${k}',n:'${HIDDEN[k]}'`), k); db.close()
})
test('alerts ring once, for the right people', () => {
  const db = openDb(':memory:'), bell = makeAlerts(db), t0 = Date.now(), yes = () => true, me = { name: 'Ada', alerts_off: '', alerts_seen: 0, created: 0 }, uid = n => String(n).padStart(24, '0')
  const come = (n, more) => collect(db, { v: uid(n), s: uid(n + 5000), q: 1, i: { tz: 'Africa/Lagos', ...more?.i }, a: 1, ready: true, ...more }, { 'user-agent': UA }, '')
  for (let i = 0; i < 12; i++) come(i); bell.check(); assert.equal(bell.list(me, yes).items.length, 0) // what was already true stays silent
  come(20, { i: { tz: 'Africa/Accra' } }); bell.check(); bell.check(); assert.deepEqual(bell.list(me, yes).items.map(a => a.title).filter(t => /Ghana/.test(t)), ['First visit from Ghana'])
  for (let i = 30; i < 32; i++) come(i, { errors: [{ m: '<b>Oops</b>', at: 'x.js' }] }); bell.check(); const e = bell.list(me, yes).items.find(a => a.kind === 'health'); assert.equal(e.level, 'bad')
  assert.ok(!bell.list(me, (_, area) => area !== 'health').items.some(a => a.kind === 'health')); assert.ok(!bell.list({ ...me, alerts_off: 'health' }, yes).items.some(a => a.kind === 'health'))
  for (let i = 0; i < 4; i++) db.log('Bola', 'Failed sign-in', 'Wrong password'); db.log('Ada', 'Changed a role', 'x'); bell.check()
  const l = bell.list(me, yes); assert.equal(l.items.filter(a => a.kind === 'security').length, 1); assert.ok(!l.items.some(a => /Ada changed/.test(a.title))); assert.equal(bell.list({ ...me, name: 'Chi' }, yes).items.filter(a => /Ada changed/.test(a.title)).length, 1)
  assert.equal(bell.list({ ...me, alerts_seen: l.items[0].id }, yes).unseen, 0)
  for (let i = 0; i < 40; i++) for (const j of [0, 1]) come(100 + i * 2 + j, { errors: [{ m: 'spam ' + i }] }); bell.check(); assert.ok(bell.list(me, yes).items.filter(a => a.kind === 'health').length <= 12); db.close()
})
test('profile pictures: your own only, a real picture only, seen only by those who may see the team', async () => {
  const jpg = (w, h) => { const b = Buffer.alloc(400); b.set([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255]); b.set([0xff, 0xd9], 398); return 'data:image/jpeg;base64,' + b.toString('base64') }
  const mail = 'pic@demo.test', run = await start({ file: ':memory:', port: 0, quiet: true })
  try {
    const go = (path, method = 'GET', body, ck) => fetch(run.at + '/api/admin/' + path, { method, headers: { 'X-Portal': '1', 'Content-Type': 'application/json', ...(ck ? { cookie: ck } : {}) }, body: body && JSON.stringify(body) })
    const r = await go('setup', 'POST', { name: 'Ada', email: mail, password: A, code: run.setupCode }), ck = r.headers.get('set-cookie').split(';')[0], id = (await r.json()).me.id
    assert.equal((await go('me/photo', 'POST', { picture: jpg(256, 256) })).status, 401); assert.equal((await go('me/photo', 'POST', { picture: jpg(300, 256) }, ck)).status, 400); assert.equal((await go('me/photo', 'POST', { picture: 'data:image/svg+xml;base64,PHN2Zz4=' }, ck)).status, 400)
    const up = await (await go('me/photo', 'POST', { picture: jpg(256, 256) }, ck)).json(); assert.ok(up.me.photo)
    const p = await go('photo/' + id, 'GET', null, ck); assert.equal(p.headers.get('content-type'), 'image/jpeg'); assert.equal((await p.arrayBuffer()).byteLength, 400); assert.equal((await go('photo/' + id)).status, 401)
    const last = run.db.get('SELECT last FROM logins').last; run.db.run('UPDATE logins SET last=?', last - 3e5); await go('alerts', 'GET', null, ck); assert.equal(run.db.get('SELECT last FROM logins').last, last - 3e5) // the bell does not keep someone signed in
    assert.equal((await go('me/photo', 'DELETE', {}, ck)).status, 200); assert.equal((await go('photo/' + id, 'GET', null, ck)).status, 404)
  } finally { await run.stop() }
})
