// The bell: new alerts slide in, make one soft sound and wait in the list until they are read.
import { h, icon, fmt, card, toast, dropdown } from './ui.js'
import { api, app, sheet } from './app.js'

const LOOK = { crowd: 'live', milestone: 'flag', reach: 'globe', game: 'star', health: 'alert', team: 'team', security: 'lock' }
// ---------- sounds: short recordings, fetched once, never louder than a knock on the desk ----------
let ctx = null; const kept = new Map()
const store = v => { try { return v === undefined ? localStorage.getItem('portal-sound') !== '0' : localStorage.setItem('portal-sound', v ? '1' : '0') } catch { return true } }
const wake = () => { try { ctx ||= new AudioContext(); if (ctx.state === 'suspended') ctx.resume() } catch { } } // browsers allow sound only after a click or a key
for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { passive: true })
export async function play(name, loud = .3) {
  if (!store() || !ctx || ctx.state !== 'running') return
  try { let b = kept.get(name); if (!b) kept.set(name, b = fetch(`snd/${name}.mp3`).then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a))); const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = await b; g.gain.value = loud; s.connect(g).connect(ctx.destination); s.start() } catch { kept.delete(name) }
}
const SOUND = { good: 'good', info: 'notify', warn: 'warn', bad: 'warn' }
// ---------- the list ----------
const row = (a, plain) => h(plain ? 'div.note' : 'a.note' + (a.fresh ? '.fresh' : ''), plain ? null : { href: '#/' + a.page }, h('span.sign.' + a.level, null, icon(LOOK[a.kind])), h('span', null, h('b', null, a.title), a.detail && h('small', null, a.detail)), plain ? null : h('time', { title: fmt.when(a.at) }, fmt.ago(a.at)))
let top = 0, timer = 0, data = null, turn = 0
const pings = h('div', { id: 'pings', role: 'status', 'aria-live': 'polite' }); document.body.append(pings)
function ping(a) {
  const p = h('div.ping', null, h('a.note', { href: '#/' + a.page, onclick: () => shut() }, h('span.sign.' + a.level, null, icon(LOOK[a.kind])), h('span', null, h('b', null, a.title), a.detail && h('small', null, a.detail))), h('button.iconb', { type: 'button', 'aria-label': 'Close', onclick: () => shut() }, icon('close')), h('i.left')), shut = () => { clearTimeout(t); p.classList.add('out'); setTimeout(() => p.remove(), 200) }
  let t = setTimeout(shut, 9000); p.addEventListener('pointerenter', () => clearTimeout(t)); p.addEventListener('pointerleave', () => { t = setTimeout(shut, 3000) }); pings.append(p); while (pings.children.length > 3) pings.firstChild.remove()
}
export function bell(say) {
  const badge = h('span.badge', { hidden: true }), feed = h('div.feed'), hush = h('button.iconb', { type: 'button', onclick: () => { store(!store()); wake(); face(); if (store()) setTimeout(() => play('notify'), 120) } })
  const face = () => { hush.replaceChildren(icon(store() ? 'sound' : 'mute')); hush.setAttribute('aria-pressed', String(store())); hush.title = store() ? 'Sounds are on' : 'Sounds are off'; hush.setAttribute('aria-label', 'Sounds') }
  const fill = () => feed.replaceChildren(...(data?.items.length ? data.items.slice(0, 20).map(a => row(a)) : [h('p.none', { style: 'padding:26px 14px;text-align:center' }, 'Nothing yet. New visitors, records and problems show up here.')]))
  const panel = h('div.sheet.bellp', { 'aria-label': 'Notifications', role: 'dialog' }, h('div.sheethead', null, h('b', null, 'Notifications'), hush), feed, h('a.sheetfoot', { href: '#/alerts' }, 'See all and choose what you hear about'))
  const btn = h('button.iconb', { type: 'button', title: 'Notifications' }, icon('bell'), badge); sheet(btn, panel, () => { face(); fill(); read() })
  const count = () => { const n = data?.unseen || 0; badge.hidden = !n; badge.textContent = n > 9 ? '9+' : n; btn.setAttribute('aria-label', n ? `Notifications, ${n} new` : 'Notifications'); say({ unseen: n, on: data?.on ?? null }) }
  const read = () => { if (!data?.unseen) return; const id = data.items[0].id; data.unseen = 0; count(); api('alerts/seen', { method: 'POST', body: { id } }).catch(() => { }); for (const a of data.items) a.fresh = false }
  const my = ++turn; clearTimeout(timer)
  const pull = async () => {
    clearTimeout(timer); if (my !== turn || !app.me) return
    try {
      const d = await api('alerts'), known = top, news = known ? d.items.filter(a => a.id > known && a.fresh) : []; if (my !== turn) return
      data = d; top = Math.max(known, d.items[0]?.id || 0, 1); count(); if (panel.matches(':popover-open')) { fill(); if (news.length) play(SOUND[news[0].level]); read(); news.length = 0 }
      if (news.length) { btn.classList.remove('ringing'); void btn.offsetWidth; btn.classList.add('ringing'); news.slice(0, 3).reverse().forEach(ping); play(SOUND[(news.find(a => a.level === 'bad') || news[0]).level]) }
    } catch { }
    if (my === turn) timer = setTimeout(pull, document.hidden ? 6e4 : 15e3)
  }
  top = 0; count(); pull(); btn.pull = pull; return btn
}
export const quietBell = () => { turn++; clearTimeout(timer); pings.replaceChildren(); data = null }

// ---------- the page with everything, and what to hear about ----------
export async function alerts(body) {
  const d = await api('alerts?all=1'); let kind = ''; const list = h('div', { style: 'margin:0 -18px -16px' })
  const draw = () => { const l = d.items.filter(a => !kind || a.kind === kind); list.replaceChildren(...(l.length ? l.map(a => row(a)) : [h('p.none', { style: 'padding:14px 18px' }, 'Nothing here yet.')])) }; draw()
  const flip = (label, note, on, set) => h('label.switch', null, h('span', null, label, h('small', null, note)), h('input', { type: 'checkbox', checked: on, onchange: e => set(e.target.checked, e.target) }))
  body.append(h('div.grid', null, card('c7', 'What happened', { note: 'The last 90 days.', side: dropdown({ label: 'Kind', value: '', pick: v => { kind = v; draw() } }, [['', 'Everything'], ...d.kinds.map(k => [k.key, k.name])]) }, list),
    card('c5', 'What you hear about', 'Only for you. Other people choose their own.', h('div', null, d.kinds.map(k => flip(k.name, k.note, k.on, async (on, el) => { try { await api('alerts', { method: 'PATCH', body: { kind: k.key, on } }); toast('Saved') } catch (e) { el.checked = !on; toast(e.message) } })),
      flip('Sounds', 'In this browser. One soft sound for each new notification.', store(), on => { store(on); wake(); if (on) setTimeout(() => play('good'), 120) })))))
  if (d.items[0]) api('alerts/seen', { method: 'POST', body: { id: d.items[0].id } }).then(() => document.querySelector('.bar .badge')?.parentNode.pull(), () => { })
}
