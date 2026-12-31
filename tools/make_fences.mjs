// Works out where fences, gates and security posts can stand (src/secure.js) and writes public/data/fences.json. Run: node tools/make_fences.mjs
import{readFile,writeFile}from'node:fs/promises';import{performance}from'node:perf_hooks';
const root=new URL('../public/',import.meta.url);globalThis.fetch=async u=>{const b=await readFile(new URL(String(u).split('?')[0],root));return new Response(b)};
const{load,W}=await import('../src/world.js'),{loadPlaces,planPlaces}=await import('../src/places.js'),{planOffices}=await import('../src/offices.js'),{planVenues}=await import('../src/venues.js'),{planSecure,packSecure}=await import('../src/secure.js');
await load(()=>{});await loadPlaces();planOffices();await planPlaces(false,planVenues);const m=W.blds.find(b=>b.name=='Jabi Lake Mall');
// the mall draws its own fence when the game starts (src/jabi.js); nobody else may build on its plot
const{PLOT,SHORE}=await import('../src/jabi.js');const p=PLOT.concat(SHORE.slice(1,-1));
console.log(planSecure(undefined,{p,x:m.x,z:m.z,r:190,b:m}));const o=JSON.stringify(packSecure());await writeFile(new URL('data/fences.json',root),o);console.log('fences.json',o.length);
