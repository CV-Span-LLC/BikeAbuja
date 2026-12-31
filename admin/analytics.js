import { h, icon, fmt, card, tile, bars, split, line, table, none, weekHours, cohort, num, country, language, dropdown, datePicker } from './ui.js'
import { api, can } from './app.js'
import { copy } from './account.js'
import { cityMap, liveMap, worldMap } from './maps.js'
import { play } from './bell.js'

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
  const opt = await api('options'), out = h('div', null, h('div.grid', null, h('div.bone', { style: 'height:300px' }), h('div.bone.c6'), h('div.bone.c6'))), dates = h('span.dates')
  const pick = (k, label, list) => dropdown({ label, value: pickd[k], pick: v => { pickd[k] = v; if (k === 'range') custom(); load() } }, list)
  const custom = () => { if (pickd.range === 'x') { pickd.from ||= abuja(29); pickd.to ||= abuja() } dates.hidden = pickd.range !== 'x'; dates.replaceChildren(...['from', 'to'].map(k => datePicker({ label: k === 'from' ? 'First day' : 'Last day', value: pickd[k], max: abuja(), range: [pickd.from, pickd.to], pick: v => {
    pickd[k] = v; if (pickd.from > pickd.to) pickd[k === 'from' ? 'to' : 'from'] = v; custom(); dates.children[k === 'from' ? 0 : 2].querySelector('button').focus(); load() } })).flatMap((e, i) => i ? [h('span.mute', null, 'to'), e] : [e])) }
  custom()
  const csv = can('export') && h('a.b', { download: '', title: 'Every visit in these dates, as a spreadsheet file' }, icon('down'), 'Download visits'); if (csv) top.append(csv)
  let n = 0; const load = async () => {
    const my = ++n; if (csv) csv.href = '/api/admin/export?' + query(); out.firstChild?.classList.add('busy')
    try { const [d, m] = await Promise.all([api(`stats/${id}?${query()}`), id === 'places' ? map ||= await api('map') : null]); if (my !== n) return
      // compare only with a stretch of time that was counted from start to end
      if (d.before && !(opt.first && abujaDay(opt.first) <= new Date(Date.parse(d.filter.from) - d.filter.days * 864e5).toISOString().slice(0, 10))) { for (const k in d.before) d.before[k] = 0; d.prior = null }
      // no flat line for the days before anyone was counted, but always at least a week
      if (d.daily && !d.prior && opt.first) d.daily = d.daily.filter((r, i, a) => r.day >= abujaDay(opt.first) || i >= a.length - 7)
      out.replaceChildren(h('div.grid', null, VIEWS[id](d, spanName(d.filter.days), m))) } catch (e) { if (my === n && e.status !== 401) out.replaceChildren(h('p.err', { role: 'alert' }, e.message)) }
  }
  body.append(h('div.filters', null, pick('range', 'Dates', RANGES), dates, pick('country', 'Country', [['', 'All countries'], ...opt.countries.map(c => [c, country(c)])]), pick('device', 'Device', [['', 'All devices'], ['Phone', 'Phones'], ['Computer', 'Computers'], ['Tablet', 'Tablets']])), out)
  if (!opt.first) body.prepend(h('div.card', { style: 'margin-bottom:18px' }, h('h2', null, 'No visits yet'), h('p.mute', { style: 'margin-top:4px' }, 'Figures appear here within a minute of someone opening the game from this server.')))
  await load(); if (id === 'overview' || id === 'places') { const t = setInterval(() => { if (!document.hidden && pickd.range === '1') load() }, 6e4); return () => clearInterval(t) }
}

const METRICS = { visitors: ['Unique players', fmt.big], sessions: ['Visits', fmt.big], avg_active: ['Time', fmt.time], rides: ['Rides', fmt.big], dist: ['Distance', fmt.km] }
// the main figures are also the switch for the chart under them
function trend(d, span) {
  const box = h('div.plot'), draw = () => { const [t, show] = METRICS[pickd.metric], label = t === 'Time' ? 'Average time' : t; box.replaceChildren(line({ rows: d.daily, prior: d.prior, key: pickd.metric, show, label })); tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === pickd.metric)) }
  const tabs = h('div.tiles', { role: 'group', 'aria-label': 'What to plot' }, Object.entries(METRICS).map(([k, [t, show]]) => tile(t === 'Time' ? 'Average time in the game' : t === 'Rides' ? 'Rides started' : t === 'Distance' ? 'Distance ridden' : t, show, d.now[k], d.before[k], true, span, { 'data-k': k, onclick: () => { pickd.metric = k; draw() } }))); draw(); return h('section.card.kpi', { 'aria-label': 'Main figures by day, in Abuja time' }, tabs, box)
}
// the city map with its list of regions, and what is known about the one that is picked
function regions(d, m) {
  const ranked = d.areas, total = ranked.reduce((a, r) => a + r.secs, 0) || 1, box = h('div'), most = ranked[0]?.secs || 1; let now = null
  const pick = n => { now = n; map.choose(n); list.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.n === n))); show(ranked.find(r => r.name === n)) }
  const map = cityMap(m, d, pick), list = h('div.regions', null, ranked.map((r, i) => h('button', { type: 'button', 'data-n': r.name, style: '--i:' + i, onclick: () => pick(r.name) }, h('em', null, i + 1), h('span', null, r.name), h('b', null, r.secs ? fmt.pct(r.secs / total) : 'None'), r.secs > 0 && h('u', { style: `width:${r.secs / most * 100}%` }))))
  const show = r => { const hs = map.hours(r.name), top = Math.max(...hs), at = hs.indexOf(top), hr = q => String(q).padStart(2, '0') + ':00'; box.replaceChildren(card('', r.name, r.secs ? `Number ${ranked.indexOf(r) + 1} of ${ranked.length} by time ridden.` : 'Nobody has ridden here in these dates.', r.secs > 0 && h('div', { style: 'display:grid;gap:18px' }, h('div.facts', null, [['Time ridden', fmt.time, r.secs], ['Share of all riding', fmt.pct, r.secs / total], ['Unique players', fmt.n, r.visitors], ['Visits', fmt.n, r.sessions], ['Time per visit', fmt.time, r.avg_secs], ['Distance', fmt.km, r.dist]].map(([t, f, v]) => h('div', null, h('span', null, t), num(f, v)))),
    top > 0 && h('div', null, h('p.small.mute', { style: 'margin-bottom:8px' }, `Busiest from ${hr(at)}, by when the visit began.`), h('div.columns', { role: 'img', 'aria-label': `Riding by hour, busiest at ${hr(at)}` }, hs.map((v, i) => h('div', { title: hr(i), style: `--i:${i};height:${v / top * 100}%` }))), h('div.ends', null, h('span', null, '00:00'), h('span', null, '12:00'), h('span', null, '23:00')))))) }
  const first = ranked.find(r => r.secs > 0); if (first) pick(first.name)
  return [h('div.col.c8', null, card('', 'Where people ride', { note: 'Pick a region to see more about it.', side: map.tabs }, map.el), box), h('div.col.c4', null, card('', 'Regions', 'By share of time spent riding.', list))]
}
const named = (rows, f) => rows.map(r => ({ ...r, name: f(r.name) }))
const share = (rows, key) => { const t = rows.reduce((a, r) => a + r[key], 0) || 1; return r => fmt.pct(r[key] / t) }
const timeCard = (size, title, rows, note) => card(size, title, note, bars(rows, r => r.secs, r => fmt.time(r.secs), spent))

const nodata = f => v => v == null ? 'No data' : f(v)
const SHARE = [['whatsapp', 'WhatsApp'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['x', 'X'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'], ['email', 'Email']]
function shareLink() {
  const out = h('input', { readonly: true, 'aria-label': 'Link to share', onfocus: e => e.target.select() }), set = v => { out.value = `${location.origin}/?utm_source=${v}` }; set(SHARE[0][0])
  return h('div.share', null, dropdown({ label: 'Where you will share it', value: SHARE[0][0], pick: set }, SHARE), h('div.copy', null, out, h('button.b', { type: 'button', onclick: () => copy(out.value) }, icon('link'), 'Copy')))
}
const VIEWS = {
  overview: (d, span) => [trend(d, span),
    timeCard('c6', 'Most visited areas', d.areas, 'By time spent riding there.'), timeCard('c6', 'Most used bikes', d.bikes, 'By time spent riding them.'),
    card('c6', 'Where people are', 'People by country.', bars(named(d.countries, country), r => r.visitors, r => fmt.n(r.visitors), r => [...people(r), [fmt.time(r.avg_active), 'average time']])),
    card('c6', 'What they use', 'People by device.', bars(d.devices, r => r.visitors, r => fmt.n(r.visitors), r => [...people(r), [fmt.time(r.avg_active), 'average time']]), h('p.small.mute', { style: 'margin-top:16px' }, `Half of all visits last longer than ${fmt.time(d.median)}.`))],
  audience: (d, span) => [
    h('div.card.tiles', null, tile('Unique players', fmt.big, d.now.visitors, d.before.visitors, true, span), tile('Visits per person', v => v.toFixed(2), d.now.sessions / (d.now.visitors || 1), d.before.sessions / (d.before.visitors || 1), true, span), tile('Visits by returning people', fmt.pct, d.now.again, d.before.again, true, span), tile('Total time in the game', fmt.time, d.now.active, d.before.active, true, span)),
    d.countries.length > 0 && card('', 'Where in the world', 'Bigger circles mean more people. The lines all lead to Abuja.', worldMap(d.countries)),
    card('c7', 'Countries', 'Worked out from the device’s time zone unless your hosting supplies the location.', d.countries.length ? table([{ t: 'Country', v: r => country(r.name) }, { t: 'Unique players', n: 1, v: r => fmt.n(r.visitors) }, { t: 'Share', n: 1, v: share(d.countries, 'visitors') }, { t: 'Visits', n: 1, v: r => fmt.n(r.sessions) }, { t: 'Average time', n: 1, v: r => fmt.time(r.avg_active) }], d.countries) : none()),
    card('c5', 'Cities', null, d.cities.length ? table([{ t: 'City', v: r => `${r.name}, ${country(r.country)}` }, { t: 'Unique players', n: 1, v: r => fmt.n(r.visitors) }, { t: 'Average time', n: 1, v: r => fmt.time(r.avg_active) }], d.cities.slice(0, 15)) : none('Cities need hosting that supplies the location. See the setup notes.')),
    card('c6', 'New and returning', 'By visits. A person is one browser on one device.', split(d.kinds.map(r => ({ name: r.name, n: r.sessions })), v => fmt.n(v) + ' visits')),
    card('c6', 'Languages', 'People by the language set in their browser.', bars(named(d.languages, language), r => r.visitors, r => fmt.n(r.visitors), people)),
    card('', 'Busiest hours', 'When visits begin, in Abuja time.', weekHours(d.hours)),
    card('', 'How many come back', 'Of the people who first came in each week, the share who returned in later weeks. The last figure in each row is a week still under way.', cohort(d.cohorts)),
    card('c4', 'Devices', null, bars(d.devices, r => r.visitors, r => fmt.n(r.visitors), people)), card('c4', 'Systems', null, bars(d.systems, r => r.visitors, r => fmt.n(r.visitors), people)), card('c4', 'Browsers', null, bars(d.browsers, r => r.visitors, r => fmt.n(r.visitors), people))],
  places: (d, span, m) => [
    regions(d, m),
    card('', 'Regions in detail', null, table([{ t: 'Region', v: r => r.name }, { t: 'Unique players', n: 1, v: r => fmt.n(r.visitors) }, { t: 'Visits', n: 1, v: r => fmt.n(r.sessions) }, { t: 'Time ridden', n: 1, v: r => fmt.time(r.secs) }, { t: 'Per visit', n: 1, v: r => fmt.time(r.avg_secs) }, { t: 'Distance', n: 1, v: r => fmt.km(r.dist) }], d.areas.filter(r => r.secs > 0))),
    card('c6', 'Favourite starting places', 'Rides started from each.', bars(d.starts, r => r.rides, r => fmt.n(r.rides), r => [[fmt.n(r.rides), 'rides'], [fmt.n(r.visitors), 'people']])), timeCard('c6', 'Busiest streets', d.streets.slice(0, 15), 'By time spent riding along them.')],
  bikes: d => [
    card('c6', 'Riders', 'Visits that rode as each character. A visit that used both counts for both.', bars(d.riders, r => r.sessions, r => `${fmt.n(r.sessions)} (${fmt.pct(r.sessions / (d.ridden || 1))})`, spent)),
    card('c6', 'Riders people switch to', 'Changes made in Settings. The first choice is not a change.', bars(d.swapped, r => r.n, r => fmt.n(r.n), r => [[fmt.n(r.n), 'changes'], [fmt.n(r.visitors), 'people']])),
    timeCard('c6', 'Time on each bike', d.bikes), card('c6', 'Rides started on each bike', null, bars(d.started, r => r.rides, r => fmt.n(r.rides), r => [[fmt.n(r.rides), 'rides'], [share(d.started, 'rides')(r), 'of all rides']])),
    card('', 'Bikes in detail', 'Average speed includes stops.', d.bikes.length ? table([{ t: 'Bike', v: r => r.name }, { t: 'Unique players', n: 1, v: r => fmt.n(r.visitors) }, { t: 'Time ridden', n: 1, v: r => fmt.time(r.secs) }, { t: 'Share of time', n: 1, v: share(d.bikes, 'secs') }, { t: 'Distance', n: 1, v: r => fmt.km(r.dist) }, { t: 'Average speed', n: 1, v: r => Math.round(r.dist / (r.secs || 1) * 3.6) + ' km/h' }, { t: 'Fastest', n: 1, v: r => Math.round(r.top * 3.6) + ' km/h' }], d.bikes) : none()),
    card('c6', 'Bikes people switch to', 'Changes made in the bike garage.', bars(d.changed, r => r.n, r => fmt.n(r.n), r => [[fmt.n(r.n), 'changes'], [fmt.n(r.visitors), 'people']])), card('c6', 'Motor assist levels chosen', 'Electric bike only.', bars(d.assist, r => r.n, r => fmt.n(r.n)))],
  behaviour: (d, span) => { const all = d.funnel[0].n || 1; return [
    h('div.card.tiles', null, tile('Rides per visit', v => v.toFixed(2), d.now.rides / (d.now.sessions || 1), d.before.rides / (d.before.sessions || 1), true, span), tile('Time spent riding', fmt.time, d.now.ride_s, d.before.ride_s, true, span), tile('Left without riding', fmt.pct, d.now.bounce, d.before.bounce, false, span)),
    card('c4', 'From opening to riding', 'How many visits reach each step.', d.now.sessions ? h('div', null, bars(d.funnel, r => r.n, r => fmt.pct(r.n / all), r => { const i = d.funnel.indexOf(r), p = d.funnel[i - 1]; return [[fmt.n(r.n), 'visits'], ...(p ? [[fmt.n(p.n - r.n), 'left before this step']] : [])] })) : none()),
    card('c4', 'How long visits last', 'Visits by time in the app.', bars(d.lengths, r => r.n, r => fmt.n(r.n), r => [[fmt.n(r.n), 'visits'], [fmt.pct(r.n / all), 'of all visits']])),
    card('c4', 'Time of day chosen', 'Rides begin in the afternoon unless changed.', bars(d.times, r => r.n, r => fmt.n(r.n))),
    card('', 'What people use', 'Share of visits that used each feature.', h('div.two', null, bars(d.features.filter(r => !r.name.startsWith('Graphics')), r => r.sessions, r => fmt.pct(r.sessions / all), r => [[fmt.n(r.sessions), 'visits'], [fmt.n(r.n), 'times in total']])))] },
  moments: (d, span) => { const a = d.now, b = d.before, seen = d.found.filter(r => r.n).length, per = (o, k) => o[k].sessions / (o.sessions || 1), convoy = o => o.convoy.n + o.ambulance.n + o.bullion.n + o.fire.n; return [
    h('div.card.tiles', null, tile('Hidden places found', fmt.big, a.found.n, b.found.n, true, span), tile('Convoys and sirens met', fmt.big, convoy(a), convoy(b), null, span), tile('Visits with a bump', fmt.pct, per(a, 'hit'), per(b, 'hit'), null, span), tile('Visits that ran a red light', fmt.pct, per(a, 'red'), per(b, 'red'), null, span), tile('Stops at lively places', fmt.big, a.visit.n, b.visit.n, true, span)),
    card('', 'Hidden places', `${seen} of ${d.total} found by someone in these dates.`, h('div.finds', null, d.found.map((r, i) => h('div' + (r.n ? '' : '.zero'), { style: '--i:' + i }, h('img', { src: `/ui/hidden/${r.key}-s.webp`, alt: '', loading: 'lazy', width: 360, height: 225 }), h('p', null, r.name, h('small', null, r.visitors ? `${fmt.n(r.visitors)} ${r.visitors === 1 ? 'person' : 'people'}` : 'Nobody yet')))))),
    card('c6', 'What people bump into', 'Counted once every three seconds at most.', bars(d.hits, r => r.n, r => fmt.n(r.n), r => [[fmt.n(r.n), 'bumps'], [fmt.n(r.visitors), 'people']])), card('c6', 'Lively places they stop at', 'Staying close for five seconds or more.', bars(d.visits, r => r.n, r => fmt.n(r.n), r => [[fmt.n(r.n), 'stops'], [fmt.n(r.visitors), 'people']])),
    card('c6', 'Convoys, emergency vehicles and police met', null, bars(d.convoys, r => r.n, r => fmt.n(r.n), r => [[fmt.n(r.n), 'times'], [fmt.n(r.sessions), 'visits']])), card('c6', 'How far the hunt gets', 'People by the number of hidden places they found.', bars(d.hunters.map(r => ({ n: r.n, name: r.name === 1 ? '1 place' : r.name === d.total ? `All ${d.total} places` : `${r.name} places` })), r => r.n, r => fmt.n(r.n)))] },
  sources: d => [
    card('c6', 'Sites that sent people', 'WhatsApp and other apps often hide themselves, so their visits count as direct.', bars(named(d.refs, n => n || 'Direct, or not known'), r => r.visitors, r => fmt.n(r.visitors), r => [...people(r), [fmt.time(r.avg_active), 'average time']])),
    card('c6', 'Make a link you can count', 'Pick where you will share it, then copy the link. Its visits show below.', shareLink()),
    card('', 'Links you shared', null, d.campaigns.length ? table([{ t: 'Source', v: r => r.source || 'None' }, ...(d.campaigns.some(r => r.medium) ? [{ t: 'Medium', v: r => r.medium || 'None' }] : []), ...(d.campaigns.some(r => r.campaign) ? [{ t: 'Campaign', v: r => r.campaign || 'None' }] : []), { t: 'Unique players', n: 1, v: r => fmt.n(r.visitors) }, { t: 'Visits', n: 1, v: r => fmt.n(r.sessions) }, { t: 'Started a ride', n: 1, v: r => fmt.pct(r.rode) }, { t: 'Average time', n: 1, v: r => fmt.time(r.avg_active) }], d.campaigns) : none('Nobody has used one of your links in these dates.'))],
  health: d => [
    h('div.card.tiles', { style: '--cols:4' }, tile('Visits', fmt.big, d.now.sessions), tile('Usual loading time', fmt.secs, d.load.mid), tile('Slowest 1 in 10 take over', fmt.secs, d.load.slow), tile('City finished loading', nodata(fmt.pct), d.now.sessions ? d.now.ready : null), tile('Frames per second', nodata(v => String(Math.round(v))), d.now.fps), tile('Choppy visits', nodata(fmt.pct), d.now.slow), tile('Visits with an error', fmt.n, d.now.err), tile('Visits where graphics stopped', fmt.n, d.now.gfx)),
    card('c6', 'Loading time', 'Average each day.', line({ rows: d.daily, key: 'load', show: fmt.secs, axis: v => v / 1000 + ' s', label: 'Loading time', gaps: true })), card('c6', 'Smoothness', 'Average frames per second. Under 25 looks choppy.', line({ rows: d.daily, key: 'fps', show: v => Math.round(v) + ' frames/sec', axis: v => String(v), label: 'Smoothness', gaps: true })),
    card('', 'By device', null, d.devices.length ? table([{ t: 'Device', v: r => r.name }, { t: 'Visits', n: 1, v: r => fmt.n(r.sessions) }, { t: 'Average loading', n: 1, v: r => fmt.secs(r.load) }, { t: 'Frames/sec', n: 1, v: r => r.fps ? Math.round(r.fps) : 'No data' }, { t: 'Finished loading', n: 1, v: r => fmt.pct(r.ready) }], d.devices) : none()),
    card('', 'Errors people ran into', null, d.errors.length ? table([{ t: 'Message', v: r => h('span', { style: 'overflow-wrap:anywhere' }, r.name) }, { t: 'File', v: r => r.place || 'Not known' }, { t: 'Unique players', n: 1, v: r => fmt.n(r.visitors) }, { t: 'Times', n: 1, v: r => fmt.n(r.n) }, { t: 'Last seen', v: r => fmt.ago(r.last) }], d.errors) : none('No errors in these dates.'))]
}

export async function live(body) {
  const mp = liveMap(map ||= await api('map')), on = num(fmt.n, 0), today = { visitors: num(fmt.n, 0), sessions: num(fmt.n, 0), rides: num(fmt.n, 0) }, beat = h('span.beat'), mins = h('div'), areas = h('div'), table_ = h('div'); on.className = 'now'
  body.append(h('div.grid', null, h('div.col.c8', null, h('section.card', null, h('div.head', null, h('div', null, h('h2', null, 'Riders on the road'), h('p', null, 'Each dot is a rider. Nobody can be identified.'))), mp.el), card('', 'People in the game', null, table_)),
    h('div.col.c4', null, h('section.card', null, h('p.small.mute', { style: 'display:flex;align-items:center;gap:9px;margin-bottom:4px' }, beat, 'In the game right now'), on, h('div.facts', { style: 'margin-top:14px' }, [['Unique players today', 'visitors'], ['Visits', 'sessions'], ['Rides', 'rides']].map(([t, k]) => h('div', null, h('span', null, t), today[k])))), card('', 'Visits begun', 'Last 30 minutes.', mins), card('', 'Where they are riding', null, areas))))
  let stop = false, first = true, rang = 0
  const draw = async () => {
    if (document.hidden && !first) return
    const d = await api('live'); if (stop) return
    const most = Math.max(1, ...d.minutes.map(m => m.n)), spots = [...d.list.reduce((m, r) => m.set(r.area || 'Choosing where to start', (m.get(r.area || 'Choosing where to start') || 0) + 1), new Map())].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n)
    const fresh = mp.set(d.list); if (fresh && !first && Date.now() - rang > 6e3) { rang = Date.now(); play('join', .14) }
    on.to(d.on); for (const k in today) today[k].to(d.today[k]); beat.classList.toggle('idle', !d.on)
    mins.replaceChildren(h('div.columns', { style: 'height:64px', role: 'img', 'aria-label': `${d.minutes.reduce((a, m) => a + m.n, 0)} visits begun in the last 30 minutes` }, d.minutes.map((m, i) => h('div', { title: `${m.n} ${m.n === 1 ? 'visit' : 'visits'}, ${m.ago ? m.ago + ' min ago' : 'this minute'}`, style: `--i:${i};height:${m.n ? Math.max(6, m.n / most * 100) : 0}%` }))), h('div.ends', null, h('span', null, '30 min ago'), h('span', null, 'Now')))
    areas.replaceChildren(d.list.length ? bars(spots.slice(0, 6), r => r.n, r => fmt.n(r.n)) : none('Nobody is riding at the moment.'))
    table_.replaceChildren(d.list.length ? table([{ t: 'Riding in', v: r => r.area || 'Choosing where to start' }, { t: 'Bike', v: r => r.bike || 'Not yet' }, { t: 'From', v: r => country(r.country) }, { t: 'Device', v: r => r.device }, { t: 'Ridden', n: 1, v: r => fmt.km(r.dist) }, { t: 'Time in the game', n: 1, v: r => fmt.time(r.active) }], d.list.slice(0, 50)) : none('This page updates by itself.'))
    if (first) { first = false; setTimeout(() => { for (const e of [mins, areas, table_]) e.classList.add('still') }, 1200) }
  }
  await draw(); const t = setInterval(() => draw().catch(() => { }), 5e3); return () => { stop = true; clearInterval(t) }
}
