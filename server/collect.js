// Takes the small anonymous reports the game sends every 20 seconds and adds them to the visit they belong to.
// No name, email or IP address is stored. The country comes from the hosting company's header if there is one, else from the device's time zone.
import { PLACES, BIKES, RIDERS, FEATURES, TIMES, AREAS, BOX, HIDDEN, HITS, VENUES, street } from './catalog.js'

const zones = new Map()
for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) {
  const cc = String.fromCharCode(a, b); if (cc === 'UK') continue
  try { for (const z of new Intl.Locale('und-' + cc).getTimeZones?.() || []) if (!zones.has(z)) zones.set(z, cc) } catch { }
}
for (const [now, old] of [['Asia/Kolkata', 'Asia/Calcutta'], ['Asia/Ho_Chi_Minh', 'Asia/Saigon'], ['Asia/Kathmandu', 'Asia/Katmandu'], ['Asia/Yangon', 'Asia/Rangoon'], ['Europe/Kyiv', 'Europe/Kiev'], ['America/Argentina/Buenos_Aires', 'America/Buenos_Aires'], ['Africa/Asmara', 'Africa/Asmera'], ['Atlantic/Faroe', 'Atlantic/Faeroe'], ['America/Nuuk', 'America/Godthab']]) if (zones.has(old)) zones.set(now, zones.get(old))
export const countryOfZone = z => zones.get(z) || null

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch/i
export function readAgent(ua, touch) {
  const os = /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Mac OS X/.test(ua) ? touch ? 'iPadOS' : 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Other'
  const browser = /Edg(e|A|iOS)?\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Other'
  const device = /iPad/.test(ua) || os === 'iPadOS' || /Android/.test(ua) && !/Mobile/.test(ua) ? 'Tablet' : /Mobi|iPhone|Android/.test(ua) ? 'Phone' : 'Computer'
  return { os, browser, device }
}
const num = (v, max) => typeof v === 'number' && v > 0 ? Math.min(v, max) : 0
const text = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, n) || null : null
const entries = (o, n) => o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o).slice(0, n) : []
const ID = /^[a-z0-9]{16,40}$/, GEO = {
  cloudflare: ['cf-ipcountry', 'cf-region', 'cf-ipcity'], vercel: ['x-vercel-ip-country', 'x-vercel-ip-country-region', 'x-vercel-ip-city']
}
const plain = v => { if (!v) return null; try { return text(decodeURIComponent(v), 60) } catch { return text(v, 60) } }

const VALUES = { rider: RIDERS, found: HIDDEN, hit: HITS, visit: VENUES }
// where in the game's Abuja each rider was last seen, for the live map. Kept in memory only, never stored
export const spots = new Map()

export function collect(db, m, headers, geo, now = Date.now()) {
  const ua = String(headers['user-agent'] || '')
  if (db.setting('collect') !== '1' || BOT.test(ua) || !ua) return 'skipped'
  if (!m || !ID.test(m.v) || !ID.test(m.s) || !Number.isSafeInteger(m.q)) return 'bad'
  const i = m.i || {}
  return db.tx(() => {
    let s = db.get('SELECT * FROM sessions WHERE id=?', m.s)
    if (s && (s.visitor !== m.v || m.q <= s.seq)) return 'old'
    if (!s) {
      const [hc, hr, ht] = GEO[geo] || [], a = readAgent(ua, i.touch === true)
      let cc = hc && String(headers[hc] || '').toUpperCase(); if (!/^[A-Z]{2}$/.test(cc || '') || cc === 'XX') cc = countryOfZone(i.tz)
      const seen = db.get('SELECT 1 FROM visitors WHERE id=?', m.v)
      db.run('INSERT INTO visitors VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET last=excluded.last', m.v, now, now)
      let ref = text(i.ref, 100); if (ref && !/^[a-z0-9.-]+$/i.test(ref)) ref = null
      const lang = /^[a-z]{2,3}/i.exec(i.lang || '')?.[0].toLowerCase() || null
      db.run('INSERT INTO sessions(id,visitor,started,last,again,country,region,city,lang,device,os,browser,screen,ref,source,medium,campaign) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
        m.s, m.v, now, now, seen ? 1 : 0, cc || null, plain(headers[hr]), plain(headers[ht]), lang, a.device, a.os, a.browser,
        /^\d{2,5}x\d{2,5}$/.test(i.screen) ? i.screen : null, ref, text(i.source, 60), text(i.medium, 60), text(i.campaign, 80))
      s = { last: now, started: now, fresh: true }
    }
    // a report can never claim more time than has really passed
    const room = Math.min(1800, (now - s.last) / 1000 + (s.fresh ? 90 : 15)), cap = v => num(v, room), far = v => num(v, room * 22)
    const area = AREAS.includes(m.area) ? m.area : null, bike = BIKES[m.bike] ? m.bike : null
    db.run(`UPDATE sessions SET last=?, seq=?, active=active+?, ride_s=ride_s+?, dist=dist+?, ready=max(ready,?), load_ms=coalesce(load_ms,?), fps=coalesce(?,fps), area=coalesce(?,area), bike=coalesce(?,bike) WHERE id=?`,
      now, m.q, Math.round(cap(m.a)), Math.round(cap(m.rs)), far(m.rd), m.ready === true ? 1 : 0, num(m.load, 300000) ? Math.round(num(m.load, 300000)) : null, num(m.fps, 240) || null, area, bike, m.s)
    db.run('UPDATE visitors SET last=? WHERE id=?', now, m.v)
    const add = (t, list, name) => { for (const [k, v] of entries(list, 40)) { const n = name(k); if (n && Array.isArray(v) && (cap(v[0]) || far(v[1]))) db.run(`INSERT INTO ${t}(session,name,secs,dist) VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET secs=secs+excluded.secs, dist=dist+excluded.dist`, m.s, n, cap(v[0]), far(v[1])) } }
    add('areas', m.areas, k => AREAS.includes(k) && k)
    add('streets', m.streets, street)
    add('bikes', m.bikes, k => BIKES[k] && k)
    add('riders', m.riders, k => Object.hasOwn(RIDERS, k) && k)
    for (const [k, v] of entries(m.bikes, 8)) if (BIKES[k] && Array.isArray(v)) db.run('UPDATE bikes SET top=max(top,?) WHERE session=? AND name=?', num(v[2], 25), m.s, k)
    for (const [k, v] of entries(m.cells, 120)) {
      const c = /^(-?\d{1,3}),(-?\d{1,3})$/.exec(k); if (!c || !cap(v)) continue
      const x = +c[1], z = +c[2]; if (x * 100 < BOX[0] || x * 100 >= BOX[1] || z * 100 < BOX[2] || z * 100 >= BOX[3]) continue
      db.run('INSERT INTO cells VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET secs=secs+excluded.secs', m.s, x, z, cap(v))
    }
    for (const r of Array.isArray(m.rides) ? m.rides.slice(0, 20) : []) if (r && PLACES[r.place] && BIKES[r.bike]) {
      const n = db.get('SELECT rides n FROM sessions WHERE id=?', m.s).n + 1; if (n > 200) break
      db.run('INSERT INTO rides VALUES(?,?,?,?,?)', m.s, n, now, r.place, r.bike); db.run('UPDATE sessions SET rides=? WHERE id=?', n, m.s)
    }
    for (const [k, v] of entries(m.events, 40)) {
      const [n, ...rest] = k.split(':'), val = rest.join(':'), ok = n === 'time' ? TIMES.includes(val) : n === 'day' ? /^(Weekday|Friday|Sunday)$/.test(val) : n === 'bike' ? BIKES[val] : n === 'assist' ? /^(Eco|Tour|Turbo)$/.test(val) : n === 'light' ? /^(on|off)$/.test(val) : VALUES[n] ? Object.hasOwn(VALUES[n], val) : val === ''
      if (Object.hasOwn(FEATURES, n) && ok && num(v, 500)) db.run('INSERT INTO events VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET n=n+excluded.n', m.s, n, val, Math.round(num(v, 500)) || 1)
    }
    for (const e of Array.isArray(m.errors) ? m.errors.slice(0, 5) : []) {
      const msg = text(e?.m, 200); if (msg && db.get('SELECT count(*) n FROM errors WHERE session=?', m.s).n < 20)
        db.run('INSERT INTO errors VALUES(?,?,?,1,?) ON CONFLICT DO UPDATE SET n=n+1, last=excluded.last', m.s, msg, text(e.at, 80) || '', now)
    }
    if (Array.isArray(m.at) && m.at.every(Number.isFinite) && m.at[0] >= BOX[0] && m.at[0] < BOX[1] && m.at[1] >= BOX[2] && m.at[1] < BOX[3]) {
      if (spots.size > 4000) for (const [k, p] of spots) if (now - p.t > 12e4) spots.delete(k)
      if (spots.size < 8000) spots.set(m.s, { x: Math.round(m.at[0]), z: Math.round(m.at[1]), t: now })
    }
    return 'ok'
  })
}
