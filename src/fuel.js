// Buying fuel. Every station gets drive-through lanes: short one-way "roads" that leave the street, pass the pumps and come back to it.
// Traffic (life.js) turns into one when a pump is free, stops, fills up, waits for a gap in the street and drives on.
import*as T from'three';
import{height,clamp,lerp,roadsAt,collide}from'./world.js';
import{stations,verge}from'./places.js';
import{eachPost}from'./posts.js';
import{spots}from'./parked.js';
export const lots=[];// {s, road, dir, bays:[{r,stops,gate,inS,outS,lane}]}
const SD=10,ISLE=[-.95,3.95],PUMP=1.9,HALF=2.45,WIDE=.98;
const on=(r,s,dir,lane)=>{let k=0;const P=r.p;while(k<P.length-2&&P[k+1].s<s)k++;const a=P[k],b=P[k+1],l=b.s-a.s||1,t=clamp((s-a.s)/l,0,1),dx=(b.x-a.x)/l*dir,dz=(b.z-a.z)/l*dir;return{x:lerp(a.x,b.x,t)-dz*lane,z:lerp(a.z,b.z,t)+dx*lane,dx,dz}};
const lanesOf=r=>{const n=Math.max(1,Math.floor(r.w/3.4+.2));return r.one?[...Array(n)].map((_,i)=>-r.w/2+(i+.5)*r.w/n):[r.w*.25]};
const curve=(a,b,out)=>{const L=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(4,Math.ceil(L/.7)),m=L*1.05;for(let i=1;i<=n;i++){const t=i/n,q=t*t,c=q*t,h0=2*c-3*q+1,h1=c-2*q+t,h2=3*q-2*c,h3=c-q;out.push([h0*a.x+h1*a.dx*m+h2*b.x+h3*b.dx*m,h0*a.z+h1*a.dz*m+h2*b.z+h3*b.dz*m])}};
// drive a car along the lane the way traffic steers, and see whether its body touches anything
function clear(r,why){const P=r.p;let x=P[0].x,z=P[0].z,h=Math.atan2(P[1].x-x,P[1].z-z),k=0;for(let n=0;n<900;n++){while(k<P.length-1&&Math.hypot(P[k].x-x,P[k].z-z)<5)k++;if(k>=P.length-1)return true;
  const dx=P[k].x-x,dz=P[k].z-z;let a=Math.atan2(dx,dz)-h;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)>1.3)return false;h+=clamp(2*Math.sin(a)/Math.max(Math.hypot(dx,dz),2.2),-1/5.6,1/5.6)*.25;x+=Math.sin(h)*.25;z+=Math.cos(h)*.25;if(n&1)continue;
  const s=Math.sin(h),c=Math.cos(h);for(const u of[-1,-.5,0,.5,1])for(const w of[-1,1]){const X=x+s*HALF*u+c*WIDE*w,Z=z+c*HALF*u-s*WIDE*w;if(collide(X,Z,.12).hit){if(why)why.wall=(why.wall||0)+1;return false}}
  let hit=false;eachPost(x,z,4,height(x,z),p=>{const ax=p.x-x,az=p.z-z,f=Math.max(0,Math.abs(ax*s+az*c)-HALF),l=Math.max(0,Math.abs(ax*c-az*s)-WIDE);if(Math.hypot(f,l)<p.r+.1)hit=p.kind});if(hit){if(why)why[hit]=(why[hit]||0)+1;return false}
  for(const p of spots){if(Math.abs(p.sx-x)>5||Math.abs(p.sz-z)>5)continue;for(const u of[-1,-.5,0,.5,1])for(const w of[-1,0,1]){const ax=x+s*HALF*u+c*WIDE*w-p.sx,az=z+c*HALF*u-s*WIDE*w-p.sz,S=Math.sin(p.h),C=Math.cos(p.h);if(Math.abs(ax*S+az*C)<p.L+.15&&Math.abs(ax*C-az*S)<p.W+.15){if(why)why.parked=(why.parked||0)+1;return false}}}}
 return false}
export function planFuel(){lots.length=0;let id=-1;for(const s of stations){const road=s.r,dir=road.one?1:s.sd,w=(u,v)=>({x:s.x+s.cx*u+s.nx*v,z:s.z+s.cz*u+s.nz*v}),m=on(road,s.s,dir,0),tu=m.dx*s.cx+m.dz*s.cz>0?1:-1,ls=lanesOf(road),lane=ls.reduce((b,l)=>{const d=l=>{const q=on(road,s.s,dir,l);return Math.hypot(q.x-s.x,q.z-s.z)};return d(l)<d(b)?l:b},ls[0]),lot={s,road,dir,bays:[],why:{}};
  const head=(a,k)=>({dx:s.cx*tu*Math.cos(a)+s.nx*Math.sin(a)*k,dz:s.cz*tu*Math.cos(a)+s.nz*Math.sin(a)*k});
  for(const v of[5.9,1.5,-3]){let best=null;
   // ways in and ways out are tried apart, the widest and gentlest first
   const half=side=>{for(const g of[8.6,9.6,7.6,10.6,6.6,11.4])for(const a of[.75,.95,.55,1.15])for(const run of[9,12,7,15])for(const far of v<0?[7,6.4]:[6.8,6.1,5.5]){const e=on(road,s.s+dir*side*(g+run),dir,lane);const S_=s.s+dir*side*(g+run);if(S_<2||S_>road.len-2)continue;const G={...w(side*tu*g,SD-.2),...head(a,side<0?-1:1)},A={...w(side*tu*far,v),...head(0,1)},p=[];if(side<0){p.push([e.x,e.z]);curve(e,G,p);curve(G,A,p);p.push([w(0,v).x,w(0,v).z])}else{p.push([w(0,v).x,w(0,v).z],[A.x,A.z]);curve(A,G,p);curve(G,e,p);for(const q of[3,6]){const f=on(road,clamp(S_+dir*q,0,road.len),dir,lane);p.push([f.x,f.z])}}
      const r=make(p);if(clear(r,lot.why))return{p:side>0?p.slice(0,-2):p,S:S_}}return null};
   const i=half(-1),o=i&&half(1);if(!o)continue;const r=make([...i.p,...o.p.slice(1)]);Object.assign(r,{id:id--,w:3,c:1,one:true,ring:false,dirt:false,bad:0,name:'',pump:true});
   const where=(u,vv)=>{const q=w(u,vv);let b=0,bd=1e9;for(const p of r.p){const d=Math.hypot(p.x-q.x,p.z-q.z);if(d<bd){bd=d;b=p.s}}return b};
   // the front must stay off the street until there is a gap: where the lane meets the edge of the road
   const edge=r.p.find(p=>p.s>where(tu*5,v)&&roadsAt(p.x,p.z,.1).some(h=>h.r===road));const mid=where(0,v);
   lot.bays.push({lot,r,v,stops:[mid+3.2,mid-2.4],gate:(edge?edge.s:r.len-4)-2.9,inS:i.S,outS:o.S,lane})}
  if(lot.bays.length){lots.push(lot);(road.fuel||=[]).push(lot)}else console.warn('no way in to station',s.n,lot.why)}
 return lots}
// people do not stand about where cars turn in
export const inLane=(x,z,m=2)=>lots.some(l=>Math.hypot(l.s.x-x,l.s.z-z)<45&&l.bays.some(b=>b.r.p.some(p=>Math.hypot(p.x-x,p.z-z)<m)));
const make=p=>{const q=[];let s=0;for(const[x,z]of p){const l=q.at(-1);if(l){const d=Math.hypot(x-l.x,z-l.z);if(d<.05)continue;s+=d}q.push({x,z,o:0,s})}return{p:q,len:s}};
// ---------- hoses from the pumps to the cars being filled ----------
let mesh=null;const N=12,M=new T.Matrix4,X=new T.Vector3,Y=new T.Vector3,Z=new T.Vector3,A=new T.Vector3,B=new T.Vector3;
export function makeHoses(scene){const pts=[];for(let i=0;i<=14;i++){const t=i/14;pts.push(new T.Vector3(t,-4*t*(1-t)*.42,0))}const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),18,.022,6);mesh=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0x16181a,roughness:.6}),N);mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=true;scene.add(mesh)}
export function drawHoses(cars,P){if(!mesh)return;let n=0;for(const c of cars){const F=c.fuel;if(c.dead||!F||F.st!=1||F.t<1.5||F.lag>0||n>=N||Math.hypot(c.sx-P.x,c.sz-P.z)>70)continue;const s=F.bay.lot.s,sn=Math.sin(c.h),k=Math.cos(c.h);let b=null;
  for(const v of ISLE)for(const u of[-PUMP,PUMP]){const f=Math.sign(F.bay.v-v)*.3;if(Math.abs(F.bay.v-v)>3)continue;const x=s.x+s.cx*u+s.nx*(v+f),z=s.z+s.cz*u+s.nz*(v+f),sd=Math.sign((x-c.sx)*k-(z-c.sz)*sn)||1,ex=c.sx-sn*c.L*.58+k*c.W*.92*sd,ez=c.sz-k*c.L*.58-sn*c.W*.92*sd,d=Math.hypot(x-ex,z-ez);if(!b||d<b.d)b={d,x,z,ex,ez}}
  if(!b)continue;A.set(b.x,height(b.x,b.z)+1.32,b.z);B.set(b.ex,c.sy+(c.two?.85:.92),b.ez);X.subVectors(B,A);Z.set(-X.z,0,X.x).normalize();Y.set(0,1,0);M.makeBasis(X,Y,Z).setPosition(A);mesh.setMatrixAt(n++,M)}mesh.count=n;if(n)mesh.instanceMatrix.needsUpdate=true}
