// Keeps the game's files on the player's device, so the next visit opens without fetching them again.
// Only files the server calls immutable are kept: their address changes whenever their contents do. The page itself, the hub, the usage counts and
// every other request go straight to the network, so an update is always seen at once.
const BOX='bike-abuja-1';
const mine=r=>{if(r.method!='GET'||r.headers.has('range'))return;const u=new URL(r.url);if(u.origin==location.origin&&!u.pathname.startsWith('/hub')&&!u.pathname.startsWith('/api')&&(u.searchParams.has('v')||u.pathname.startsWith('/assets/')))return u};
const good=a=>a.status==200&&a.type=='basic'&&/immutable/.test(a.headers.get('Cache-Control')||'');
// a new copy takes the place of the old one; a full device is no reason to fail
const store=async(u,a)=>{try{const c=await caches.open(BOX);if(u.searchParams.has('v'))for(const k of await c.keys(u.origin+u.pathname,{ignoreSearch:true}))if(k.url!=u.href)await c.delete(k);await c.put(u.href,a)}catch{}};
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('bike-abuja-')&&k!=BOX)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=mine(e.request);if(!u)return;e.respondWith((async()=>{
 let a;try{a=await(await caches.open(BOX)).match(u.href)}catch{}if(a)return a;
 a=await fetch(e.request);if(good(a))e.waitUntil(store(u,a.clone()));return a})())});
// once the city stands, the page says which files it used: those fetched before this keeper was there are added, code from older versions goes
self.addEventListener('message',e=>{if(!Array.isArray(e.data?.used))return;e.waitUntil((async()=>{const c=await caches.open(BOX),used=new Set(e.data.used);
 for(const s of used){const r=new Request(s),u=mine(r);if(!u||await c.match(u.href))continue;try{const a=await fetch(r);if(good(a))await store(u,a)}catch{}}
 for(const k of await c.keys())if(new URL(k.url).pathname.startsWith('/assets/')&&!used.has(k.url))await c.delete(k)})().catch(()=>{}))});
