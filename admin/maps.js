// The moving maps: Abuja by region, by street and by hour, the riders who are out now, and the countries people play from.
import { h, fmt, country, showTip, hideTip, scale } from './ui.js'
import { LAND, AT } from './world.js'

export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.hidden
const ease = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3
// a canvas that fits its box, follows the theme and draws only while it is on screen. draw() returns true while it still has something to move
function stage(aspect, label, draw) {
  const cv = h('canvas', { role: 'img', 'aria-label': label }), box = h('div.stage', { style: 'aspect-ratio:' + aspect }, cv), g = cv.getContext('2d')
  let seen = true, on = false, t0 = 0, first = true, st = null; const css = k => st.getPropertyValue(k).trim()
  const paint = now => { on = false; const w = cv.width, H = cv.height; if (!w || !st) return; t0 ||= now; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, w, H); if (draw(g, w, H, calm() ? 1e9 : now - t0, css, w / box.clientWidth, now) && seen && box.isConnected && !calm()) wake() }
  const wake = () => { if (!on) { on = true; requestAnimationFrame(paint) } }
  const size = () => { const w = box.clientWidth, H = box.clientHeight; if (!w) return; const d = Math.min(2, devicePixelRatio); cv.width = Math.round(w * d); cv.height = Math.round(H * d); st = getComputedStyle(document.documentElement); box.fresh?.(); paint(performance.now()); first = false }
  new ResizeObserver(size).observe(box); new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen && !first) wake() }).observe(box)
  new MutationObserver(size).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', size); document.addEventListener('visibilitychange', () => { if (!document.hidden) wake() })
  return Object.assign(box, { cv, wake, again() { t0 = 0; wake() } })
}
// each place belongs to the region whose centre is nearest, exactly as in the game
function regionShapes(areas, [x0, x1, z0, z1]) {
  return areas.map(a => {
    let p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
    for (const b of areas) if (b !== a) { const mx = (a.p[0] + b.p[0]) / 2, mz = (a.p[1] + b.p[1]) / 2, dx = b.p[0] - a.p[0], dz = b.p[1] - a.p[1], side = q => (q[0] - mx) * dx + (q[1] - mz) * dz, o = []; p.forEach((q, i) => { const r = p[(i + 1) % p.length], s = side(q), t = side(r); if (s <= 0) o.push(q); if (s * t < 0) { const k = s / (s - t); o.push([q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k]) } }); p = o }
    return { n: a.n, p: a.p, shape: p }
  })
}
export const nearest = (map, x, z) => map.areas.reduce((a, b) => Math.hypot(b.p[0] - x, b.p[1] - z) < Math.hypot(a.p[0] - x, a.p[1] - z) ? b : a).n
// only the part of the city that has roads or rides
const around = (map, zs = []) => { const [x0, x1, z0, z1] = map.box; let lo = z1, hi = z0; const see = z => { lo = Math.min(lo, z); hi = Math.max(hi, z) }; zs.forEach(see); for (const r of map.roads) for (let i = 2; i < r.length; i += 2) see(r[i]); return [x0, x1, Math.max(z0, lo - 150), Math.min(z1, hi + 250)] }
function roads(map, box) { // the streets, kept as a picture until the size or the colours change
  let pic = null; return { clear() { pic = null }, put(g, w, H, css, d, alpha = .5) {
    if (!pic) { pic = document.createElement('canvas'); pic.width = w; pic.height = H; const c = pic.getContext('2d'), k = w / (box[1] - box[0]); c.strokeStyle = css('--mute'); c.lineCap = c.lineJoin = 'round'; for (const r of map.roads) { c.lineWidth = d * (r[0] > 3 ? 1.2 : .45); c.beginPath(); for (let i = 1; i < r.length; i += 2) c.lineTo((r[i] - box[0]) * k, (r[i + 1] - box[2]) * k); c.stroke() } }
    g.globalAlpha = alpha; g.drawImage(pic, 0, 0); g.globalAlpha = 1 } }
}
function label(g, text, x, y, w, css, d, size = 11, bold = 600) { g.font = `${bold} ${size * d}px system-ui`; g.textAlign = 'center'; g.lineWidth = 3.5 * d; g.lineJoin = 'round'; g.strokeStyle = css('--page'); g.fillStyle = css('--ink'); const q = g.measureText(text).width / 2 + 5 * d, tx = Math.max(q, Math.min(w - q, x)); g.strokeText(text, tx, y); g.fillText(text, tx, y) }

// regions, streets and a day played through. `pick` hears about the region that is clicked
export function cityMap(map, { cells, areas, day }, pick) {
  const box = around(map, cells.map(c => c.z * 100)), [x0, x1, z0, z1] = box, shapes = regionShapes(map.areas, box), net = roads(map, box), of = new Map(areas.map(a => [a.name, a])), most = Math.max(1, ...areas.map(a => a.secs)), order = new Map([...areas].sort((a, b) => b.secs - a.secs).map((a, i) => [a.name, i]))
  const strong = [...cells].sort((a, b) => a.secs - b.secs)[Math.floor(cells.length * .97)]?.secs || 1, at = new Map(cells.map(c => [c.x + ',' + c.z, c])), hours = Array.from({ length: 24 }, () => []); for (const q of day) hours[q[0]].push(q)
  const loud = [...day].map(q => q[3]).sort((a, b) => a - b)[Math.floor(day.length * .97)] || 1, sum = hours.map(l => l.reduce((a, q) => a + q[3], 0)), top = Math.max(1, ...sum)
  let mode = 'regions', over = null, chosen = null, hour = 0, turnAt = 0, playing = false
  const face = stage((x1 - x0) / (z1 - z0), 'Map of Abuja. The region list beside it gives the same figures as text.', (g, w, H, t, css, d, now) => {
    const k = w / (x1 - x0), X = x => (x - x0) * k, Z = z => (z - z0) * k; let moving = false; const small = w / d < 520
    const squares = (list, alpha, max, late = () => 1) => { g.fillStyle = css('--s1'); for (const [x, z, s] of list) { const e = late(x, z); if (e <= 0) continue; g.globalAlpha = (.14 + .86 * Math.min(1, Math.sqrt(s / max))) * alpha * e; g.fillRect(X(x * 100), Z(z * 100), 100 * k + .5, 100 * k + .5) } g.globalAlpha = 1 }
    if (mode === 'regions') {
      for (const s of shapes) { const v = (of.get(s.n)?.secs || 0) / most, e = ease((t - order.get(s.n) * 45) / 600), hot = s.n === over || s.n === chosen; if (e < 1) moving = true; g.beginPath(); s.shape.forEach(p => g.lineTo(X(p[0]), Z(p[1]))); g.closePath(); g.globalAlpha = v ? (.07 + .68 * Math.sqrt(v)) * e + (hot ? .1 : 0) : hot ? .1 : 0; g.fillStyle = css('--s1'); g.fill(); g.globalAlpha = 1; g.lineWidth = d; g.strokeStyle = css('--page'); g.stroke() }
      net.put(g, w, H, css, d, .34); for (const s of shapes) if (s.n === chosen || s.n === over) { g.beginPath(); s.shape.forEach(p => g.lineTo(X(p[0]), Z(p[1]))); g.closePath(); g.lineWidth = (s.n === chosen ? 2.4 : 1.4) * d; g.strokeStyle = css('--ink'); g.stroke() }
      for (const s of shapes) { label(g, s.n, X(s.p[0]), Z(s.p[1]), w, css, d, small ? 9.5 : 12); if (!small && of.get(s.n)?.secs) label(g, fmt.time(of.get(s.n).secs), X(s.p[0]), Z(s.p[1]) + 15 * d, w, css, d, 11, 450) }
    } else if (mode === 'streets') {
      const R = Math.hypot(x1 - x0, z1 - z0) * .62, front = t / 1100 * (R + 900); moving = front < R + 900; squares(cells.map(c => [c.x, c.z, c.secs]), 1, strong, (x, z) => Math.min(1, (front - Math.hypot(x * 100, z * 100)) / 900)); net.put(g, w, H, css, d); for (const s of shapes) label(g, s.n, X(s.p[0]), Z(s.p[1]), w, css, d, small ? 9.5 : 12)
    } else {
      if (playing) { moving = true; turnAt ||= now; if (now - turnAt > 700) { turnAt = now; hour = (hour + 1) % 24; tick() } }
      const f = playing ? Math.min(1, (now - turnAt) / 700) : 0, next = (hour + 1) % 24; net.put(g, w, H, css, d, .4); squares(hours[hour].map(q => q.slice(1)), 1 - f, loud); if (f) squares(hours[next].map(q => q.slice(1)), f, loud); for (const s of shapes) label(g, s.n, X(s.p[0]), Z(s.p[1]), w, css, d, small ? 9.5 : 12)
    }
    return moving
  }); face.fresh = net.clear
  const spot = e => { const r = face.cv.getBoundingClientRect(); return [x0 + (e.clientX - r.left) / r.width * (x1 - x0), z0 + (e.clientY - r.top) / r.height * (z1 - z0)] }
  face.cv.addEventListener('pointermove', e => { const [x, z] = spot(e), n = nearest(map, x, z); if (mode === 'regions') { face.cv.style.cursor = 'pointer'; if (over !== n) { over = n; face.wake() } const a = of.get(n); showTip(e.clientX, e.clientY, n, a?.secs ? [[fmt.time(a.secs), 'ridden'], [fmt.n(a.visitors), a.visitors === 1 ? 'person' : 'people'], [fmt.km(a.dist), 'covered']] : [['Nobody', 'has ridden here yet']]) } else { face.cv.style.cursor = ''; const c = mode === 'streets' && at.get(Math.floor(x / 100) + ',' + Math.floor(z / 100)); c ? showTip(e.clientX, e.clientY, n, [[fmt.time(c.secs), 'ridden here'], [fmt.n(c.visitors), c.visitors === 1 ? 'person' : 'people']]) : hideTip() } })
  face.cv.addEventListener('pointerleave', () => { over = null; hideTip(); face.wake() }); face.cv.addEventListener('click', e => { if (mode === 'regions') pick(nearest(map, ...spot(e))) })
  const slide = h('input', { type: 'range', min: 0, max: 23, step: 1, 'aria-label': 'Hour of the day', oninput: () => { stop(); hour = +slide.value; tick(); face.wake() } }), out = h('output'), go = h('button.b.min', { type: 'button', onclick: () => playing ? stop() : start() }), row = h('div.play', { hidden: true }, go, slide, out), key = scale('Less time', 'More time')
  const tick = () => { slide.value = hour; const s = String(hour).padStart(2, '0') + ':00'; out.replaceChildren(h('b', null, s), sum[hour] ? Math.round(sum[hour] / top * 100) + '% of the busiest' : 'Nobody riding'); slide.setAttribute('aria-valuetext', s) }
  const start = () => { playing = true; turnAt = 0; go.textContent = 'Pause'; face.wake() }, stop = () => { playing = false; go.textContent = 'Play'; face.wake() }
  const tabs = h('div.tabs', { role: 'group', 'aria-label': 'Kind of map' }, [['regions', 'Regions'], ['streets', 'Streets'], ['day', 'Play a day']].map(([k, n]) => h('button', { type: 'button', 'data-k': k, onclick: () => set(k) }, n)))
  const set = k => { mode = k; tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k))); row.hidden = k !== 'day'; tick(); k === 'day' && !calm() ? start() : stop(); face.again() }
  hour = Math.max(0, sum.findIndex(Boolean)); set('regions')
  return { tabs, el: h('div', null, face, row, key), choose(n) { chosen = n; face.wake() }, hours: n => { const o = Array(24).fill(0); for (const q of day) if (nearest(map, q[1] * 100 + 50, q[2] * 100 + 50) === n) o[q[0]] += q[3]; return o } }
}

// the riders who are out now. They glide from one report to the next, and a newcomer sends out a ring
export function liveMap(map) {
  const box = around(map), [x0, x1, z0, z1] = box, net = roads(map, box), who = new Map()
  const face = stage((x1 - x0) / (z1 - z0), 'Map of Abuja showing where people are riding now. The list below gives the same as text.', (g, w, H, t, css, d, now) => {
    const k = w / (x1 - x0), X = x => (x - x0) * k, Z = z => (z - z0) * k, small = w / d < 520; net.put(g, w, H, css, d, .42); for (const a of map.areas) { g.globalAlpha = .75; label(g, a.n, X(a.p[0]), Z(a.p[1]), w, css, d, small ? 9 : 11, 500) } g.globalAlpha = 1
    for (const [id, p] of who) {
      const f = Math.min(1, (now - p.t) / 5000), a = p.gone ? 1 - Math.min(1, (now - p.gone) / 900) : 1; if (calm() && p.gone || a <= 0) { who.delete(id); continue } const f2 = calm() ? 1 : f; p.cx = p.fx + (p.x - p.fx) * f2; p.cz = p.fz + (p.z - p.fz) * f2
      const tr = p.trail; if (tr.length < 1 || Math.hypot(tr.at(-1)[0] - p.cx, tr.at(-1)[1] - p.cz) > 12) { tr.push([p.cx, p.cz]); if (tr.length > 26) tr.shift() }
      g.lineCap = 'round'; g.strokeStyle = css('--s1'); for (let i = 1; i < tr.length; i++) { g.globalAlpha = a * i / tr.length * .55; g.lineWidth = 2.6 * d; g.beginPath(); g.moveTo(X(tr[i - 1][0]), Z(tr[i - 1][1])); g.lineTo(X(tr[i][0]), Z(tr[i][1])); g.stroke() }
      const x = X(p.cx), z = Z(p.cz), ring = (r, al) => { g.globalAlpha = al * a; g.beginPath(); g.arc(x, z, r * d, 0, 7); g.fillStyle = css('--s1'); g.fill() }, beat = calm() ? .3 : (now / 1900 + p.off) % 1; ring(5 + beat * 11, .28 * (1 - beat)); if (now - p.born < 1600 && !calm()) { const q = (now - p.born) / 1600; g.globalAlpha = 1 - q; g.lineWidth = 2 * d; g.strokeStyle = css('--s1'); g.beginPath(); g.arc(x, z, (6 + q * 46) * d, 0, 7); g.stroke() }
      g.globalAlpha = a; g.beginPath(); g.arc(x, z, 5 * d, 0, 7); g.fillStyle = css('--s1'); g.fill(); g.lineWidth = 2 * d; g.strokeStyle = css('--page'); g.stroke()
    }
    g.globalAlpha = 1; return who.size > 0
  }); face.fresh = net.clear
  face.cv.addEventListener('pointermove', e => { const r = face.cv.getBoundingClientRect(), k = r.width / (x1 - x0); let best = null, bd = 18; for (const p of who.values()) { const q = Math.hypot((p.cx - x0) * k - (e.clientX - r.left), (p.cz - z0) * k - (e.clientY - r.top)); if (q < bd) { bd = q; best = p } } best ? showTip(e.clientX, e.clientY, best.r.area || 'Riding', [[best.r.bike || 'No bike yet', ''], [country(best.r.country), ''], [fmt.time(best.r.active), 'in the game']]) : hideTip() }); face.cv.addEventListener('pointerleave', hideTip)
  return { el: face, set(list) { const now = performance.now(), ids = new Set(); let fresh = 0; for (const r of list) if (r.x !== null) { ids.add(r.id); let p = who.get(r.id); if (!p) { p = { cx: r.x, cz: r.z, trail: [], born: now, off: Math.random() }; who.set(r.id, p); fresh++ } p.fx = p.cx; p.fz = p.cz; if (Math.hypot(r.x - p.cx, r.z - p.cz) > 700) { p.fx = r.x; p.fz = r.z; p.trail = [] } p.x = r.x; p.z = r.z; p.t = now; p.r = r; p.gone = 0 } for (const [id, p] of who) if (!ids.has(id)) p.gone ||= now; face.wake(); return fresh } }
}

// countries as bubbles on a dotted world, with a line from each to Abuja
export function worldMap(rows) {
  rows = rows.filter(r => AT[r.name]).sort((a, b) => b.visitors - a.visitors); const max = rows[0]?.visitors || 1, home = [7.5, 9], X = (l, w) => (l + 170) / 350 * w, Y = (b, H) => (80 - b) / 136 * H
  const dots = LAND.flatMap((r, j) => [...BigInt('0x' + r).toString(2).padStart(144, '0')].flatMap((b, i) => b === '1' ? [[-178.75 + i * 2.5, 78.75 - j * 2.5]] : [])); let over = null
  const face = stage('350 / 150', 'World map of the countries people play from. The table below gives the same as text.', (g, w, H, t, css, d, now) => {
    const s = w / 350; g.fillStyle = css('--axis'); for (const [l, b] of dots) { const e = ease((t - Math.hypot(l - home[0], b - home[1]) * 5) / 350); if (!e) continue; g.globalAlpha = .75 * e; g.beginPath(); g.arc(X(l, w), Y(b, H), .82 * s, 0, 7); g.fill() }
    const hx = X(home[0], w), hy = Y(home[1], H)
    rows.slice(0, 40).forEach((r, i) => {
      const [l, b] = AT[r.name], x = X(l, w), y = Y(b, H), e = ease((t - 350 - i * 70) / 800), cx = (x + hx) / 2, cy = Math.min(y, hy) - Math.hypot(x - hx, y - hy) * .32, pt = u => [(1 - u) ** 2 * x + 2 * u * (1 - u) * cx + u * u * hx, (1 - u) ** 2 * y + 2 * u * (1 - u) * cy + u * u * hy]; if (e <= 0) return
      if (r.name !== 'NG') { g.globalAlpha = r.name === over ? .95 : .42; g.strokeStyle = css('--s1'); g.lineWidth = (r.name === over ? 1.8 : 1.1) * d; g.beginPath(); for (let u = 0; u <= e + .001; u += .04) g.lineTo(...pt(Math.min(1, u))); g.stroke(); if (e === 1 && !calm()) { const u = (now / 2600 + i * .37) % 1, q = pt(u); g.globalAlpha = Math.sin(u * Math.PI); g.fillStyle = css('--s1'); g.beginPath(); g.arc(q[0], q[1], 2 * d, 0, 7); g.fill() } }
      const R = (3 + 11 * Math.sqrt(r.visitors / max)) * d * Math.min(1.25, Math.max(.6, w / d / 760)) * e; g.globalAlpha = .3; g.fillStyle = css('--s1'); g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(x, y, Math.max(2 * d, R * .36), 0, 7); g.fill(); if (i < 4 && w / d > 560) label(g, country(r.name), x, y - R - 5 * d, w, css, d, 11, 550)
    }); g.globalAlpha = 1; return rows.length > 0
  })
  face.cv.addEventListener('pointermove', e => { const q = face.cv.getBoundingClientRect(); let best = null, bd = 16; for (const r of rows) { const m = Math.hypot(X(AT[r.name][0], q.width) - e.clientX + q.left, Y(AT[r.name][1], q.height) - e.clientY + q.top); if (m < bd) { bd = m; best = r } } over = best?.name || null; best ? showTip(e.clientX, e.clientY, country(best.name), [[fmt.n(best.visitors), best.visitors === 1 ? 'person' : 'people'], [fmt.time(best.avg_active), 'average time']]) : hideTip() }); face.cv.addEventListener('pointerleave', () => { over = null; hideTip() })
  return face
}
