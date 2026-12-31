import { h, icon, toast, hideTip } from './ui.js'
import { analytics, live } from './analytics.js'
import { search } from './search.js'
import { profile, team, activity, settings } from './account.js'
import { alerts, bell, quietBell } from './bell.js'

export const app = { me: null, demo: false }
let made = null // the version of the hub this page came with
export async function api(path, { method = 'GET', body, quiet } = {}) {
  let r; try { r = await fetch('/api/admin/' + path, { method, headers: { 'X-Portal': '1', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }) } catch { throw new Error('The server did not answer. Check your connection and try again.') }
  // the hub was updated while this page was open: load the new one. Only when reading, so nothing being saved is lost
  const v = r.headers.get('X-Hub'); made ||= v; if (v && v !== made && method === 'GET' && path !== 'map' && path !== 'alerts') { location.reload(); return new Promise(() => { }) }
  const d = await r.json().catch(() => ({}))
  if (r.status === 401 && app.me && !quiet) { app.me = null; route() }
  if (r.status === 403 && method === 'GET') app.me = null // their role changed while they were here: the next page asks again
  if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Try again.'), d, { status: r.status }); return d
}
// 'owner' asks for a super admin, 'team' if they may see it, 'team:2' if they may change it. The server checks every request as well
export const can = need => { const [k, n = 1] = need.split(':'); return !!app.me && (app.me.super || app.me.perms[k] >= n) }
const root = document.getElementById('app')

// a form that shows its own errors and cannot be sent twice
export function form(fields, button, send, extra) {
  const err = h('p.err', { role: 'alert', hidden: true }), go = h('button.b.go', { type: 'submit' }, button)
  const f = h('form', { novalidate: true, onsubmit: async e => { e.preventDefault(); err.hidden = true; go.disabled = true; try { await send(Object.fromEntries(new FormData(f)), f) } catch (x) { err.textContent = x.message; err.hidden = false; f.onfail?.(x) } go.disabled = false } }, err, fields, h('div.actions', null, extra, go))
  return f
}
export const field = (label, props, hint) => h('label', null, label, props.type === 'password' ? secret({ 'aria-label': label, ...props }) : h('input', { type: 'text', ...props }), hint && h('small', null, hint))
function secret(p) { const i = h('input', { autocapitalize: 'off', spellcheck: 'false', ...p }), b = h('button', { type: 'button', 'aria-label': 'Show password', onclick: () => { const v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.textContent = v ? 'Hide' : 'Show'; b.setAttribute('aria-label', v ? 'Hide password' : 'Show password') } }, 'Show'); return h('div.pw', null, i, b) }
export const newPassword = (name = 'password', label = 'Password') => field(label, { type: 'password', name, autocomplete: 'new-password', required: true }, 'At least 8 characters. Three or four unrelated words work well.')
export function dialog(title, note, body) { const d = h('dialog', { 'aria-label': title, onclose: () => d.remove() }, h('h2', null, title), note && h('p.mute', null, note), typeof body === 'function' ? body(() => d.close()) : body); document.body.append(d); d.showModal(); return d }
// ask before something that matters; `pw` asks for the password too
export const ask = (title, note, button, run, pw) => dialog(title, note, close => form(pw ? field('Your password', { type: 'password', name: 'password', autocomplete: 'current-password' }) : [], button, async v => { await run(v); close() }, h('button.b', { type: 'button', onclick: close }, 'Cancel')))

const shut = () => document.querySelectorAll('dialog').forEach(d => d.remove()) // nothing stays open over another page or the sign-in screen
const gate = (title, note, ...body) => { shut(); root.replaceChildren(h('main.gate', { style: 'max-width:none' }, h('div', null, h('div.brand', null, h('img', { src: 'icon.svg', alt: '' }), 'Bike Abuja hub'), h('h1', null, title), note && h('p.mute', null, note), ...body))); frame = null; quietBell(); document.getElementById('sheets').replaceChildren(); root.querySelector('input:not([disabled])')?.focus() }
const enter = d => { if (d.me) app.me = d.me; location.hash = '#/overview'; route() }

function signIn() {
  let step = false; const code = field('Six-digit code', { name: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 11 }, 'From your authenticator app, or one of your recovery codes.'); code.hidden = true
  const first = [field('Email', { type: 'email', name: 'email', autocomplete: 'username', required: true }), field('Password', { type: 'password', name: 'password', autocomplete: 'current-password', required: true })]
  gate('Sign in', app.demo ? 'This is the demo, with made-up figures. The test accounts are in server/demo-login.json.' : '', form([...first, code], 'Sign in', async v => { const d = await api('login', { method: 'POST', body: v, quiet: true }); if (d.needCode) { step = true; code.hidden = false; first.forEach(e => e.hidden = true); code.querySelector('input').focus(); return } enter(d) }),
    h('p.hint', { style: 'margin-top:18px' }, 'Forgot your password? Ask a super admin on your team for a reset link.'))
}
const setup = () => gate('Set up the portal', 'You will be the super admin. You can invite other admins afterwards.', form([
  field('Setup code', { name: 'code', autocomplete: 'off', spellcheck: 'false' }, 'Shown in the window where the server is running.'), field('Your name', { name: 'name', autocomplete: 'name' }), field('Email', { type: 'email', name: 'email', autocomplete: 'username' }), newPassword()], 'Create the super admin account', async v => enter(await api('setup', { method: 'POST', body: v }))))
async function useLink(token) {
  let l; try { l = await api('link/check', { method: 'POST', body: { token }, quiet: true }) } catch (e) { return gate('This link does not work', e.message, h('p', { style: 'margin-top:18px' }, h('a.b', { href: '#/overview' }, 'Go to sign in'))) }
  const inv = l.kind === 'invite'
  gate(inv ? 'Join the team' : 'Choose a new password', inv ? `${l.by} invited you. Your role: ${l.role}.` : 'You will be signed out everywhere else.', form([field('Email', { type: 'email', name: 'email', value: l.email, disabled: true, autocomplete: 'username' }), inv && field('Your name', { name: 'name', autocomplete: 'name' }), newPassword()], inv ? 'Create my account' : 'Save the new password', async v => { const d = await api('link/use', { method: 'POST', body: { ...v, token }, quiet: true }); if (d.signIn) { location.hash = '#/overview'; toast('Password saved. Sign in to continue.') } else { history.replaceState(null, '', '#/overview'); enter(d) } }))
}

const PAGES = {
  overview: ['Overview', 'home', analytics, 'How the game is doing.'], live: ['Live now', 'live', live, 'Who is in the game at this moment.'],
  audience: ['People', 'people', analytics, 'Who plays, from where, and whether they come back.'], behaviour: ['Journey', 'steps', analytics, 'What people do from opening the game to riding.'], sources: ['Sources', 'link', analytics, 'What brings people to the game.'],
  places: ['Map and regions', 'pin', analytics, 'Where in Abuja people ride.'], bikes: ['Riders and bikes', 'bike', analytics, 'Who they ride as, what they ride and how fast.'], moments: ['Road moments', 'star', analytics, 'Hidden places, convoys, bumps and red lights.'], health: ['Performance', 'pulse', analytics, 'Loading, smoothness and errors.'],
  search: ['Google search', 'search', search, 'How the game appears on Google and in shared links.'], team: ['Team', 'team', team, 'People with access, and what each role can do.'], activity: ['Activity log', 'list', activity, 'Everything done in this hub.'], settings: ['Settings', 'gear', settings, 'Counting visits and keeping them.'],
  alerts: ['Notifications', 'bell', alerts, 'What happened, and what you want to hear about.'], profile: ['Your profile', 'team', profile, 'Your details, password and sign-in.']
}
const NAV = [['', ['overview', 'live']], ['Players', ['audience', 'behaviour', 'sources']], ['The game', ['places', 'bikes', 'moments', 'health']], ['Manage', ['search', 'team', 'activity', 'settings']]]
const open = k => k === 'profile' || k === 'alerts' || can(k === 'moments' ? 'behaviour' : k)
export const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('')
export const face = (p, size = '') => h('span.face' + size, { 'aria-hidden': 'true' }, p.photo ? h('img', { src: `/api/admin/photo/${p.id}?v=${p.photo}`, alt: '' }) : initials(p.name))

// a panel that hangs from a button in the bar. The browser closes it on Escape or a click elsewhere
export function sheet(btn, panel, opened) {
  panel.popover = 'auto'; btn.popoverTargetElement = panel; btn.setAttribute('aria-expanded', 'false')
  panel.addEventListener('toggle', e => { const o = e.newState === 'open'; btn.setAttribute('aria-expanded', String(o)); if (o) { const r = btn.getBoundingClientRect(); panel.style.top = r.bottom + 8 + 'px'; panel.style.left = Math.max(8, Math.min(r.right - panel.offsetWidth, innerWidth - panel.offsetWidth - 8)) + 'px' } })
  panel.addEventListener('beforetoggle', e => { if (e.newState === 'open') opened?.() }); panel.addEventListener('click', e => { if (e.target.closest('a')) panel.hidePopover() }); document.getElementById('sheets').append(panel)
}
// jump to any page by typing a few letters
function find() {
  const list = h('div', { role: 'listbox', id: 'found' }), box = h('input', { type: 'text', placeholder: 'Go to a page', 'aria-label': 'Go to a page', autocomplete: 'off', 'aria-controls': 'found' }); let at = 0, hits = []
  const draw = () => { const q = box.value.trim().toLowerCase(); hits = [...NAV.flatMap(([g, ks]) => ks.map(k => [k, g])), ['alerts', 'You'], ['profile', 'You']].filter(([k]) => open(k) && (PAGES[k][0] + ' ' + PAGES[k][3]).toLowerCase().includes(q)); at = Math.min(at, Math.max(0, hits.length - 1)); list.replaceChildren(...(hits.length ? hits.map(([k, g], i) => h('a' + (i === at ? '.at' : ''), { href: '#/' + k, role: 'option', 'aria-selected': String(i === at), onclick: () => d.close() }, icon(PAGES[k][1]), PAGES[k][0], h('small', null, g))) : [h('p.none', { style: 'padding:12px 10px' }, 'No page matches.')])); list.querySelector('.at')?.scrollIntoView({ block: 'nearest' }) }
  box.addEventListener('input', () => { at = 0; draw() }); box.addEventListener('keydown', e => { const m = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (m) { e.preventDefault(); at = (at + m + hits.length) % (hits.length || 1); draw() } if (e.key === 'Enter' && hits[at]) { e.preventDefault(); d.close(); location.hash = '#/' + hits[at][0] } })
  const d = h('dialog.find', { 'aria-label': 'Go to a page', onclose: () => d.remove(), onclick: e => { if (e.target === d) d.close() } }, box, list); document.body.append(d); draw(); d.showModal()
}
// the frame stays while pages change. It is made again only when the person, their role or their picture changes
let frame = null
const dress = v => { try { v === 'auto' ? localStorage.removeItem('portal-theme') : localStorage.setItem('portal-theme', v) } catch { } if (v === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v }
export const looks = () => { const box = h('div.tabs', { role: 'group', 'aria-label': 'Appearance' }), draw = () => { const now = document.documentElement.dataset.theme || 'auto'; box.replaceChildren(...[['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(k === now), onclick: () => { dress(k); draw() } }, t))) }; draw(); return box }
function shell() {
  const mark = JSON.stringify(app.me); if (frame?.mark === mark && root.contains(frame.main)) return frame
  document.getElementById('sheets').replaceChildren()
  const links = {}, me = app.me, side = h('div.side', { id: 'side' }, h('a.brand', { href: '#/', style: 'color:var(--ink);background:none' }, h('img', { src: 'icon.svg', alt: '' }), 'Bike Abuja'), NAV.map(([name, ks]) => (ks = ks.filter(open)).length ? h('nav', { 'aria-label': name || 'Main' }, name && h('span', null, name), ks.map(k => links[k] = h('a', { href: '#/' + k }, icon(PAGES[k][1]), PAGES[k][0]))) : null))
  const pulse = h('a.pulse.idle', { href: '#/live', hidden: true }, h('span.beat'), h('b', null, '0'), h('em', { style: 'font-style:normal;color:var(--mute)' }, 'riding now')), you = h('button.facebtn', { type: 'button', 'aria-label': 'Your account' }, face(me))
  const main = h('main'), f = frame = { mark, main, links, name: '', unseen: 0, title() { document.title = (f.unseen ? `(${f.unseen}) ` : '') + f.name + ', Bike Abuja hub' } }
  const ring = bell(({ unseen, on }) => { f.unseen = unseen; pulse.hidden = on === null; pulse.classList.toggle('idle', !on); pulse.querySelector('b').textContent = on; f.title() })
  sheet(you, h('div.sheet.mem', { role: 'dialog', 'aria-label': 'Your account' }, h('div.me', null, h('b', null, me.name), h('small', null, me.email), h('small', null, me.roleName)), h('hr'), h('a', { href: '#/profile' }, icon('team'), 'Your profile'), h('a', { href: '#/alerts' }, icon('bell'), 'Notifications'), h('div.look', null, 'Theme', looks()), h('hr'), h('button', { type: 'button', onclick: async () => { try { await api('logout', { method: 'POST' }) } catch { } app.me = null; location.hash = ''; route() } }, icon('out'), 'Sign out')))
  root.replaceChildren(h('div.shell', null, side, h('div', { style: 'min-width:0', onclick: () => document.body.classList.remove('open') }, h('header.bar', null, h('button.iconb.bars', { type: 'button', 'aria-label': 'Menu', 'aria-controls': 'side', onclick: e => { e.stopPropagation(); document.body.classList.toggle('open') } }, icon('menu')), h('button.go2', { type: 'button', onclick: find, 'aria-label': 'Go to a page' }, icon('search'), h('span', null, 'Go to a page'), h('kbd', null, /Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl K')), h('span.gap'), pulse, ring, you), app.demo && h('div.demo', null, 'Demo. Every figure here is made up.'), main)))
  return f
}
let leave = null, turn = 0
export async function route() {
  leave?.(); leave = null; hideTip(); const my = ++turn; document.body.classList.remove('open')
  const [, id = '', token] = location.hash.split('/')
  if (id === 'invite' || id === 'reset') return useLink(token)
  if (!app.me) { let d; try { d = await api('state', { quiet: true }) } catch (e) { return gate('Cannot reach the server', e.message, h('button.b', { style: 'margin-top:18px', onclick: route }, 'Try again')) } if (my !== turn) return; app.demo = d.demo; app.me = d.me; if (d.setup) return setup(); if (!d.me) return signIn() }
  let key = Object.hasOwn(PAGES, id) && open(id) ? id : NAV.flatMap(n => n[1]).find(open) || 'profile'; if (key !== id) history.replaceState(null, '', '#/' + key)
  const p = PAGES[key], f = shell(); f.name = p[0]; f.title(); for (const k in f.links) k === key ? f.links[k].setAttribute('aria-current', 'page') : f.links[k].removeAttribute('aria-current')
  const top = h('div.top', null, h('div', null, h('h1', null, p[0]), h('p', null, p[3]))), body = h('div'); f.main.replaceChildren(h('div.enter', null, top, body)); scrollTo(0, 0)
  try { const end = await p[2](body, top, key) || null; if (my !== turn) end?.(); else leave = end } catch (e) { if (my === turn && e.status !== 401) body.replaceChildren(h('p.err', { role: 'alert' }, e.message), h('button.b', { style: 'margin-top:12px', onclick: route }, 'Try again')) }
}
addEventListener('hashchange', () => { shut(); route() }); addEventListener('scroll', hideTip, { passive: true })
addEventListener('keydown', e => { if (e.key === 'Escape') { hideTip(); document.body.classList.remove('open') } if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && app.me && !document.querySelector('dialog')) { e.preventDefault(); find() } })
route()
