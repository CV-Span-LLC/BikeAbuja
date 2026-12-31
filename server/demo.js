// Made-up visits for trying the portal out. Written straight into a separate file, never into the real one.
import { readFileSync, rmSync } from 'node:fs'
import { openDb } from './db.js'
import { sortRoles } from './roles.js'
import { hashPassword } from './auth.js'
import { AREAS, PLACES, areaSpots, street, BOX, roadLines } from './catalog.js'
import { collect } from './collect.js'
export async function makeDemo(file) {
  for (const x of ['', '-wal', '-shm']) rmSync(file + x, { force: true })
  const db = openDb(file), now = Date.now()
  let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const pick = o => { const e = Object.entries(o), t = e.reduce((a, [, w]) => a + w, 0); let r = R() * t; for (const [k, w] of e) if ((r -= w) <= 0) return k; return e[0][0] }
  for (const a of JSON.parse(readFileSync(new URL('./demo-login.json', import.meta.url))).accounts) db.run('INSERT INTO admins(email,name,role,pass,pass_at,created) VALUES(?,?,?,?,?,?)', a.email, a.name, a.role, await hashPassword(a.password), now - 9e8, now - 5e9)
  sortRoles(db)
  const CC = { NG: 62, GB: 9, US: 9, GH: 5, ZA: 3, AE: 2, CA: 3, KE: 2, DE: 2, IN: 1, FR: 1 }, CITY = { NG: { Abuja: 50, Lagos: 30, Kano: 6, 'Port Harcourt': 6, Kaduna: 5 }, GB: { London: 5, Manchester: 2 }, US: { Houston: 3, 'New York': 3, Atlanta: 2 }, GH: { Accra: 4, Kumasi: 1 } }
  const AW = { 'Central Business District': 30, 'Three Arms Zone': 18, Maitama: 15, Wuse: 13, 'Wuse II': 14, Garki: 8, Asokoro: 7, 'Garki II': 4, Mabushi: 2, Kukwaba: 3 }
  const ST = ['Constitution Avenue', 'Shehu Shagari Way', 'Ahmadu Bello Way', 'Nnamdi Azikiwe Expressway', 'Olusegun Obasajo Way', 'Sani Abacha Way North', 'Jomo Kenyatta Street', 'Yakubu Gowon Crescent'].map(street).filter(Boolean)
  const people = []
  db.tx(() => {
    for (let d = 119; d >= 0; d--) {
      const wd = new Date(now - d * 864e5).getUTCDay(), n = Math.round((9 + (119 - d) * .22) * (wd === 0 || wd === 6 ? 1.45 : 1) * (.75 + R() * .5) * (d === 41 || d === 40 ? 2.1 : 1))
      for (let i = 0; i < n; i++) {
        let v = R() < .3 && people.length > 20 ? people[Math.floor(people.length * (1 - R() ** 1.6 * .5) - .001)] : null; const again = !!v
        if (!v) { const cc = pick(CC), dev = pick({ Phone: 58, Computer: 37, Tablet: 5 }); v = { id: 'v' + (people.length + 1).toString(36).padStart(19, '0'), cc, city: CITY[cc] ? pick(CITY[cc]) : null, dev, os: dev === 'Computer' ? pick({ Windows: 6, macOS: 4, Linux: 1 }) : pick({ Android: 7, iOS: 4 }) }; people.push(v) }
        let t = Math.floor((now + 36e5) / 864e5) * 864e5 - 36e5 - d * 864e5 + Number(pick({ 7: 2, 8: 3, 10: 3, 12: 6, 13: 7, 15: 4, 17: 6, 18: 8, 19: 11, 20: 13, 21: 12, 22: 8, 23: 4 })) * 36e5 + R() * 36e5; if (t > now - 6e5) t = now - 6e5 - R() * 3e7
        const id = 's' + String(d).padStart(4, '0') + String(i).padStart(14, '0'), ready = R() < (v.dev === 'Phone' ? .9 : .97), rides = ready && R() < .83 ? 1 + Math.floor(-Math.log(1 - R()) * .9) : 0
        const act = Math.round(rides ? 25 + -Math.log(1 - R()) * 260 : 8 + R() * 45), rs = rides ? Math.round(act * (.62 + R() * .25)) : 0, dist = rs * (3.5 + R() * 4), bike = pick({ road: 40, electric: 34, cruiser: 20, bmx: 17, track: 9 }), src = pick({ '': 46, 'google.com': 17, 'x.com': 9, 'instagram.com': 10, 'nairaland.com': 7, 'facebook.com': 6, 'wa.me': 5 }), camp = src === 'instagram.com' && R() < .6
        db.run('INSERT INTO visitors VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET last=excluded.last, first=min(first,excluded.first)', v.id, Math.round(t), Math.round(t))
        const load = Math.round((v.dev === 'Phone' ? 9500 : 5200) * (.6 + R() * 1.1)), br = v.os === 'iOS' ? 'Safari' : pick({ Chrome: 8, Edge: v.os === 'Windows' ? 2 : 0, Firefox: 1, 'Samsung Internet': v.os === 'Android' ? 2 : 0, Safari: v.os === 'macOS' ? 5 : 0 })
        db.run('INSERT INTO sessions(id,visitor,started,last,seq,again,active,country,city,lang,device,os,browser,ref,source,medium,campaign,ready,load_ms,fps,rides,ride_s,dist,area,bike) VALUES(?,?,?,?,1,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', id, v.id, Math.round(t), Math.round(t + act * 1200), again ? 1 : 0, act, v.cc, v.city, v.cc === 'FR' ? 'fr' : v.cc === 'DE' ? 'de' : 'en', v.dev, v.os, br, src || null, camp ? 'instagram' : null, camp ? 'social' : null, camp ? 'launch-week' : null, ready ? 1 : 0, ready ? load : null, rides ? (v.dev === 'Phone' ? 31 : 48) * (.6 + R() * .6) : null, rides, rs, dist, null, bike)
        const ev = (n, val, p, c = 1) => { if (R() < p) db.run('INSERT INTO events VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET n=n+excluded.n', id, n, val, c) }
        if (!rides) { if (!ready && R() < .3) ev('gfx', '', 1); continue }
        for (let k = 1; k <= rides; k++) db.run('INSERT INTO rides VALUES(?,?,?,?,?)', id, k, Math.round(t + k * 1000), pick({ gate: 20, mosque: 12, church: 6, assembly: 10, fountain: 7, hilton: 9, wtc: 8, tower: 6, nnpc: 9, ship: 4, stadium: 8, wuse: 8, banex: 7, utako: 5, mabushi: 4, a1: 4, berger: 5, jabi: 6, villa: 5, silver: 5, map: 16 }), bike)
        const b2 = R() < .3 ? pick({ road: 1, electric: 1.5, cruiser: 1, bmx: 1, track: .5 }) : bike, sh = b2 === bike ? 1 : .6; for (const [b, q] of b2 === bike ? [[bike, 1]] : [[bike, sh], [b2, 1 - sh]]) db.run('INSERT INTO bikes VALUES(?,?,?,?,?)', id, b, rs * q, dist * q, ({ road: 14, electric: 12.4, cruiser: 12.8, bmx: 9, track: 15.5 })[b] * (.7 + R() * .3))
        const w1 = R() < .54 ? 'girl' : 'boy', w2 = R() < .12 ? w1 === 'girl' ? 'boy' : 'girl' : w1; for (const [w, q] of w1 === w2 ? [[w1, 1]] : [[w1, .5], [w2, .5]]) db.run('INSERT INTO riders VALUES(?,?,?,?)', id, w, rs * q, dist * q); if (w1 !== w2) ev('rider', w2, 1)
        const m = 1 + Math.floor(R() * 2.6), seen = new Set(); for (let k = 0; k < m; k++) seen.add(pick(AW))
        for (const a of seen) { db.run('INSERT INTO areas VALUES(?,?,?,?)', id, a, rs / seen.size, dist / seen.size); const s = areaSpots.find(q => q.n === a).p, w = R() * 6.28; for (let q = 0; q < Math.min(14, 2 + dist / seen.size / 100); q++) { const x = Math.round((s[0] + Math.sin(w) * q * 95 + (R() - .5) * 700) / 100), z = Math.round((s[1] - Math.cos(w) * q * 95 + (R() - .5) * 700) / 100); if (x * 100 >= BOX[0] && x * 100 < BOX[1] && z * 100 >= BOX[2] && z * 100 < BOX[3]) db.run('INSERT INTO cells VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET secs=secs+excluded.secs', id, x, z, rs / seen.size / 8) } }
        for (let k = 0; k < 2; k++) db.run('INSERT INTO streets VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET secs=secs+excluded.secs', id, ST[Math.floor(R() ** 1.7 * ST.length)], rs * .35, dist * .35)
        ev('menu', '', .55); ev('garage', '', .42); ev('bike', b2, b2 === bike ? .05 : 1); ev('paint', '', .2); ev('outside', '', .38, 2); ev('auto', '', .22); ev('bell', '', .34, 4); ev('map', '', .4); ev('pause', '', .3); ev('mute', '', .08); ev('convoy', '', act > 120 ? .5 : .05); for (let q = 0; q < 2; q++) ev('found', pick({ kettles: 9, theodolite: 5, drum: 6, pots: 4, handcar: 2, cowrie: 3, baskets: 6, suya: 8, ball: 3, canoe: 1, tortoise: 1, cairn: 2 }), act > 150 ? .3 : .03); for (let q = 0; q < 3; q++) ev('hit', pick({ car: 9, person: 6, post: 5, tree: 2 }), .3, 1 + Math.floor(R() * 2)); ev('red', '', .37, 1 + Math.floor(R() * 3)); ev('visit', pick({ wash: 5, park: 6, joint: 4, ball: 4, mosque: 1, church: 1 }), .22); ev('ambulance', '', .12); ev('bullion', '', .07); ev('fire', '', .05); ev('light', 'on', v.dev === 'Phone' ? .15 : .03); ev('time', pick({ Night: 5, 'Golden hour': 4, Morning: 2 }), .24)
        if (bike === 'electric' || bike === 'cruiser') ev('assist', pick({ Turbo: 6, Eco: 2, Tour: 1 }), .4, 2); if (bike === 'bmx') ev('hop', '', .7, 6)
        if (R() < .02) db.run('INSERT INTO errors VALUES(?,?,?,1,?)', id, pick({ "Failed to fetch": 3, "Cannot read properties of null (reading 'setPointerCapture')": 1 }), 'index.js', Math.round(t))
      }
    }
  })
  for (const [d, who, act, more] of [[52, 'Demo Owner', 'Set up the portal', ''], [51, 'Demo Owner', 'Invited someone', 'admin@demo.test as Admin'], [50, 'Demo Admin', 'Accepted an invitation', 'Role: Admin'], [12, 'Demo Owner', 'Changed a role', 'Demo Viewer: Admin to Viewer']]) db.run('INSERT INTO audit(at,who,action,detail) VALUES(?,?,?,?)', now - d * 864e5, who, act, more)
  const al = (h, kind, area, level, title, detail, page = area) => db.run('INSERT INTO alerts(key,at,kind,area,level,title,detail,page) VALUES(?,?,?,?,?,?,?,?)', 'demo' + h, Math.round(now - h * 36e5), kind, area, level, title, detail, page)
  db.tx(() => { al(74, 'reach', 'sources', 'info', 'wa.me is sending people', '3 people came from there so far.'); al(51, 'milestone', 'overview', 'good', '2,500 people so far', 'Bike Abuja just passed 2,500 people.'); al(26, 'game', 'behaviour', 'good', 'Someone found all 12 hidden places', '', 'moments'); al(7, 'health', 'health', 'bad', 'A new error in the game', "Cannot read properties of null (reading 'setPointerCapture') (2 visits)"); al(1.4, 'crowd', 'live', 'good', 'Far more visits than usual', '41 in the last hour. A usual hour brings about 2.'); db.run('UPDATE admins SET alerts_seen=(SELECT max(id)-2 FROM alerts)') })
  db.close()
}

// made-up riders, so the live page has something to show on this computer. They send the same reports as the game does
export function demoRiders(db) {
  const { roads } = roadLines(), long = roads.filter(r => r.length > 21 && r[0] >= 2 && Math.hypot(r[1] + 300, r[2] + 200) < 3300), R = Math.random, any = a => a[Math.floor(R() * a.length)], id = () => Array.from({ length: 24 }, () => Math.floor(R() * 16).toString(16)).join('')
  const from = ['Africa/Lagos', 'Africa/Lagos', 'Africa/Lagos', 'Africa/Lagos', 'Europe/London', 'America/New_York', 'Africa/Accra', 'Africa/Johannesburg', 'Asia/Dubai', 'America/Toronto', 'Europe/Berlin'], UA = ['Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1 Version/18.0 Mobile/15E148 Safari/604.1']
  const nearest = (x, z) => areaSpots.reduce((a, b) => Math.hypot(b.p[0] - x, b.p[1] - z) < Math.hypot(a.p[0] - x, a.p[1] - z) ? b : a).n, riders = new Set()
  const come = () => { const r = any(long); riders.add({ v: id(), s: id(), q: 0, r, i: 1, d: 0, dir: 1, left: 12 + Math.floor(R() * 50), ua: any(UA), tz: any(from), bike: any(['electric', 'electric', 'cruiser', 'road', 'bmx', 'track']), who: any(['girl', 'boy']), x: r[1], z: r[2] }) }
  const step = () => {
    if (riders.size < 5 || riders.size < 16 && R() < .35) come()
    for (const p of riders) {
      let go = 4 + R() * 4; go *= 5; const x0 = p.x, z0 = p.z
      while (go > 0) { const k = p.i + p.dir * 2; if (k < 1 || k + 1 >= p.r.length) { p.dir *= -1; break } const l = Math.hypot(p.r[k] - p.x, p.r[k + 1] - p.z); if (l > go) { p.x += (p.r[k] - p.x) / l * go; p.z += (p.r[k + 1] - p.z) / l * go; go = 0 } else { p.x = p.r[k]; p.z = p.r[k + 1]; p.i = k; go -= l } }
      const d = Math.hypot(p.x - x0, p.z - z0), area = nearest(p.x, p.z), at = [Math.round(p.x), Math.round(p.z)], m = { v: p.v, s: p.s, q: ++p.q, i: { tz: p.tz, lang: 'en-NG', touch: false }, a: 5, rs: 5, rd: d, area, bike: p.bike, fps: 45, at, ready: true, load: 5200, areas: { [area]: [5, d] }, bikes: { [p.bike]: [5, d, 6] }, riders: { [p.who]: [5, d] }, cells: { [Math.floor(at[0] / 100) + ',' + Math.floor(at[1] / 100)]: 5 }, rides: p.q === 1 ? [{ place: 'gate', bike: p.bike }] : [], events: R() < .02 ? { 'hit:car': 1 } : {}, errors: [] }
      collect(db, m, { 'user-agent': p.ua }, ''); if (--p.left < 0) riders.delete(p)
    }
  }
  for (let i = 0; i < 7; i++) come()
  step(); setInterval(step, 5e3).unref()
}
