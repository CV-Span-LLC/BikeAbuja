import { h, fmt, card, table, toast, dropdown } from './ui.js'
import { api, app, can, form, field, newPassword, dialog, ask, route, face, looks } from './app.js'

// what a role can do, in one sentence
const list = w => w.length > 1 ? w.slice(0, -1).join(', ') + ' and ' + w.at(-1) : w[0]
const summary = (areas, p) => {
  const see = areas.filter(a => p[a.key] === 1 && a.key !== 'export'), set = areas.filter(a => p[a.key] === 2), figs = areas.filter(a => a.group === 'Figures' && a.key !== 'export'), all = figs.every(a => p[a.key]), names = [...(all ? ['all figures'] : []), ...see.filter(a => !all || a.group !== 'Figures').map(a => a.name)]
  return [names.length && `Sees ${list(names)}.`, set.length && `Changes ${list(set.map(a => a.name))}.`, p.export && 'Downloads visits.'].filter(Boolean).join(' ')
}
const section = (title, note, ...body) => h('section.card.set', null, h('div', null, h('h2', null, title), note && h('p', null, note)), h('div', null, ...body))
const device = a => { const o = /iPhone|iPad/.exec(a)?.[0] || (/Android/.test(a) ? 'Android' : /Windows/.test(a) ? 'Windows' : /Mac OS/.test(a) ? 'Mac' : /Linux/.test(a) ? 'Linux' : 'Unknown device'), b = /Edg/.test(a) ? 'Edge' : /Firefox|FxiOS/.test(a) ? 'Firefox' : /Chrome|CriOS/.test(a) ? 'Chrome' : /Safari/.test(a) ? 'Safari' : ''; return b ? `${b} on ${o}` : o }
const act = (fn, done) => async () => { try { await fn(); toast(done); route() } catch (e) { toast(e.message) } }

export async function profile(body) {
  const d = await api('me'), me = d.me
  const pw = field('Your password', { type: 'password', name: 'password', autocomplete: 'current-password' }, 'Needed to change your email.'); pw.hidden = true
  const mail = field('Email', { type: 'email', name: 'email', value: me.email, autocomplete: 'email', oninput: e => { pw.hidden = e.target.value.trim().toLowerCase() === me.email } })
  body.append(h('div.grid', null,
    section('Your details', 'Your name and picture appear in the team list and the activity log.', photo(me),
      h('div.form', null, form([field('Name', { name: 'name', value: me.name, autocomplete: 'name' }), mail, pw], 'Save', async v => { const r = await api('me', { method: 'PATCH', body: v }); app.me = r.me; toast('Saved'); route() }))),
    section('Password', `Last changed ${fmt.ago(d.passwordChanged).toLowerCase()}. Changing it signs you out on your other devices.`, h('div.form', null, form([field('Password now', { type: 'password', name: 'current', autocomplete: 'current-password' }), newPassword('next', 'New password'), field('New password again', { type: 'password', name: 'again', autocomplete: 'new-password' })], 'Change password', async v => { if (v.next !== v.again) throw new Error('The two new passwords are not the same.'); await api('me/password', { method: 'POST', body: v }); toast('Password changed'); route() }))),
    section('Two-step sign-in', 'Asks for a code from an app on your phone as well as your password. We recommend it for everyone.', me.twoStep ? [h('p', null, h('span.pill', null, 'On'), h('span.mute', { style: 'margin-left:10px' }, `${d.recoveryLeft} recovery codes left`)), h('button.b.bad', { style: 'margin-top:14px', onclick: () => ask('Turn off two-step sign-in?', 'Anyone who learns your password could then sign in.', 'Turn it off', async v => { await api('me/two-step/off', { method: 'POST', body: v }); app.me = null; toast('Two-step sign-in is off'); route() }, true) }, 'Turn off')] : h('button.b.go', { onclick: twoStep }, 'Turn on two-step sign-in')),
    section('Where you are signed in', 'Sign out any device you do not recognise, then change your password.', h('div.stack', { style: 'display:grid;gap:14px' }, d.sessions.map(l => h('div', { style: 'display:flex;justify-content:space-between;gap:12px;align-items:center' }, h('div', null, h('b', { style: 'font-weight:600' }, device(l.agent)), h('div.mute.small', null, l.current ? 'This device' : `Last used ${fmt.ago(l.last).toLowerCase()}`, l.ip ? `, from ${l.ip}` : '')), l.current ? h('span.pill', null, 'Now') : h('button.b.min', { onclick: act(() => api('me/sessions/' + l.id, { method: 'DELETE' }), 'Signed out') }, 'Sign out')))), d.sessions.length > 1 && h('button.b', { style: 'margin-top:16px', onclick: act(() => api('me/sessions/others', { method: 'DELETE' }), 'Signed out everywhere else') }, 'Sign out everywhere else')),
    section('Theme', 'In this browser.', h('div', { style: 'width:max-content' }, looks()))))
}
// a square cut from the middle, small enough to show everywhere at once
async function square(f) {
  let i; try { i = await createImageBitmap(f) } catch { throw new Error('This file could not be opened as a picture. Use a JPG, PNG or WebP.') }
  const S = 256, q = Math.min(i.width, i.height), c = document.createElement('canvas'), g = c.getContext('2d'); if (q < 64) throw new Error('This picture is too small. Use one at least 64 pixels wide.')
  c.width = c.height = S; g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); g.imageSmoothingQuality = 'high'; g.drawImage(i, (i.width - q) / 2, (i.height - q) / 2, q, q, 0, 0, S, S)
  for (const k of [.88, .75, .6]) { const t = c.toDataURL('image/jpeg', k); if (t.length < 8e4 || k === .6) return t }
}
function photo(me) {
  const err = h('p.err', { role: 'alert', hidden: true, style: 'margin-top:10px' }), done = (r, t) => { app.me = r.me; toast(t); route() }
  const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true, 'aria-label': 'Profile picture', onchange: async () => { const f = file.files[0]; file.value = ''; if (!f) return; err.hidden = true; try { done(await api('me/photo', { method: 'POST', body: { picture: await square(f) } }), 'Picture saved') } catch (e) { err.textContent = e.message; err.hidden = false } } })
  return h('div', { style: 'margin-bottom:20px' }, h('div', { style: 'display:flex;gap:16px;align-items:center;flex-wrap:wrap' }, face(me, '.big'), h('div', null, h('b', { style: 'font-weight:600' }, me.name), h('div.mute.small', null, me.roleName + ', joined ' + fmt.when(me.created).split(',')[0]), h('div.actions', { style: 'margin-top:8px' }, h('button.b.min', { type: 'button', onclick: () => file.click() }, me.photo ? 'Change picture' : 'Add a picture'), file, me.photo && h('button.b.min', { type: 'button', onclick: async () => { try { done(await api('me/photo', { method: 'DELETE' }), 'Picture removed') } catch (e) { toast(e.message) } } }, 'Remove')))), err)
}
function twoStep() {
  const box = h('div'), d = dialog('Turn on two-step sign-in', null, box), cancel = h('button.b', { type: 'button', onclick: () => d.close() }, 'Cancel')
  box.append(h('p.mute', null, 'You need an authenticator app, such as Google Authenticator, Microsoft Authenticator or 1Password.'), form(field('Your password', { type: 'password', name: 'password', autocomplete: 'current-password' }), 'Continue', async v => {
    const k = await api('me/two-step/start', { method: 'POST', body: v })
    box.replaceChildren(h('p.mute', null, 'In the app, choose to add an account by typing a setup key. Enter this key, then type the six-digit code it shows.'), h('div.stack', null, h('div.codes', { style: 'grid-template-columns:1fr;text-align:center;letter-spacing:.06em' }, k.secret.match(/.{4}/g).join(' ')), h('div.actions', { style: 'justify-content:flex-start' }, h('button.b.min', { type: 'button', onclick: () => copy(k.secret) }, 'Copy the key'), h('a.b.min', { href: k.url }, 'Open in an app on this device'))),
      form(field('Six-digit code', { name: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 7 }), 'Turn on', async v => {
        const r = await api('me/two-step/on', { method: 'POST', body: v }); d.addEventListener('close', () => { app.me = null; route() })
        box.replaceChildren(h('p.mute', null, 'Two-step sign-in is on. Keep these recovery codes somewhere safe. Each works once if you lose your phone, and they are not shown again.'), h('div.stack', null, h('div.codes', null, r.codes.map(c => h('span', null, c))), h('div.actions', null, h('button.b', { type: 'button', onclick: () => copy(r.codes.join('\n')) }, 'Copy codes'), h('button.b.go', { type: 'button', onclick: () => d.close() }, 'I have saved them'))))
      }, cancel))
  }, cancel))
}
export const copy = async t => { try { await navigator.clipboard.writeText(t); toast('Copied') } catch { toast('Copying is blocked here. Select the text and copy it.') } }
function showLink(l, kind) {
  const url = location.origin + l.link, inv = kind === 'invite', text = inv ? `You have been invited to the Bike Abuja admin portal. Open this link to create your account:\n\n${url}\n\nIt works once and stops working on ${fmt.when(l.expires)} (Abuja time).` : `Open this link to choose a new password for the Bike Abuja admin portal:\n\n${url}\n\nIt works once, for the next hour.`
  dialog(inv ? 'Invitation ready' : 'Reset link ready', `Send this link to ${l.email}. It works once and lasts ${inv ? '7 days' : 'one hour'}. It is not shown again.`, close => h('div.stack', null, h('div.copy', null, h('input', { value: url, readonly: true, 'aria-label': 'Link', onfocus: e => e.target.select() }), h('button.b', { type: 'button', onclick: () => copy(url) }, 'Copy')), h('div.actions', null, h('a.b', { href: `mailto:${encodeURIComponent(l.email)}?subject=${encodeURIComponent(inv ? 'Join the Bike Abuja admin portal' : 'Reset your Bike Abuja password')}&body=${encodeURIComponent(text)}` }, 'Write the email'), h('button.b.go', { type: 'button', onclick: close }, 'Done')))).addEventListener('close', () => route())
}

export async function team(body, top) {
  const d = await api('team'), edit = can('team:2'), own = can('owner'), roles = [...d.roles.filter(r => r.give), ...(own ? [{ id: 'owner', name: 'Super admin' }] : [])]
  const picker = v => {
    const note = h('small'), say = id => note.textContent = id === 'owner' ? 'Everything, including roles, other super admins and deleting visit data.' : id ? summary(d.areas, roles.find(r => r.id === id).perms) : 'Decides what they can see and change.'
    say(v); return h('div.lab', null, h('span', null, 'Role'), dropdown({ label: 'Role', name: 'role', value: v, pick: say }, [...(v ? [] : [['', 'Choose a role']]), ...roles.map(r => [r.id, r.name])]), note)
  }
  if (edit) top.append(h('button.b.go', { onclick: () => dialog('Invite someone', 'You get a private link to send them. They choose their own password.', close => form([field('Their email', { type: 'email', name: 'email', autocomplete: 'off' }), picker('')], 'Create the invitation', async v => { const l = await api('team/invite', { method: 'POST', body: v }); close(); showLink(l, 'invite') }, h('button.b', { type: 'button', onclick: close }, 'Cancel'))) }, 'Invite someone'))
  const manage = p => dialog(p.name, p.email, close => { const go = fn => { close(); fn() }; return h('div.stack', null,
    form(picker(p.role), 'Save role', async v => { await api('team/' + p.id, { method: 'PATCH', body: v }); close(); toast('Role saved'); route() }),
    h('div.actions', { style: 'justify-content:flex-start;border-top:1px solid var(--line);padding-top:16px' }, p.active && h('button.b', { onclick: () => go(async () => { try { showLink(await api(`team/${p.id}/reset`, { method: 'POST', body: {} }), 'reset') } catch (e) { toast(e.message) } }) }, 'Password reset link'),
      p.twoStep && own && h('button.b', { onclick: () => go(() => ask('Turn off their two-step sign-in?', `Do this only if ${p.name} has lost their phone and recovery codes, and you are sure it is them asking.`, 'Turn it off', async v => { await api(`team/${p.id}/two-step-off`, { method: 'POST', body: v }); toast('Turned off'); route() }, true)) }, 'Lost their phone'),
      h('button.b', { onclick: () => go(act(() => api('team/' + p.id, { method: 'PATCH', body: { active: !p.active } }), p.active ? 'Access paused' : 'Access given back')) }, p.active ? 'Pause access' : 'Give access back'), h('button.b.bad', { onclick: () => go(() => ask(`Remove ${p.name}?`, 'They are signed out at once and their account is deleted. What they did stays in the activity log.', 'Remove', async () => { await api('team/' + p.id, { method: 'DELETE' }); toast('Removed'); route() })) }, 'Remove'))) })
  body.append(h('div.grid', null, card('', 'People with access', null, table([{ t: 'Name', v: p => h('div.who', null, face(p), h('div', null, h('b', { style: 'font-weight:600' }, p.name, p.id === app.me.id && ' (you)'), h('small', null, p.email))) }, { t: 'Role', v: p => p.roleName }, { t: 'Two-step', v: p => p.twoStep ? 'On' : 'Off' }, { t: 'Last here', v: p => p.active ? fmt.ago(p.seen) : h('span.pill.off', null, 'Paused') }, { t: '', n: 1, v: p => p.manage && h('button.b.min', { onclick: () => manage(p) }, 'Manage') }], d.people)),
    edit && card('', 'Invitations waiting', null, d.invites.length ? table([{ t: 'Email', v: l => l.email }, { t: 'Role', v: l => l.roleName }, { t: 'Invited by', v: l => l.by_name }, { t: 'Stops working', v: l => l.expires < Date.now() ? h('span.pill.off', null, 'Expired') : fmt.when(l.expires) }, { t: '', n: 1, v: l => l.manage && h('div.actions', { style: 'justify-content:flex-end;flex-wrap:nowrap' }, h('button.b.min', { onclick: async () => { try { showLink(await api('team/invite', { method: 'POST', body: { email: l.email, role: String(l.role) } }), 'invite') } catch (e) { toast(e.message) } } }, 'New link'), h('button.b.min.bad', { onclick: act(() => api('team/invite/' + l.id, { method: 'DELETE' }), 'Invitation cancelled') }, 'Cancel')) }], d.invites) : h('p.none', null, 'No invitations are waiting.')),
    card('', 'Roles', { note: own ? 'A role decides which pages someone sees and what they can change.' : 'Only a super admin can change roles.', side: own && h('button.b', { onclick: () => editRole(d.areas) }, 'New role') }, h('div.roles', null,
      h('div', null, h('div', null, h('b', null, 'Super admin'), h('p', null, 'Everything, including roles, other super admins and deleting visit data.')), h('span.mute.small', null, people(d.people.filter(p => p.role === 'owner').length))),
      d.roles.map(r => h('div', null, h('div', null, h('b', null, r.name), h('p', null, summary(d.areas, r.perms))), h('span.mute.small', null, people(d.people.filter(p => p.role === r.id).length)), own && h('button.b.min', { 'aria-label': 'Edit ' + r.name, onclick: () => editRole(d.areas, r) }, 'Edit')))))))
}
const people = n => n === 1 ? '1 person' : `${n} people`
function editRole(areas, r) {
  const p = { ...r?.perms }
  const row = a => {
    const see = h('input', { type: 'checkbox', checked: p[a.key] > 0, 'aria-label': 'See ' + a.name, onchange: () => { p[a.key] = see.checked ? 1 : 0; if (set) set.checked = false } })
    const set = a.max > 1 && h('input', { type: 'checkbox', checked: p[a.key] > 1, 'aria-label': 'Change ' + a.name, onchange: () => { p[a.key] = set.checked ? 2 : 1; see.checked = true } })
    return h('div.perm', null, h('span', null, a.name, a.set && h('small', null, a.set)), h('span', null, see), h('span', null, set))
  }
  const heads = t => h('div.perm.top', null, h('b', null, t), h('span', null, 'See'), h('span', null, t === 'Hub' && 'Change'))
  const d = dialog(r ? 'Edit role' : 'New role', r?.used ? 'Changes apply at once to everyone with this role.' : null, close => form([field('Role name', { name: 'name', value: r?.name || '', maxlength: 40, autocomplete: 'off', placeholder: 'For example, Marketing' }),
    h('div.perms', { role: 'group', 'aria-label': 'What this role can do' }, heads('Figures'), areas.filter(a => a.group === 'Figures').map(row), heads('Hub'), areas.filter(a => a.group === 'Hub').map(row))], r ? 'Save role' : 'Make the role',
    async v => { await api(r ? 'roles/' + r.id : 'roles', { method: r ? 'PATCH' : 'POST', body: { name: v.name, perms: p } }); close(); toast(r ? 'Role saved' : 'Role made'); route() },
    [r && h('button.b.bad', { type: 'button', style: 'margin-right:auto', onclick: () => { close(); ask(`Delete ${r.name}?`, r.used ? 'People or invitations still use this role. Give them another role first.' : 'Nobody uses this role.', 'Delete role', async () => { await api('roles/' + r.id, { method: 'DELETE' }); toast('Role deleted'); route() }) } }, 'Delete'), h('button.b', { type: 'button', onclick: close }, 'Cancel')]))
  d.classList.add('wide')
}
export async function activity(body) {
  const box = h('tbody'), more = h('button.b', { style: 'margin-top:14px', onclick: () => load() }, 'Show older'); let last = ''
  const load = async () => { const d = await api('activity?before=' + last); last = d.rows.at(-1)?.id || last; more.hidden = d.rows.length < 100; box.append(...d.rows.map(r => h('tr', null, h('td', { style: 'white-space:nowrap' }, fmt.when(r.at)), h('td', null, r.who), h('td', null, r.action, r.detail && h('div.mute.small', null, r.detail)), h('td.n', null, r.ip || '')))) }
  await load(); body.append(h('div.grid', null, card('', 'Who did what', 'Sign-ins, team changes, settings and downloads. Nobody can edit this list.', h('div.tablebox', null, h('table', null, h('thead', null, h('tr', null, h('th', null, 'When'), h('th', null, 'Who'), h('th', null, 'What'), h('th.n', null, 'Address'))), box)), more)))
}
// the same switch as the game's own pause screen (src/count.js); the hub and the game share this browser's storage
const mine = { get off() { try { return localStorage.getItem('abuja-no-count') === '1' } catch { return false } }, set off(v) { try { localStorage.setItem('abuja-no-count', v ? '1' : '0'); if (v) localStorage.removeItem('abuja-who') } catch { } } }
export async function settings(body) {
  const d = await api('settings'), own = can('settings:2'), save = b => act(() => api('settings', { method: 'PATCH', body: b }), 'Saved')()
  const keep = dropdown({ label: 'Keep visits for', value: d.keep_days, disabled: !own, pick: (v, name) => { if (v < d.keep_days) { ask(`Keep visits for ${name}?`, 'Older visits are deleted now and cannot be brought back.', 'Delete older visits', async () => { await api('settings', { method: 'PATCH', body: { keep_days: v } }); toast('Saved') }).addEventListener('close', () => route()) } else save({ keep_days: v }) } }, [[90, '3 months'], [180, '6 months'], [395, '13 months'], [760, '25 months']])
  body.append(h('div.grid', null, !own && h('p.card', null, 'You can see these but not change them.'),
    section('Counting visits', 'The game sends anonymous counts. No names, emails or internet addresses of players are stored.', h('label.check', null, h('input', { type: 'checkbox', checked: d.collect, disabled: !own, onchange: e => save({ collect: e.target.checked }) }), h('span', null, 'Count visits to the game', h('div.mute.small', null, 'When this is off, new visits are not recorded. Players can also opt out themselves under Settings in the game.')))),
    section('Your own visits', 'Leave out your own plays so the figures show other people.', h('label.check', null, h('input', { type: 'checkbox', checked: mine.off, onchange: e => { mine.off = e.target.checked; toast(mine.off === e.target.checked ? 'Saved' : 'This browser does not allow that to be saved') } }), h('span', null, 'Do not count visits from this browser', h('div.mute.small', null, 'Set this in each browser and phone you play on. Visits already counted stay.')))),
    section('How long to keep visits', '13 months lets you compare with the same month last year.', keep, h('p.small.mute', { style: 'margin-top:12px' }, d.visits ? `${fmt.n(d.visits)} visits stored since ${fmt.when(d.first).split(',')[0]}.` : 'No visits stored yet.')),
    can('owner') && section('Delete all visit data', 'Removes every visit, ride and error. Team accounts, settings and the activity log stay.', h('button.b.bad', { onclick: () => ask('Delete all visit data?', 'Every figure goes back to zero. This cannot be undone, so download your visits first if you may need them.', 'Delete everything', async v => { await api('settings/erase', { method: 'POST', body: v }); toast('All visit data deleted'); route() }, true) }, 'Delete all visit data'))))
}
