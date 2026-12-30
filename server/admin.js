// The portal's own requests: signing in, profiles, the team, settings and the figures.
import { sha, token, hashPassword, checkPassword, passwordProblem, newSecret, checkTotp, recoveryCodes, limiter } from './auth.js'
import { stats, readFilter } from './stats.js'
import { roadLines } from './catalog.js'

const IDLE = 12 * 3600e3, LONGEST = 14 * 864e5, INVITE = 7 * 864e5, RESET = 3600e3
export class Stop extends Error { constructor(code, msg, more) { super(msg); this.code = code; this.more = more } }
const RANK = { viewer: 0, admin: 1, owner: 2 }, ROLES = Object.keys(RANK)

export function adminApi(db, { demo, setupCode, secure }) {
  const S = stats(db), tries = limiter(5, 15 * 60e3), ipTries = limiter(30, 15 * 60e3), linkTries = limiter(30, 15 * 60e3), cookie = 'ride_admin'
  let map
  const setCookie = (v, age, https) => `${https ? '__Host-' : ''}${cookie}=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${https ? '; Secure' : ''}`
  const readCookie = (r, https) => { const n = (https ? '__Host-' : '') + cookie + '='; return (r.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(n))?.slice(n.length) }
  const email = v => { v = String(v || '').trim().toLowerCase(); if (v.length > 200 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v)) throw new Stop(400, 'Enter a valid email address.'); return v }
  const name = v => { v = String(v || '').replace(/[\u0000-\u001f<>]/g, '').trim(); if (!v || v.length > 80) throw new Stop(400, 'Enter a name of up to 80 characters.'); return v }
  const safe = (pw, e, n) => { const p = passwordProblem(pw, e, n); if (p) throw new Stop(400, p) }
  const role = v => { if (!ROLES.includes(v)) throw new Stop(400, 'Choose a role.'); return v }
  const owners = () => db.get("SELECT count(*) n FROM admins WHERE role='owner' AND active=1").n
  const wait = s => new Stop(429, `Too many tries. Wait ${Math.ceil(s / 60)} minute${s > 60 ? 's' : ''} and try again.`)
  const card = a => ({ id: a.id, email: a.email, name: a.name, role: a.role, active: !!a.active, twoStep: !!a.totp, created: a.created, seen: a.seen })

  function signIn(ctx, a) {
    const t = token(), now = Date.now()
    db.run('INSERT INTO logins(token,admin,created,last,ip,agent) VALUES(?,?,?,?,?,?)', sha(t), a.id, now, now, ctx.ip, String(ctx.req.headers['user-agent'] || '').slice(0, 300))
    db.run('UPDATE admins SET seen=? WHERE id=?', now, a.id)
    ctx.cookie = setCookie(t, LONGEST / 1000, ctx.https)
  }
  function who(ctx) {
    const t = readCookie(ctx.req, ctx.https); if (!t) return null
    const now = Date.now(), l = db.get('SELECT * FROM logins WHERE token=?', sha(t)); if (!l) return null
    if (now - l.last > IDLE || now - l.created > LONGEST) { db.run('DELETE FROM logins WHERE id=?', l.id); return null }
    const a = db.get('SELECT * FROM admins WHERE id=? AND active=1', l.admin); if (!a) return null
    if (now - l.last > 6e4) { db.run('UPDATE logins SET last=?, ip=? WHERE id=?', now, ctx.ip, l.id); db.run('UPDATE admins SET seen=? WHERE id=?', now, a.id) }
    return { ...a, login: l.id }
  }
  // sensitive changes ask for the password again; the same limits as signing in apply
  async function confirm(ctx, me, pw) {
    const k = 'again:' + me.id, b = tries.blocked(k); if (b) throw wait(b)
    if (!await checkPassword(pw || '', me.pass)) { tries.hit(k); db.log(me.name, 'Wrong password when confirming a change', '', ctx.ip); throw new Stop(403, 'That is not your current password.') }
    tries.clear(k)
  }
  const makeLink = (kind, { mail, r, admin }, me) => {
    const t = token(), now = Date.now(), life = kind === 'invite' ? INVITE : RESET
    if (kind === 'invite') db.run("DELETE FROM links WHERE kind='invite' AND email=?", mail); else db.run("DELETE FROM links WHERE kind='reset' AND admin=?", admin)
    db.run('INSERT INTO links(kind,token,email,role,admin,by_id,by_name,created,expires) VALUES(?,?,?,?,?,?,?,?,?)', kind, sha(t), mail, r || null, admin || null, me.id, me.name, now, now + life)
    return { link: `/admin/#/${kind}/${t}`, email: mail, expires: now + life }
  }
  const findLink = (ctx, t) => {
    const b = linkTries.blocked(ctx.ip); if (b) throw wait(b)
    const l = typeof t === 'string' && db.get('SELECT * FROM links WHERE token=? AND expires>?', sha(t), Date.now())
    if (!l) { linkTries.hit(ctx.ip); throw new Stop(404, 'This link has expired or was already used. Ask for a new one.') }
    return l
  }
  const canManage = (me, r) => { if (RANK[me.role] < 1 || RANK[r] > RANK[me.role]) throw new Stop(403, 'Your role does not allow that.') }
  const member = (me, id) => { const a = db.get('SELECT * FROM admins WHERE id=?', Number(id)); if (!a) throw new Stop(404, 'That person is no longer on the team.'); canManage(me, a.role); return a }
  const keepOwner = a => { if (a.role === 'owner' && a.active && owners() < 2) throw new Stop(409, 'The portal needs at least one owner. Make someone else an owner first.') }

  // [method, path, least role ('' = signed out is fine), handler]
  const routes = [
    ['GET', 'state', '', (c, me) => ({ setup: !db.get('SELECT 1 FROM admins'), demo, me: me && card(me) })],
    ['POST', 'setup', '', async (c, _, b) => {
      if (db.get('SELECT 1 FROM admins')) throw new Stop(409, 'The portal is already set up. Sign in instead.')
      const w = tries.blocked('setup'); if (w) throw wait(w)
      if (!setupCode || sha(String(b.code || '').trim().toUpperCase()) !== sha(setupCode)) { tries.hit('setup'); throw new Stop(403, 'That setup code is not right. It is shown in the window where the server is running.') }
      const e = email(b.email), n = name(b.name); safe(b.password, e, n)
      const pass = await hashPassword(b.password), now = Date.now()
      const id = db.tx(() => { if (db.get('SELECT 1 FROM admins')) throw new Stop(409, 'The portal is already set up.'); return db.run("INSERT INTO admins(email,name,role,pass,pass_at,created) VALUES(?,?,'owner',?,?,?)", e, n, pass, now, now).lastInsertRowid })
      db.log(n, 'Set up the portal', '', c.ip); const a = db.get('SELECT * FROM admins WHERE id=?', id); signIn(c, a); return { me: card(a) }
    }],
    ['POST', 'login', '', async (c, _, b) => {
      const e = String(b.email || '').trim().toLowerCase().slice(0, 200), k = c.ip + '|' + e, w = tries.blocked(k) || ipTries.blocked(c.ip); if (w) throw wait(w)
      const a = db.get('SELECT * FROM admins WHERE email=? AND active=1', e), good = await checkPassword(b.password || '', a?.pass)
      const fail = m => { tries.hit(k); ipTries.hit(c.ip); if (a) db.log(a.name, 'Failed sign-in', m, c.ip) }
      if (!a || !good) { fail('Wrong password'); throw new Stop(401, 'That email and password do not match.') }
      if (a.totp) {
        const code = String(b.code || '').trim().toLowerCase(); if (!code) return { needCode: true }
        const step = checkTotp(a.totp, code, a.totp_step), codes = JSON.parse(a.recovery), h = sha(code)
        if (step) db.run('UPDATE admins SET totp_step=? WHERE id=?', step, a.id)
        else if (codes.includes(h)) { db.run('UPDATE admins SET recovery=? WHERE id=?', JSON.stringify(codes.filter(x => x !== h)), a.id); db.log(a.name, 'Used a recovery code', `${codes.length - 1} left`, c.ip) }
        else { fail('Wrong two-step code'); throw new Stop(401, 'That code is not right. Codes change every 30 seconds.', { needCode: true }) }
      }
      tries.clear(k); signIn(c, a); db.log(a.name, 'Signed in', '', c.ip); return { me: card(a) }
    }],
    ['POST', 'logout', 'viewer', (c, me) => { db.run('DELETE FROM logins WHERE id=?', me.login); c.cookie = setCookie('', 0, c.https); return {} }],
    ['POST', 'link/check', '', (c, _, b) => { const l = findLink(c, b.token); return { kind: l.kind, email: l.email, role: l.role, by: l.by_name } }],
    ['POST', 'link/use', '', async (c, _, b) => {
      let l = findLink(c, b.token)
      const old = l.admin && db.get('SELECT * FROM admins WHERE id=? AND active=1', l.admin); if (l.kind === 'reset' && !old) throw new Stop(404, 'That account is no longer active.')
      const n = l.kind === 'invite' ? name(b.name) : old.name; safe(b.password, l.email, n)
      const pass = await hashPassword(b.password), now = Date.now()
      const id = db.tx(() => {
        l = findLink(c, b.token); db.run('DELETE FROM links WHERE id=?', l.id)
        if (l.kind === 'reset') { db.run('UPDATE admins SET pass=?, pass_at=? WHERE id=?', pass, now, old.id); db.run('DELETE FROM logins WHERE admin=?', old.id); return old.id }
        if (db.get('SELECT 1 FROM admins WHERE email=?', l.email)) throw new Stop(409, 'That email already has an account.')
        return db.run('INSERT INTO admins(email,name,role,pass,pass_at,created) VALUES(?,?,?,?,?,?)', l.email, n, l.role, pass, now, now).lastInsertRowid
      })
      const a = db.get('SELECT * FROM admins WHERE id=?', id); db.log(a.name, l.kind === 'invite' ? 'Accepted an invitation' : 'Reset their password with a link', l.kind === 'invite' ? `Role: ${a.role}` : '', c.ip)
      if (a.totp) return { signIn: true } // a reset link does not get round two-step sign-in
      signIn(c, a); return { me: card(a) }
    }],

    ['GET', 'me', 'viewer', (c, me) => ({ me: card(me), passwordChanged: me.pass_at, recoveryLeft: JSON.parse(me.recovery).length, sessions: db.all('SELECT id,created,last,ip,agent FROM logins WHERE admin=? ORDER BY last DESC', me.id).map(l => ({ ...l, current: l.id === me.login })) })],
    ['PATCH', 'me', 'viewer', async (c, me, b) => {
      const n = name(b.name), e = email(b.email)
      if (e !== me.email.toLowerCase()) { await confirm(c, me, b.password); if (db.get('SELECT 1 FROM admins WHERE email=? AND id<>?', e, me.id)) throw new Stop(409, 'Another account uses that email.'); db.log(me.name, 'Changed their email', '', c.ip) }
      db.run('UPDATE admins SET name=?, email=? WHERE id=?', n, e, me.id); if (n !== me.name) db.log(n, 'Changed their name', `Was ${me.name}`, c.ip)
      return { me: card(db.get('SELECT * FROM admins WHERE id=?', me.id)) }
    }],
    ['POST', 'me/password', 'viewer', async (c, me, b) => {
      await confirm(c, me, b.current); safe(b.next, me.email, me.name); if (b.next === b.current) throw new Stop(400, 'Choose a password you are not using now.')
      const pass = await hashPassword(b.next); db.tx(() => { db.run('UPDATE admins SET pass=?, pass_at=? WHERE id=?', pass, Date.now(), me.id); db.run('DELETE FROM logins WHERE admin=? AND id<>?', me.id, me.login); db.run('DELETE FROM links WHERE admin=?', me.id) })
      db.log(me.name, 'Changed their password', 'Other devices were signed out', c.ip); return {}
    }],
    ['POST', 'me/two-step/start', 'viewer', async (c, me, b) => { if (me.totp) throw new Stop(409, 'Two-step sign-in is already on.'); await confirm(c, me, b.password); const s = newSecret(); db.run('UPDATE admins SET totp_new=? WHERE id=?', s, me.id); return { secret: s, url: `otpauth://totp/${encodeURIComponent('Abuja Ride:' + me.email)}?secret=${s}&issuer=${encodeURIComponent('Abuja Ride')}` } }],
    ['POST', 'me/two-step/on', 'viewer', (c, me, b) => {
      const k = 'two:' + me.id, w = tries.blocked(k); if (w) throw wait(w); if (!me.totp_new) throw new Stop(400, 'Start again.')
      const step = checkTotp(me.totp_new, b.code); if (!step) { tries.hit(k); throw new Stop(400, 'That code is not right. Check the time on your phone is set automatically.') }
      const codes = recoveryCodes(); db.run('UPDATE admins SET totp=totp_new, totp_new=NULL, totp_step=?, recovery=? WHERE id=?', step, JSON.stringify(codes.map(sha)), me.id); db.log(me.name, 'Turned on two-step sign-in', '', c.ip); return { codes }
    }],
    ['POST', 'me/two-step/off', 'viewer', async (c, me, b) => { await confirm(c, me, b.password); db.run("UPDATE admins SET totp=NULL, totp_new=NULL, recovery='[]' WHERE id=?", me.id); db.log(me.name, 'Turned off two-step sign-in', '', c.ip); return {} }],
    ['DELETE', 'me/sessions/:id', 'viewer', (c, me, b, id) => { if (id === 'others') db.run('DELETE FROM logins WHERE admin=? AND id<>?', me.id, me.login); else db.run('DELETE FROM logins WHERE admin=? AND id=?', me.id, Number(id)); db.log(me.name, 'Signed out a device', '', c.ip); return {} }],

    ['GET', 'team', 'viewer', (c, me) => ({ people: db.all('SELECT * FROM admins ORDER BY created').map(card), invites: RANK[me.role] < 1 ? [] : db.all("SELECT id,email,role,by_name,created,expires FROM links WHERE kind='invite' ORDER BY created DESC") })],
    ['POST', 'team/invite', 'admin', (c, me, b) => { const mail = email(b.email), r = role(b.role); canManage(me, r); if (db.get('SELECT 1 FROM admins WHERE email=?', mail)) throw new Stop(409, 'That person already has an account.'); const l = makeLink('invite', { mail, r }, me); db.log(me.name, 'Invited someone', `${mail} as ${r}`, c.ip); return l }],
    ['DELETE', 'team/invite/:id', 'admin', (c, me, b, id) => { const l = db.get("SELECT * FROM links WHERE id=? AND kind='invite'", Number(id)); if (l) { canManage(me, l.role); db.run('DELETE FROM links WHERE id=?', l.id); db.log(me.name, 'Cancelled an invitation', l.email, c.ip) } return {} }],
    ['PATCH', 'team/:id', 'admin', (c, me, b, id) => {
      const a = member(me, id); if (a.id === me.id) throw new Stop(400, 'Ask another owner to change your own access.')
      if (b.role !== undefined) { const r = role(b.role); canManage(me, r); if (r !== 'owner') keepOwner(a); db.run('UPDATE admins SET role=? WHERE id=?', r, a.id); db.log(me.name, 'Changed a role', `${a.name}: ${a.role} to ${r}`, c.ip) }
      if (b.active !== undefined) { if (!b.active) { keepOwner(a); db.run('DELETE FROM logins WHERE admin=?', a.id); db.run('DELETE FROM links WHERE admin=?', a.id) } db.run('UPDATE admins SET active=? WHERE id=?', b.active ? 1 : 0, a.id); db.log(me.name, b.active ? 'Gave access back' : 'Paused access', a.name, c.ip) }
      return {}
    }],
    ['DELETE', 'team/:id', 'admin', (c, me, b, id) => { const a = member(me, id); if (a.id === me.id) throw new Stop(400, 'Ask another owner to remove you.'); keepOwner(a); db.run('DELETE FROM admins WHERE id=?', a.id); db.log(me.name, 'Removed someone', `${a.name}, ${a.email}`, c.ip); return {} }],
    ['POST', 'team/:id/reset', 'admin', (c, me, b, id) => { const a = member(me, id); if (!a.active) throw new Stop(400, 'Give them access back first.'); const l = makeLink('reset', { mail: a.email, admin: a.id }, me); db.log(me.name, 'Made a password reset link', a.name, c.ip); return l }],
    ['POST', 'team/:id/two-step-off', 'owner', async (c, me, b, id) => { const a = member(me, id); await confirm(c, me, b.password); db.run("UPDATE admins SET totp=NULL, totp_new=NULL, recovery='[]' WHERE id=?", a.id); db.run('DELETE FROM logins WHERE admin=? AND id<>?', a.id, me.login); db.log(me.name, 'Turned off two-step sign-in for someone', a.name, c.ip); return {} }],

    ['GET', 'activity', 'admin', (c, me, b, _, p) => ({ rows: db.all('SELECT * FROM audit WHERE id<? ORDER BY id DESC LIMIT 100', Number(p.get('before')) || 9e15) })],
    ['GET', 'settings', 'admin', () => ({ collect: db.setting('collect') === '1', keep_days: Number(db.setting('keep_days')), visits: db.get('SELECT count(*) n FROM sessions').n, first: db.get('SELECT min(started) t FROM sessions').t })],
    ['PATCH', 'settings', 'owner', (c, me, b) => {
      if (typeof b.collect === 'boolean') { db.set('collect', b.collect ? 1 : 0); db.log(me.name, b.collect ? 'Started counting visits' : 'Stopped counting visits', '', c.ip) }
      if (b.keep_days !== undefined) { const d = Number(b.keep_days); if (![90, 180, 395, 760].includes(d)) throw new Stop(400, 'Choose one of the listed periods.'); db.set('keep_days', d); const n = db.purge(); db.log(me.name, 'Changed how long visits are kept', `${d} days, ${n} old visits deleted`, c.ip) }
      return {}
    }],
    ['POST', 'settings/erase', 'owner', async (c, me, b) => { await confirm(c, me, b.password); const n = db.get('SELECT count(*) n FROM sessions').n; db.erase(); db.log(me.name, 'Deleted all visit data', `${n} visits`, c.ip); return {} }],

    ['GET', 'options', 'viewer', () => S.options()],
    ['GET', 'live', 'viewer', () => S.live()],
    ['GET', 'map', 'viewer', c => { c.cache = 'private, max-age=86400'; return map ||= roadLines() }],
    ['GET', 'stats/:id', 'viewer', (c, me, b, id, p) => { if (!Object.hasOwn(S.pages, id)) throw new Stop(404, 'No such page.'); const f = readFilter(p); return { filter: { from: f.from, to: f.to, days: f.days }, ...S.pages[id](f) } }],
    ['GET', 'export', 'admin', (c, me, b, _, p) => {
      const f = readFilter(p), rows = S.visits(f), cell = v => { v = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(v) && isNaN(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v }
      db.log(me.name, 'Downloaded visits', `${f.from} to ${f.to}, ${rows.length} rows`, c.ip); c.file = `abuja-ride-visits-${f.from}-to-${f.to}.csv`
      const head = rows[0] ? Object.keys(rows[0]) : ['no visits in these dates']; return '\ufeff' + [head, ...rows.map(r => head.map(h => cell(r[h])))].map(r => r.join(',')).join('\r\n')
    }]
  ].map(([m, path, least, fn]) => ({ m, least, fn, re: new RegExp('^' + path.replace(':id', '([\\w-]+)') + '$') }))

  return async (ctx, path, params, readBody) => {
    const { req } = ctx, hits = routes.filter(r => r.re.test(path)), r = hits.find(r => r.m === req.method)
    if (!r) throw new Stop(hits.length ? 405 : 404, 'Nothing here.')
    if (req.method !== 'GET') { // only the portal's own pages may change things
      const o = req.headers.origin; let host = null; try { host = o && new URL(o).host } catch { }
      if (req.headers['x-portal'] !== '1' || o && host !== ctx.host) throw new Stop(403, 'This request did not come from the portal.')
    }
    const me = who(ctx)
    if (r.least) { if (!me) throw new Stop(401, 'Sign in to continue.'); if (RANK[me.role] < RANK[r.least]) throw new Stop(403, 'Your role does not allow that.') }
    const body = req.method === 'GET' ? {} : await readBody()
    return await r.fn(ctx, me, body, r.re.exec(path)[1], params)
  }
}
