import test from 'node:test'; import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, existsSync, readdirSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'
import { start } from './index.js'; import { totp, passwordProblem } from './auth.js'; import { PLACES, BIKES } from './catalog.js'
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
  const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), start = /const START=(\[\[.*?\]\]);/s.exec(src)[1].replaceAll("'", '"')
  for (const [k, n] of JSON.parse(start)) assert.equal(PLACES[k], n)
  const cy = readFileSync(new URL('../src/cycles.js', import.meta.url), 'utf8'); for (const k in BIKES) assert.match(cy, new RegExp(k + ":\\{name:'" + BIKES[k].split(' (')[0]))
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
test('invitations work once and roles hold', async () => {
  const inv = async (by, email, role) => (await by('team/invite', 'POST', { email, role }))
  const l = await inv(owner, 'bola@demo.test', 'admin'), t = l.d.link.split('/').pop()
  assert.equal((await admin('link/check', 'POST', { token: t })).d.role, 'admin')
  assert.equal((await admin('link/use', 'POST', { token: t, name: 'Bola', password: B })).status, 200)
  assert.equal((await browser()('link/use', 'POST', { token: t, name: 'Eve', password: B })).status, 404)
  assert.equal((await inv(admin, 'boss@demo.test', 'owner')).status, 403)
  const v = await inv(admin, 'chi@demo.test', 'viewer'); assert.equal((await viewer('link/use', 'POST', { token: v.d.link.split('/').pop(), name: 'Chi', password: C })).status, 200)
  assert.equal((await viewer('stats/overview')).status, 200)
  for (const [p, m] of [['export'], ['settings'], ['activity'], ['team/invite', 'POST'], ['team/1', 'DELETE']]) assert.equal((await viewer(p, m, m ? {} : undefined)).status, 403, p)
  const ids = Object.fromEntries((await owner('team')).d.people.map(p => [p.name, p.id]))
  assert.equal((await admin('team/' + ids.Ada, 'DELETE', {})).status, 403); assert.equal((await admin('team/' + ids.Ada + '/reset', 'POST', {})).status, 403)
  assert.equal((await admin('team/' + ids.Chi, 'PATCH', { role: 'owner' })).status, 403); assert.equal((await admin('settings', 'PATCH', { keep_days: 90 })).status, 403)
  assert.equal((await owner('team/' + ids.Ada, 'DELETE', {})).status, 400)
  assert.equal(JSON.stringify((await owner('team')).d).includes('s1$'), false)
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
  assert.equal((await report({ ...base, ready: true, load: 6200, a: 20, rs: 15, rd: 90, area: 'Maitama', bike: 'bmx', areas: { Maitama: [15, 90], Atlantis: [15, 90], __proto__: [1, 1] }, streets: { 'Shehu Shagari Way': [10, 60], '<b>x</b>': [10, 60] }, bikes: { bmx: [15, 90, 8], tank: [9, 9, 9] }, cells: { '1,-30': 15, '900,900': 15 }, rides: [{ place: 'hilton', bike: 'bmx' }, { place: 'moon', bike: 'bmx' }], events: { bell: 3, 'time:Night': 1, 'time:<x>': 1, constructor: 5, hack: 5 }, errors: [{ m: 'Oops <script>', at: 'index.js' }] })).status, 204)
  const s = srv.db.get('SELECT * FROM sessions'); assert.deepEqual([s.country, s.device, s.os, s.browser, s.active, s.rides, s.ref, s.ready], ['NG', 'Phone', 'Android', 'Chrome', 20, 1, 'x.com', 1])
  assert.deepEqual([count('areas'), count('streets'), count('bikes'), count('cells'), count('events'), count('errors')], [1, 1, 1, 1, 2, 1])
  await report({ ...base, a: 20 }); assert.equal(srv.db.get('SELECT active FROM sessions').active, 20, 'the same report twice counts once')
  await report({ ...base, q: 2, a: 99999, rs: 99999, rd: 9e9 }); const t = srv.db.get('SELECT * FROM sessions'); assert.ok(t.active <= 36 && t.dist <= 90 + 16 * 22, 'time cannot be made up')
  await report({ ...base, v: 'c'.repeat(24), q: 3, a: 5 }); assert.equal(srv.db.get('SELECT seq FROM sessions').seq, 2, 'nobody can add to another person’s visit')
  await report({ ...base, s: 'd'.repeat(24) }, 'Googlebot/2.1'); assert.equal(count('sessions'), 1)
  for (const m of ['nonsense', '[]', 'null', '{"v":1}']) assert.ok((await report(m)).status < 500); assert.equal((await report('x'.repeat(40000)).catch(() => ({ status: 413 }))).status, 413)
  await report({ ...base, s: 'd'.repeat(24), a: 10 }); assert.equal(srv.db.get('SELECT again FROM sessions WHERE id=?', 'd'.repeat(24)).again, 1)
  const o = (await owner('stats/overview')).d; assert.deepEqual([o.now.visitors, o.now.sessions, o.now.rides, o.areas[0].name, o.bikes[0].name], [1, 2, 1, 'Maitama', 'Garki 20 (BMX)'])
  assert.equal((await owner('stats/overview?country=GH')).d.now.sessions, 0); assert.equal((await owner('live')).d.on, 2)
  assert.equal(JSON.stringify(srv.db.all('SELECT * FROM sessions')).includes('127.0.0.1'), false, 'no player address is stored')
})
test('counting can be switched off, and data erased', async () => {
  await owner('settings', 'PATCH', { collect: false }); await report({ ...base, s: 'e'.repeat(24) }); assert.equal(count('sessions'), 2); await owner('settings', 'PATCH', { collect: true })
  await report({ ...base, v: '9'.repeat(24), s: '8'.repeat(24), i: { ...base.i, source: '=HYPERLINK("http://x")' } }); assert.doesNotMatch((await owner('export')).d, /(^|,|\n)"?[=+@]/, 'a download cannot carry spreadsheet formulas'); srv.db.run('DELETE FROM sessions WHERE id=?', '8'.repeat(24))
  const c = await owner('export'); assert.match(c.head.get('content-type'), /csv/); assert.equal(c.d.trim().split('\r\n').length, 3)
  srv.db.run('UPDATE sessions SET started=started-200*86400000 WHERE id=?', S1); await owner('settings', 'PATCH', { keep_days: 90 }); assert.equal(count('sessions'), 1); assert.equal(count('rides'), 0)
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
