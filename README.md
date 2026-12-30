# Abuja by bike

Ride a bicycle through central Abuja in the browser. Three.js + Vite. The game itself needs no server; counting visits and the admin portal do (see below).

- `npm run dev` runs it at http://localhost:8093
- `npm run build` writes a static site to `dist/` that any static host can serve
- `npm run data` rebuilds `public/data` from `tools/source` (needs Python with numpy and Pillow)

What is real: roads, building footprints, street and place names, ponds (OpenStreetMap) and terrain (SRTM via AWS Terrain Tiles).
The names and positions of fuel stations, restaurants, banks and larger shops are from the same map (`tools/build_places.py`).
What is estimated: most building heights, all facades and roofs, compound walls, most trees, the stalls of Wuse, Utako and Mabushi markets, the sign on Jabi Lake Mall, and the shapes of the landmarks.
The map runs 13.5 km west to east and 7.8 km north to south, from Jabi Lake and Utako to Asokoro. `tools/source/abuja.json` holds the first city and `tools/source/west.json` the western strip (Utako, Jabi, Wuye, Dakibiyu), downloaded on 29 December 2026; the map gives Utako and Mabushi markets only as a point, so `market()` in `tools/build_data.py` lays out their rows on the open ground beside it. The motor parks there stand at mapped bus stations and markets, under made-up names.
The OpenStreetMap credit must stay visible (ODbL licence).

## Admin portal and visit counts

One small server (`server/`, no extra packages, Node 24 or newer) serves the game at `/`, the portal at `/admin/`, and keeps the figures in one file, `server-data/ride.db`.

**Look around with made-up figures:** `npm run build`, then `npm run demo`, then open http://localhost:8097/admin/. Test accounts are in `server/demo-login.json`. The demo only opens on this computer and starts afresh each time.

**Run it for real:** `npm run build`, then `npm start` (port 8096). The first time, the window prints a setup code; enter it at `/admin/` to create the owner account. Everyone else joins through an invitation link, because the server has no way to send email.

**Put it online.** It needs a host that keeps one Node program running and has a disk that survives restarts. Hosts that only run short functions or static files will not work, and neither will the claude.ai copy: that plays, but counts nothing. Use HTTPS, and run one copy of the server only.

| Setting | What it does |
|---|---|
| `PORT`, `HOST` | Where to listen. Set `HOST=0.0.0.0` on most hosts |
| `DATA_FILE` | Where to keep the figures. Point it at the disk that survives restarts |
| `PUBLIC_URL` | Your address, such as `https://ride.example.com` |
| `TRUST_PROXY=1` | Set only when the host's own proxy sits in front, as on most hosts |
| `GEO_HEADERS` | `cloudflare` or `vercel`, if that service sits in front and sends visitor location. Without it, country comes from the device's time zone and cities stay empty |
| `SETUP_CODE` | Choose the setup code yourself instead of reading it from the log |
| `GAME_PASSWORD` | Locks the game: visitors must type this password (any user name). The portal keeps its own sign-in |
| `GAME_OPEN=1` | Opens the game to everyone. Online, with neither of these two set, the game stays shut |

**On Wexxaro Engine (project BikeAbuja):** a service from the GitHub repository, built with the `Dockerfile`. Port 8096, health check `/healthz`, a permanent disk at `/data` (writable by user 1000), one copy only. Settings: `PUBLIC_URL=https://bikeabuja.com`, `TRUST_PROXY=1`, and `GAME_PASSWORD` until the car models of unconfirmed origin are replaced.

**Back up:** `npm run backup -- copy.db` works while the server runs. **Locked out:** `npm run rescue -- you@example.com` on the server prints a new-password link and turns that account's two-step sign-in off.

**Who can do what:** owners do everything; admins see and download figures and manage admins and viewers; viewers only look.

**Privacy.** A visit stores a random number for the browser, areas and streets ridden in the game, bike, times, device type, language, country and the site they came from. No name, email or internet address of a player is stored. Browsers that ask not to be tracked are not counted, and anyone can turn counting off on the pause screen. Old visits are deleted after 13 months unless an owner changes that. A random number kept in someone's browser can still count as personal data under Nigeria's data protection law and the GDPR, so publish a short privacy notice and take advice if unsure.

- `src/count.js` counts in the game, only when the page was served by this server.
- `server/collect.js` accepts reports: known names only, and never more time than has really passed. `server/stats.js` works out the figures, `server/admin.js` holds accounts, team and settings, `admin/` is the portal.
- If you rename a bike, area or starting place, update `server/catalog.js`; `npm run test:server` tells you if bikes or starting places no longer match. It also checks sign-in, roles, links and counting.

## Realistic surfaces, people and vehicles

- `public/tex`: photographed surfaces from Poly Haven (CC0), prepared by `tools/build_textures.py`.
- `public/people`: Microsoft Rocketbox avatars (MIT, licence in that folder), prepared in Blender by `tools/build_people.py` (walk, run, startled and annoyed poses, scared face) and `tools/build_riders.py` (seated riders and convoy guards), with skins from `tools/build_people_skins.py`.
- `public/cars`: 32 vehicle models made by other people (CC BY 4.0; credits in that folder's `LICENSE.txt` and on the pause screen, keep both). **Private use only for now:** the origin of many is unconfirmed, so confirm or replace them before a public release. `tools/make_cars.py` and `tools/make_bikes.py` (Blender) turn the downloaded `.glb` files into these small files: each part is sorted into paint, glass, lamp, chrome, trim, rim or tyre, the interior is thrown away, and lighter versions are made for distance. To add a car: a rule and an entry in `make_cars.py`, a line in `MODELS` (`src/cars.js`) and a line in `KIND` (`src/life.js`).
- `src/cars.js`, `src/bikes.js`: the vehicles. The 2003-07 Corolla (`corolla03`) is made by `tools/make_corolla03.py` (body, wheels) and `tools/corolla03_skin.py` (paint, glass and lamps, drawn afresh). `realCar()` reads a model; `MADE` holds what is built on one: green taxis (Peugeot 406 and Golf), the Hilux escort and bullion van, the HiAce ambulance, the fire engine's lettering. `gear()` adds the despatch rider's box and the police bike's panniers and beacons. The drawn Corolla, okada and keke remain only as stand-ins for a file that fails to load. All cars share one shader program. To look at one: open `/tools/car_studio.html` and call `studio.shot('prado', '#eceae6', .68, 1.5, 7.4, 29)`.
- `src/plates.js`: Abuja number plates. The numbers are random and made up.
- `src/holes.js`: how worn each street is (the `WEAR` list, by district, is an estimate) and its potholes, both how they look and how they shake the bike.
- `src/cycles.js`: the four bikes (road, electric, BMX, track) with their specs, colours and handling. Their names are made up.
- `src/rider.js`: the rider, posed live so hands hold the grips and feet follow the pedals. Model from `tools/build_rider.py`.
- `src/garage.js`: the bike garage.
- `src/life.js`: traffic and people. Vehicles, people and the bike are solid to each other. Also the VIP convoy and the rare events, all in the `EV` table (`startConvoy(P, 'vip' | 'ambulance' | 'bullion' | 'fire')`): a rare one comes about every five to eight minutes, taken in turn from a shuffled set of three. `KIND` holds each car's share of the traffic; `POSH` sets how many sports cars each district gets and `RICH` which other cars are common there. Also how people notice the bike and step aside (they never run), `wayRound()` (the gentle steering round things ahead, used in `ride()` in `src/main.js`) and `wayOut()` (which way to go after being held up).
- `src/air.js`: sky colours worked out from sunlight scattering in air and dust, and the haze every material uses. Per time of day settings (sun height, dust, cloud cover) are in `TIMES` in `src/sky.js`.
- `src/clouds.js`: thick clouds, painted onto a dome picture a few tiles per frame.
- `src/film.js`: glow, motion blur, film grain and colour grading. From the depth of the picture it also darkens corners and places where things touch (ambient occlusion) and, in the outside view on computers, softens what the lens is not focused on. Motion blur is off for people who ask their device for less motion; slow devices drop these effects by themselves.
- `src/probe.js`: a small all-round picture of the street round the rider, redrawn one side at a time. Car and bike paint mirrors it, and its blurred version is the light that bounces off the surroundings. `mirror(material)` lets a material use it.
- The outside camera (`if(third)` in `src/main.js`) keeps out of walls, vehicles, people and trunks with `inBody` in `src/life.js`. `sim.tail` and `sim.cam3` in `tools/street_test.js` test it.
- `src/dust.js`: exhaust smoke, dust and falling leaves. Which vehicles smoke is in `SMOKY` in `src/main.js`. Dust only rises from loose ground (`sandy` in `src/main.js`): untarred streets, sandy verges and open earth, never tar.
- Untarred streets: `EARTH` in `src/holes.js` sets the share of small unnamed back streets that are red earth, by district. The map data does not say which streets are untarred, so this is a guess.
- What people say (English and pidgin) is in `WORDS` in `src/main.js`. How they come over to the rider (`startRow`), how drivers go round a hold-up (`sortOut`, `passBy`) and who helps direct traffic are in `src/life.js`. `sim.rows`, `sim.inway`, `sim.jams` and `sim.smooth` in `tools/street_test.js` test them.
- `src/gate.js`: the Abuja City Gate as it looks since the 2026 remodelling, with its fountain, flags and plaza, and the spot where a ride from it begins. It is not in OpenStreetMap. The position comes from Wikipedia, moved about 90 m so that it stands clear of the mapped roads; the shape was measured from photographs; the plaza, the way up to it and the flagpoles are estimates.
- `src/offices.js`: well-known buildings with a model of their own (Central Bank, Ceddi Plaza, Shehu Musa Yar'Adua Centre, Silverbird, International Conference Centre, Federal Secretariat, Novare Central, Banex Plaza, Transcorp Hilton). The outline on the ground is from OpenStreetMap; the look was modelled from photographs; heights, backs and forecourts are estimates. The Federal Secretariat has no name on the map and was recognised by its position and shape. To add one: a line in `LIST` and a model in `DEF`. Look with `sim.offices([0,1,2,3])`.
- `src/brands.js`: how each fuel brand's canopy, columns, pumps and totem look, and the restaurants with a building of their own (Chicken Republic, KFC, Mr Bigg's, Tantalizers). Modelled from photographs of Nigerian branches in general, not of each single branch; logos are simplified drawings. The names belong to their owners. Look with `sim.spots(__ride.eateries)`.
- `src/places.js`: fuel stations, shopfronts and roadside sellers. `planPlaces()` runs before the city is built, so it can clear a plot for each station; `makePlaces()` builds everything. Real places come from `public/data/places.json`, each put on the nearest building or plot that fits, so a spot can be some metres off. Made up: the shops in `SHOPNAMES`, all sellers (`STALL`; `RATE` sets how many per district), shop windows, layouts, fuel prices (in `makePlaces()`) and what sellers charge (`WORDS` in `src/main.js`). To add a seller: one entry in `STALL`. `stand()` marks where somebody stands; `post()` in `src/life.js` puts people there. `src/atlas.js` draws all signs into one picture and warns in the console when it is full. Check with `sim.places()`, look with `sim.at(...)`.
- `src/venues.js`: where people gather: car washes, motor parks, night suya and fish spots, Friday prayer, Sunday services and football. `planVenues()` clears the plots, `build()` makes what stands there, `CREW` says who is there and what they do, `ON` says when. The people come from a small extra group in `src/life.js` (`cast`) that moves to whichever place is closest. Mosques, churches and motor parks are where OpenStreetMap has them, on the nearest open ground; which ones hold prayers or services outdoors, and everything else (names, positions, layouts, prices, words) is made up. Prayer rows face Mecca. The day comes from the real date in Abuja and can be changed in the pause box. The music is written in code (`tunes()` in `src/sound.js`).
- `src/secure.js`: perimeter fences, gates and security posts. `node tools/make_fences.mjs` works out where they can stand and writes `public/data/fences.json`; run it again after changing the map, places, venues or the rules in this file. The game builds only the blocks near the rider. The positions are worked out from the map, not surveyed.
- `src/jabi.js`: Jabi Lake Mall on its map outline, with its terraces, boardwalk, jetty, lakeside railing and gates. The look follows photos; the gates and fence are estimates.
- `src/words.js`: everything people say. `node tools/make_voices.mjs` has it spoken by Nigerian voices from ElevenLabs: without options it only shows the voices and the cost, `--sample` makes one line per voice, `--make` makes all of them into `public/voices/voices.bin`. The key goes in `.env.local` (`ELEVENLABS_API_KEY=...`). Without the voices file, people only show text.
- `src/water.js`: ponds. `ponds()` in `src/world.js` lowers the ground under them, and `erode()` carves gullies into open hillsides.
- `src/posts.js`: everything thin and solid (lamp posts, traffic-light posts, sign posts, tree trunks, bridge piers). Add a new post with `addPost(x, z, radius, y)`.
- `src/birds.js`: cattle egrets on the grass, which fly off when the bike comes close or rings.
- `src/signals.js`: traffic lights, at the positions in `public/data/signals.json` (OpenStreetMap). The Banex junction is not marked there, so its lights were added by hand.
- `tools/street_test.js`: collision and traffic checks. Load it as a module in the running dev page, then call `sim.trial('banex', 1800)`, `sim.ram(...)`, `sim.person(...)`, `sim.convoy(...)`, `sim.charge(...)` (ride at people), `sim.pit(...)` or `sim.back(...)`. Call `await sim.open('wuse')` first to freeze the page's own loop.
- `balance()` in `src/main.js`: bicycle steering. The handlebars point the front wheel, the bike rolls that way and the back wheel follows; the lean comes after and balances the turn. Stopped, the bars turn but the bike stays put. `barsAt()` is the angle the hands, shoulders and bars show. Check with `sim.steer('road', 4)` and look with `sim.pose()`.

- `src/parked.js`: about 16,000 parked vehicles. Their positions are made up; each spot is checked against roads, buildings, walls, trees and lamp posts.
- `src/crossings.js`: zebra crossings. Their positions are estimated, not mapped.
- `src/street.js`: the town to listen to. One soft street bed carries it; people, one overheard conversation, the two nearest engines, far horns and rare small events sit well below. Levels are in dB (`L`): keep the whole street near -34 dB standing and quieter when riding, more than that is tiring. Clips: `tools/make_street.py` (real ones are earshot takes, chatter without words and engines are computed). `tools/street_ear.js` measures the levels in the page.
- `src/sound.js`: sounds are made in code, apart from the freewheel and chain, which are built from twelve single clicks of a real hub (`public/sounds/freewheel.wav`, cut by `tools/cut_freewheel.py` from earshot takes learned from public-domain recordings). The clicks are laid into loops at four paces and mixed by wheel speed. Everything the bike makes is kept quiet: tyre (tar or earth) and wind lead, the hub is a light whirr when coasting, the chain is barely there. `SIREN` holds one pitch pattern per kind of siren, and `horn()` one chord per kind of horn.
- `tools/make_reactions.py`: what people shout at near misses, knocks and rows, spoken by a speech model that runs on this Mac, a man and a woman for each line (`public/sounds/react.mp3`, `react.json`). It is used until the ElevenLabs voices exist. Someone who is hit always speaks up, even over a seller's call (`speak()` in `src/life.js`).
- Road joints: `level()` in `src/world.js` gives roads that touch one height, `makeRoads()` in `src/ground.js` banks the smaller road's edges into the bigger one and leaves out kerb, wall, dirt and edge line along the opening, and `surface()` in `src/main.js` eases the wheels across. `tools/join_test.js` rides every slip road and lists sudden changes of height.
- `src/fittings.js`: what is fixed to ordinary buildings near the rider: window frames, burglar bars, sills, hoods, balconies, doors, air conditioners, pipes, dishes, shop names, roof units and generators. It uses the same window grid as the wall shader in `src/buildings.js`; change both together. The shop names are made up and the phone numbers are masked. The rooms behind the windows are drawn by `room()` in `src/buildings.js`.
- Road dust on cars: `DUSTY` in `src/cars.js` (0 clean, 1 dustiest). `LOAD` is the roof load that half of the buses carry.
- `src/tour.js`: the opening screen, a camera that circles one landmark at a time. `TOUR` holds each view (distance, height, side) and its line of text. The flat map with every street is one button away.
- `src/hidden.js`: the twelve hidden places. Each has a clue, a fact and a shape made in code, and finds its own free spot beside a real road. Finds are kept in the browser under `abuja-hidden`. Finding all of them adds a paint, Zuma gold, to the garage.
- `public/ui`: pictures taken from the game itself: the loading picture in two layers (city and rider, wide and tall), the landmark cards and the hidden places. To retake them, load `tools/shots.js` in the running dev page; it sends pictures to a small receiver on port 8098 (any program that saves the body of `POST /name.webp`). If the loading rider changes, copy the four percentages it prints into `.art .rd` in `index.html`.
- `tools/fix_forehead.py` marks the rider's forehead as skin in `rider.webp`. Run it once after `build_rider.py`, then `shrink.py`.
- `src/names.js`: what to call roads the map leaves unnamed. A road that runs straight on from a named street, or is the other half of its dual carriageway, takes that name (inferred, not mapped). Others show "Near" the closest named street.
- `tools/shrink.py` makes the smaller pictures phones load; run it after rebuilding any texture. `npm run build` also squeezes the .bin files (`tools/pack.mjs`).
- People inside cars: `bakeCrew()` in `src/life.js` photographs twelve of the walking people from eight sides when the game loads, and the glass shader in `src/cars.js` shows them, with the driver's hands on the wheel.
- `tools/face_detail.py` brightens eyes, tints lips and sharpens skin in `people.webp`, and gives the man in the cap his forehead back. Run it once after `build_people_skins.py`, then `shrink.py`.
- `tools/add_poses.py` adds the poses for praying, sitting, clapping, dancing, washing and football to `people.bin`. Run it after every `build_people.py`; it is safe to run again.
- Vehicles stand on the road as drawn: `makeRoads()` keeps the edge heights of every strip (`tp`), `roadsAt()` reads them and `ride()` in `src/life.js` sets each vehicle's height and tilt. Check with `sim.wheels('nnpc')` on a page opened with `?keep`.
- `src/buses.js` draws the two buses in traffic and at the terminal (`citybus`, `coaster`): a sheet wrapped round the outline, cut into paint, glass and black by `SPEC`. They use the paint and glass of `src/cars.js`; shares are in `KIND` in `src/life.js`. Long buses keep to wide roads and never use the pumps.
- `src/mabushi.js` builds the Mabushi Bus Terminal, the VIO office and the federal ministries (works, environment, health and others), from news photographs. Which ministry is in which block, the exact place of the VIO office and the terminal's footprint are estimates. After a change to plots run `node tools/make_fences.mjs`.
- `src/fuel.js` holds the pumps; `wantFuel`, `pumpStop` and `atPump` in `src/life.js` drive cars in, hold them while they fill and let them out. `src/boats.js` draws the boats at Jabi Lake.
- Feel of the ground: tar is smooth, paving (pavements and every yard laid with `pad()`, see `onSlab` in `src/places.js`) is slightly uneven (`slabAt`), untarred ground is bumpy (`rutAt`); all in `src/holes.js`.
- Raised roads: `guard()` in `src/main.js` keeps the bike from riding off the side of a bridge or ramp. Check with `sim.edges()` (ride at every edge) and `sim.cross()` (ride along without sticking).
- If the graphics chip gives up, the page reloads with lighter graphics and puts the rider back.
- More checks in `tools/street_test.js`: `sim.posts('nnpc', 20, 'free' or 'hold')` (ride at posts and trees), `sim.meet(...)` (ride at people), `sim.parked('wuse', true)` (ride at parked cars), `sim.city()` (buildings and parked cars standing in roads), `sim.walk('wuse', 1500)` (where people walk), `sim.controls('road')` (pedal, coast, steer while stopped and reversing), `sim.parade(0, 9, 0, 6, 30)` (outfits in a row).

People wear one of 17 outfits (`tools/outfits.py`), cut and sewn from five Rocketbox avatars plus generated garments, with colours and patterns picked per person. To rebuild, run `tools/build_people.py`, then `tools/build_people_skins.py`; for the player, `tools/build_rider.py`, then `tools/build_people_skins.py ... rider`.

`tools/build_data.py` cuts back, moves or leaves out buildings whose mapped footprint overlaps a road.

Controls: hold W or the up arrow to pedal and let go to coast. A and D turn the handlebars, also when stopped or reversing. S brakes, then reverses. Shift sprints. On a phone, use the five on-screen buttons (steer left, steer right, pedal, brake, and the double arrow to sprint while pedalling) and drag to look around. The riding screen shows only the map and a menu button (`menu()` in `src/main.js`); distance, time and street name are on the pause screen.

The original downloads are not in this folder; each tool's header says which folder it expects.
