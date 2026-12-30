import { h, icon, fmt, card, tile, bars, split, line, table, none, weekHours, cohort, heatMap, country, language } from './ui.js'
import { api, can } from './app.js'

const RANGES = [['1', 'Today', 'day'], ['7', 'Last 7 days', '7 days'], ['30', 'Last 30 days', '30 days'], ['90', 'Last 90 days', '90 days'], ['365', 'Last 12 months', '12 months'], ['x', 'Choose dates', '']]
const pickd = { range: '30', from: '', to: '', country: '', device: '', metric: 'visitors' }
const abuja = (back = 0) => new Date(Date.now() + 36e5 - back * 864e5).toISOString().slice(0, 10)
const abujaDay = t => new Date(t + 36e5).toISOString().slice(0, 10)
const query = () => { const p = new URLSearchParams(); const x = pickd.range === 'x'; p.set('from', x ? pickd.from : abuja(pickd.range - 1)); p.set('to', x ? pickd.to : abuja()); if (pickd.country) p.set('country', pickd.country); if (pickd.device) p.set('device', pickd.device); return p.toString() }
const spanName = d => d === 1 ? 'the day' : `${d} days`
const people = r => [[fmt.n(r.visitors), r.visitors === 1 ? 'person' : 'people'], [fmt.n(r.sessions), r.sessions === 1 ? 'visit' : 'visits']]
const spent = r => [[fmt.time(r.secs), 'ridden in total'], [fmt.km(r.dist), 'ridden'], [fmt.time(r.avg_secs), 'on a usual visit'], ...people(r)]
let map

export async function analytics(body, top, id) {
  const opt = await api('options'), out = h('div'), dates = h('span', { style: 'display:flex;gap:8px' })
  const pick = (k, label, list) => h('select', { 'aria-label': label, onchange: e => { pickd[k] = e.target.value; if (k === 'range') custom(); load() } }, list.map(([v, t]) => h('option', { value: v, selected: pickd[k] === v }, t)))
  const custom = () => { if (pickd.range === 'x') { pickd.from ||= abuja(29); pickd.to ||= abuja() } dates.hidden = pickd.range !== 'x'; dates.replaceChildren(...['from', 'to'].map(k => h('input', { type: 'date', 'aria-label': k === 'from' ? 'First day' : 'Last day', value: pickd[k], max: abuja(), onchange: e => { if (e.target.value) { pickd[k] = e.target.value; load() } } }))) }
  custom()
  const csv = can('admin') && h('a.b', { style: 'margin-left:auto', download: '' }, icon('down'), 'Download visits')
  let n = 0; const load = async () => {
    const my = ++n; if (csv) csv.href = '/api/admin/export?' + query(); out.firstChild?.classList.add('busy')
    try { const [d, m] = await Promise.all([api(`stats/${id}?${query()}`), id === 'places' ? map ||= await api('map') : null]); if (my !== n) return
      // compare only with a stretch of time that was counted from start to end
      if (d.before && !(opt.first && abujaDay(opt.first) <= new Date(Date.parse(d.filter.from) - d.filter.days * 864e5).toISOString().slice(0, 10))) { for (const k in d.before) d.before[k] = 0; d.prior = null }
      out.replaceChildren(h('div.grid', null, VIEWS[id](d, spanName(d.filter.days), m))) } catch (e) { if (my === n && e.status !== 401) out.replaceChildren(h('p.err', { role: 'alert' }, e.message)) }
  }
  body.append(h('div.filters', null, pick('range', 'Dates', RANGES), dates, pick('country', 'Country', [['', 'All countries'], ...opt.countries.map(c => [c, country(c)])]), pick('device', 'Device', [['', 'All devices'], ['Phone', 'Phones'], ['Computer', 'Computers'], ['Tablet', 'Tablets']]), csv), out)
  if (!opt.first) body.prepend(h('div.card', { style: 'margin-bottom:18px' }, h('h2', null, 'No visits yet'), h('p.mute', { style: 'margin-top:4px' }, 'Figures appear here within a minute of someone opening the game from this server.')))
  await load()
}

const METRICS = { visitors: ['People', fmt.big], sessions: ['Visits', fmt.big], avg_active: ['Time', fmt.time], rides: ['Rides', fmt.big], dist: ['Distance', fmt.km] }
function trend(d) {
  const box = h('div'), draw = () => { const [t, show] = METRICS[pickd.metric], label = t === 'Time' ? 'Average time' : t; box.replaceChildren(line({ rows: d.daily, prior: d.prior, key: pickd.metric, show, label })); tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === pickd.metric)) }
  const tabs = h('div.tabs', { role: 'group', 'aria-label': 'What to plot' }, Object.entries(METRICS).map(([k, [t]]) => h('button', { type: 'button', 'data-k': k, onclick: () => { pickd.metric = k; draw() } }, t))); draw(); return card('', 'Day by day', { note: 'Days are counted in Abuja time.', side: tabs }, box)
}
const named = (rows, f) => rows.map(r => ({ ...r, name: f(r.name) }))
const share = (rows, key) => { const t = rows.reduce((a, r) => a + r[key], 0) || 1; return r => fmt.pct(r[key] / t) }
const timeCard = (size, title, rows, note) => card(size, title, note, bars(rows, r => r.secs, r => fmt.time(r.secs), spent))

const VIEWS = {
  overview: (d, span) => { const a = d.now, b = d.before; return [
    h('div.card.tiles', null, tile('People', fmt.big(a.visitors), a.visitors, b.visitors, true, span), tile('Visits', fmt.big(a.sessions), a.sessions, b.sessions, true, span), tile('Average time in the app', fmt.time(a.avg_active), a.avg_active, b.avg_active, true, span), tile('Rides started', fmt.big(a.rides), a.rides, b.rides, true, span), tile('Distance ridden', fmt.km(a.dist), a.dist, b.dist, true, span)),
    trend(d),
    timeCard('c6', 'Most visited areas', d.areas, 'By time spent riding there.'), timeCard('c6', 'Most used bikes', d.bikes, 'By time spent riding them.'),
    card('c6', 'Where people are', 'People by country.', bars(named(d.countries, country), r => r.visitors, r => fmt.n(r.visitors), r => [...people(r), [fmt.time(r.avg_active), 'average time']])),
    card('c6', 'What they use', 'People by device.', bars(d.devices, r => r.visitors, r => fmt.n(r.visitors), r => [...people(r), [fmt.time(r.avg_active), 'average time']]), h('p.small.mute', { style: 'margin-top:16px' }, `Half of all visits last longer than ${fmt.time(d.median)}.`))] },
  audience: (d, span) => [
    h('div.card.tiles', null, tile('People', fmt.big(d.now.visitors), d.now.visitors, d.before.visitors, true, span), tile('Visits per person', d.now.visitors ? (d.now.sessions / d.now.visitors).toFixed(2) : '0', d.now.sessions / (d.now.visitors || 1), d.before.sessions / (d.before.visitors || 1), true, span), tile('Visits by returning people', fmt.pct(d.now.again), d.now.again, d.before.again, true, span), tile('Total time in the app', fmt.time(d.now.active), d.now.active, d.before.active, true, span)),
    card('c7', 'Countries', 'Worked out from the device’s time zone unless your hosting supplies the location.', d.countries.length ? table([{ t: 'Country', v: r => country(r.name) }, { t: 'People', n: 1, v: r => fmt.n(r.visitors) }, { t: 'Share', n: 1, v: share(d.countries, 'visitors') }, { t: 'Visits', n: 1, v: r => fmt.n(r.sessions) }, { t: 'Average time', n: 1, v: r => fmt.time(r.avg_active) }], d.countries) : none()),
    card('c5', 'Cities', null, d.cities.length ? table([{ t: 'City', v: r => `${r.name}, ${country(r.country)}` }, { t: 'People', n: 1, v: r => fmt.n(r.visitors) }, { t: 'Average time', n: 1, v: r => fmt.time(r.avg_active) }], d.cities.slice(0, 15)) : none('Cities need hosting that supplies the location. See the setup notes.')),
    card('c6', 'New and returning', 'By visits. A person is one browser on one device.', split(d.kinds.map(r => ({ name: r.name, n: r.sessions })), v => fmt.n(v) + ' visits')),
    card('c6', 'Languages', 'People by the language set in their browser.', bars(named(d.languages, language), r => r.visitors, r => fmt.n(r.visitors), people)),
    card('', 'Busiest hours', 'When visits begin, in Abuja time.', weekHours(d.hours)),
    card('', 'How many come back', 'Of the people who first came in each week, the share who returned in later weeks. The last figure in each row is a week still under way.', cohort(d.cohorts)),
    card('c4', 'Devices', null, bars(d.devices, r => r.visitors, r => fmt.n(r.visitors), people)), card('c4', 'Systems', null, bars(d.systems, r => r.visitors, r => fmt.n(r.visitors), people)), card('c4', 'Browsers', null, bars(d.browsers, r => r.visitors, r => fmt.n(r.visitors), people))],
  places: (d, span, m) => [
    card('c8', 'Where people ride', 'Each square is 100 metres. Stronger colour means more time spent there.', d.cells.length ? heatMap(m, d.cells) : none()), timeCard('c4', 'Areas', d.areas, 'By time spent riding there.'),
    card('', 'Areas in detail', null, table([{ t: 'Area', v: r => r.name }, { t: 'People', n: 1, v: r => fmt.n(r.visitors) }, { t: 'Visits', n: 1, v: r => fmt.n(r.sessions) }, { t: 'Time ridden', n: 1, v: r => fmt.time(r.secs) }, { t: 'Per visit', n: 1, v: r => fmt.time(r.avg_secs) }, { t: 'Distance', n: 1, v: r => fmt.km(r.dist) }], d.areas)),
    card('c6', 'Favourite starting places', 'Rides started from each.', bars(d.starts, r => r.rides, r => fmt.n(r.rides), r => [[fmt.n(r.rides), 'rides'], [fmt.n(r.visitors), 'people']])), timeCard('c6', 'Busiest streets', d.streets.slice(0, 15), 'By time spent riding along them.')],
  bikes: d => [
    timeCard('c6', 'Time on each bike', d.bikes), card('c6', 'Rides started on each bike', null, bars(d.started, r => r.rides, r => fmt.n(r.rides), r => [[fmt.n(r.rides), 'rides'], [share(d.started, 'rides')(r), 'of all rides']])),
    card('', 'Bikes in detail', null, d.bikes.length ? table([{ t: 'Bike', v: r => r.name }, { t: 'People', n: 1, v: r => fmt.n(r.visitors) }, { t: 'Time ridden', n: 1, v: r => fmt.time(r.secs) }, { t: 'Share of time', n: 1, v: share(d.bikes, 'secs') }, { t: 'Distance', n: 1, v: r => fmt.km(r.dist) }, { t: 'Average speed, stops included', n: 1, v: r => Math.round(r.dist / (r.secs || 1) * 3.6) + ' km/h' }, { t: 'Fastest', n: 1, v: r => Math.round(r.top * 3.6) + ' km/h' }], d.bikes) : none()),
    card('c6', 'Bikes people switch to', 'Changes made in the bike garage.', bars(d.changed, r => r.n, r => fmt.n(r.n), r => [[fmt.n(r.n), 'changes'], [fmt.n(r.visitors), 'people']])), card('c6', 'Motor assist levels chosen', 'Electric bike only.', bars(d.assist, r => r.n, r => fmt.n(r.n)))],
  behaviour: (d, span) => { const all = d.funnel[0].n || 1; return [
    h('div.card.tiles', null, tile('Rides per visit', (d.now.rides / (d.now.sessions || 1)).toFixed(2), d.now.rides / (d.now.sessions || 1), d.before.rides / (d.before.sessions || 1), true, span), tile('Time spent riding', fmt.time(d.now.ride_s), d.now.ride_s, d.before.ride_s, true, span), tile('Left without riding', fmt.pct(d.now.bounce), d.now.bounce, d.before.bounce, false, span)),
    card('c6', 'From opening to riding', 'How many visits reach each step.', d.now.sessions ? h('div', null, bars(d.funnel, r => r.n, r => fmt.pct(r.n / all), r => { const i = d.funnel.indexOf(r), p = d.funnel[i - 1]; return [[fmt.n(r.n), 'visits'], ...(p ? [[fmt.n(p.n - r.n), 'left before this step']] : [])] })) : none()),
    card('c6', 'How long visits last', 'Visits by time in the app.', bars(d.lengths, r => r.n, r => fmt.n(r.n), r => [[fmt.n(r.n), 'visits'], [fmt.pct(r.n / all), 'of all visits']])),
    card('c7', 'What people use', 'Share of visits that used each feature.', bars(d.features.filter(r => !r.name.startsWith('Graphics')), r => r.sessions, r => fmt.pct(r.sessions / all), r => [[fmt.n(r.sessions), 'visits'], [fmt.n(r.n), 'times in total']])), card('c5', 'Time of day chosen', 'Rides begin in the afternoon unless changed.', bars(d.times, r => r.n, r => fmt.n(r.n)))] },
  sources: d => [
    card('c6', 'Sites that sent people', 'WhatsApp and other apps often hide themselves, so their visits count as direct.', bars(named(d.refs, n => n || 'Direct, or not known'), r => r.visitors, r => fmt.n(r.visitors), r => [...people(r), [fmt.time(r.avg_active), 'average time']])),
    card('c6', 'Track your own links', 'Add these to a link before you share it, and its visits are listed below.', h('p.small', { style: 'overflow-wrap:anywhere' }, h('code', null, '?utm_source=instagram&utm_medium=social&utm_campaign=launch-week'))),
    card('', 'Tagged links', null, d.campaigns.length ? table([{ t: 'Source', v: r => r.source || 'None' }, { t: 'Medium', v: r => r.medium || 'None' }, { t: 'Campaign', v: r => r.campaign || 'None' }, { t: 'People', n: 1, v: r => fmt.n(r.visitors) }, { t: 'Visits', n: 1, v: r => fmt.n(r.sessions) }, { t: 'Started a ride', n: 1, v: r => fmt.pct(r.rode) }, { t: 'Average time', n: 1, v: r => fmt.time(r.avg_active) }], d.campaigns) : none('No one has used a tagged link in these dates.'))],
  health: d => [
    h('div.card.tiles', { style: '--cols:4' }, tile('Visits', fmt.big(d.now.sessions)), tile('Usual loading time', fmt.secs(d.load.mid)), tile('Slowest 1 in 10 take over', fmt.secs(d.load.slow)), tile('City finished loading', d.now.sessions ? fmt.pct(d.now.ready) : 'No data'), tile('Frames per second', d.now.fps ? Math.round(d.now.fps) : 'No data'), tile('Choppy visits', d.now.slow === null ? 'No data' : fmt.pct(d.now.slow)), tile('Visits with an error', fmt.n(d.now.err)), tile('Visits where graphics stopped', fmt.n(d.now.gfx))),
    card('c6', 'Loading time', 'Average each day.', line({ rows: d.daily, key: 'load', show: fmt.secs, axis: v => v / 1000 + ' s', label: 'Loading time', gaps: true })), card('c6', 'Smoothness', 'Average frames per second. Under 25 looks choppy.', line({ rows: d.daily, key: 'fps', show: v => Math.round(v) + ' frames/sec', axis: v => String(v), label: 'Smoothness', gaps: true })),
    card('', 'By device', null, d.devices.length ? table([{ t: 'Device', v: r => r.name }, { t: 'Visits', n: 1, v: r => fmt.n(r.sessions) }, { t: 'Average loading', n: 1, v: r => fmt.secs(r.load) }, { t: 'Frames/sec', n: 1, v: r => r.fps ? Math.round(r.fps) : 'No data' }, { t: 'Finished loading', n: 1, v: r => fmt.pct(r.ready) }], d.devices) : none()),
    card('', 'Errors people ran into', null, d.errors.length ? table([{ t: 'Message', v: r => h('span', { style: 'overflow-wrap:anywhere' }, r.name) }, { t: 'File', v: r => r.place || 'Not known' }, { t: 'People', n: 1, v: r => fmt.n(r.visitors) }, { t: 'Times', n: 1, v: r => fmt.n(r.n) }, { t: 'Last seen', v: r => fmt.ago(r.last) }], d.errors) : none('No errors in these dates.'))]
}

export async function live(body) {
  const box = h('div.grid'); body.append(box); let stop = false
  const draw = async () => {
    if (document.hidden && box.children.length) return
    const d = await api('live'), most = Math.max(1, ...d.minutes.map(m => m.n)), areas = [...d.list.reduce((m, r) => m.set(r.area || 'Choosing where to start', (m.get(r.area || 'Choosing where to start') || 0) + 1), new Map())].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n)
    if (stop) return
    box.replaceChildren(h('div.card.tiles', null, h('div.tile', null, h('span', null, h('i.dot'), 'In the app right now'), h('b', null, fmt.n(d.on)), h('div.delta', null, 'Seen in the last minute')), tile('People today', fmt.n(d.today.visitors)), tile('Visits today', fmt.n(d.today.sessions)), tile('Rides today', fmt.n(d.today.rides))),
      card('c7', 'Visits begun in the last 30 minutes', null, h('div', { role: 'img', 'aria-label': `${d.minutes.reduce((a, m) => a + m.n, 0)} visits begun in the last 30 minutes`, style: 'display:flex;align-items:flex-end;gap:2px;height:110px;border-bottom:1px solid var(--axis)' }, d.minutes.map(m => h('div', { title: `${m.n} visits, ${m.ago ? m.ago + ' min ago' : 'this minute'}`, style: `flex:1;height:${m.n ? Math.max(6, m.n / most * 100) : 0}%;background:var(--s1);border-radius:4px 4px 0 0` }))), h('div.small.mute', { style: 'display:flex;justify-content:space-between;margin-top:5px' }, h('span', null, '30 min ago'), h('span', null, 'Now'))),
      card('c5', 'Where they are riding', null, bars(areas, r => r.n, r => fmt.n(r.n))),
      card('', 'People in the app', 'Nobody can be identified from this list.', d.list.length ? table([{ t: 'Riding in', v: r => r.area || 'Choosing where to start' }, { t: 'Bike', v: r => r.bike || 'Not yet' }, { t: 'From', v: r => country(r.country) }, { t: 'Device', v: r => r.device }, { t: 'Time in the app', n: 1, v: r => fmt.time(r.active) }], d.list) : none('Nobody is riding at the moment. This page updates by itself.')))
  }
  await draw(); const t = setInterval(() => draw().catch(() => { }), 1e4); return () => { stop = true; clearInterval(t) }
}
