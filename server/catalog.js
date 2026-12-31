// Names the server accepts. Anything a browser sends that is not listed here is dropped, so nobody can write junk into the portal.
import { readFileSync } from 'node:fs'
const city = JSON.parse(readFileSync(new URL('../public/data/city.json', import.meta.url)))

export const PLACES = {
  gate: 'Abuja City Gate', mosque: 'National Mosque', church: 'National Christian Centre', assembly: 'National Assembly', fountain: 'Unity Fountain',
  hilton: 'Transcorp Hilton, Maitama', wtc: 'World Trade Centre', tower: 'Millennium Tower', nnpc: 'NNPC Towers', ship: 'Ship House, Area 10',
  stadium: 'National Stadium', wuse: 'Wuse Market', banex: 'Banex, Wuse II', utako: 'Utako Market', mabushi: 'Mabushi', a1: 'Area 1, Garki', berger: 'Berger Roundabout', jabi: 'Jabi Lake Mall', wonder: 'Magicland', villa: 'Asokoro, under Aso Rock', silver: 'Silverbird, CBD',
  map: 'A street picked on the map', hidden: 'Started near a hidden place'
}
export const BIKES = { road: 'Zuma R1 (road)', electric: 'Jabi E (electric)', cruiser: 'Maitama X (electric)', bmx: 'Garki 20 (BMX)', track: 'Aso Pista (fixed gear)' }
export const RIDERS = { girl: 'Girl', boy: 'Boy' }
export const FEATURES = {
  garage: 'Opened the bike garage', bike: 'Changed bike', paint: 'Changed bike colour', rider: 'Changed rider', outside: 'Used the outside view', auto: 'Used Follow the road', bell: 'Rang the bell',
  assist: 'Changed motor assist', hop: 'Hopped', map: 'Opened the city map', time: 'Changed the time of day', day: 'Changed the day', pause: 'Paused', menu: 'Opened the menu',
  mute: 'Turned sound off', convoy: 'Met a VIP convoy', ambulance: 'Met an ambulance', bullion: 'Met a bullion van', fire: 'Met a fire engine', police: 'Met a police road check', patrol: 'Met a police patrol', gfx: 'Graphics chip gave up', light: 'Switched to light graphics',
  photo: 'Opened photo mode', shot: 'Saved a photo', wheelie: 'Did a wheelie', stoppie: 'Lifted the back wheel', skid: 'Skidded', nohands: 'Rode with no hands', bare: 'Hid the screen buttons', road: 'Went back to the road',
  hit: 'Bumped into something', red: 'Rode through a red light', visit: 'Stopped at a lively place',
  hidden: 'Opened the hidden places list', found: 'Found a hidden place', track: 'Marked a hidden place on the map'
}
// things that happen on the road, as opposed to buttons people press
export const MOMENTS = ['hit', 'red', 'visit', 'found', 'convoy', 'ambulance', 'bullion', 'fire', 'police', 'patrol']
export const HIDDEN = {
  kettles: 'Kettles before prayer', theodolite: 'The planner’s tripod', drum: 'The talking drum', pots: 'Bougainvillea pots', handcar: 'The rail handcar', cowrie: 'The giant cowrie',
  baskets: 'Tomato baskets', suya: 'The suya stand', ball: 'The stadium ball', canoe: 'The canoe by the pond', tortoise: 'The stone tortoise', cairn: 'Stones for Aso Rock'
}
export const HITS = { car: 'A vehicle', person: 'A person', tree: 'A tree', post: 'A post, bin or wall' }
export const VENUES = { wash: 'Car wash', park: 'Motor park', joint: 'Night suya and fish spot', mosque: 'Friday prayer', church: 'Sunday service', ball: 'Roadside football', clean: 'Refuse collection' }
export const TIMES = ['Morning', 'Afternoon', 'Golden hour', 'Night']
export const AREAS = city.areas.map(a => a.n)
const flat = s => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const streets = new Map(city.names.map(n => n.replace(/\s*\(.*?\)/, '')).filter(Boolean).map(n => [flat(n), n]))
export const street = s => typeof s === 'string' ? streets.get(flat(s)) : undefined
export const BOX = city.box
export const areaSpots = city.areas

// road lines for the heat map: [class, x0, z0, x1, z1, ...], small roads left out
export function roadLines() {
  const f = readFileSync(new URL('../public/data/roads.bin', import.meta.url)), [CX, S] = city.pos // how positions are packed: see tools/build_data.py
  return { box: BOX, areas: city.areas, roads: readRoads(f, S, CX) }
}
function readRoads(f, S, CX) {
  let o = 4; const n = f.readUInt32LE(0), out = []
  for (let i = 0; i < n; i++) {
    const np = f.readUInt16LE(o), c = f.readUInt8(o + 2); o += 8
    const r = [c]
    for (let k = 0; k < np; k++, o += 6) r.push(Math.round(f.readInt16LE(o) / S + CX), Math.round(f.readInt16LE(o + 2) / S))
    if (c >= 2) out.push(r)
  }
  return out
}
