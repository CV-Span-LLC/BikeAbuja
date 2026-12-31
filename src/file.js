import{Texture}from'three';
// ask the server whether a saved copy is still the right one: old map files with new code would not fit together
export const FRESH={cache:'no-cache'};
// read a file; built copies of the .bin files are gzipped (tools/pack.mjs)
// the loading scene runs in a worker, where './' would mean the wrong folder: `at` turns a path into a full address there
let base='';export const setBase=b=>base=b,at=u=>base?new URL(u,base).href:u;
export async function bytes(url){const r=await fetch(at(url),FRESH);if(!r.ok)throw new Error(url+' '+r.status);const b=await r.arrayBuffer(),u=new Uint8Array(b,0,2);return u[0]==0x1f&&u[1]==0x8b?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b}
// a drawing sheet: a page has <canvas>, a worker does not
export const sheet=(w,h)=>{if(typeof document=='undefined')return new OffscreenCanvas(w,h);const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// a picture for the graphics chip, exactly as it is in the file (see-through parts keep their colour)
export async function picture(url){const r=await fetch(at(url));if(!r.ok)throw new Error(url+' '+r.status);const t=new Texture(await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'}));t.needsUpdate=true;t.flipY=false;return t}
// chance that comes out the same every time
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
