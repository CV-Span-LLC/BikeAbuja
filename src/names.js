// What to call a road the map has no name for. r.title is only used on screen; r.name stays as mapped.
// 1. it runs straight on from a named street: same street. 2. it is the other half of a named dual carriageway: same street.
// 3. otherwise "Near" the closest named street.
import{W,roadsAt}from'./world.js';
const turn=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
export function titleRoads(){const ends=new Map,k=p=>Math.round(p.x)+','+Math.round(p.z),out=(r,e)=>{const p=r.p,a=e?p.at(-1):p[0],b=e?p.at(-2):p[1];return Math.atan2(a.x-b.x,a.z-b.z)};
 const big=W.roads.filter(r=>r.c>=2&&r.p.length>1);for(const r of W.roads)r.title=(r.name||'').replace(/\s*\(.*?\)/,'');
 for(const r of big)for(const e of[0,1]){const q=k(e?r.p.at(-1):r.p[0]);let a=ends.get(q);a||ends.set(q,a=[]);a.push([r,e])}
 const on=()=>{let more=true;for(let n=0;n<12&&more;n++){more=false;const set=[];for(const r of big)if(!r.title)for(const e of[0,1]){let best=null;for(const[o,f]of ends.get(k(e?r.p.at(-1):r.p[0])))if(o!==r&&o.title&&Math.abs(o.c-r.c)<=1){const t=turn(out(r,e),out(o,f)+Math.PI);if(t<.35&&(!best||t<best.t))best={t,n:o.title}}if(best){set.push([r,best.n]);break}}for(const[r,n]of set)if(!r.title){r.title=n;more=true}}};on();
 // the other carriageway: sample points along the road and look to the left for one running the opposite way
 for(const r of big)if(!r.title&&r.one&&r.len>25){const hit=new Map;let tries=0;for(let s=.15;s<.9;s+=.17){let i=0;while(i<r.p.length-2&&r.p[i+1].s<s*r.len)i++;const a=r.p[i],b=r.p[i+1],l=Math.hypot(b.x-a.x,b.z-a.z)||1,dx=(b.x-a.x)/l,dz=(b.z-a.z)/l,x=(a.x+b.x)/2,z=(a.z+b.z)/2;tries++;let f=null;for(let d=6;d<=46&&!f;d+=5)f=roadsAt(x+dz*d,z-dx*d,2).find(h=>h.r!==r&&h.r.title&&h.r.one&&Math.abs(h.r.c-r.c)<=1&&h.dx*dx+h.dz*dz<-.93);if(f)hit.set(f.r.title,(hit.get(f.r.title)||0)+1)}
  for(const[n,c]of hit)if(c>=tries*.6)r.title=n}on()}
export function near(r){if(r.near!==undefined)return r.near;const m=r.p[r.p.length>>1];let b=null,bd=700;for(const o of W.roads)if(o.title&&o.c>=2)for(let i=0;i<o.p.length;i+=2){const d=Math.hypot(o.p[i].x-m.x,o.p[i].z-m.z)-(o.name?25:0);if(d<bd){bd=d;b=o.title}}return r.near=b?'Near '+b:''}
