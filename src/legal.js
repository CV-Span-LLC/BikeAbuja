// The words of the About, Credits, Privacy, Terms and Copyright pages. The game shows Credits in its menu (src/pause.js) and
// the server makes a web page of each (server/seo.js), so there is one text to keep right. No dashes in the writing: plain, short sentences.
// CONTACT is the public address people write to. While it is empty, the lines that need it are left out.
export const CONTACT = ''
export const CHANGED = '31 December 2026'

const a = (url, words) => `<a href="${url}" target="_blank" rel="noopener">${words}</a>`
const p = (...t) => t.map(x => `<p>${x}</p>`).join('')
const list = l => `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`
const mail = CONTACT && `<a href="mailto:${CONTACT}">${CONTACT}</a>`
// one thing we used: what, who made it and on what terms, then how the game uses it
const item = (url, name, who, how) => `<div class="src"><p><b>${a(url, name)}</b> ${who}</p><p class="how">${how}</p></div>`

const BY = a('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')
const CARS = [
  ['2006-toyota-camry-24-g-limited-3cf0bc6c19d14080a2cfdb80bc3efc57', '2006 Toyota Camry 24 G Limited', 'tonielpro520'],
  ['', 'Toyota Camry 2020', 'ItsDiyor', '236a5a6e2fa6420fbdf641f4800cd544'],
  ['2006-toyota-corolla-4b8d6cb1e8af4d47bdb29a2b3effa6b2', '2006 Toyota Corolla', 'LEON elenaisakova248', 0, 'New paint, glass and lamps were drawn for it, the wheels are new and the body is rounder.'],
  ['2014-toyota-corolla-e180-eu-with-interior-36f95efb0585464cae43a25a3b3392e8', '2014 Toyota Corolla E180 EU (with interior)', 'Armored Wave'],
  ['low-poly-2013-toyota-hiace-f83b4ed4d8534efb81def77b6c1b642d', 'Low Poly 2013 Toyota HiAce', 'Alvin.Woodly', 0, 'Rear side windows were added. The ambulance is built on it too.'],
  ['toyota-hilux-revo-37c57ebdccbb448e96050f9a75dd0477', 'Toyota Hilux Revo', 'David_Holiday', 0, 'The convoy escort, the police pickup and the bullion van are built on it too.'],
  ['2022-toyota-land-cruiser-300-vxr-20a84c1cf9834e9cbaf1da82827c600e', '2022 Toyota Land Cruiser 300 VX.R', '007 (tangwang920)'],
  ['tayota-prado-2010-3d-model-acca60013e8b4adaaa0823389525b5b2', 'Tayota Prado 2010 3D Model', 'Betier Models (betier)', 0, 'It has new plain tyres.'],
  ['', 'Toyota Highlander 2020', 'ItsDiyor', 'ff144d062f244a3ebfae71bc2a41564b'],
  ['', 'Toyota Sienna 2016', 'Doz3', '33fd5ed6b6df45ee979a726d553d9fcf'],
  ['', 'Honda Accord 2007', 'cassanelliryan', 'fb53b8bc2a74417a8a38967930da12d3'],
  ['2018-honda-accord-54c227442c4b42dfbaa25e474ad9d736', '2018 Honda Accord', 'roflowhale'],
  ['', '2022 Honda CR-V', 'tonielpro520', 'cf55df17d2154cbbb157c2e1b062ac23'],
  ['', '1998 Peugeot 406', 'DisneyCars', '4b55488b331041c299955a937334113b', 'One of the two green Abuja taxis.'],
  ['', 'Volkswagen Golf IV', 'Fratzica', '3e40ac80ec044394999715a18e2dbe33', 'The other green Abuja taxi.'],
  ['', 'Kia Sportage (SL 2011-2014)', 'farhad.Guli', 'f15205a444fb42f7a2ebf6765a36026a'],
  ['', 'Lexus RX 350', 'menarzuw', '6b9a1994b2dd445c8248270c81eead6b'],
  ['', '2021 Lexus ES350 F Sport', 'David_Holiday', 'ec3a23f5653d44a68b4b2d5d6c3a582b'],
  ['', 'Mercedes-Benz E-Class (W212)', 'savelliy07', '9b70707fd2304f578175158564719c5d'],
  ['', '2013 Mercedes-Benz ML250 Bluetec Executive', 'tonielpro520', '03d647d99f9348328391cd7b1394c7e2'],
  ['', '2020 Mercedes-Benz GLC300', 'tonielpro520', '950d36030fe1468aa9033d5edfc9550c'],
  ['low-poly-g-wagon-a7fdd688d74a4d34bc42e0708b3f55b6', 'Low Poly G Wagon', 'mak3r', 0, 'Headlamps and tail lamps were added.'],
  ['', '2009 BMW X5 XDrive 4.8i', 'tonielpro520', '08b867223842444baaf88bd442991c5f'],
  ['', 'BMW 320i E90 Low Polly', 'rifdanzz', '28f0bc2f0083417a8e521150529034d6'],
  ['2022-land-rover-range-rover-fa4d79a5875e4733a71101e28a30e2e3', '2022 Land Rover Range Rover', 'tonielpro520'],
  ['', 'Rolls Royce Ghost', 'kurojishi', '1f614e803fc24946b83bdc2dd9926d62'],
  ['', '2020 Ferrari SF90 Stradale', 'NazhDesign', '26f20b26a76341089ac81a7a61a94d1a'],
  ['', 'Lamborghini Aventador SVJ SDC (FREE)', 'Lambo_SC04 / SDC PERFORMANCE', '784e4656aca649cca55d6b18740a19b2'],
  ['', 'Lamborghini Urus 2018', 'kirikom9000', '32964087f5d24c3e90482724ddfc2fef'],
  ['', 'Low Poly Fire Truck', 'JG3D', '688b7c17a0e54a05b0b2d51a8aee061b'],
  ['', '125cc Naked Motorcycle', 'Peter Tilley (drydoctoregg)', 'c8c2a4c00c464c99969b1fc7503b14d2', 'Okada, despatch riders and police outriders.'],
  ['', 'Tuk Tuk Rikshaw', 'alnmathew', '0bdfdf97a0f248008806840f7188367c', 'The keke.'],
  ['', 'Maintenance vehicles', 'OndyRen (saurondra)', '601a416ce706453e8230b3b4c837ce84', 'The refuse truck.']
]
const CYCLES = [
  ['road-bike-cb03b0657fbc4693b59194124ba713db', 'Road Bike', 'Tanya Andreeva (tanity)', 0, 'The Zuma R1.'],
  ['bicycle-sketchfab-weekly-09-apr-23-21f21053bdd1495c96cfe23b5cd9a1c6', 'Bicycle, Sketchfab Weekly, 09 Apr 23', 'BrushDip', 0, 'The Jabi E. It has a new screen and a kickstand, and the chain is on the other side.'],
  ['porter-ebike-concept-lumelectrics-1dde6d4700b7483f8a347a27a5516ab5', 'PORTER EBIKE CONCEPT | LUMELECTRICS', 'maxvontri', 0, 'The Maitama X. It has a new screen and a kickstand.'],
  ['bmx-c11f877c565e487b8213b4a49708f727', 'BMX', 'stealth86', 0, 'The Garki 20.'],
  ['fixed-gear-bike-8a1d2e6bfd704556b5be85ca9998997f', 'Fixed Gear Bike', 'crazyshroomz', 0, 'The Aso Pista.']
]
export const cycles = CYCLES
export const carLink = ([slug, , , id]) => 'https://sketchfab.com/3d-models/' + (id || slug)
export const cars = CARS
const MIT = 'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.'

// what is true of this copy of the site: `google` a Google tag is on, `other` other companies' code is on, `months` how long visits are kept
const about = () => ({
  key: 'about', path: '/about/', title: 'About', name: 'About Bike Abuja',
  seo: 'About Bike Abuja: how the 3D city was made', desc: 'How Bike Abuja was made from real map data, which parts of the city are true to life, which are estimates, and why the game is free.',
  intro: 'Bike Abuja is a free game about riding a bicycle through the capital of Nigeria. You pick a street, get on a bike and go. Nobody is keeping score.',
  sections: [
    ['Why we made it', p('People who know Abuja know it by its roads. The wide avenues of the Central Area, the climb towards Asokoro, the crowd at Wuse Market, the water at Jabi Lake. We wanted a game where you could turn into any of those streets and recognise where you are.', 'A bicycle is the right speed for that. You see shop signs, you hear people talking, and you can stop whenever something catches your eye.')],
    ['The city', p('The map is 13.5 kilometres wide and 7.8 kilometres deep. It runs from Utako and Jabi Lake in the west to Asokoro in the east, and takes in Wuse, Maitama, Garki, Berger, Mabushi, Kukwaba and the Central Business District.', 'Every road follows a real road. The streets, the outlines of the buildings, the names on the signs and most of the shops and filling stations come from OpenStreetMap, a map of the world made by volunteers. The hills come from satellite height data.')],
    ['What is real and what is a guess', p('No map tells you what every wall looks like, so parts of the city are guesses.') + list(['<b>True to the map:</b> roads, building outlines, ponds, and the names and positions of most places.', '<b>Shaped from photographs:</b> landmarks such as the City Gate, the National Mosque, the National Christian Centre and Jabi Lake Mall. Small details are guessed.', '<b>Estimated:</b> most building heights, walls, roofs, fences and trees.', '<b>Made up:</b> the people, the traffic, the number plates, some shop names and everything anyone says.'])],
    ['The ride', p('There are five bikes, and each one handles differently. The traffic stops at red lights, most of the time. Convoys do not stop at all, so move over when you hear the siren. Now and then the police set up a road check and stop the cars, most often in Wuse, Mabushi and Utako.', 'Ride on a Friday or a Sunday to meet the crowds at prayer and at church. Ride at night for suya and music. Twelve places are hidden around the city, and you find them by riding close.')],
    ['Phones and older computers', p('The game runs in a web browser on a phone, a tablet or a computer. If your device is slow, choose Light under Settings. The cars, people and buildings get simpler and the picture stays sharp.')],
    ['What it costs', p('Nothing. There are no adverts, no accounts and nothing to buy. The game does not make money, and we keep adding to it.')],
    ['Thank you', p('This game stands on work that other people chose to share. They are all named on the <a href="/credits/">Credits</a> page.')],
    ...(mail ? [['Say hello', p(`Did we put a building in the wrong place? Is your street missing something everyone knows? Write to ${mail}.`)]] : [])
  ]
})

const credits = () => ({
  key: 'credits', path: '/credits/', title: 'Credits', name: 'Credits',
  seo: 'Credits: the people and work behind Bike Abuja', desc: 'Everyone whose work is in Bike Abuja: the map, the vehicle models, the people, the sounds, the fonts and the code, with links and licences.',
  intro: 'Many people made the things this game is built from, and they let others use them. Here is every one, with a link to the original, the licence it came under and what we did with it.',
  sections: [
    ['Map and land', item('https://www.openstreetmap.org/copyright', 'OpenStreetMap', `by its contributors. ${a('https://opendatacommons.org/licenses/odbl/1-0/', 'Open Database Licence')}.`, 'Streets, building outlines, place names, shops, filling stations, traffic lights and ponds. Copied on 29 December 2026. The map files made from it for this game are shared under the same licence.')
      + item('https://registry.opendata.aws/terrain-tiles/', 'Terrain Tiles', 'by Mapzen, hosted by Amazon Web Services, from SRTM height data by NASA and USGS.', 'The shape of the ground, from the flat of the airport road to the foot of Aso Rock.')
      + item('https://en.wikipedia.org/wiki/Abuja_City_Gate', 'Wikipedia', `by its editors. ${a('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')}.`, 'The position of the City Gate, and facts we checked while writing about the landmarks. The writing is our own.')],
    ['Buildings', p('The landmarks, houses, shops, fences and street furniture were modelled for this game. We looked at public photographs to get the shapes right. No photograph of a building is used in the game.', 'Company names, signs and colours belong to the companies. See <a href="/copyright/">Copyright and trademarks</a>.')],
    ['People', item('https://github.com/microsoft/Microsoft-Rocketbox', 'Microsoft Rocketbox', 'avatars by Microsoft. MIT licence.', 'The bodies and faces of the rider, the drivers and everyone on the street. We made new clothes for Abuja, new skin tones and new poses, such as praying, dancing and playing football.')],
    ['The five bikes', p(`These came from ${a('https://sketchfab.com', 'Sketchfab')}, where each was shared under ${BY}. We separated the wheels, pedals and handlebars so that they move, took off the original names and stickers, and changed the size, the materials and the paint.`)
      + `<ul class="cars">${CYCLES.map(c => `<li>${a(carLink(c), c[1])} by ${c[2]}. <span class="how">${c[4]}</span></li>`).join('')}</ul>`],
    ['Cars, motorcycles and keke', p(`All of these came from ${a('https://sketchfab.com', 'Sketchfab')}, where each was shared under ${BY}. We took out the interiors, made the shapes simpler, changed their size and paint, and added Nigerian number plates. Other changes are listed with the model.`)
      + `<ul class="cars">${CARS.map(c => `<li>${a(carLink(c), c[1])} by ${c[2]}.${c[4] ? ` <span class="how">${c[4]}</span>` : ''}</li>`).join('')}</ul>`
      + p(`We relied on the licence shown on each page. We could not confirm that every uploader built the model themselves. If one of these is your work and it should not be here, ${mail ? `write to ${mail}` : 'let us know'} and we will credit you properly or take it out.`)
      + p('The Abuja city bus, the Toyota Coaster and the boats were modelled for this game.')],
    ['Surfaces', item('https://polyhaven.com', 'Poly Haven', `texture scans. ${a('https://creativecommons.org/publicdomain/zero/1.0/', 'CC0')}, free for any use.`, 'Tar, red earth, mud, grass, rock, paving, plaster, concrete, roof tiles, roofing sheets and tree bark. The scans used are asphalt_04, asphalt_02, red_laterite_soil_stones, red_dirt_mud_01, sparse_grass, rock_face_03, pavement_03, painted_plaster_wall, concrete_wall_008, bark_willow, palm_bark, corrugated_iron_02, clay_roof_tiles_02 and worn_plaster_wall. We evened out the light and made them smaller.')
      + item('https://polyhaven.com', 'Poly Haven', `3D scans. ${a('https://creativecommons.org/publicdomain/zero/1.0/', 'CC0')}, free for any use.`, 'The manhole cover, the rubbish bag and the cardboard box, and the painted and rusty metal of the bins. The scans used are water_manhole_cover, trashbag, cardboard_box_01, green_metal_rust and rusty_metal_02. We made the shapes simpler and drew the rest of the waste ourselves.')],
    ['Sound', item('https://github.com/Leonxlnx/earshot', 'earshot', 'by Leon Lin. MIT licence. The sounds it makes are free to use.', 'The freewheel, car horns, laughter, sweeping and other street sounds. They are new sounds learned from public domain recordings.')
      + item('https://freesound.org/people/Jefflix/', 'Whelen siren and air horn', 'by Jefflix on Freesound. Public domain (CC0).', 'The police wail, yelp and piercer, and the air horn of the escorts, recorded from a real siren box.')
      + item('https://freesound.org/people/mrrap4food/sounds/619087/', 'Fire Truck with Siren and Air Horn', 'by mrrap4food on Freesound. Public domain (CC0).', 'The siren of the fire engine.')
      + item('https://freesound.org/people/mcpable/sounds/131930/', 'Industrial Air Horn', 'by mcpable on Freesound. Public domain (CC0).', 'The horn of the fire engine.')
      + item('https://freesound.org/people/se2001/sounds/521779/', 'High Low Siren', 'by se2001 on Freesound. Public domain (CC0).', 'The two notes of the ambulance.')
      + item('https://freesound.org/people/jehoshaphatia/sounds/411123/', 'Ambient SaboYaba BusStop Lagos Nigeria', 'by jehoshaphatia on Freesound. Public domain (CC0).', 'The crowd you hear at the bus stops, recorded at a real Nigerian bus stop.')
      + item('https://freesound.org/people/jilla2021/sounds/632261/', 'Lagos at night', 'by jilla2021 on Freesound. Public domain (CC0).', 'The night air.')
      + item('https://freesound.org/people/felix.blume/sounds/171513/', 'African bush in Mali', 'by felix.blume on Freesound. Public domain (CC0).', 'Birds during the day.')
      + item('https://freesound.org/people/geoffvt/sounds/704918/', 'Bird sounds Spionkop lodge early morning', 'by geoffvt on Freesound. Public domain (CC0).', 'More birds, loudest in the morning.')
      + item('https://freesound.org/people/lastraindrop/sounds/716384/', 'Urban commercial pedestrian street ambience', 'by lastraindrop on Freesound. Public domain (CC0).', 'People walking and talking in the background.')
      + item('https://freesound.org/people/ZackSoundLab/sounds/789609/', 'Three People Walking on Concrete', 'by ZackSoundLab on Freesound. Public domain (CC0).', 'Footsteps close by.')
      + item('https://freesound.org/people/ibirdfilm/sounds/128160/', 'Diesel Truck Idling Front', 'by ibirdfilm on Freesound. Public domain (CC0).', 'The engine of the refuse truck.')
      + item('https://freesound.org/people/jaziel_.arroyo/sounds/850592/', 'Sweeping the leaves of the street with a big broom', 'by jaziel_.arroyo on Freesound. Public domain (CC0).', 'The brooms of the street cleaners.')
      + item('https://freesound.org/people/TRP/sounds/568971/', '200927 Sirens, distant fire trucks', 'by TRP on Freesound. Public domain (CC0).', 'A fire engine far away.')
      + item('https://freesound.org/people/LewisEmmott5/sounds/732689/', 'City Centre Distant Sirens', 'by LewisEmmott5 on Freesound. Public domain (CC0).', 'Sirens somewhere in the city.')
      + item('https://freesound.org/people/kyles/sounds/635741/', 'Siren police distant city echo', 'by kyles on Freesound. Public domain (CC0).', 'A police car far away.')
      + item('https://github.com/QwenLM/Qwen3-TTS', 'Qwen3 TTS', 'by the Qwen team at Alibaba Cloud. Apache 2.0 licence.', 'A speech program that says the words people shout at you. No real person was recorded. We wrote the lines.')
      + p('Engines, wind, tyres, the bell, the music at the night spots and the murmur of the crowd are worked out by the game while you ride.')],
    ['Letters', item('https://fonts.google.com/specimen/Hanken+Grotesk', 'Hanken Grotesk', `by Alfredo Marco Pradil and Hanken Design Co. ${a('https://openfontlicense.org', 'SIL Open Font Licence')}.`, 'All the text on the screen.')
      + item('https://fonts.google.com/specimen/Overpass', 'Overpass', `by Delve Withrington, Dave Bailey and Thomas Jockin. ${a('https://openfontlicense.org', 'SIL Open Font Licence')}.`, 'Road signs, shop signs and the screen on the electric bike.')],
    ['Code', item('https://threejs.org', 'three.js', 'by its authors. MIT licence.', 'Draws the city in 3D.')
      + item('https://vite.dev', 'Vite', 'by VoidZero and its contributors. MIT licence.', 'Packs the game into small files for your browser.')
      + item('https://tailwindcss.com', 'Tailwind CSS', 'by Tailwind Labs. MIT licence.', 'Shapes the menus, the buttons and the text on screen.')
      + item('https://nodejs.org', 'Node.js', 'by its contributors. MIT licence.', `Runs the website, with ${a('https://sqlite.org', 'SQLite')} for the visit counts.`)
      + p(`We prepared the models, pictures and map with ${a('https://www.blender.org', 'Blender')}, ${a('https://www.python.org', 'Python')}, ${a('https://numpy.org', 'NumPy')}, ${a('https://scipy.org', 'SciPy')}, ${a('https://numba.pydata.org', 'Numba')} and ${a('https://python-pillow.github.io', 'Pillow')}.`)],
    ['The idea', item('https://bikenyc.netlify.app/', 'Bike NYC', 'by its maker.', 'A bicycle ride through New York in the browser. It made us want to ride through Abuja. None of its code, models or sounds are used here.')],
    ['Licence texts', `<details><summary>MIT licence for three.js and Microsoft Rocketbox</summary>${p('Copyright © 2010 to 2026 three.js authors', 'Copyright © 2020 Microsoft', MIT)}</details>` + p(`The full text of the other licences is behind the links above. The vehicle list is also kept in <a href="/cars/LICENSE.txt" target="_blank" rel="noopener">a plain text file</a> beside the models.`)]
  ]
})

const privacy = ({ google = false, other = false, months = 13 } = {}) => ({
  key: 'privacy', path: '/privacy/', title: 'Privacy', name: 'Privacy',
  seo: 'Privacy: what Bike Abuja records and what it does not', desc: 'What Bike Abuja records when you play, what stays on your device, which companies are involved, how long visits are kept and how to turn counting off.',
  intro: `You can play without telling us who you are. We count visits so we know what to improve, and you can switch that off. This page says exactly what is counted.`,
  sections: [
    ['In short', list(['There is no account and we never ask for your name, email or phone number.', 'The game does not use your camera, your microphone or your real location.', 'We count how the game is used, without knowing who is using it.', 'You can turn counting off under Settings, and the game plays the same.', 'We do not sell or trade what we count.'])],
    ['What we count', p('When counting is on, the game sends our server a small report about every 20 seconds. It holds:') + list([
      'a random number made up by your browser, so that two visits from the same browser are not counted as two people',
      'the places, areas and streets you ride in the game, how far and for how long',
      'which rider you pick in the game, the girl or the boy, without asking or guessing anything about you',
      'which bike you ride and which buttons and settings you use',
      'what happens on the ride, such as finding a hidden place, bumping into something or crossing on red',
      'your kind of device, system, browser, screen size and language',
      'the country, worked out from your connection or your time zone, and sometimes the region and city',
      'the website that sent you here, if there was one',
      'how long the game took to load, how smoothly it ran, and any error message']) + p('The streets and places are the ones in the game. We never learn where you are in the real Abuja.')],
    ['Why we count', p('We use the figures to find faults, to see which parts of the city people enjoy, and to decide what to build next. We rely on our legitimate interest in running and improving the game. The counts are kept small, and you can refuse them at any time.')],
    ['Your internet address', p('Every website receives the internet address of the devices that visit it. Ours is used for a short time to deliver the game and to stop abuse. It is not saved with your visit.')],
    ['What stays on your device', p('The game keeps a few things in your browser so that it remembers you next time. They are your bike and its colour, your settings, the hidden places you have found, and the random number described above. We do not set advertising cookies.', 'The game also keeps its own files, such as the map, the sounds and the pictures, so that your next visit opens faster.', 'You can delete all of it by clearing the data for this site in your browser. The game will then start fresh.')],
    ['Other companies', p('These companies help the game reach you. They receive your internet address and basic details of your browser when they do.') + list([
      `${a('https://www.cloudflare.com/privacypolicy/', 'Cloudflare')} protects the site and delivers its files. It may set a cookie that is needed for security.`,
      `${a('https://contabo.com/en/legal/privacy/', 'Contabo')} runs the server the site lives on.`,
      `${a('https://policies.google.com/privacy', 'Google Fonts')} sends your browser the lettering used in the game.`,
      ...(google ? [`This site also uses a Google tag. ${a('https://policies.google.com/privacy', 'Google')} may receive details of your visit and may keep cookies in your browser. Turning counting off stops this too, from the next time you open the site.`] : []),
      ...(other ? ['This site also uses tools from other companies. They may receive details of your visit, such as your internet address and device, and may keep cookies in your browser.'] : [])]) + p('Some of these companies work outside Nigeria, so these details may be handled in another country. When you follow a link to another website, that website has its own rules.')],
    ['How long we keep it', p(`Visits are deleted after ${months} months. Older ones are removed automatically.`)],
    ['How to say no', p('Pause the game, open Settings and set Share visit counts to Off. The random number is deleted from your browser straight away and nothing more is sent. If your browser asks websites not to track you, we respect that and count nothing.')],
    ['Your rights', p('Data protection law, including the Nigeria Data Protection Act 2023, gives you the right to ask what is held about you, to have it corrected or deleted, and to object to its use. A visit is stored under a random number and we cannot tell which one is yours. To act on a request we would need that number from your browser.', ...(mail ? [`Write to ${mail} and we will help.`] : []), `You can also complain to the ${a('https://ndpc.gov.ng', 'Nigeria Data Protection Commission')} or to the authority in your own country.`)],
    ['Children', p('Anyone can play. We do not ask for a name or an age, so we do not know when a player is a child. Parents can turn counting off for a child in Settings.')],
    ['Changes', p(`If this page changes, the new version will appear here with a new date. This version is from ${CHANGED}.`)]
  ]
})

const terms = () => ({
  key: 'terms', path: '/terms/', title: 'Terms of use', name: 'Terms of use',
  seo: 'Terms of use for the free game Bike Abuja', desc: 'The simple rules for playing Bike Abuja: what you may do, what we ask you not to do, and what the game can and cannot promise.',
  intro: 'These are the rules for playing Bike Abuja. By playing, you agree to them. If you do not agree, please do not play.',
  sections: [
    ['The game is free', p('You may play as often as you like, at home, at school or at work. You do not need an account. We will never ask you to pay in order to keep riding.')],
    ['What you may do', list(['Take photos and record videos of your rides, and share them anywhere, including on channels that earn money.', 'Link to the game, write about it, and use it in a lesson.']) + p('When you share a picture or a video that shows the map or the city, please keep the words “© OpenStreetMap contributors” with it. Photos saved from the game already have them.')],
    ['What we ask you not to do', list(['Do not try to break into the site, overload it or send it false visit reports.', 'Do not copy the whole game and publish it as your own.', 'Do not use the game or pictures from it to threaten, shame or deceive anyone.', 'Do not suggest that a company or government office shown in the game supports you or your message.'])],
    ['This is a game, not a map', p('Do not use Bike Abuja to find your way or to plan a journey. Roads change, and many buildings are guesses. The gates, guards and checkpoints are part of the scenery and say nothing about real security.')],
    ['Riding for real', p('In the game you can ride into a car and carry on. In real life you cannot. The game does not teach road safety, so follow the Highway Code and wear a helmet when you ride a real bicycle. Never play while you are driving or riding.')],
    ['Flashing lights and movement', p('Convoys, ambulances, fire engines and police vehicles have flashing lights, and the view moves the way a rider’s head does. If flashing lights can cause you seizures, please do not play. If you feel dizzy, stop and rest. The view moves less when your device is set to reduce motion.')],
    ['People and places', p('Everyone you meet in the game is made up. Any likeness to a real person is by chance. Places of worship, markets and public buildings appear because they are part of Abuja, and we mean them no disrespect.')],
    ['No promises', p('We work to keep the game running well, but we offer it as it is. It may have faults, it may change, and it may be offline for a time. As far as the law allows, we are not responsible for loss or damage that comes from using it. Nothing here takes away rights that the law says you always have.')],
    ['Changes', p(`We may update these terms as the game grows. The version on this page is the one that counts. This version is from ${CHANGED}.`)],
    ...(mail ? [['Questions', p(`Write to ${mail}.`)]] : [])
  ]
})

const copyright = () => ({
  key: 'copyright', path: '/copyright/', title: 'Copyright', name: 'Copyright and trademarks',
  seo: 'Copyright and trademarks in Bike Abuja', desc: 'Who owns what in Bike Abuja: the game itself, the map data, the shared models and the company names, and what to do if your work is in it.',
  intro: 'Some of this game is ours, some was shared with everyone, and the company names belong to the companies. This page explains which is which.',
  sections: [
    ['What is ours', p('The game’s own code, writing, drawings, building models and sound design belong to the makers of Bike Abuja. © 2026. All rights reserved, except for the parts listed below and on the <a href="/credits/">Credits</a> page.')],
    ['What others shared', p(`Map data is © ${a('https://www.openstreetmap.org/copyright', 'OpenStreetMap contributors')} and is available under the ${a('https://opendatacommons.org/licenses/odbl/1-0/', 'Open Database Licence')}. The map files we made from it are available under that licence too.`, 'The vehicles, avatars, surfaces, fonts and code libraries stay under the licences their makers chose. Nothing on this page limits what those licences let you do. Every one is named, with a link, on the <a href="/credits/">Credits</a> page.')],
    ['Names, signs and logos', p('Abuja would not look like Abuja without its filling stations, banks, restaurants and cars. The game shows their names, colours and signs because they stand on the real streets.', 'Those names and logos are trademarks of their owners. Showing them does not mean that the owners made, paid for, checked or support this game. No company paid to be in it.')],
    ['Government and public places', p('Public buildings, the coat of arms and the national flag appear as part of the scenery. Bike Abuja is not a government website and has no link with the Federal Government, the Federal Capital Territory Administration or any agency.')],
    ['If something should not be here', p('If your work, your name or your building is in the game and you believe it should not be, we want to put it right.') + (mail ? p(`Write to ${mail} and tell us:`) + list(['what the work is, and that you own it or speak for the owner', 'where we can see it in the game, or a picture of it', 'what you would like us to do: credit it, change it or remove it', 'how to reach you']) + p('We will answer you, and we will take the item out while we check if your claim looks right.') : p('We will credit it, change it or take it out.'))],
    ['Changes', p(`This version is from ${CHANGED}.`)]
  ]
})

export const LEGAL = [about, credits, privacy, terms, copyright]
export const legal = (key, facts) => LEGAL.map(f => f(facts)).find(x => x.key === key)
