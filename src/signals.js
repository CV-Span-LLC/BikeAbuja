// Traffic lights where OpenStreetMap has them, working in two phases per junction.
import * as T from 'three';
import{W,height,roadsAt,headroom,clamp}from'./world.js';
import{PLACES}from'./landmarks.js';
import{U}from'./ground.js';
import{addPost}from'./posts.js';
export const junctions=[],approaches=[];
// Junctions known to have lights that the map does not mark yet
const EXTRA=['banex'];
const at=(r,s)=>{let k=0;const p=r.p;while(k<p.length-2&&p[k+1].s<s)k++;const a=p[k],b=p[k+1],l=b.s-a.s||1,t=clamp((s-a.s)/l,0,1);return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,o:a.o+(b.o-a.o)*t,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l}};
const CYC=40;
// 0 green, 1 amber, 2 red
export function light(a){const j=a.j,u=(U.time.value+j.off)%CYC,g=j.two?16:25,s=a.ph?20:0,v=(u-s+CYC)%CYC;return v<g?0:v<g+3?1:2}
export async function loadSignals(){return(await fetch('./data/signals.json',{cache:'no-cache'})).json()}
export function makeSignals(scene,data){
 const pts=data.signals.map(p=>[...p]);
 for(const k of EXTRA){const c=PLACES[k];if(!c||pts.some(p=>Math.hypot(p[0]-c[0],p[1]-c[1])<230))continue;const deg=new Map;for(const r of W.roads)if(r.c>=2)for(const p of r.p)if(p.j&&p.o<.3&&Math.hypot(p.x-c[0],p.z-c[1])<330){const q=Math.round(p.x)+','+Math.round(p.z),e=deg.get(q)||{p,n:0};e.n+=(p===r.p[0]||p===r.p.at(-1)?1:2)*r.c;deg.set(q,e)}const b=[...deg.values()].sort((a,b)=>b.n-Math.hypot(b.p.x-c[0],b.p.z-c[1])*.02-(a.n-Math.hypot(a.p.x-c[0],a.p.z-c[1])*.02))[0];if(b){pts.push([b.p.x,b.p.z]);}}
 const cl=[];for(const p of pts){const k=cl.find(k=>k.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<62));k?k.push(p):cl.push([p])}
 for(const c of cl){const j={x:c.reduce((a,p)=>a+p[0],0)/c.length,z:c.reduce((a,p)=>a+p[1],0)/c.length,off:junctions.length*13.7%CYC,two:false,a:[]};
  const add=(r,s,d)=>{// walk back until the stop line is clear of the crossing road
   for(let i=0;i<22;i++){if(s<1||s>r.len-1)break;const p=at(r,s);if(!roadsAt(p.x,p.z,1.2).some(h=>h.r!==r&&h.r.c>=2&&Math.abs(h.off-p.o)<1.2&&Math.abs(h.dx*p.dx+h.dz*p.dz)<.8))break;s-=d}
   if(s<1||s>r.len-1)return;const p=at(r,s);const dx=p.dx*d,dz=p.dz*d;for(const o of j.a)if(Math.hypot(o.x-p.x,o.z-p.z)<4&&o.dx*dx+o.dz*dz>.5)return;const old=j.a.findIndex(o=>o.r===r&&o.d===d);if(old>=0)return;j.a.push({r,s,d,o:p.o,x:p.x,z:p.z,dx,dz,j,ph:0})};
  for(const[x,z]of c){const hs=[],seen=new Set;for(const h of roadsAt(x,z,2).filter(h=>h.r.c>=2).sort((a,b)=>a.d-b.d))if(!seen.has(h.r)&&(!hs.length||Math.abs(h.off-hs[0].off)<1.2)){seen.add(h.r);hs.push(h)}if(!hs.length)continue;
   const cross=hs.some(a=>hs.some(b=>Math.abs(a.dx*b.dx+a.dz*b.dz)<.75));
   if(cross)for(const h of hs)for(const d of h.r.one?[1]:[1,-1]){const s=h.s-d*4;if(s>1&&s<h.r.len-1)add(h.r,s,d)}
   else{const h=hs[0],r=h.r;let d=1;if(!r.one){const f=e=>{for(let k=2;k<45;k+=2){const s=h.s+e*k;if(s<0||s>r.len)return k;const p=at(r,s);if(roadsAt(p.x,p.z,0).some(q=>q.r!==r&&q.r.c>=2&&Math.abs(q.off-p.o)<1.2))return k}return 99};d=f(1)<=f(-1)?1:-1}add(r,h.s,d)}}
  if(!j.a.length)continue;const b=j.a[0];for(const a of j.a){a.ph=Math.abs(a.dx*b.dx+a.dz*b.dz)>.7?0:1;if(a.ph)j.two=true;(a.r.sig||(a.r.sig=[])).push(a);approaches.push(a)}junctions.push(j)}
 // ---- models ----
 const metal=new T.MeshStandardMaterial({color:0x6d7274,roughness:.5,metalness:.6}),black=new T.MeshStandardMaterial({color:0x111312,roughness:.6}),n=approaches.length,o=new T.Object3D,I=(g,m,c)=>{const q=new T.InstancedMesh(g,m,c);q.frustumCulled=false;q.castShadow=true;q.receiveShadow=true;scene.add(q);return q};
 const pole=I(new T.CylinderGeometry(.075,.11,5.9,12).translate(0,2.95,0),metal,n),arm=I(new T.CylinderGeometry(.045,.06,1,10).rotateZ(Math.PI/2).translate(.5,0,0),metal,n),hood=[];
 for(let i=0;i<3;i++)hood.push([0,.33-i*.33]);const sh=new T.Shape;sh.moveTo(-.2,-.56);sh.lineTo(.2,-.56);sh.lineTo(.2,.56);sh.lineTo(-.2,.56);const box=I(new T.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:true,bevelSize:.03,bevelThickness:.02,bevelSegments:2}).translate(0,0,-.2),black,n*2),vis=I(new T.CylinderGeometry(.15,.15,.22,18,1,true,Math.PI*.42,Math.PI*1.16).rotateX(Math.PI/2).rotateZ(Math.PI).translate(0,0,.08),new T.MeshStandardMaterial({color:0x0c0d0d,roughness:.7,side:T.DoubleSide}),n*6);
 const lm=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),lamp=I(new T.CircleGeometry(.128,22).translate(0,0,.012),lm,n*6);lamp.castShadow=lamp.receiveShadow=false;
 const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(.25,'rgba(255,255,255,.28)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
 const gm=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.35}),glow=I(new T.PlaneGeometry(1.5,1.5).translate(0,0,.2),gm,n*2);glow.castShadow=glow.receiveShadow=false;glow.renderOrder=11;
 const wm=new T.MeshStandardMaterial({color:0xdcdcd4,roughness:.8,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-30,transparent:true,opacity:.82,depthWrite:false}),bars=[],heads=[];
 approaches.forEach((a,i)=>{const w=a.r.w,rx=-a.dz,rz=a.dx,face=Math.atan2(-a.dx,-a.dz);let side=1,px,pz;const out=a.o>.6?.12:1;for(const s of[1,-1]){px=a.x+rx*s*(w/2+out)+a.dx*.6;pz=a.z+rz*s*(w/2+out)+a.dz*.6;side=s;if(!roadsAt(px,pz,.1).some(h=>h.r.c>=2&&h.r!==a.r&&Math.abs(h.off-a.o)<1.2))break}
  a.pole=[px,pz];const y=a.o>.6?height(a.x,a.z)+a.o:height(px,pz);const L=clamp(w*(a.r.one?.62:.42),2.4,7.5);let room=99;for(let k=0;k<=L+1;k++)room=Math.min(room,headroom(px-rx*side*k,pz-rz*side*k,y,.6,a.r));
  // under a low bridge the whole light is shorter, so that it stays below the deck
  const top=Math.min(5.9,room-1.55);o.scale.set(1,top/5.9,1);o.rotation.set(0,face,0);o.position.set(px,y,pz);o.updateMatrix();pole.setMatrixAt(i,o.matrix);addPost(px,pz,.11,y);
  o.position.set(px,y+top-.15,pz);o.rotation.set(0,Math.atan2(rz*side,-rx*side),0);o.scale.set(L,1,1);o.updateMatrix();arm.setMatrixAt(i,o.matrix);
  [[px-rx*side*L,y+top-.45,pz-rz*side*L],[px-a.dx*.14,y+3.1,pz-a.dz*.14]].forEach((q,k)=>{o.scale.set(1,1,1);o.rotation.set(0,face,0);o.position.set(...q);o.updateMatrix();box.setMatrixAt(i*2+k,o.matrix);heads.push({q,face});for(let l=0;l<3;l++){o.position.set(q[0],q[1]+.34-l*.34,q[2]);o.updateMatrix();vis.setMatrixAt((i*2+k)*3+l,o.matrix);lamp.setMatrixAt((i*2+k)*3+l,o.matrix)}});
  const one=a.r.one,lo=one?-w/2+.2:.15,hi=w/2-.2,flat=(u,v,W2,L2)=>bars.push([a.x+rx*u+a.dx*v,a.z+rz*u+a.dz*v,Math.atan2(a.dx,a.dz),W2,L2,a.o>.6?a.o:0]);flat((lo+hi)/2,0,hi-lo,.38);
  const p2=[a.x+a.dx*3,a.z+a.dz*3];if(!roadsAt(p2[0]+a.dx,p2[1]+a.dz,0).some(h=>h.r!==a.r&&h.r.c>=2&&Math.abs(h.off-a.o)<1.2&&Math.abs(h.dx*a.dx+h.dz*a.dz)<.8))for(let u=-w/2+.5;u<w/2-.2;u+=1.05)flat(u,2.6,.5,2.4)});
 const paint=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),wm,bars.length);paint.frustumCulled=false;paint.receiveShadow=true;paint.renderOrder=2;bars.forEach((b,i)=>{const y=height(b[0],b[1])+.165+b[5],e=1;o.position.set(b[0],y,b[1]);const gx=(height(b[0]+e,b[1])-height(b[0]-e,b[1]))/2,gz=(height(b[0],b[1]+e)-height(b[0],b[1]-e))/2;o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-gx,1,-gz).normalize()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),b[2]));o.scale.set(b[3],1,b[4]);o.updateMatrix();paint.setMatrixAt(i,o.matrix)});scene.add(paint);
 const ON=[0xff2412,0xffa200,0x1fe07a].map(c=>new T.Color(c)),OFF=[0x2a0805,0x2a1a04,0x052414].map(c=>new T.Color(c)),st=new Int8Array(n).fill(-1);
 return night=>{gm.opacity=.22+night*.6;let ch=false;approaches.forEach((a,i)=>{const s=light(a);if(s==st[i])return;st[i]=s;ch=true;const on=2-s;for(let k=0;k<2;k++){for(let l=0;l<3;l++)lamp.setColorAt((i*2+k)*3+l,l==on?ON[l]:OFF[l]);const h=heads[i*2+k];o.scale.set(1,1,1);o.rotation.set(0,h.face,0);o.position.set(h.q[0],h.q[1]+.34-on*.34,h.q[2]);o.updateMatrix();glow.setMatrixAt(i*2+k,o.matrix);glow.setColorAt(i*2+k,ON[on])}});if(ch){lamp.instanceColor.needsUpdate=glow.instanceColor.needsUpdate=glow.instanceMatrix.needsUpdate=true}}}
