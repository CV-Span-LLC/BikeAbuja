import { h, icon, toast, hideTip } from './ui.js'
import { analytics, live } from './analytics.js'
import { profile, team, activity, settings } from './account.js'

export const app = { me: null, demo: false }
export async function api(path, { method = 'GET', body, quiet } = {}) {
  let r; try { r = await fetch('/api/admin/' + path, { method, headers: { 'X-Portal': '1', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }) } catch { throw new Error('The server did not answer. Check your connection and try again.') }
  const d = await r.json().catch(() => ({}))
  if (r.status === 401 && app.me && !quiet) { app.me = null; route() }
  if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Try again.'), d, { status: r.status }); return d
}
export const can = r => ({ viewer: 0, admin: 1, owner: 2 })[app.me?.role] >= ({ viewer: 0, admin: 1, owner: 2 })[r]
const root = document.getElementById('app')

// a form that shows its own errors and cannot be sent twice
export function form(fields, button, send, extra) {
  const err = h('p.err', { role: 'alert', hidden: true }), go = h('button.b.go', { type: 'submit' }, button)
  const f = h('form', { novalidate: true, onsubmit: async e => { e.preventDefault(); err.hidden = true; go.disabled = true; try { await send(Object.fromEntries(new FormData(f)), f) } catch (x) { err.textContent = x.message; err.hidden = false; f.onfail?.(x) } go.disabled = false } }, err, fields, h('div.actions', null, extra, go))
  return f
}
export const field = (label, props, hint) => h('label', null, label, props.type === 'password' ? secret({ 'aria-label': label, ...props }) : h('input', { type: 'text', ...props }), hint && h('small', null, hint))
function secret(p) { const i = h('input', { autocapitalize: 'off', spellcheck: 'false', ...p }), b = h('button', { type: 'button', 'aria-label': 'Show password', onclick: () => { const v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.textContent = v ? 'Hide' : 'Show'; b.setAttribute('aria-label', v ? 'Hide password' : 'Show password') } }, 'Show'); return h('div.pw', null, i, b) }
export const newPassword = (name = 'password', label = 'Password') => field(label, { type: 'password', name, autocomplete: 'new-password', required: true }, 'At least 12 characters. Three or four unrelated words work well.')
export function dialog(title, note, body) { const d = h('dialog', { 'aria-label': title, onclose: () => d.remove() }, h('h2', null, title), note && h('p.mute', null, note), typeof body === 'function' ? body(() => d.close()) : body); document.body.append(d); d.showModal(); return d }
// ask before something that matters; `pw` asks for the password too
export const ask = (title, note, button, run, pw) => dialog(title, note, close => form(pw ? field('Your password', { type: 'password', name: 'password', autocomplete: 'current-password' }) : [], button, async v => { await run(v); close() }, h('button.b', { type: 'button', onclick: close }, 'Cancel')))

const gate = (title, note, ...body) => { root.replaceChildren(h('main.gate', { style: 'max-width:none' }, h('div', null, h('div.brand', null, h('img', { src: 'icon.svg', alt: '' }), 'Abuja Ride admin'), h('h1', null, title), note && h('p.mute', null, note), ...body))); root.querySelector('input:not([disabled])')?.focus() }
const enter = d => { if (d.me) app.me = d.me; location.hash = '#/overview'; route() }

function signIn() {
  let step = false; const code = field('Six-digit code', { name: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 11 }, 'From your authenticator app, or one of your recovery codes.'); code.hidden = true
  const first = [field('Email', { type: 'email', name: 'email', autocomplete: 'username', required: true }), field('Password', { type: 'password', name: 'password', autocomplete: 'current-password', required: true })]
  gate('Sign in', app.demo ? 'This is the demo, with made-up figures. The test accounts are in server/demo-login.json.' : '', form([...first, code], 'Sign in', async v => { const d = await api('login', { method: 'POST', body: v, quiet: true }); if (d.needCode) { step = true; code.hidden = false; first.forEach(e => e.hidden = true); code.querySelector('input').focus(); return } enter(d) }),
    h('p.hint', { style: 'margin-top:18px' }, 'Forgot your password? Ask an owner or admin on your team for a reset link.'))
}
const setup = () => gate('Set up the portal', 'You will be the owner. You can invite other admins afterwards.', form([
  field('Setup code', { name: 'code', autocomplete: 'off', spellcheck: 'false' }, 'Shown in the window where the server is running.'), field('Your name', { name: 'name', autocomplete: 'name' }), field('Email', { type: 'email', name: 'email', autocomplete: 'username' }), newPassword()], 'Create the owner account', async v => enter(await api('setup', { method: 'POST', body: v }))))
async function useLink(token) {
  let l; try { l = await api('link/check', { method: 'POST', body: { token }, quiet: true }) } catch (e) { return gate('This link does not work', e.message, h('p', { style: 'margin-top:18px' }, h('a.b', { href: '#/overview' }, 'Go to sign in'))) }
  const inv = l.kind === 'invite'
  gate(inv ? 'Join the team' : 'Choose a new password', inv ? `${l.by} invited you as ${l.role === 'viewer' ? 'a viewer' : l.role === 'admin' ? 'an admin' : 'an owner'}.` : 'You will be signed out everywhere else.', form([field('Email', { type: 'email', name: 'email', value: l.email, disabled: true, autocomplete: 'username' }), inv && field('Your name', { name: 'name', autocomplete: 'name' }), newPassword()], inv ? 'Create my account' : 'Save the new password', async v => { const d = await api('link/use', { method: 'POST', body: { ...v, token }, quiet: true }); if (d.signIn) { location.hash = '#/overview'; toast('Password saved. Sign in to continue.') } else { history.replaceState(null, '', '#/overview'); enter(d) } }))
}

const PAGES = {
  overview: ['Overview', 'home', analytics], live: ['Live now', 'live', live], audience: ['People', 'people', analytics], places: ['Places', 'pin', analytics], bikes: ['Bikes', 'bike', analytics], behaviour: ['Behaviour', 'steps', analytics], sources: ['Sources', 'link', analytics], health: ['App health', 'pulse', analytics],
  team: ['Team', 'team', team], activity: ['Activity log', 'list', activity, 'admin'], settings: ['Settings', 'gear', settings, 'admin'], profile: ['Your profile', null, profile]
}
export const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('')
let leave = null, turn = 0
export async function route() {
  leave?.(); leave = null; hideTip(); const my = ++turn; document.body.classList.remove('open')
  const [, id = '', token] = location.hash.split('/')
  if (id === 'invite' || id === 'reset') return useLink(token)
  if (!app.me) { let d; try { d = await api('state', { quiet: true }) } catch (e) { return gate('Cannot reach the server', e.message, h('button.b', { style: 'margin-top:18px', onclick: route }, 'Try again')) } if (my !== turn) return; app.demo = d.demo; app.me = d.me; if (d.setup) return setup(); if (!d.me) return signIn() }
  let p = PAGES[id]; if (!p || p[3] && !can(p[3])) { history.replaceState(null, '', '#/overview'); p = PAGES.overview }
  const key = Object.keys(PAGES).find(k => PAGES[k] === p), nav = ks => h('nav', { 'aria-label': ks[0] === 'team' ? 'Portal' : 'Figures' }, ks.filter(k => !PAGES[k][3] || can(PAGES[k][3])).map(k => h('a', { href: '#/' + k, 'aria-current': k === key ? 'page' : null }, icon(PAGES[k][1]), PAGES[k][0])))
  document.title = p[0] + ', Abuja Ride admin'
  const side = h('div.side', { id: 'side' }, h('div.brand', null, h('img', { src: 'icon.svg', alt: '' }), 'Abuja Ride'), nav(['overview', 'live', 'audience', 'places', 'bikes', 'behaviour', 'sources', 'health']), nav(['team', 'activity', 'settings']),
    h('div.person', null, h('a', { href: '#/profile', 'aria-current': key === 'profile' ? 'page' : null }, h('span.face', { 'aria-hidden': 'true' }, initials(app.me.name)), h('span', { style: 'min-width:0' }, h('b', null, app.me.name), h('small', null, 'Your profile'))), h('button.iconb', { type: 'button', 'aria-label': 'Sign out', title: 'Sign out', onclick: async () => { try { await api('logout', { method: 'POST' }) } catch { } app.me = null; location.hash = ''; route() } }, icon('out'))))
  const top = h('div.top', null, h('button.iconb.bars', { type: 'button', 'aria-label': 'Menu', 'aria-controls': 'side', onclick: e => { e.stopPropagation(); document.body.classList.toggle('open') } }, icon('menu')), h('h1', null, p[0])), body = h('div')
  root.replaceChildren(h('div.shell', null, side, h('div', { style: 'min-width:0' }, app.demo && h('div.demo', null, 'Demo. Every figure here is made up.'), h('main', { onclick: () => document.body.classList.remove('open') }, top, body))))
  try { leave = await p[2](body, top, key) || null; if (my !== turn) { leave?.(); leave = null } } catch (e) { if (my === turn && e.status !== 401) body.replaceChildren(h('p.err', { role: 'alert' }, e.message), h('button.b', { style: 'margin-top:12px', onclick: route }, 'Try again')) }
}
addEventListener('hashchange', route); addEventListener('keydown', e => { if (e.key === 'Escape') { hideTip(); document.body.classList.remove('open') } }); addEventListener('scroll', hideTip, { passive: true })
route()
