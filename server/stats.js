// Every number in the portal. All of them start from the same list of visits: those that began in the chosen dates and match the filters.
import { PLACES, BIKES, RIDERS, FEATURES, AREAS, MOMENTS, HIDDEN, HITS, VENUES } from './catalog.js'
import { spots } from './collect.js'
export const OFFSET = 3600e3 // days and hours are counted in Abuja time (UTC+1, no summer time)
const DAY = 864e5
export const dayStart = d => Date.parse(d + 'T00:00:00Z') - OFFSET
export const dayOf = t => new Date(t + OFFSET).toISOString().slice(0, 10)

export function readFilter(p) {
  const ok = d => /^\d{4}-\d\d-\d\d$/.test(d || '') && !isNaN(Date.parse(d)), today = dayOf(Date.now())
  let to = ok(p.get('to')) ? p.get('to') : today, from = ok(p.get('from')) ? p.get('from') : dayOf(dayStart(today) - 29 * DAY)
  if (from > to) [from, to] = [to, from]
  const a = Math.max(dayStart(from), dayStart(to) - 730 * DAY), b = dayStart(to) + DAY, days = Math.round((b - a) / DAY)
  const c = p.get('country') || '', d = p.get('device') || ''
  return { a, b, days, from: dayOf(a), to, country: /^([A-Z]{2}|none)$/.test(c) ? c : '', device: ['Computer', 'Phone', 'Tablet'].includes(d) ? d : '' }
}
const slice = f => {
  const w = ['started>=?', 'started<?'], v = [f.a, f.b]
  if (f.country === 'none') w.push('country IS NULL'); else if (f.country) { w.push('country=?'); v.push(f.country) }
  if (f.device) { w.push('device=?'); v.push(f.device) }
  return { cte: `WITH s AS (SELECT * FROM sessions WHERE ${w.join(' AND ')}) `, v }
}
export function stats(db) {
  const all = (f, sql, ...x) => { const { cte, v } = slice(f); return db.all(cte + sql, ...v, ...x) }
  const one = (f, sql, ...x) => all(f, sql, ...x)[0]
  const totals = f => one(f, `SELECT count(*) sessions, count(DISTINCT visitor) visitors, coalesce(sum(active),0) active, coalesce(avg(active),0) avg_active, coalesce(sum(rides),0) rides,
    coalesce(sum(dist),0) dist, coalesce(sum(ride_s),0) ride_s, coalesce(avg(rides=0),0) bounce, coalesce(avg(again),0) again FROM s`)
  const before = f => ({ ...f, a: f.a - (f.b - f.a), b: f.a })
  const daily = f => {
    const rows = new Map(all(f, `SELECT CAST((started+${OFFSET})/${DAY} AS INTEGER) d, count(*) sessions, count(DISTINCT visitor) visitors, sum(active) active, avg(active) avg_active, sum(rides) rides, sum(dist) dist FROM s GROUP BY d`).map(r => [r.d, r]))
    const first = (f.a + OFFSET) / DAY
    return Array.from({ length: f.days }, (_, i) => { const r = rows.get(first + i) || {}; return { day: dayOf(f.a + i * DAY), visitors: r.visitors || 0, sessions: r.sessions || 0, avg_active: r.avg_active || 0, active: r.active || 0, rides: r.rides || 0, dist: r.dist || 0 } })
  }
  const by = (f, col, n = 50) => all(f, `SELECT ${col} name, count(*) sessions, count(DISTINCT visitor) visitors, avg(active) avg_active, sum(rides) rides FROM s GROUP BY ${col} ORDER BY visitors DESC, sessions DESC LIMIT ${n}`)
  const spent = (f, t, n = 50) => all(f, `SELECT t.name, count(*) sessions, count(DISTINCT s.visitor) visitors, sum(t.secs) secs, sum(t.dist) dist, sum(t.secs)/count(*) avg_secs ${t === 'bikes' ? ', max(t.top) top' : ''} FROM ${t} t JOIN s ON s.id=t.session GROUP BY t.name ORDER BY secs DESC LIMIT ${n}`)
  const starts = f => all(f, 'SELECT r.place name, count(*) rides, count(DISTINCT s.visitor) visitors FROM rides r JOIN s ON s.id=r.session GROUP BY r.place ORDER BY rides DESC').map(r => ({ ...r, name: PLACES[r.name] || r.name }))
  const bikeName = r => ({ ...r, key: r.name, name: BIKES[r.name] || r.name })
  const middle = (f, col, q) => one(f, `SELECT ${col} v FROM s WHERE ${col} IS NOT NULL ORDER BY ${col} LIMIT 1 OFFSET (SELECT CAST(count(${col})*${q} AS INTEGER) FROM s)`)?.v ?? null

  // how often something happened on the road, and in how many visits
  const happened = f => Object.fromEntries(MOMENTS.map(k => [k, { n: 0, sessions: 0 }]).concat(all(f, 'SELECT e.name, sum(e.n) n, count(DISTINCT e.session) sessions FROM events e JOIN s ON s.id=e.session GROUP BY e.name').filter(r => MOMENTS.includes(r.name)).map(r => [r.name, { n: r.n, sessions: r.sessions }])))
  // every possible value, the ones nobody met included
  const values = (f, name, names) => { const got = new Map(all(f, 'SELECT e.value k, sum(e.n) n, count(DISTINCT s.visitor) visitors FROM events e JOIN s ON s.id=e.session WHERE e.name=? GROUP BY e.value', name).map(r => [r.k, r])); return Object.entries(names).map(([k, n]) => ({ key: k, name: n, n: got.get(k)?.n || 0, visitors: got.get(k)?.visitors || 0 })).sort((a, b) => b.n - a.n) }

  const pages = {
    overview: f => ({
      now: totals(f), before: totals(before(f)), daily: daily(f), prior: daily(before(f)), median: middle(f, 'active', .5),
      areas: spent(f, 'areas', 6), bikes: spent(f, 'bikes', 6).map(bikeName), countries: by(f, 'country', 6), devices: by(f, 'device')
    }),
    audience: f => ({
      now: totals(f), before: totals(before(f)), countries: by(f, 'country', 100), devices: by(f, 'device'), systems: by(f, 'os'), browsers: by(f, 'browser'), languages: by(f, 'lang', 20),
      cities: all(f, 'SELECT city name, country, count(*) sessions, count(DISTINCT visitor) visitors, avg(active) avg_active FROM s WHERE city IS NOT NULL GROUP BY city, country ORDER BY visitors DESC LIMIT 50'),
      kinds: all(f, "SELECT CASE again WHEN 1 THEN 'Returning' ELSE 'New' END name, count(*) sessions, count(DISTINCT visitor) visitors, avg(active) avg_active FROM s GROUP BY again ORDER BY again"),
      hours: all(f, `SELECT CAST((started+${OFFSET})/${DAY} AS INTEGER)%7 d, CAST((started+${OFFSET})/3600000 AS INTEGER)%24 h, count(*) n FROM s GROUP BY d,h`).map(r => ({ day: (r.d + 3) % 7, hour: r.h, n: r.n })),
      cohorts: cohorts(f)
    }),
    places: f => ({
      areas: (got => AREAS.map(n => got.get(n) || { name: n, sessions: 0, visitors: 0, secs: 0, dist: 0, avg_secs: 0 }).sort((a, b) => b.secs - a.secs))(new Map(spent(f, 'areas').map(r => [r.name, r]))),
      streets: spent(f, 'streets', 40), starts: starts(f), cells: all(f, 'SELECT x,z,sum(secs) secs, count(DISTINCT s.visitor) visitors FROM cells c JOIN s ON s.id=c.session GROUP BY x,z'),
      // the same squares by the hour the visit began: [hour, x, z, seconds]
      day: all(f, `SELECT CAST((started+${OFFSET})/3600000 AS INTEGER)%24 h, x, z, sum(secs) secs FROM cells c JOIN s ON s.id=c.session GROUP BY h,x,z ORDER BY secs DESC LIMIT 12000`).map(r => [r.h, r.x, r.z, Math.round(r.secs)]),
      now: one(f, 'SELECT count(DISTINCT x||\',\'||z) cells FROM cells c JOIN s ON s.id=c.session')
    }),
    bikes: f => ({
      riders: spent(f, 'riders').map(r => ({ ...r, name: RIDERS[r.name] })).sort((a, b) => b.sessions - a.sessions), ridden: one(f, 'SELECT count(DISTINCT r.session) n FROM riders r JOIN s ON s.id=r.session').n,
      swapped: values(f, 'rider', RIDERS).filter(r => r.n),
      now: totals(f), bikes: spent(f, 'bikes').map(bikeName), started: all(f, 'SELECT r.bike name, count(*) rides FROM rides r JOIN s ON s.id=r.session GROUP BY r.bike ORDER BY rides DESC').map(bikeName),
      changed: all(f, "SELECT e.value name, sum(e.n) n, count(DISTINCT s.visitor) visitors FROM events e JOIN s ON s.id=e.session WHERE e.name='bike' GROUP BY e.value ORDER BY n DESC").map(bikeName),
      assist: all(f, "SELECT e.value name, sum(e.n) n FROM events e JOIN s ON s.id=e.session WHERE e.name='assist' GROUP BY e.value ORDER BY n DESC"),
      devices: all(f, 'SELECT b.name, s.device, sum(b.secs) secs FROM bikes b JOIN s ON s.id=b.session GROUP BY b.name, s.device').map(bikeName)
    }),
    behaviour: f => ({
      now: totals(f), before: totals(before(f)),
      funnel: (r => [['Opened the game', r.a], ['City finished loading', r.b], ['Started a ride', r.c], ['Rode for 1 minute', r.d], ['Rode for 5 minutes', r.e]].map(([name, n]) => ({ name, n: n || 0 })))(one(f, 'SELECT count(*) a, sum(ready) b, sum(ready AND rides>0) c, sum(ready AND rides>0 AND ride_s>=60) d, sum(ready AND rides>0 AND ride_s>=300) e FROM s')),
      lengths: (r => [['Under 30 sec', r.a], ['30 sec to 1 min', r.b], ['1 to 3 min', r.c], ['3 to 10 min', r.d], ['10 to 30 min', r.e], ['Over 30 min', r.g]].map(([name, n]) => ({ name, n: n || 0 })))(one(f, 'SELECT sum(active<30) a, sum(active>=30 AND active<60) b, sum(active>=60 AND active<180) c, sum(active>=180 AND active<600) d, sum(active>=600 AND active<1800) e, sum(active>=1800) g FROM s')),
      features: all(f, 'SELECT e.name, count(DISTINCT e.session) sessions, sum(e.n) n FROM events e JOIN s ON s.id=e.session GROUP BY e.name ORDER BY sessions DESC').filter(r => !MOMENTS.includes(r.name)).map(r => ({ ...r, name: FEATURES[r.name] || r.name })),
      times: all(f, "SELECT e.value name, sum(e.n) n FROM events e JOIN s ON s.id=e.session WHERE e.name='time' GROUP BY e.value ORDER BY n DESC")
    }),
    moments: f => ({
      now: { ...totals(f), ...happened(f) }, before: { ...totals(before(f)), ...happened(before(f)) },
      found: values(f, 'found', HIDDEN), hits: values(f, 'hit', HITS), visits: values(f, 'visit', VENUES),
      convoys: all(f, "SELECT e.name, sum(e.n) n, count(DISTINCT e.session) sessions, count(DISTINCT s.visitor) visitors FROM events e JOIN s ON s.id=e.session WHERE e.name IN('convoy','ambulance','bullion','fire','police','patrol') GROUP BY e.name ORDER BY n DESC").map(r => ({ ...r, name: FEATURES[r.name].replace(/^Met an? /, '') })).map(r => ({ ...r, name: r.name[0].toUpperCase() + r.name.slice(1) })),
      hunters: all(f, "SELECT c name, count(*) n FROM (SELECT count(DISTINCT e.value) c FROM events e JOIN s ON s.id=e.session WHERE e.name='found' GROUP BY s.visitor) GROUP BY c ORDER BY c"), total: Object.keys(HIDDEN).length
    }),
    sources: f => ({
      refs: by(f, "coalesce(ref,'')", 50), campaigns: all(f, "SELECT source, medium, campaign, count(*) sessions, count(DISTINCT visitor) visitors, avg(active) avg_active, avg(rides>0) rode FROM s WHERE source IS NOT NULL OR campaign IS NOT NULL GROUP BY source, medium, campaign ORDER BY visitors DESC LIMIT 50")
    }),
    health: f => ({
      now: one(f, `SELECT count(*) sessions, avg(ready) ready, avg(fps) fps, avg(CASE WHEN fps IS NOT NULL THEN fps<25 END) slow, (SELECT count(DISTINCT session) FROM errors e JOIN s ON s.id=e.session) err, (SELECT count(DISTINCT e.session) FROM events e JOIN s ON s.id=e.session WHERE e.name='gfx') gfx FROM s`),
      load: { mid: middle(f, 'load_ms', .5), slow: middle(f, 'load_ms', .9) },
      daily: (() => { const m = new Map(all(f, `SELECT CAST((started+${OFFSET})/${DAY} AS INTEGER) d, avg(load_ms) load, avg(fps) fps FROM s GROUP BY d`).map(r => [r.d, r])); return Array.from({ length: f.days }, (_, i) => { const r = m.get((f.a + OFFSET) / DAY + i); return { day: dayOf(f.a + i * DAY), load: r?.load ?? null, fps: r?.fps ?? null } }) })(),
      devices: all(f, "SELECT device||', '||os name, count(*) sessions, avg(load_ms) load, avg(fps) fps, avg(ready) ready FROM s GROUP BY device, os ORDER BY sessions DESC LIMIT 20"),
      errors: all(f, 'SELECT e.message name, e.place, sum(e.n) n, count(DISTINCT s.visitor) visitors, max(e.last) last FROM errors e JOIN s ON s.id=e.session GROUP BY e.message, e.place ORDER BY visitors DESC, n DESC LIMIT 50')
    })
  }
  // of the people who first came in a given week, how many came back in the weeks after
  function cohorts(f) {
    const W = 7 * DAY, monday = t => Math.floor((t + OFFSET - 4 * DAY) / W), last = monday(Math.min(f.b - 1, Date.now())), first = Math.max(last - 7, 0), w = [], v = []
    if (f.country === 'none') w.push('AND s.country IS NULL'); else if (f.country) { w.push('AND s.country=?'); v.push(f.country) }
    if (f.device) { w.push('AND s.device=?'); v.push(f.device) }
    const expr = c => `CAST((${c}+${OFFSET}-${4 * DAY})/${W} AS INTEGER)`
    const rows = db.all(`SELECT ${expr('v.first')} c, ${expr('s.started')} k, count(DISTINCT v.id) n FROM visitors v JOIN sessions s ON s.visitor=v.id WHERE v.first>=? AND s.started<? ${w.join(' ')} GROUP BY c,k`, first * W + 4 * DAY - OFFSET, f.b, ...v)
    return Array.from({ length: last - first + 1 }, (_, i) => { const c = first + i; return { week: new Date(c * W + 4 * DAY).toISOString().slice(0, 10), counts: Array.from({ length: last - c + 1 }, (_, j) => rows.find(r => r.c === c && r.k === c + j)?.n || 0) } })
  }
  return {
    pages,
    on: () => db.get('SELECT count(*) n FROM sessions WHERE last>?', Date.now() - 6e4).n,
    live() {
      const now = Date.now(), on = db.all('SELECT id, area, bike, country, device, active, rides, dist FROM sessions WHERE last>? ORDER BY started DESC', now - 6e4)
      const mins = new Map(db.all('SELECT CAST((?-started)/60000 AS INTEGER) m, count(*) n FROM sessions WHERE started>? GROUP BY m', now, now - 18e5).map(r => [r.m, r.n]))
      return { at: now, on: on.length, list: on.slice(0, 200).map(({ id, ...r }) => { const p = spots.get(id); return { ...r, id: id.slice(0, 8), bike: BIKES[r.bike] || null, x: p?.x ?? null, z: p?.z ?? null } }), minutes: Array.from({ length: 30 }, (_, i) => ({ ago: 29 - i, n: mins.get(29 - i) || 0 })), today: one({ a: dayStart(dayOf(now)), b: now + 1 }, 'SELECT count(*) sessions, count(DISTINCT visitor) visitors, coalesce(sum(rides),0) rides FROM s') }
    },
    options: () => ({ countries: db.all('SELECT country name, count(*) n FROM sessions GROUP BY country ORDER BY n DESC').map(r => r.name || 'none'), first: db.get('SELECT min(started) t FROM sessions').t }),
    visits: f => all(f, `SELECT datetime((started+${OFFSET})/1000,'unixepoch') started_abuja_time, substr(visitor,1,8) visitor, CASE again WHEN 1 THEN 'returning' ELSE 'new' END type, country, region, city, device, os, browser, lang language, coalesce(ref,'direct') referrer, source, medium, campaign, active seconds_on_app, rides, ride_s seconds_riding, round(dist) metres_ridden, load_ms, round(fps) fps FROM s ORDER BY started DESC LIMIT 200000`)
  }
}
