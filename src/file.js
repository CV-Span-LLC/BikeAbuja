import{Texture}from'three';
import{listed,marked}from'./marks.js';export{listed,marked};
// ask the server whether a saved copy is still the right one: old map files with new code would not fit together
export const FRESH={cache:'no-cache'};
// read a file; built copies of the .bin files are gzipped (tools/pack.mjs)
// the loading scene runs in a worker, where './' would mean the wrong folder: `at` turns a path into a full address there
let base='';export const setBase=b=>base=b,at=u=>base?new URL(marked(u),base).href:marked(u);
export const later={on:false};const how=u=>({...(/[?&]v=/.test(u)?{}:FRESH),...(later.on?{priority:'low'}:{})});
// files needed later on are sent for at once, behind the ones needed now, so the building never has to stop and wait for them
const soon=new Map;export const ahead=(...us)=>{for(const u of us)if(!soon.has(u)){const p=fetch(at(u),{...how(at(u)),priority:'low'}).then(r=>r.ok?r.arrayBuffer():Promise.reject(new Error(u+' '+r.status)));p.catch(()=>{});soon.set(u,p)}},aheadDone=()=>soon.clear();
const raw=async u=>{const p=soon.get(u);if(p)try{return(await p).slice(0)}catch{soon.delete(u)}const r=await fetch(at(u),how(at(u)));if(!r.ok)throw new Error(u+' '+r.status);return r.arrayBuffer()};
export const json=async u=>JSON.parse(new TextDecoder().decode(await raw(u)));
export async function bytes(url){const b=await raw(url),u=new Uint8Array(b,0,2);return u[0]==0x1f&&u[1]==0x8b?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b}
// a drawing sheet: a page has <canvas>, a worker does not
export const sheet=(w,h)=>{if(typeof document=='undefined')return new OffscreenCanvas(w,h);const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// a picture for the graphics chip, exactly as it is in the file (see-through parts keep their colour)
export async function picture(url){const r=await fetch(at(url));if(!r.ok)throw new Error(url+' '+r.status);const t=new Texture(await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'}));t.needsUpdate=true;t.flipY=false;return t}
// chance that comes out the same every time
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
