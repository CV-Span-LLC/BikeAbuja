// Names the server accepts. Anything a browser sends that is not listed here is dropped, so nobody can write junk into the portal.
import { readFileSync } from 'node:fs'
const city = JSON.parse(readFileSync(new URL('../public/data/city.json', import.meta.url)))

export const PLACES = {
  gate: 'Abuja City Gate', mosque: 'National Mosque', church: 'National Christian Centre', assembly: 'National Assembly', fountain: 'Unity Fountain',
  hilton: 'Transcorp Hilton, Maitama', wtc: 'World Trade Centre', tower: 'Millennium Tower', nnpc: 'NNPC Towers', ship: 'Ship House, Area 10',
  stadium: 'National Stadium', wuse: 'Wuse Market', banex: 'Banex, Wuse II', utako: 'Utako Market', mabushi: 'Mabushi', jabi: 'Jabi Lake Mall', wonder: 'Wonderland', villa: 'Asokoro, under Aso Rock', silver: 'Silverbird, CBD',
  map: 'A street picked on the map', hidden: 'Started near a hidden place'
}
export const BIKES = { road: 'Zuma R1 (road)', electric: 'Jabi E (electric)', bmx: 'Garki 20 (BMX)', track: 'Aso Pista (fixed gear)' }
export const FEATURES = {
  garage: 'Opened the bike garage', bike: 'Changed bike', paint: 'Changed bike colour', outside: 'Used the outside view', auto: 'Used Follow the road', bell: 'Rang the bell',
  assist: 'Changed motor assist', hop: 'Hopped (BMX)', map: 'Opened the city map', time: 'Changed the time of day', day: 'Changed the day', pause: 'Paused', menu: 'Opened the menu',
  mute: 'Turned sound off', convoy: 'Met a VIP convoy', ambulance: 'Met an ambulance', bullion: 'Met a bullion van', fire: 'Met a fire engine', gfx: 'Graphics chip gave up', light: 'Switched to light graphics',
  hidden: 'Opened the hidden places list', found: 'Found a hidden place', track: 'Marked a hidden place on the map'
}
export const TIMES = ['Morning', 'Afternoon', 'Golden hour', 'Night']
export const AREAS = city.areas.map(a => a.n)
const flat = s => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const streets = new Map(city.names.map(n => n.replace(/\s*\(.*?\)/, '')).filter(Boolean).map(n => [flat(n), n]))
export const street = s => typeof s === 'string' ? streets.get(flat(s)) : undefined
export const BOX = city.box
export const areaSpots = city.areas

// road lines for the heat map: [class, x0, z0, x1, z1, ...], small roads left out
export function roadLines() {
  const f = readFileSync(new URL('../public/data/roads.bin', import.meta.url)), S = 5
  return { box: BOX, areas: city.areas, roads: readRoads(f, S) }
}
function readRoads(f, S) {
  let o = 4; const n = f.readUInt32LE(0), out = []
  for (let i = 0; i < n; i++) {
    const np = f.readUInt16LE(o), c = f.readUInt8(o + 2); o += 8
    const r = [c]
    for (let k = 0; k < np; k++, o += 6) r.push(Math.round(f.readInt16LE(o) / S), Math.round(f.readInt16LE(o + 2) / S))
    if (c >= 2) out.push(r)
  }
  return out
}
