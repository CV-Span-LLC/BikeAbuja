// Everything search engines and shared links see: the head of the game page, one page for each place, robots.txt, the sitemap and the 404 page.
// The words are in pages.js. The hub can change the title, description, share picture, Google code, and whether Google may list the site.
import { createHash } from 'node:crypto'
import { PLACE_PAGES, PICTURE, BIKE_LIST, UPDATED } from './pages.js'
import { KEYS } from '../src/keys.js'
import { legal } from '../src/legal.js'

const NAME = 'Bike Abuja', PIC = '/ui/places/', COLOR = '#0b3b28'
export const TITLE = 'Bike Abuja: Free 3D Bike Riding Game Online, Set in Nigeria'
export const DESC = 'Play a free, realistic 3D bike riding game online with no download. Cycle through Abuja, past Aso Rock, Jabi Lake and Wuse Market, on your PC or phone.'
export const SHARE = { logo: 'Bike Abuja, with the name', game: 'The rider near the National Assembly', ...Object.fromEntries(PLACE_PAGES.map(p => [p.key, p.short || p.name])) }

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const json = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`
const pic = k => PIC + (PICTURE[k] || (k === 'game' ? 'bike-abuja-game' : 'bike-abuja'))
const label = p => p.short || p.name
// straight-line distance, from the spots on the map
const km = (a, b) => { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.hypot(x, y) * 6371 }
const near = p => PLACE_PAGES.filter(q => q !== p).map(q => [q, km(p.at, q.at)]).sort((a, b) => a[1] - b[1]).slice(0, 4)
const far = d => d < 1 ? `${Math.round(d * 20) * 50} m` : `${d.toFixed(1)} km`

const CSS = `*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:#fbfaf6;color:#33413a;font:400 16px/1.65 "Hanken Grotesk",system-ui,-apple-system,"Segoe UI",Arial,sans-serif;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}h1,h2,h3,b,th{color:#15201b}b{font-weight:500}h1,h2,h3,p,ul,ol,dl,dd,figure{margin:0;padding:0}img{display:block;max-width:100%;height:auto}a{color:#0b6b41;text-underline-offset:3px}:focus-visible{outline:3px solid #ffc64d;outline-offset:2px}
.w{max-width:1080px;margin:0 auto;padding:0 22px}header.top{background:#0c1d15;color:#fff}.bar{display:flex;align-items:center;flex-wrap:wrap;gap:4px 22px;padding-top:12px;padding-bottom:12px}.bar a{color:#fff;text-decoration:none;font-weight:400;font-size:15px;min-height:44px;display:inline-flex;align-items:center}.bar a:hover{text-decoration:underline}.logo{gap:10px;font-weight:500!important;font-size:16px!important;margin-right:auto}.logo img{width:32px;height:32px}
.go{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border-radius:12px;font-size:15.5px;background:#ffc64d;color:#15201b!important;font-weight:500;text-decoration:none!important}.go:hover{background:#ffd277}.bar .go{min-height:44px;padding:0 18px;border-radius:11px}
.crumbs{font-size:13.5px;padding-top:20px;color:#5a6760}.crumbs ol{list-style:none;display:flex;flex-wrap:wrap;gap:0 8px}.crumbs li+li:before{content:"/";margin-right:8px;color:#9aa69f}
h1{font-size:clamp(30px,4.2vw,46px);line-height:1.1;letter-spacing:-.028em;font-weight:400;text-wrap:balance;margin:14px 0 12px}h2{font-size:clamp(20px,2.1vw,24px);line-height:1.3;letter-spacing:-.015em;font-weight:500;margin:42px 0 10px}h3{font-size:16.5px;line-height:1.3;font-weight:500}.lead{font-size:18px;line-height:1.55;max-width:40em}p+p{margin-top:12px}.txt{max-width:42em}
.hero{margin:24px 0 0;border-radius:20px;overflow:hidden;background:#dfe3de}.hero img{width:100%}figcaption{font-size:14px;color:#5a6760;padding:9px 0 0}.act{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;margin-top:22px}.act small{font-size:14px;color:#5a6760}
.cards{list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,228px),1fr));gap:22px 18px;margin-top:18px}.cards a{display:block;text-decoration:none;color:inherit}.cards img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:14px;background:#dfe3de}.cards h3{margin-top:10px}.cards a:hover h3{text-decoration:underline}.cards p{font-size:14.5px;line-height:1.45;color:#4a5750;margin-top:2px}
.bikes{display:grid;gap:36px;margin-top:26px}.bikes section{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:12px 32px;align-items:center}.bikes img{width:100%;border-radius:18px}.bikes h2{margin-top:0}.txt ul,.bikes ul{padding-left:20px;margin-top:10px}.bikes ul+p{margin-top:12px}
.tb{overflow-x:auto;margin-top:16px}table{border-collapse:collapse;width:100%;max-width:42em}th,td{text-align:left;padding:10px 16px 10px 0;border-bottom:1px solid #dde2de;vertical-align:top}thead th{color:#5a6760;font-size:15px}tbody th{white-space:nowrap;font-weight:500}@media(max-width:480px){tbody th{white-space:normal;width:38%}}
.doc{margin-top:34px}.doc section{display:grid;grid-template-columns:minmax(120px,240px) minmax(0,42em);gap:8px 40px;padding:26px 0 30px;border-top:1px solid #dde2de}.doc h2{margin:0;font-size:16.5px;letter-spacing:-.01em;line-height:1.4}.doc ul{padding-left:20px}.doc li{padding:3px 0}.doc p+p,.doc p+ul,.doc ul+p,.doc .src+p,.doc p+.src{margin-top:14px}.doc .src+.src{margin-top:18px}.doc .src p+p{margin-top:2px}.doc .how{color:#5a6760}.doc .cars{display:block;list-style:none;padding:0;margin-top:14px}.doc .cars a{display:inline}.doc summary{cursor:pointer;padding:8px 0}.doc details p{font-size:14.5px}@media(max-width:720px){.doc section{grid-template-columns:1fr;padding:20px 0 24px}}
footer{background:#0c1d15;color:#cfd9d3;margin-top:64px;padding:34px 0 40px;font-size:14px}footer b{color:#fff}footer a{color:#fff}footer ul{list-style:none;columns:4 200px;column-gap:24px;margin:10px 0 24px}footer li{break-inside:avoid;padding:4px 0}footer h2{font-size:15px;margin:0;color:#fff}footer p{max-width:52em}@media(max-width:720px){.bikes section{grid-template-columns:1fr}.bar .menu{order:3}.lead{font-size:17px}}`
// a visitor from Google who reads a page first still counts as coming from Google (see src/count.js)
const FROM = `<script>try{var r=document.referrer&&new URL(document.referrer).hostname;if(r&&r!=location.hostname||/[?&]utm_/.test(location.search))sessionStorage.setItem('abuja-from',JSON.stringify([r&&r!=location.hostname?r:'',location.search]))}catch(e){}</script>`
const FONT = '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..600&display=swap">'

export function makeSeo(db, site) {
  site = site || 'https://bikeabuja.com'
  const get = k => db.setting('seo_' + k), abs = p => site + p
  const read = () => ({ open: get('open') === '1', title: get('title') || TITLE, desc: get('desc') || DESC, share: SHARE[get('share')] || get('share') === 'own' && get('own') ? get('share') : 'logo', own: get('own') || '', google: get('google') || '', tag: get('tag') || '', header: get('header') || '' })
  // Google's own tag, first thing in <head> on every page but the hub's. It loads on the real site only, and never for someone who turned counting off (the same rule as src/count.js)
  // the super admin's own code goes last in <head>, exactly as typed (checked by headOnly when it was saved)
  const extra = () => { const t = read().header; return t ? t + '\n' : '' }
  const tag = () => { const t = read().tag; return t ? `<script>(function(){try{if(location.hostname!=='${new URL(site).hostname}'||localStorage.getItem('abuja-no-count')==='1'||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1')return}catch(e){return}window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());${t.startsWith('GTM-') ? '' : `gtag('config','${t}');`}var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/${t.startsWith('GTM-') ? 'gtm.js' : 'gtag/js'}?id=${t}';document.head.appendChild(s)})()</script>\n` : '' }

  // what the privacy page has to say about this copy of the site
  const facts = () => ({ google: !!get('tag'), other: /<script/i.test(get('header') || ''), months: Math.round(Number(db.setting('keep_days')) / 30.4) })

  // the part of <head> that is the same kind of thing on every page
  function head({ path, title, desc, image, alt, type = 'website', data }) {
    const s = read(), img = abs(image + '.jpg')
    return `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${abs(path)}">
<meta name="robots" content="${s.open ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex'}">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${NAME}"><meta property="og:locale" content="en_NG">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${img}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${img}">
<meta name="theme-color" content="${COLOR}">
<link rel="icon" href="/favicon.ico?v=2" sizes="48x48"><link rel="icon" href="/icon-192.png?v=2" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2"><link rel="manifest" href="/site.webmanifest">
${json(data)}`
  }
  const SITE = { '@type': 'WebSite', '@id': abs('/#site'), name: NAME, alternateName: ['Ride a bike through Abuja', new URL(site).host], url: abs('/'), inLanguage: 'en' }
  const ABUJA = { '@type': 'City', name: 'Abuja', sameAs: 'https://en.wikipedia.org/wiki/Abuja', containedInPlace: { '@type': 'Country', name: 'Nigeria' } }
  const trail = (...steps) => ({ '@type': 'BreadcrumbList', itemListElement: [['Bike Abuja', '/'], ...steps].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(p) })) })
  const image = (k, alt) => ({ '@type': 'ImageObject', url: abs(pic(k) + '.jpg'), width: 1200, height: 630, caption: alt })
  const graph = (...x) => ({ '@context': 'https://schema.org', '@graph': x })
  const gameAlt = 'A cyclist riding towards the green dome of the National Assembly in Abuja, with cars and trees, in the game Bike Abuja'
  const logoAlt = 'Bike Abuja: a smiling cyclist in a green shirt rides past the Abuja City Gate at sunset, next to the name of the game'
  const picOf = k => k === 'own' ? ['/share-' + get('own'), NAME] : [pic(k), PLACE_PAGES.find(p => p.key === k)?.alt || (k === 'game' ? gameAlt : logoAlt)]

  function home(html) {
    const s = read(), [im, alt] = picOf(s.share)
    const game = {
      '@type': ['VideoGame', 'WebApplication'], '@id': abs('/#game'), name: NAME, url: abs('/'), description: s.desc, image: abs(im + '.jpg'), screenshot: ['game', 'gate', 'mosque', 'jabi'].map(k => abs(pic(k) + '.jpg')),
      applicationCategory: 'GameApplication', applicationSubCategory: 'Bicycle riding game', operatingSystem: 'Any', browserRequirements: 'Needs a modern browser with WebGL 2', gamePlatform: 'Web browser', genre: ['Simulation', 'Open world', 'Cycling'], playMode: 'SinglePlayer', inLanguage: 'en',
      isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'NGN' }, contentLocation: ABUJA, isPartOf: { '@id': abs('/#site') }
    }
    const h = head({ path: '/', title: s.title, desc: s.desc, image: im, alt, data: graph(SITE, game) }) + (s.google ? `\n<meta name="google-site-verification" content="${esc(s.google)}">` : '')
    const list = PLACE_PAGES.map(p => `<li><a href="/places/${p.slug}/">${esc(label(p))}</a></li>`).join('')
    const words = `<p>Bike Abuja is a free 3D bike riding game set in Abuja, the capital of Nigeria. It plays like a realistic bicycle simulator and runs online in your browser on a phone, tablet or PC. There is nothing to download and no account to make.</p><p>The roads, buildings and hills follow the real map, from Jabi Lake to Aso Rock. Pick one of 19 famous places or tap any street, choose from <a href="/bikes/">five bikes</a>, and ride. On the way you meet traffic lights, green taxis, convoys, markets, prayer and church crowds, suya spots and twelve hidden places.</p><h3>Places you can ride to</h3><ul>${list}</ul><p><a href="/how-to-play/">How to play</a> <a href="/about/">About</a> <a href="/credits/">Credits</a> <a href="/privacy/">Privacy</a> <a href="/terms/">Terms of use</a> <a href="/copyright/">Copyright</a></p>`
    return html.replace('<head>', () => '<head>\n' + tag()).replace('</head>', () => `<meta name="ride-facts" content="${esc(JSON.stringify(facts()))}">\n` + extra() + '</head>').replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, () => h)
      .replace('<!--seo:links-->', () => '<span id="tlinks"><a href="/places/">Places</a><a href="/bikes/">Bikes</a><a href="/how-to-play/">How to play</a><a href="/about/">About</a><a href="/credits/" data-page="credits">Credits</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="/copyright/">Copyright</a></span>')
      .replace('<!--seo:about-->', () => `<noscript><div id="nojs"><h2>Bike Abuja</h2><p>The game needs JavaScript. Turn it on in your browser, then reload this page.</p>${words}</div></noscript>`)
  }

  function page({ path, title, desc, image: im, alt, data, crumbs = [], body, type }) {
    const nav = [['/places/', 'Places'], ['/bikes/', 'Bikes'], ['/how-to-play/', 'How to play'], ['/about/', 'About']]
    return `<!doctype html>
<html lang="en">
<head>
${tag()}<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${head({ path, title, desc, image: im, alt, type, data })}
${FONT}
<style>${CSS}</style>
${FROM}
${extra()}</head>
<body>
<header class="top"><div class="w bar"><a class="logo" href="/"><img src="/icon-192.png?v=2" alt="" width="32" height="32">${NAME}</a><nav class="menu bar" style="padding:0" aria-label="Main">${nav.map(([h, n]) => `<a href="${h}"${h === path ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav><a class="go" href="/">Play free</a></div></header>
<main class="w">${crumbs.length ? `<nav class="crumbs" aria-label="Where you are"><ol><li><a href="/">${NAME}</a></li>${crumbs.map(([n, h]) => `<li>${h ? `<a href="${h}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`}</li>`).join('')}</ol></nav>` : ''}
${body}</main>
<footer><div class="w"><h2>Places in the game</h2><ul>${PLACE_PAGES.map(p => `<li><a href="/places/${p.slug}/">${esc(label(p))}</a></li>`).join('')}</ul><h2>About the game</h2><ul>${[['/about/', 'About'], ['/how-to-play/', 'How to play'], ['/credits/', 'Credits'], ['/privacy/', 'Privacy'], ['/terms/', 'Terms of use'], ['/copyright/', 'Copyright and trademarks']].map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul><p>Bike Abuja is a game. It has no link with the owners of the places in it, so please do not use it to find your way. Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.</p></div></footer>
</body>
</html>`
  }
  const shot = (k, alt, eager) => `<img src="${pic(k)}.webp" srcset="${pic(k)}-800.webp 800w, ${pic(k)}.webp 1600w" sizes="(max-width:1080px) 100vw, 1036px" width="1600" height="900" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`
  const cards = (l, note) => `<ul class="cards">${l.map(p => `<li><a href="/places/${p.slug}/"><img src="/ui/p-${p.key}.webp" alt="" width="360" height="225" loading="lazy"><h3>${esc(label(p))}</h3><p>${esc(note(p))}</p></a></li>`).join('')}</ul>`
  const web = (path, name, desc, more) => ({ '@type': 'WebPage', '@id': abs(path), url: abs(path), name, description: desc, inLanguage: 'en', dateModified: UPDATED, isPartOf: { '@id': abs('/#site') }, ...more })

  function placePage(p) {
    const path = `/places/${p.slug}/`, close = near(p), dist = new Map(close.map(([q, d]) => [q, d]))
    const thing = { '@type': p.type, '@id': abs(path + '#place'), name: p.thing || p.name, ...(p.other && { alternateName: p.other }), ...(p.same && { sameAs: p.same }), address: { '@type': 'PostalAddress', addressLocality: 'Abuja', addressRegion: 'Federal Capital Territory', addressCountry: 'NG' }, geo: { '@type': 'GeoCoordinates', latitude: p.at[0], longitude: p.at[1] } }
    return page({
      path, title: p.title, desc: p.desc, image: pic(p.key), alt: p.alt, type: 'article', crumbs: [['Places', '/places/'], [label(p)]],
      data: graph(SITE, web(path, p.title, p.desc, { primaryImageOfPage: image(p.key, p.alt), about: thing }), trail(['Places', '/places/'], [label(p), path])),
      body: `<h1>${esc(p.name)}</h1><p class="lead">${esc(p.desc)}</p><div class="act"><a class="go" href="/?from=${p.key}">Ride from here</a><small>Free. Opens in this browser, nothing to download.</small></div>
<figure><div class="hero">${shot(p.key, p.alt, true)}</div><figcaption>${esc(label(p))} as it looks in the game.</figcaption></figure>
<div class="txt"><h2>About ${esc(p.name)}</h2>${p.real.map(t => `<p>${esc(t)}</p>`).join('')}${p.other ? `<p>Also known as: ${p.other.map(esc).join(', ')}.</p>` : ''}
<h2>In the game</h2>${p.game.map(t => `<p>${esc(t)}</p>`).join('')}</div>
<h2>Close by</h2>${cards(close.map(([q]) => q), q => `${far(dist.get(q))} away in a straight line`)}`
    })
  }

  // every page we want found: address, picture for the sitemap, and how to make it
  const PAGES = [
    { path: '/places/', pics: [], make: () => page({
      path: '/places/', title: '19 places in Abuja you can visit by bike, in 3D', desc: 'See the places in Bike Abuja: the City Gate, National Mosque, Aso Rock, Jabi Lake Mall, Magicland and more. Read about each one, then ride there.', image: pic('mosque'), alt: picOf('mosque')[1], crumbs: [['Places']],
      data: graph(SITE, web('/places/', 'Places in Abuja', 'The places you can start a ride from in Bike Abuja.', { '@type': 'CollectionPage', mainEntity: { '@type': 'ItemList', numberOfItems: PLACE_PAGES.length, itemListElement: PLACE_PAGES.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: abs(`/places/${p.slug}/`) })) } }), trail(['Places', '/places/'])),
      body: `<h1>Places in Abuja you can ride to</h1><p class="lead">Start at any of these 19 places, or tap any street on the city map. Twelve more are hidden, and you have to find those yourself.</p>${cards(PLACE_PAGES, p => p.area)}<div class="act" style="margin-top:36px"><a class="go" href="/">Play free</a></div>`
    }) },
    ...PLACE_PAGES.map(p => ({ path: `/places/${p.slug}/`, pics: [pic(p.key) + '.webp'], make: () => placePage(p) })),
    { path: '/bikes/', pics: BIKE_LIST.map(b => PIC + b.pic + '.webp'), make: () => page({
      path: '/bikes/', title: 'Five bikes to ride online: electric, road, BMX and track', desc: 'Compare the five bikes in Bike Abuja, a free 3D bicycle game: top speed, weight, what each does best, and where in the city to try it.', image: pic('logo'), alt: logoAlt, crumbs: [['Bikes']],
      data: graph(SITE, web('/bikes/', 'The five bikes', 'The bikes you can ride in Bike Abuja.'), trail(['Bikes', '/bikes/'])),
      body: `<h1>Five bikes, five ways to ride</h1><p class="lead">Each bike has its own speed, weight, grip and sound. Change at any time, and paint it in any colour you like.</p><div class="bikes">${BIKE_LIST.map((b, i) => `<section><img src="${PIC}${b.pic}.webp" alt="${esc(`The ${b.name}, ${b.kind.toLowerCase()} in Bike Abuja`)}" width="900" height="600"${i ? ' loading="lazy"' : ''}><div><h2>${b.name}</h2><p><b>${b.kind}.</b> ${esc(b.say)}</p><p>Top speed ${b.top} km/h. Weight ${b.kg} kg.</p><ul>${b.has.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p>Try it on <a href="/places/${b.at}/">${esc(b.best)}</a>.</p></div></section>`).join('')}</div>`
    }) },
    { path: '/how-to-play/', pics: [], make: () => page({
      path: '/how-to-play/', title: 'How to play Bike Abuja: free bike game for PC and phone', desc: 'Learn the controls for this free online bike game on PC and phone, how to make it run smoothly on a slow device, and how to find the hidden places.', image: pic('logo'), alt: logoAlt, crumbs: [['How to play']],
      data: graph(SITE, web('/how-to-play/', 'How to play', 'Controls and tips for Bike Abuja.'), trail(['How to play', '/how-to-play/'])),
      body: `<h1>How to play</h1><p class="lead">Choose a place, press “Ride from here”, and pedal. There is no score and no clock, so go where you like.</p><div class="txt">
<h2>On a phone or tablet</h2><ul><li>Hold the green button to pedal. Let go to coast.</li><li>Use the left and right arrows to steer.</li><li>Hold the double arrow to sprint.</li><li>Hold the down arrow to brake. Keep holding to go backwards.</li><li>Tap Hop to jump a kerb.</li><li>Drag the view to look around.</li><li>Tap the pause button for settings, photos, bikes and everything else.</li></ul>
<h2>On a computer</h2><div class="tb"><table><thead><tr><th scope="col">Key</th><th scope="col">What it does</th></tr></thead><tbody>${KEYS.map(([k, t]) => `<tr><th scope="row">${k.map(esc).join(' and ')}</th><td>${esc(t)}</td></tr>`).join('')}</tbody></table></div><p>The arrow keys work as well as W, A, S and D.</p>
<h2>If it feels slow</h2><p>Pause the game, open Settings and set Graphics to Light. Cars, people and buildings get simpler, while the picture stays sharp. On a slow device the game asks you about this before it starts.</p>
<h2>What to look out for</h2><ul><li>Cars stop at red lights, and people cross when they do.</li><li>If you hear a siren, move over. Convoys do not slow down, and every siren is different.</li><li>Police stop cars at road checks, mostly in Wuse, Mabushi and Utako. Bicycles may pass, so slow down and ride by with care.</li><li>Pick Friday or Sunday under Settings to meet the crowds at prayer and at church.</li><li>At night, follow the music to fish and suya.</li><li>Twelve hidden places wait beside the streets. Gold dust and a faint chime mean you are near one.</li></ul></div>
<div class="act"><a class="go" href="/">Play free</a><small>Or <a href="/places/">choose a place to start</a>.</small></div>`
    }) },
    // About, Credits, Privacy, Terms and Copyright: the words are in src/legal.js
    ...['about', 'credits', 'privacy', 'terms', 'copyright'].map(k => ({ path: legal(k).path, pics: [], make: () => {
      const x = legal(k, facts()), type = k === 'about' ? { '@type': 'AboutPage' } : {}
      return page({ path: x.path, title: x.seo, desc: x.desc, image: pic('logo'), alt: logoAlt, crumbs: [[x.title]], data: graph(SITE, web(x.path, x.name, x.desc, type), trail([x.title, x.path])),
        body: `<h1>${esc(x.name)}</h1><p class="lead">${esc(x.intro)}</p><div class="doc">${x.sections.map(([h, t]) => `<section><h2>${esc(h)}</h2><div>${t}</div></section>`).join('')}</div>` })
    } }))
  ]

  const xml = s => esc(s).replace(/'/g, '&apos;')
  return {
    read, home, pages: PAGES, paths: ['/', ...PAGES.map(p => p.path)],
    // the plain files, made afresh when the settings change
    files() {
      const urls = [{ path: '/', pics: [pic('logo') + '.webp', pic('game') + '.webp'] }, ...PAGES]
      return [
        ...(get('own') ? [['/share-' + get('own') + '.jpg', 'image/jpeg', Buffer.from(get('picture'), 'base64')]] : []),
        ...PAGES.map(p => [p.path, 'text/html; charset=utf-8', p.make()]),
        ['/robots.txt', 'text/plain; charset=utf-8', `# Everything on ${NAME} may be read. The counts and the admin requests are not pages.\nUser-agent: *\nDisallow: /api/\n\nSitemap: ${abs('/sitemap.xml')}\n`],
        ['/sitemap.xml', 'application/xml; charset=utf-8', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map(u => `<url><loc>${xml(abs(u.path))}</loc><lastmod>${UPDATED}</lastmod>${u.pics.map(i => `<image:image><image:loc>${xml(abs(i))}</image:loc></image:image>`).join('')}</url>`).join('\n')}\n</urlset>\n`],
        ['/site.webmanifest', 'application/manifest+json', JSON.stringify({ name: NAME, short_name: NAME, description: read().desc, id: '/', start_url: '/', scope: '/', display: 'fullscreen', background_color: '#0c1d15', theme_color: COLOR, lang: 'en', categories: ['games'], icons: [{ src: '/icon-192.png?v=2', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: '/icon-mask-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] })]
      ]
    },
    missing: () => page({ path: '/404', title: 'Page not found | Bike Abuja', desc: 'This page does not exist.', image: pic('logo'), alt: logoAlt, data: graph(SITE), body: `<h1>There is no road here</h1><p class="lead">This page does not exist, or its address has changed.</p><div class="act"><a class="go" href="/">Play the game</a><small>Or <a href="/places/">see all the places</a>.</small></div>` })
      .replace(/<link rel="canonical"[^>]*>\n/, '').replace(/(<meta name="robots" content=")[^"]*/, '$1noindex')
  }
}

// what an owner types in the hub, checked. A whole tag pasted from Google works as well as the code alone.
// only things that belong in <head>, each one closed. Anything else would spill onto the page or break it
export function headOnly(t) {
  const left = t.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '').replace(/<(meta|link)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi, '')
  return !left.trim()
}
export function readChange(b, stop, own) {
  const out = {}, text = (k, lo, hi, name) => { if (b[k] === undefined) return; const t = String(b[k]).replace(/\s+/g, ' ').trim(); if (t && (t.length < lo || t.length > hi)) stop(`${name} should be ${lo} to ${hi} characters. This one is ${t.length}.`); out[k] = t }
  text('title', 15, 70, 'The title'); text('desc', 50, 200, 'The description')
  if (out.title === TITLE) out.title = ''; if (out.desc === DESC) out.desc = '' // our own words follow later updates
  if (b.share !== undefined) { if (!Object.hasOwn(SHARE, b.share) && !(own && b.share === 'own')) stop('Choose one of the listed pictures.'); out.share = b.share }
  if (typeof b.open === 'boolean') out.open = b.open ? '1' : '0'
  if (b.google !== undefined) { const t = String(b.google).trim(), c = /content=["']([^"']+)["']/.exec(t)?.[1] ?? t.replace(/^google-site-verification[=:]\s*/, ''); if (c && !/^[\w-]{20,100}$/.test(c)) stop('That does not look like a Google code. Copy the whole “HTML tag” line from Search Console and paste it here.'); out.google = c }
  if (b.header !== undefined) { const t = String(b.header).replace(/\r\n?/g, '\n').replace(/\0/g, '').trim(); if (t.length > 10000) stop('That is too long. The header code can be up to 10,000 characters.'); if (!headOnly(t)) stop('Only header code can go here: script, meta, link, style and noscript tags. Copy the whole code, from the first < to the last >.'); out.header = t }
  if (b.tag !== undefined) { const t = String(b.tag).trim(), c = (/[?&]id=((?:GTM|GT|G|AW)-[A-Z0-9]{4,20})(?![\w-])/.exec(t) || /(?<![\w-])((?:GTM|GT|G|AW)-[A-Z0-9]{4,20})(?![\w-])/.exec(t))?.[1] || ''; if (t && !c) stop('No Google tag was found in that. Copy the whole tag from Google, or just its ID, which looks like GTM-ABC1234 or G-ABC1234567.'); out.tag = c }
  return out
}

// an owner's own share picture. The hub cuts it to size first; anything that is not a real JPEG of that size is refused
export const PICTURE_MAX = 1e6
export const readPicture = (b, stop) => jpeg(b.picture, 1200, 630, PICTURE_MAX * .75, stop)
// a real JPEG of exactly this size, or nothing
export function jpeg(text, W, H, max, stop) {
  const t = String(text || '').replace(/^data:image\/jpeg;base64,/, ''), f = /^[A-Za-z0-9+/]+={0,2}$/.test(t) ? Buffer.from(t, 'base64') : Buffer.alloc(0), no = () => stop('That picture could not be used. Try another one.')
  if (f.length < 200 || f.length > max || f[0] !== 0xff || f[1] !== 0xd8 || f.at(-2) !== 0xff || f.at(-1) !== 0xd9) no()
  for (let o = 2; o + 9 < f.length;) { if (f[o] !== 0xff) no(); const m = f[o + 1]; if (m >= 0xc0 && m <= 0xc2) { if (f.readUInt16BE(o + 5) !== H || f.readUInt16BE(o + 7) !== W) no(); return { text: f.toString('base64'), id: createHash('sha256').update(f).digest('hex').slice(0, 10) } } if (m === 0xda) no(); o += 2 + f.readUInt16BE(o + 2) }
  no()
}

// look at the real site from outside, the way Google would
export async function checkLive(site) {
  const get = async (u, o) => { try { const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'BikeAbujaCheck/1.0', Accept: 'text/html,*/*' }, ...o }); return { code: r.status, to: r.headers.get('location'), robots: r.headers.get('x-robots-tag') || '', text: await r.text() } } catch { return { code: 0, robots: '', text: '' } } }
  const www = new URL(site); www.hostname = 'www.' + www.hostname
  const [home, robots, map, dup, place, hub, gone] = await Promise.all([get(site + '/'), get(site + '/robots.txt'), get(site + '/sitemap.xml'), get(www.href), get(`${site}/places/${PLACE_PAGES[0].slug}/`), get(site + '/hub/'), get(site + '/no-such-page')])
  return [
    ['The game opens and may be listed', home.code === 200 && !/noindex/.test(home.robots) && !/<meta name="robots" content="noindex/.test(home.text), home.code === 200 ? 'The page or the server tells Google not to list it.' : 'The home page did not open.'],
    ['Google can read the site (robots.txt)', robots.code === 200 && robots.text.includes(site + '/sitemap.xml') && !blocksAll(robots.text), robots.text.includes('/sitemap.xml') ? 'robots.txt tells Google to stay away.' : 'The robots.txt that visitors get is not ours. A Cloudflare setting may be replacing it.'],
    ['The list of pages is there (sitemap.xml)', map.code === 200 && map.text.includes('<urlset'), 'sitemap.xml did not open.'],
    ['The place pages open', place.code === 200 && place.text.includes('rel="canonical"'), 'A place page did not open.'],
    ['www leads to the main address', [301, 308].includes(dup.code) && (dup.to || '').startsWith(site + '/'), 'The www address does not lead to the main one.'],
    ['The hub stays out of Google', /noindex/.test(hub.robots), 'The hub does not tell Google to leave it out.'],
    ['Missing pages say so', gone.code === 404, 'A page that does not exist should answer “not found”.']
  ].map(([name, ok, why]) => ({ name, ok, why: ok ? '' : why }))
}
// does robots.txt shut out Googlebot, or everybody?
export function blocksAll(txt) {
  let who = [], rules = false, all = {}
  for (const l of txt.split('\n')) { const m = /^\s*(user-agent|disallow|allow)\s*:\s*([^#]*)/i.exec(l); if (!m) continue; const k = m[1].toLowerCase(), v = m[2].trim().toLowerCase(); if (k === 'user-agent') { if (rules) { who = []; rules = false } who.push(v); for (const w of who) all[w] ||= new Set } else { rules = true; for (const w of who) all[w].add(k + ' ' + v) } }
  const g = all.googlebot || all['*']; return !!g && g.has('disallow /') && !g.has('allow /')
}
