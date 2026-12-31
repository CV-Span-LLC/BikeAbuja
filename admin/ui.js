// Small building blocks: elements, number formats, charts. Text always goes in as text, never as HTML.
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ')
  for (const [k, v] of Object.entries(props || {})) if (v === undefined || v === null || v === false) continue; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && typeof v !== 'string' && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v)
  e.append(...kids.flat(9).filter(k => k !== null && k !== undefined && k !== false)); return e
}
const NS = 'http://www.w3.org/2000/svg'
export const s = (tag, a, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); e.append(...kids); return e }
const ICONS = { bell: 'M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10.200 20.700h3.600', close: 'm7 7 10 10M17 7 7 17', sound: 'M4.500 9.500v5H8l4.500 4V5.500L8 9.500zM16 9a4.200 4.200 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11', mute: 'M4.500 9.500v5H8l4.500 4V5.500L8 9.500zM16 9.800l4.500 4.500M20.500 9.800 16 14.300',
  flag: 'M5.500 20.500V4M5.500 5h12.500l-2.500 4 2.500 4H5.500', globe: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM3.500 12h17M12 3.500c3 2.500 3.600 5.500 3.600 8.500s-.6 6-3.600 8.500c-3-2.500-3.600-5.500-3.600-8.500S9 6 12 3.500z', star: 'm12 4 2.400 5.100 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.800l5.600-.7z',
  alert: 'M12 4.500 3.500 19.500h17zM12 10v4.500M12 17h.01', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  search: 'M10.5 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.300 15.300 20 20',
  cal: 'M5 6.500h14v13H5zM5 10.500h14M8.500 4v4M15.500 4v4', prev: 'm14 7-5 5 5 5', next: 'm10 7 5 5-5 5',
  drop: 'm7 10 5 5 5-5', tick: 'm5 12.500 4.500 4.500L19 7.500',
  home: 'M4 11.500 12 4.500l8 7V19.500h-5.500v-5h-5v5H4z', live: 'M12 13.200a1.200 1.200 0 1 0 0-2.400 1.200 1.200 0 0 0 0 2.400M8.200 15.800a5.400 5.400 0 0 1 0-7.600M15.800 8.200a5.400 5.400 0 0 1 0 7.600M5.300 18.700a9.500 9.500 0 0 1 0-13.400M18.700 5.300a9.500 9.500 0 0 1 0 13.400',
  people: 'M9 11.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400M3 19.500c0-3.300 2.700-5.500 6-5.500s6 2.200 6 5.500M15.500 5.500a3 3 0 0 1 0 5.800M17.500 14.300c2.200.6 3.500 2.500 3.500 5.200', pin: 'M12 21s6.500-6 6.500-11a6.500 6.500 0 0 0-13 0c0 5 6.500 11 6.500 11zM12 12.400a2.400 2.400 0 1 0 0-4.800 2.400 2.400 0 0 0 0 4.800',
  bike: 'M5.500 20.200a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400M18.500 20.200a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400M5.500 16.500 9 9h6.500l3 7.500M9 9l3.500 7.500L15.500 9M12.500 16.500h-7M8 6.500h2.500M15.500 9l-.8-2.500H17', steps: 'M4 5h16M6.500 10h11M9 15h6M11 20h2',
  link: 'M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1', pulse: 'M3 12.500h4l2.500-7 4.500 13 2.500-6H21', team: 'M12 11.500a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400M5 20c0-3.700 3-6 7-6s7 2.300 7 6', list: 'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400M9 19.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400', out: 'M14 4.500H5.500v15H14M10 12h10.500M17 8.500l3.500 3.500-3.500 3.500', menu: 'M4 7h16M4 12h16M4 17h16', down: 'M12 4.500v10.500M7.500 11l4.500 4.500 4.500-4.500M5 19.500h14'
}
export const icon = n => s('svg', { class: 'i', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: ICONS[n] }))

const nf = new Intl.NumberFormat('en-GB'), one = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 }), short = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 })
export const fmt = {
  n: v => nf.format(Math.round(v || 0)), big: v => v < 1e4 ? nf.format(Math.round(v || 0)) : short.format(v), pct: v => one.format((v || 0) * 100) + '%',
  time(v) { v = Math.round(v || 0); if (v < 60) return v + ' sec'; const m = Math.floor(v / 60); if (m < 60) return m < 10 && v % 60 ? `${m} min ${v % 60} sec` : m + ' min'; const hr = Math.floor(m / 60); return hr < 100 ? `${hr} hr ${m % 60} min` : nf.format(hr) + ' hr' },
  km: v => v < 1000 ? Math.round(v || 0) + ' m' : (v < 1e5 ? one : nf).format(v < 1e5 ? v / 1000 : Math.round(v / 1000)) + ' km', secs: v => v == null ? 'No data' : one.format(v / 1000) + ' sec',
  day: d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }), long: d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
  when: t => t ? new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' }) : 'Never',
  ago(t) { if (!t) return 'Never'; const m = Math.round((Date.now() - t) / 6e4); return m < 2 ? 'Just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : m < 43200 ? Math.round(m / 1440) + (Math.round(m / 1440) === 1 ? ' day ago' : ' days ago') : fmt.when(t).split(',')[0] }
}
const names = (type) => { const d = new Intl.DisplayNames(['en'], { type }); return c => { if (!c || c === 'none') return 'Not known'; try { return d.of(c) } catch { return c } } }
export const country = names('region'), language = names('language')

// one tooltip for the whole page, by pointer or keyboard
const tip = document.getElementById('tip')
export function showTip(x, y, title, rows) {
  tip.replaceChildren(h('div', null, title), ...rows.map(([v, n, c]) => h('div', null, c && h('i', { style: 'background:' + c }), h('span', null, h('b', null, v), n)))); tip.hidden = false
  const r = tip.getBoundingClientRect(); tip.style.transform = `translate(${Math.max(8, Math.min(innerWidth - r.width - 8, x + 14))}px,${y - r.height - 12 < 8 ? y + 18 : y - r.height - 12}px)`
}
export const hideTip = () => { tip.hidden = true }
const hover = (e, title, rows) => { e.tabIndex = 0; e.addEventListener('pointermove', p => showTip(p.clientX, p.clientY, title, rows)); e.addEventListener('focus', () => { const r = e.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top, title, rows) }); e.addEventListener('pointerleave', hideTip); e.addEventListener('blur', hideTip); return e }

export const card = (size, title, note, ...body) => { let side = null; if (note?.side) { side = note.side; note = note.note } return h('section.card' + (size ? '.' + size : ''), null, h('div.head', null, h('div', null, h('h2', null, title), note && h('p', null, note)), side), ...body) }
export const none = t => h('p.none', null, t || 'Nothing in these dates yet.')
// a figure that counts up to its value, and on from there when it changes
export function num(show, v) {
  const e = h('b'); let at = 0, run = 0; e.to = to => { const from = at, my = ++run, t0 = performance.now(); at = to; if (to == null || !Number.isFinite(to) || from === to || document.hidden || matchMedia('(prefers-reduced-motion:reduce)').matches) { e.textContent = show(to); return } const go = t => { if (my !== run) return; const k = Math.min(1, Math.max(0, (t - t0) / 750)); e.textContent = show(k === 1 ? to : from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(go) }; e.textContent = show(from); requestAnimationFrame(go); setTimeout(() => { if (my === run) { run++; e.textContent = show(to) } }, 1100) }
  e.to(v); return e
}
export function tile(label, show, now, before, goodUp = true, span, press) {
  let d = null
  if (before !== undefined && span) { const p = before ? (now - before) / before : null, w = p === null || Math.abs(p) < .005 ? null : p > 0; d = p === null ? null : w === null ? `Same as ${span} before` : [h('em' + ((goodUp === null) ? '' : w === goodUp ? '.up' : '.down'), null, (w ? '↑ ' : '↓ ') + fmt.pct(Math.abs(p))), ` vs ${span} before`] }
  return h(press ? 'button.tile' : 'div.tile', press ? { type: 'button', ...press } : null, h('span', null, label), num(show, now), h('div.delta', null, d), label === 'Unique players' && h('small.how', null, 'Counted by browser, not IP address'))
}
export const table = (cols, rows) => h('div.tablebox', null, h('table', null, h('thead', null, h('tr', null, cols.map(c => h('th' + (c.n ? '.n' : ''), { scope: 'col' }, c.t)))), h('tbody', null, rows.map(r => h('tr', null, cols.map(c => h('td' + (c.n ? '.n' : ''), null, c.v(r))))))))
export const asTable = (cols, rows) => h('details.data', null, h('summary', null, 'Show as a table'), table(cols, rows))

export function bars(rows, value, show, more) {
  rows = rows.filter(r => value(r) > 0); if (!rows.length) return none()
  const max = Math.max(...rows.map(value))
  return h('div.rows', { role: 'list' }, rows.map((r, i) => { const e = h('div.row', { role: 'listitem', style: '--i:' + Math.min(i, 14) }, h('span', { title: r.name }, r.name), h('b', null, show(r)), h('i', null, h('u', { style: `width:${value(r) / max * 100}%` }))); return more ? hover(e, r.name, more(r)) : e }))
}
export function split(parts, show) {
  const t = parts.reduce((a, p) => a + p.n, 0); if (!t) return none()
  const col = ['var(--s1)', 'var(--s2)', 'var(--prev)']
  return h('div', null, h('div.split', { role: 'img', 'aria-label': parts.map(p => `${p.name}: ${show(p.n)}, ${fmt.pct(p.n / t)}`).join('. ') }, parts.map((p, i) => p.n ? hover(h('div', { style: `flex:${p.n / t} 1 0;min-width:0;background:${col[i]}` }, p.n / t > .14 ? Math.round(p.n / t * 100) + '%' : ''), p.name, [[show(p.n), fmt.pct(p.n / t)]]) : null)),
    h('div.legend', null, parts.map((p, i) => h('span', null, h('i.sq', { style: 'background:' + col[i] }), p.name))))
}
const nice = m => { if (m <= 0) return [0, 1]; const p = 10 ** Math.floor(Math.log10(m / 4)), st = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => m / k <= 4.001); const o = []; for (let v = 0; v < m + st * .999; v += st) o.push(+v.toFixed(6)); return o }
// a line over days, with the days before it in grey for comparison
export function line({ rows, prior, key, show, axis = show, label, gaps }) {
  const box = h('div'), vals = [...rows, ...(prior || [])].map(r => r[key]).filter(v => v !== null), H = 250, L = 52, B = 26, T = 10
  if (!vals.some(v => v > 0)) return none()
  const ticks = nice(Math.max(...vals)), top = ticks.at(-1)
  let shown = false; const draw = () => {
    const w = box.clientWidth; if (!w) return; const now = shown ? '' : ' now'; shown = true
    const X = i => rows.length < 2 ? (L + w) / 2 : L + 6 + i * (w - L - 14) / (rows.length - 1), Y = v => T + (H - T - B) * (1 - v / top)
    const path = rs => { let d = '', pen = false; rs.forEach((r, i) => { if (r[key] === null && gaps) { pen = false; return } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(r[key] || 0).toFixed(1); pen = true }); return d }
    const g = s('svg', { class: 'chart', viewBox: `0 0 ${w} ${H}`, height: H, role: 'img', 'aria-label': `${label} by day. Use the table below for the figures.` })
    for (const t of ticks) g.append(s('line', { x1: L, x2: w, y1: Y(t), y2: Y(t), stroke: t ? 'var(--grid)' : 'var(--axis)' }), s('text', { x: L - 9, y: Y(t) + 4, 'text-anchor': 'end' }, axis(t)))
    const every = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor((w - L) / 84)))); rows.forEach((r, i) => { const end = i && X(i) > w - 24; if (i % every === 0) g.append(s('text', { x: end ? w : X(i), y: H - 6, 'text-anchor': end ? 'end' : i ? 'middle' : 'start' }, fmt.day(r.day))) })
    if (prior) g.append(s('path', { d: path(prior), fill: 'none', stroke: 'var(--prev)', 'stroke-width': 2, 'stroke-linejoin': 'round' }))
    if (rows.length > 1 && !gaps) g.append(s('path', { d: path(rows) + `L${X(rows.length - 1)} ${Y(0)}L${X(0)} ${Y(0)}Z`, fill: 'var(--s1)', 'fill-opacity': .1, class: now && 'area' }))
    g.append(s('path', { d: path(rows), fill: 'none', stroke: 'var(--s1)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...(now ? { class: 'line', pathLength: 1 } : {}) }))
    const last = rows.length - 1; if (rows[last][key] !== null) g.append(s('circle', { cx: X(last), cy: Y(rows[last][key]), r: 4, fill: 'var(--s1)', class: 'halo' }), s('circle', { cx: X(last), cy: Y(rows[last][key]), r: 4.5, fill: 'var(--s1)', stroke: 'var(--paper)', 'stroke-width': 2 }))
    const cross = s('g', { visibility: 'hidden' }, s('line', { y1: T, y2: H - B, stroke: 'var(--axis)' }), s('circle', { r: 4.5, fill: 'var(--s1)', stroke: 'var(--paper)', 'stroke-width': 2 })), hit = s('rect', { x: L, y: 0, width: w - L, height: H, fill: 'transparent', tabindex: 0, 'aria-label': 'Move through the days with the arrow keys' })
    let at = last; const go = (i, y) => { at = Math.max(0, Math.min(last, i)); const r = rows[at]; cross.setAttribute('visibility', 'visible'); cross.children[0].setAttribute('x1', X(at)); cross.children[0].setAttribute('x2', X(at)); cross.children[1].setAttribute('cx', X(at)); cross.children[1].setAttribute('cy', Y(r[key] || 0)); cross.children[1].setAttribute('visibility', r[key] === null ? 'hidden' : 'inherit'); const b = g.getBoundingClientRect(); showTip(b.left + X(at), y ?? b.top + Y(r[key] || 0), fmt.long(r.day), [[r[key] === null ? 'No data' : show(r[key]), label, 'var(--s1)'], ...(prior ? [[show(prior[at][key]), fmt.day(prior[at].day), 'var(--prev)']] : [])]) }, off = () => { cross.setAttribute('visibility', 'hidden'); hideTip() }
    hit.addEventListener('pointermove', e => go(Math.round((e.clientX - g.getBoundingClientRect().left - L - 6) / Math.max(1, w - L - 14) * last), e.clientY)); hit.addEventListener('pointerleave', off); hit.addEventListener('blur', off); hit.addEventListener('focus', () => go(at)); hit.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(at + (e.key === 'ArrowLeft' ? -1 : 1)) } })
    g.append(cross, hit); box.replaceChildren(g)
  }
  new ResizeObserver(draw).observe(box)
  return h('div', null, box, prior && h('div.legend', null, h('span', null, h('i', { style: 'background:var(--s1)' }), 'These dates'), h('span', null, h('i', { style: 'background:var(--prev)' }), `The ${rows.length === 1 ? 'day' : rows.length + ' days'} before`)),
    asTable([{ t: 'Day', v: r => fmt.long(r.day) }, { t: label, n: 1, v: r => r[key] === null ? 'No data' : show(r[key]) }, ...(prior ? [{ t: 'Earlier day', n: 1, v: (r) => show(prior[rows.indexOf(r)][key]) }] : [])], rows))
}
const shade = p => p <= 0 ? 'var(--soft)' : `color-mix(in oklab, var(--s1) ${Math.round(14 + p * 86)}%, var(--paper))`
export const scale = (lo, hi) => h('div.scale', null, lo, h('i', null, [.05, .25, .5, .75, 1].map(p => h('u', { style: 'background:' + shade(p) }))), hi)
export function weekHours(list) {
  if (!list.length) return none()
  const D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], F = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], m = new Map(list.map(r => [r.day * 24 + r.hour, r.n])), max = Math.max(...list.map(r => r.n)), hr = q => String(q).padStart(2, '0') + ':00'
  return h('div', null, h('div.heat', null, h('div'), Array.from({ length: 24 }, (_, q) => h('div.hr', null, q % 6 ? '' : hr(q))), D.map((d, i) => [h('div', null, d), Array.from({ length: 24 }, (_, q) => { const n = m.get(i * 24 + q) || 0, e = hover(h('div.cell', { style: 'background:' + shade(n / max), 'aria-label': `${F[i]} ${hr(q)}, ${n} visits` }), `${F[i]}, ${hr(q)} to ${hr((q + 1) % 24)}`, [[fmt.n(n), n === 1 ? 'visit' : 'visits']]); e.tabIndex = -1; return e })])), scale('Fewer visits', 'More visits'))
}
export function cohort(list) {
  if (!list.some(c => c.counts[0])) return none()
  const most = Math.max(.01, ...list.flatMap(c => c.counts.slice(1).map(n => c.counts[0] ? n / c.counts[0] : 0)))
  return h('div.tablebox', null, h('table.coh', null, h('thead', null, h('tr', null, h('th', null, 'First came'), h('th.n', { style: 'padding-right:14px' }, 'Unique players'), list.slice(1).map((_, i) => h('th', { style: 'text-align:center' }, i ? `Week ${i + 1}` : 'Week 1')))),
    h('tbody', null, list.map(c => h('tr', null, h('td', { style: 'white-space:nowrap;padding-right:14px' }, 'Week of ' + fmt.day(c.week)), h('td.n', { style: 'padding-right:14px' }, fmt.n(c.counts[0])), c.counts.slice(1).map((n, i) => { const p = c.counts[0] ? n / c.counts[0] : 0; return h('td', null, hover(h('div', { style: `background:${shade(p / most * .5)}` }, c.counts[0] ? Math.round(p * 100) + '%' : ''), `Week of ${fmt.day(c.week)}, ${i + 1} ${i ? 'weeks' : 'week'} later`, [[fmt.n(n), `of ${fmt.n(c.counts[0])} came back`]])) }))))))
}
// a panel that opens under its button (or above it, if there is more room there) and closes on Tab, a click elsewhere or scrolling
function floats(b, pop, box, opened, most) {
  let open = false
  const outside = e => { if (!box().contains(e.target)) close() }, moved = e => { if (e.type === 'resize' || !pop.contains(e.target)) close() }
  const close = () => { if (!open) return; open = false; if (pop.isConnected) pop.hidePopover(); b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-activedescendant'); removeEventListener('pointerdown', outside, true); removeEventListener('scroll', moved, true); removeEventListener('resize', moved) }
  const start = () => {
    if (open) return; b.focus({ preventScroll: true }); open = true; pop.style.maxHeight = ''; pop.style.maxWidth = b.offsetWidth > 260 ? b.offsetWidth + 'px' : ''; pop.showPopover(); b.setAttribute('aria-expanded', 'true'); opened()
    const r = b.getBoundingClientRect(), under = innerHeight - r.bottom - 14, over = r.top - 14, tall = Math.min(pop.scrollHeight + 2, most), up = tall > under && over > under, high = Math.min(tall, up ? over : under)
    pop.style.minWidth = r.width + 'px'; pop.style.maxHeight = high + 'px'; pop.style.left = Math.max(8, Math.min(r.left, innerWidth - pop.offsetWidth - 8)) + 'px'; pop.style.top = (up ? r.top - 6 - high : r.bottom + 6) + 'px'
    addEventListener('pointerdown', outside, true); addEventListener('scroll', moved, true); addEventListener('resize', moved)
  }
  b.addEventListener('click', () => open ? close() : start()); b.addEventListener('blur', close); return { start, close, isOpen: () => open }
}
// the hub's own dropdown: a button and a list in the page's style. `list` is [value, text] pairs; `pick` gets the new value and its text
let made = 0
export function dropdown({ label, value, name, disabled, pick }, list) {
  const id = 'dd' + ++made, text = h('span'), keep = name && h('input', { type: 'hidden', name }), rows = list.map(([v, t], i) => h('div.opt', { id: id + '-' + i, role: 'option', onclick: () => { choose(i); close() }, onpointermove: () => mark(i) }, h('span', null, t), icon('tick')))
  const pop = h('div.opts', { id, role: 'listbox', 'aria-label': label, popover: 'manual' }, rows), b = h('button.dd', { type: 'button', role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': id, disabled }, text, icon('drop'))
  let now = Math.max(0, list.findIndex(o => o[0] === value)), at = now, typed = '', last = 0
  const show = () => { text.textContent = list[now][1]; b.setAttribute('aria-label', `${label}: ${list[now][1]}`); if (keep) keep.value = list[now][0]; rows.forEach((r, i) => r.setAttribute('aria-selected', i === now)) }
  const mark = (i, look) => { at = i; rows.forEach((r, k) => r.classList.toggle('at', k === i)); b.setAttribute('aria-activedescendant', rows[i].id); if (look) rows[i].scrollIntoView({ block: 'nearest' }) }
  const choose = i => { if (i === now) return; now = i; show(); pick?.(list[i][0], list[i][1]) }
  const { start, close, isOpen } = floats(b, pop, () => box, () => mark(now, true), 320)
  pop.addEventListener('pointerdown', e => e.preventDefault()); pop.addEventListener('click', e => e.preventDefault()) // inside a label, a click would press the button again
  b.addEventListener('keydown', e => {
    const k = e.key, end = list.length - 1
    if (k === 'Escape') { if (isOpen()) { e.preventDefault(); e.stopPropagation(); close() } return }
    if (k === 'Tab') return close()
    if (k === 'Enter' || k === ' ') { e.preventDefault(); if (isOpen()) { choose(at); close() } else start(); return }
    const to = k === 'ArrowDown' ? Math.min(end, at + 1) : k === 'ArrowUp' ? Math.max(0, at - 1) : k === 'Home' ? 0 : k === 'End' ? end : null
    if (to !== null) { e.preventDefault(); if (isOpen()) mark(to, true); else start(); return }
    if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) { typed = Date.now() - last > 700 ? k : typed + k; last = Date.now(); const i = list.findIndex(o => o[1].toLowerCase().startsWith(typed.toLowerCase())); if (i >= 0) { start(); mark(i, true) } }
  })
  const box = h('div.ddbox', null, b, keep, pop); show(); return box
}
// the hub's own calendar. Days are 'YYYY-MM-DD'; `range` is the [first, last] day to shade, `max` the last day that can be picked
const plus = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10), inMonth = (day, n) => { const [y, m, d] = day.split('-').map(Number), end = new Date(Date.UTC(y, m + n, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + n, Math.min(d, end))).toISOString().slice(0, 10) }
const said = (day, o) => new Date(day).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o })
export function datePicker({ label, value, max, range, pick }) {
  const id = 'dd' + ++made, pop = h('div.opts.cal', { id, role: 'dialog', 'aria-label': label, popover: 'manual' }), b = h('button.dd', { type: 'button', role: 'combobox', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': id, 'aria-label': `${label}: ${said(value, { day: 'numeric', month: 'long', year: 'numeric' })}` }, h('span', null, said(value, { day: 'numeric', month: 'short', year: 'numeric' })), icon('cal'))
  let at = value
  const go = day => { at = day > max ? max : day; draw() }, choose = day => { if (day > max) return; close(); if (day !== value) pick(day) }
  const draw = () => {
    const first = at.slice(0, 8) + '01', from = plus(first, -((new Date(first).getUTCDay() + 6) % 7)), turn = (n, t) => h('button.iconb', { type: 'button', tabIndex: -1, 'aria-label': t, disabled: n > 0 && inMonth(first, 1) > max, onclick: () => go(inMonth(at, n)) }, icon(n < 0 ? 'prev' : 'next'))
    pop.replaceChildren(h('div.calhead', null, turn(-1, 'Month before'), h('b', { 'aria-live': 'polite' }, said(first, { month: 'long', year: 'numeric' })), turn(1, 'Month after')),
      h('div.days', { role: 'grid', 'aria-label': said(first, { month: 'long', year: 'numeric' }) }, h('div', { role: 'row' }, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => h('span', { role: 'columnheader' }, d))), Array.from({ length: 6 }, (_, w) => h('div', { role: 'row' }, Array.from({ length: 7 }, (_, i) => {
        const day = plus(from, w * 7 + i), cls = [day.slice(0, 7) !== at.slice(0, 7) && 'out', day > range[0] && day < range[1] && 'mid', range.includes(day) && 'end', day === max && 'today', day === at && 'at'].filter(Boolean)
        return h('div' + cls.map(c => '.' + c).join(''), { id: `${id}-${day}`, role: 'gridcell', 'aria-label': said(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 'aria-selected': String(day === value), 'aria-disabled': day > max ? 'true' : null, onclick: () => choose(day) }, String(+day.slice(8)))
      })))))
    b.setAttribute('aria-activedescendant', `${id}-${at}`)
  }
  const { start, close, isOpen } = floats(b, pop, () => box, () => go(value), 400)
  pop.addEventListener('pointerdown', e => e.preventDefault())
  b.addEventListener('keydown', e => {
    const k = e.key
    if (k === 'Escape') { if (isOpen()) { e.preventDefault(); e.stopPropagation(); close() } return }
    if (k === 'Enter' || k === ' ') { e.preventDefault(); return isOpen() ? choose(at) : start() }
    const to = k === 'ArrowLeft' ? plus(at, -1) : k === 'ArrowRight' ? plus(at, 1) : k === 'ArrowUp' ? plus(at, -7) : k === 'ArrowDown' ? plus(at, 7) : k === 'PageUp' ? inMonth(at, -1) : k === 'PageDown' ? inMonth(at, 1) : null
    if (to) { e.preventDefault(); isOpen() ? go(to) : start() }
  })
  const box = h('div.ddbox', null, b, pop); return box
}
let tt; export const toast = m => { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200) }
