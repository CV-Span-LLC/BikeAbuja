// Made-up visits for trying the portal out. Written straight into a separate file, never into the real one.
import { readFileSync, rmSync } from 'node:fs'
import { openDb } from './db.js'
import { hashPassword } from './auth.js'
import { AREAS, PLACES, areaSpots, street, BOX } from './catalog.js'
export async function makeDemo(file) {
  for (const x of ['', '-wal', '-shm']) rmSync(file + x, { force: true })
  const db = openDb(file), now = Date.now()
  let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const pick = o => { const e = Object.entries(o), t = e.reduce((a, [, w]) => a + w, 0); let r = R() * t; for (const [k, w] of e) if ((r -= w) <= 0) return k; return e[0][0] }
  for (const a of JSON.parse(readFileSync(new URL('./demo-login.json', import.meta.url))).accounts) db.run('INSERT INTO admins(email,name,role,pass,pass_at,created) VALUES(?,?,?,?,?,?)', a.email, a.name, a.role, await hashPassword(a.password), now - 9e8, now - 5e9)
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
        const act = Math.round(rides ? 25 + -Math.log(1 - R()) * 260 : 8 + R() * 45), rs = rides ? Math.round(act * (.62 + R() * .25)) : 0, dist = rs * (3.5 + R() * 4), bike = pick({ road: 40, electric: 34, bmx: 17, track: 9 }), src = pick({ '': 46, 'google.com': 17, 'x.com': 9, 'instagram.com': 10, 'nairaland.com': 7, 'facebook.com': 6, 'wa.me': 5 }), camp = src === 'instagram.com' && R() < .6
        db.run('INSERT INTO visitors VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET last=excluded.last, first=min(first,excluded.first)', v.id, Math.round(t), Math.round(t))
        const load = Math.round((v.dev === 'Phone' ? 9500 : 5200) * (.6 + R() * 1.1)), br = v.os === 'iOS' ? 'Safari' : pick({ Chrome: 8, Edge: v.os === 'Windows' ? 2 : 0, Firefox: 1, 'Samsung Internet': v.os === 'Android' ? 2 : 0, Safari: v.os === 'macOS' ? 5 : 0 })
        db.run('INSERT INTO sessions(id,visitor,started,last,seq,again,active,country,city,lang,device,os,browser,ref,source,medium,campaign,ready,load_ms,fps,rides,ride_s,dist,area,bike) VALUES(?,?,?,?,1,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', id, v.id, Math.round(t), Math.round(t + act * 1200), again ? 1 : 0, act, v.cc, v.city, v.cc === 'FR' ? 'fr' : v.cc === 'DE' ? 'de' : 'en', v.dev, v.os, br, src || null, camp ? 'instagram' : null, camp ? 'social' : null, camp ? 'launch-week' : null, ready ? 1 : 0, ready ? load : null, rides ? (v.dev === 'Phone' ? 31 : 48) * (.6 + R() * .6) : null, rides, rs, dist, null, bike)
        const ev = (n, val, p, c = 1) => { if (R() < p) db.run('INSERT INTO events VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET n=n+excluded.n', id, n, val, c) }
        if (!rides) { if (!ready && R() < .3) ev('gfx', '', 1); continue }
        for (let k = 1; k <= rides; k++) db.run('INSERT INTO rides VALUES(?,?,?,?,?)', id, k, Math.round(t + k * 1000), pick({ gate: 20, mosque: 12, church: 6, assembly: 10, fountain: 7, hilton: 9, wtc: 8, tower: 6, nnpc: 9, ship: 4, stadium: 8, wuse: 8, banex: 7, utako: 5, mabushi: 4, jabi: 6, villa: 5, silver: 5, map: 16 }), bike)
        const b2 = R() < .3 ? pick({ road: 1, electric: 1.5, bmx: 1, track: .5 }) : bike, sh = b2 === bike ? 1 : .6; for (const [b, q] of b2 === bike ? [[bike, 1]] : [[bike, sh], [b2, 1 - sh]]) db.run('INSERT INTO bikes VALUES(?,?,?,?,?)', id, b, rs * q, dist * q, ({ road: 14, electric: 12.4, bmx: 9, track: 15.5 })[b] * (.7 + R() * .3))
        const m = 1 + Math.floor(R() * 2.6), seen = new Set(); for (let k = 0; k < m; k++) seen.add(pick(AW))
        for (const a of seen) { db.run('INSERT INTO areas VALUES(?,?,?,?)', id, a, rs / seen.size, dist / seen.size); const s = areaSpots.find(q => q.n === a).p, w = R() * 6.28; for (let q = 0; q < Math.min(14, 2 + dist / seen.size / 100); q++) { const x = Math.round((s[0] + Math.sin(w) * q * 95 + (R() - .5) * 700) / 100), z = Math.round((s[1] - Math.cos(w) * q * 95 + (R() - .5) * 700) / 100); if (x * 100 >= BOX[0] && x * 100 < BOX[1] && z * 100 >= BOX[2] && z * 100 < BOX[3]) db.run('INSERT INTO cells VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET secs=secs+excluded.secs', id, x, z, rs / seen.size / 8) } }
        for (let k = 0; k < 2; k++) db.run('INSERT INTO streets VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET secs=secs+excluded.secs', id, ST[Math.floor(R() ** 1.7 * ST.length)], rs * .35, dist * .35)
        ev('menu', '', .55); ev('garage', '', .42); ev('bike', b2, b2 === bike ? .05 : 1); ev('paint', '', .2); ev('outside', '', .38, 2); ev('auto', '', .22); ev('bell', '', .34, 4); ev('map', '', .4); ev('pause', '', .3); ev('mute', '', .08); ev('convoy', '', act > 120 ? .5 : .05); ev('time', pick({ Night: 5, 'Golden hour': 4, Morning: 2 }), .24)
        if (bike === 'electric') ev('assist', pick({ Turbo: 6, Eco: 2, Tour: 1 }), .4, 2); if (bike === 'bmx') ev('hop', '', .7, 6)
        if (R() < .02) db.run('INSERT INTO errors VALUES(?,?,?,1,?)', id, pick({ "Failed to fetch": 3, "Cannot read properties of null (reading 'setPointerCapture')": 1 }), 'index.js', Math.round(t))
      }
    }
  })
  for (const [d, who, act, more] of [[52, 'Demo Owner', 'Set up the portal', ''], [51, 'Demo Owner', 'Invited someone', 'admin@demo.test as admin'], [50, 'Demo Admin', 'Accepted an invitation', 'Role: admin'], [12, 'Demo Owner', 'Changed a role', 'Demo Viewer: admin to viewer']]) db.run('INSERT INTO audit(at,who,action,detail) VALUES(?,?,?,?)', now - d * 864e5, who, act, more)
  db.close()
}
