// Small building blocks: elements, number formats, charts. Text always goes in as text, never as HTML.
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ')
  for (const [k, v] of Object.entries(props || {})) if (v === undefined || v === null || v === false) continue; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && typeof v !== 'string' && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v)
  e.append(...kids.flat(9).filter(k => k !== null && k !== undefined && k !== false)); return e
}
const NS = 'http://www.w3.org/2000/svg'
export const s = (tag, a, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); e.append(...kids); return e }
const ICONS = {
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
export function tile(label, value, now, before, goodUp = true, span) {
  let d = null
  if (before !== undefined && span) { const p = before ? (now - before) / before : null, w = p === null || Math.abs(p) < .005 ? null : p > 0; d = p === null ? 'Not enough history to compare' : w === null ? `Same as ${span} before` : [h('em' + ((goodUp === null) ? '' : w === goodUp ? '.up' : '.down'), null, (w ? '↑ ' : '↓ ') + fmt.pct(Math.abs(p))), ` vs ${span} before`] }
  return h('div.tile', null, h('span', null, label), h('b', null, value), h('div.delta', null, d))
}
export const table = (cols, rows) => h('div.tablebox', null, h('table', null, h('thead', null, h('tr', null, cols.map(c => h('th' + (c.n ? '.n' : ''), { scope: 'col' }, c.t)))), h('tbody', null, rows.map(r => h('tr', null, cols.map(c => h('td' + (c.n ? '.n' : ''), null, c.v(r))))))))
export const asTable = (cols, rows) => h('details.data', null, h('summary', null, 'Show as a table'), table(cols, rows))

export function bars(rows, value, show, more) {
  rows = rows.filter(r => value(r) > 0); if (!rows.length) return none()
  const max = Math.max(...rows.map(value))
  return h('div.rows', { role: 'list' }, rows.map(r => { const e = h('div.row', { role: 'listitem' }, h('span', { title: r.name }, r.name), h('b', null, show(r)), h('i', null, h('u', { style: `width:${value(r) / max * 100}%` }))); return more ? hover(e, r.name, more(r)) : e }))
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
  const draw = () => {
    const w = box.clientWidth; if (!w) return
    const X = i => rows.length < 2 ? (L + w) / 2 : L + 6 + i * (w - L - 14) / (rows.length - 1), Y = v => T + (H - T - B) * (1 - v / top)
    const path = rs => { let d = '', pen = false; rs.forEach((r, i) => { if (r[key] === null && gaps) { pen = false; return } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(r[key] || 0).toFixed(1); pen = true }); return d }
    const g = s('svg', { class: 'chart', viewBox: `0 0 ${w} ${H}`, height: H, role: 'img', 'aria-label': `${label} by day. Use the table below for the figures.` })
    for (const t of ticks) g.append(s('line', { x1: L, x2: w, y1: Y(t), y2: Y(t), stroke: t ? 'var(--grid)' : 'var(--axis)' }), s('text', { x: L - 9, y: Y(t) + 4, 'text-anchor': 'end' }, axis(t)))
    const every = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor((w - L) / 84)))); rows.forEach((r, i) => { if (i % every === 0 && X(i) < w - 24) g.append(s('text', { x: X(i), y: H - 6, 'text-anchor': i ? 'middle' : 'start' }, fmt.day(r.day))) })
    if (prior) g.append(s('path', { d: path(prior), fill: 'none', stroke: 'var(--prev)', 'stroke-width': 2, 'stroke-linejoin': 'round' }))
    if (rows.length > 1 && !gaps) g.append(s('path', { d: path(rows) + `L${X(rows.length - 1)} ${Y(0)}L${X(0)} ${Y(0)}Z`, fill: 'var(--s1)', opacity: .1 }))
    g.append(s('path', { d: path(rows), fill: 'none', stroke: 'var(--s1)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }))
    const last = rows.length - 1; if (rows[last][key] !== null) g.append(s('circle', { cx: X(last), cy: Y(rows[last][key]), r: 4.5, fill: 'var(--s1)', stroke: 'var(--paper)', 'stroke-width': 2 }))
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
  return h('div.tablebox', null, h('table.coh', null, h('thead', null, h('tr', null, h('th', null, 'First came'), h('th.n', { style: 'padding-right:14px' }, 'People'), list.slice(1).map((_, i) => h('th', { style: 'text-align:center' }, i ? `Week ${i + 1}` : 'Week 1')))),
    h('tbody', null, list.map(c => h('tr', null, h('td', { style: 'white-space:nowrap;padding-right:14px' }, 'Week of ' + fmt.day(c.week)), h('td.n', { style: 'padding-right:14px' }, fmt.n(c.counts[0])), c.counts.slice(1).map((n, i) => { const p = c.counts[0] ? n / c.counts[0] : 0; return h('td', null, hover(h('div', { style: `background:${shade(p / most * .5)}` }, c.counts[0] ? Math.round(p * 100) + '%' : ''), `Week of ${fmt.day(c.week)}, ${i + 1} ${i ? 'weeks' : 'week'} later`, [[fmt.n(n), `of ${fmt.n(c.counts[0])} came back`]])) }))))))
}
export function heatMap(map, cells) {
  const cv = h('canvas', { role: 'img', 'aria-label': 'Map of Abuja with the most ridden places shaded. The area and street lists give the same information as text.' }), box = h('div.map', null, cv), [x0, x1, z0, z1] = map.box, max = [...cells].sort((a, b) => a.secs - b.secs)[Math.floor(cells.length * .97)]?.secs || 1, at = new Map(cells.map(c => [c.x + ',' + c.z, c]))
  const draw = () => {
    const w = box.clientWidth, H = box.clientHeight; if (!w) return
    const d = Math.min(2, devicePixelRatio), st = getComputedStyle(document.documentElement), css = k => st.getPropertyValue(k).trim(); cv.width = w * d; cv.height = H * d; const c = cv.getContext('2d'), k = w * d / (x1 - x0), X = x => (x - x0) * k, Y = z => (z - z0) * k
    for (const q of cells) { c.globalAlpha = .16 + .84 * Math.min(1, Math.sqrt(q.secs / max)); c.fillStyle = css('--s1'); c.fillRect(X(q.x * 100), Y(q.z * 100), 100 * k + .5, 100 * k + .5) }
    c.globalAlpha = .5; c.strokeStyle = css('--mute'); c.lineCap = 'round'; for (const r of map.roads) { c.lineWidth = d * (r[0] > 3 ? 1.3 : .5); c.beginPath(); for (let i = 1; i < r.length; i += 2) c.lineTo(X(r[i]), Y(r[i + 1])); c.stroke() }
    c.globalAlpha = 1; c.font = `600 ${(w < 520 ? 10 : 13) * d}px system-ui`; c.textAlign = 'center'; c.lineWidth = 4 * d; c.lineJoin = 'round'; c.strokeStyle = css('--paper'); c.fillStyle = css('--ink'); for (const a of map.areas) { const q = c.measureText(a.n).width / 2 + 6 * d, tx = Math.max(q, Math.min(cv.width - q, X(a.p[0]))); c.strokeText(a.n, tx, Y(a.p[1])); c.fillText(a.n, tx, Y(a.p[1])) }
  }
  new ResizeObserver(draw).observe(box); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', draw); box.redraw = draw
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(), x = x0 + (e.clientX - r.left) / r.width * (x1 - x0), z = z0 + (e.clientY - r.top) / r.height * (z1 - z0), c = at.get(Math.floor(x / 100) + ',' + Math.floor(z / 100)); if (!c) return hideTip(); const n = [...map.areas].sort((a, b) => Math.hypot(a.p[0] - x, a.p[1] - z) - Math.hypot(b.p[0] - x, b.p[1] - z))[0].n; showTip(e.clientX, e.clientY, n, [[fmt.time(c.secs), 'ridden here'], [fmt.n(c.visitors), c.visitors === 1 ? 'person' : 'people']]) }); cv.addEventListener('pointerleave', hideTip)
  return h('div', null, box, scale('Less time', 'More time'))
}
let tt; export const toast = m => { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200) }
