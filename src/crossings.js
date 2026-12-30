// Zebra crossings: at the traffic lights, and part-way along the longer streets, lined up across both carriageways.
import * as T from 'three';
import{W,height,roadsAt,clamp,rng}from'./world.js';
import{approaches}from'./signals.js';
export const at=(r,s)=>{let k=0;const p=r.p;while(k<p.length-2&&p[k+1].s<s)k++;const a=p[k],b=p[k+1],l=b.s-a.s||1,t=clamp((s-a.s)/l,0,1);return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,o:a.o+(b.o-a.o)*t,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l}};
export function makeCrossings(scene){const R=rng(91),list=[],add=(r,s,sig)=>{(r.xs||(r.xs=[])).push({s,sig})};
 for(const a of approaches)if(a.o<.5){const s=a.s+a.d*2.6;if(s>1&&s<a.r.len-1)add(a.r,s,a)}
 const clear=(r,s)=>{if(r.dirt||s<14||s>r.len-14)return false;for(const p of r.p)if(p.j&&Math.abs(p.s-s)<13)return false;const p=at(r,s);return p.o<.15&&!roadsAt(p.x,p.z,3).some(h=>h.r!==r&&h.r.c>=1)&&!(r.sig||[]).some(a=>Math.abs(a.s-s)<45)&&!(r.xs||[]).some(x=>Math.abs(x.s-s)<60)};
 for(const r of W.roads){if(r.c<2||r.c>4||r.lift||r.ring||r.len<80)continue;for(let s=26+R()*50;s<r.len-20;s+=130+R()*90){let q=s;for(let i=0;i<8&&!clear(r,q);i++)q+=5;if(!clear(r,q))continue;const p=at(r,q),L=[[r,q]];
   // the twin carriageway gets one in line with it
   for(const k of[1,-1])for(let d=r.w/2+2;d<r.w/2+22;d+=1.5){const h=roadsAt(p.x-p.dz*k*d,p.z+p.dx*k*d,0).find(h=>h.r!==r&&h.r.c>=2&&h.off<.2&&Math.abs(h.dx*p.dx+h.dz*p.dz)>.93);if(h){if(clear(h.r,h.s))L.push([h.r,h.s]);break}}
   for(const[a,b]of L){add(a,b,null);list.push([a,b])}s=q}}
 const bars=[];for(const[r,s]of list){const p=at(r,s);for(let u=-r.w/2+.5;u<r.w/2-.2;u+=1.05)bars.push([p.x-p.dz*u,p.z+p.dx*u,Math.atan2(p.dx,p.dz),r.c])}
 const m=new T.MeshStandardMaterial({color:0xd6d6ce,roughness:.85,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-30,transparent:true,opacity:.74,depthWrite:false}),q=new T.InstancedMesh(new T.PlaneGeometry(.5,2.7).rotateX(-Math.PI/2),m,bars.length),o=new T.Object3D,Y=new T.Vector3(0,1,0);q.frustumCulled=false;q.receiveShadow=true;q.renderOrder=2;
 bars.forEach((b,i)=>{const e=1,gx=(height(b[0]+e,b[1])-height(b[0]-e,b[1]))/2,gz=(height(b[0],b[1]+e)-height(b[0],b[1]-e))/2;o.position.set(b[0],height(b[0],b[1])+.13+b[3]*.012,b[1]);o.quaternion.setFromUnitVectors(Y,new T.Vector3(-gx,1,-gz).normalize()).multiply(new T.Quaternion().setFromAxisAngle(Y,b[2]));o.updateMatrix();q.setMatrixAt(i,o.matrix)});scene.add(q);return list.length}
