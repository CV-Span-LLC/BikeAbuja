import * as T from 'three';
import{W,height,XZ,inside}from'./world.js';
import{Mesher,extrude,facade,obb,flat}from'./buildings.js';
import{patch}from'./ground.js';
import{makeGate}from'./gate.js';
const cyl=(a,b,h,n=24,o=false)=>new T.CylinderGeometry(a,b,h,n,1,o).translate(0,h/2,0),box=(w,h,d)=>new T.BoxGeometry(w,h,d).translate(0,h/2,0);
const dome=(r,sq=1,n=48)=>new T.SphereGeometry(r,n,n>>1,0,6.2832,0,Math.PI*.5).scale(1,sq,1);
// slightly pointed dome used on the mosque
const onion=(r,h,n=48)=>{const p=[];for(let i=0;i<=20;i++){const t=i/20;p.push(new T.Vector2(r*Math.cos(t*Math.PI/2)**.82*(1+.05*Math.sin(t*Math.PI)),h*Math.sin(t*Math.PI/2)**(1.05)))}p[20].x=.01;return new T.LatheGeometry(p,n)};
export const PLACES={};
export function makeLandmarks(scene){
 const M={gold:new T.MeshStandardMaterial({color:0xd9a441,metalness:.92,roughness:.27}),white:patch(new T.MeshStandardMaterial({color:0xe9e5db,roughness:.72}),{ph:.4,col:'vec3 wn=wN(),wt=wallT(wn);bool fl=abs(wn.y)>.6;vec2 wu=fl?vW.xz/3.4:vec2(dot(vW,wt),-vW.y)/3.4;float k1=pk(wu);vec3 pa=phA(7.,wu,k1),pn=phN(7.,wu,k1);diffuseColor.rgb*=mix(vec3(dot(pa,vec3(.333))),pa,.4);gN=fl?vec3(pn.x,0.,-pn.y):wt*pn.x+vec3(0.,pn.y,0.);gR=.68;diffuseColor.rgb*=.82+.25*texture2D(uNoise,vec2(vW.x+vW.z,vW.y*.5)*.05).r;'}),cream:patch(new T.MeshStandardMaterial({color:0xd9ccb2,roughness:.8,side:T.DoubleSide}),{ph:.6,col:'vec3 wn=wN(),wt=wallT(wn);bool fl=abs(wn.y)>.6;vec2 wu=fl?vW.xz/3.4:vec2(dot(vW,wt),-vW.y)/3.4;float k1=pk(wu);vec3 pa=phA(7.,wu,k1),pn=phN(7.,wu,k1);diffuseColor.rgb*=mix(vec3(dot(pa,vec3(.333))),pa,.4);gN=fl?vec3(pn.x,0.,-pn.y):wt*pn.x+vec3(0.,pn.y,0.);gR=.8;'}),
  green:patch(new T.MeshStandardMaterial({color:0x1f7a4d,roughness:.38,metalness:.35}),{col:'float rb=abs(fract(atan(vN.z,vN.x)*7.64)-.5);diffuseColor.rgb*=.8+.35*smoothstep(.0,.12,rb);',vh:'varying vec3 vN;',v:'vN=normal;',fh:'varying vec3 vN;'}),conc:patch(new T.MeshStandardMaterial({color:0xaaa49a,roughness:.9}),{ph:.7,col:'vec3 wn=wN(),wt=wallT(wn);bool fl=abs(wn.y)>.6;vec2 wu=fl?vW.xz/3.4:vec2(dot(vW,wt),-vW.y)/3.4;float k1=pk(wu);vec3 pa=phA(8.,wu,k1),pn=phN(8.,wu,k1);diffuseColor.rgb*=mix(vec3(dot(pa,vec3(.333))),pa,.4);gN=fl?vec3(pn.x,0.,-pn.y):wt*pn.x+vec3(0.,pn.y,0.);gR=.88;'}),dark:new T.MeshStandardMaterial({color:0x1b242c,roughness:.12,metalness:.6}),teal:new T.MeshStandardMaterial({color:0x2f5f73,roughness:.2,metalness:.6}),roof:new T.MeshStandardMaterial({color:0x9aa1a3,roughness:.45,metalness:.5,side:T.DoubleSide}),seat:new T.MeshStandardMaterial({color:0x2d7f56,roughness:.9,side:T.DoubleSide}),turf:new T.MeshStandardMaterial({color:0x3f7a2c,roughness:1}),track:new T.MeshStandardMaterial({color:0x9b4030,roughness:1})};
 const group=(x,z,a=0,y)=>{const g=new T.Group();g.position.set(x,y??height(x,z),z);g.rotation.y=a;scene.add(g);return g},add=(g,geo,m,x=0,y=0,z=0,ry=0)=>{const k=new T.Mesh(geo,M[m]);k.position.set(x,y,z);k.rotation.y=ry;k.castShadow=k.receiveShadow=true;g.add(k);return k};
 const ang=o=>-Math.atan2(o.uz,o.ux),solid=(p,h)=>{const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),b={id:-1,st:0,h,name:'',p,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};b.x=(b.x0+b.x1)/2;b.z=(b.z0+b.z1)/2;W.bh.add(b.x0-1,b.z0-1,b.x1+1,b.z1+1,b)};
 const rect=(x,z,w,d,a)=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>{const X=u*w/2,Z=v*d/2;return[x+X*Math.cos(a)+Z*Math.sin(a),z-X*Math.sin(a)+Z*Math.cos(a)]});
 const F=new Mesher,cw=p=>{let s=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]});return s>0?p.slice().reverse():p};
 makeGate(scene,PLACES,solid);
 // --- National Mosque: gold dome, ring of small domes, four minarets
 {const o=obb(W.landmarks['Abuja National Mosque'][0]),a=ang(o),g=group(o.x,o.z,a),s=62;solid(rect(o.x,o.z,s+6,s+6,a),20);
  add(g,box(s+10,1.2,s+10),'white',0,0,0);
  for(const[w,h,y]of[[s,13,1.2],[s-12,6,14.2]]){add(g,box(w,h,w),'white',0,y,0);add(g,box(w+1.6,.9,w+1.6),'gold',0,y+h-.4,0)}
  const arch=new T.Shape();arch.moveTo(-1.7,0);arch.lineTo(-1.7,6);arch.quadraticCurveTo(-1.6,8.4,0,9.6);arch.quadraticCurveTo(1.6,8.4,1.7,6);arch.lineTo(1.7,0);const ag=new T.ExtrudeGeometry(arch,{depth:.25,bevelEnabled:false}),im=new T.InstancedMesh(ag,M.dark,44),d=new T.Object3D();let n=0;
  for(let q=0;q<4;q++)for(let i=0;i<11;i++){const u=(i-5)*5.3,r=s/2+.02;d.rotation.y=q*Math.PI/2;d.position.set(u*Math.cos(d.rotation.y)+r*Math.sin(d.rotation.y),1.6,-u*Math.sin(d.rotation.y)+r*Math.cos(d.rotation.y));d.updateMatrix();im.setMatrixAt(n++,d.matrix)}g.add(im);
  add(g,cyl(20,20.5,6,48),'white',0,20,0);add(g,cyl(20.8,20.8,.8,48),'gold',0,25.6,0);add(g,onion(20.4,22,64),'gold',0,26.2,0);add(g,cyl(.12,.5,8,8),'gold',0,47.6,0);
  for(let q=0;q<4;q++)for(const[u,v]of[[-1,1],[-.33,1],[.33,1]]){const t=q*Math.PI/2,X=u*24,Z=v*24,x=X*Math.cos(t)+Z*Math.sin(t),z=-X*Math.sin(t)+Z*Math.cos(t),r=u==-1?5:3.4;add(g,cyl(r,r,1.6,20),'white',x,14.2,z);add(g,onion(r,r*1.15,24),'gold',x,15.8,z)}
  for(const[u,v]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const x=u*(s/2+7),z=v*(s/2+7);add(g,box(7,14,7),'white',x,0,z);add(g,cyl(2.5,2.9,72,16),'white',x,14,z);for(const y of[38,62,84]){add(g,cyl(3.9,2.7,2,16),'white',x,y-2,z);add(g,cyl(4,4,.9,16),'gold',x,y,z)}add(g,cyl(1.9,2.1,10,16),'white',x,86,z);add(g,cyl(.1,2.4,20,16),'gold',x,96,z)}
  PLACES.mosque=[o.x,o.z,60]}
 // --- National Christian Centre: steep crossed gables and a needle spire
 {const[x,z]=XZ(9.0517,7.4948),a=.12,g=group(x,z,a);solid(rect(x,z,54,54,a),20);
  const gable=(w,h,l)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,h*.22);s.quadraticCurveTo(-w*.2,h*.5,0,h);s.quadraticCurveTo(w*.2,h*.5,w/2,h*.22);s.lineTo(w/2,0);return new T.ExtrudeGeometry(s,{depth:l,bevelEnabled:false,curveSegments:14}).translate(0,0,-l/2)};
  add(g,box(70,1.4,70),'conc');for(const r of[0,Math.PI/2]){add(g,gable(26,38,60),'cream',0,1.4,0,r);add(g,gable(20,30,60.6),'teal',0,1.4,0,r);for(const e of[-1,1])for(const k of[-6,-2,2,6]){const m=add(g,box(.5,24-Math.abs(k)*1.7,.5),'cream',0,1.4,0);m.position.set(k*Math.cos(r)+e*30.4*Math.sin(r),1.4,-k*Math.sin(r)+e*30.4*Math.cos(r))}}
  for(const r of[Math.PI/4,-Math.PI/4])add(g,gable(17,27,58),'cream',0,1.4,0,r);
  add(g,new T.ConeGeometry(6,40,4).translate(0,20,0),'cream',0,34,0,Math.PI/4);add(g,box(.5,8,.5),'gold',0,72,0);add(g,box(3.6,.5,.5),'gold',0,77,0);
  PLACES.church=[x,z,50]}
 // --- National Assembly: white blocks from the real footprints, green dome over the middle
 {for(const[k,h]of[['Nigerian Senate',19],['Nigerian House of Representatives',19],['National Assembly Service Commission',24]])for(const p of W.landmarks[k]){const q=cw(p),o=obb(q),y=height(o.x,o.z);extrude(F,q,y,h,[205,198,184],1,43,1.4,8);solid(q,h)}
  const o=obb(W.landmarks['National Assembly Service Commission'][0]),g=group(o.x,o.z,ang(o)),y=24;
  add(g,cyl(29,30,5,64),'white',0,y,0);const im=new T.InstancedMesh(cyl(.8,.8,8,10),M.white,32),d=new T.Object3D();for(let i=0;i<32;i++){d.position.set(Math.cos(i/32*6.2832)*26,y+5,Math.sin(i/32*6.2832)*26);d.updateMatrix();im.setMatrixAt(i,d.matrix)}im.castShadow=true;g.add(im);
  add(g,cyl(22,22,8,48),'dark',0,y+5,0);add(g,cyl(28,28,1.6,64),'white',0,y+13,0);add(g,dome(26,.86,64),'green',0,y+14.6,0);add(g,cyl(2.4,2.8,4,16),'white',0,y+36.4,0);add(g,dome(2.6,1.2,16),'green',0,y+40.4,0);add(g,cyl(.15,.15,9,6),'white',0,y+43,0);
  PLACES.assembly=[o.x,o.z,45]}
 // --- NNPC Towers: podium with four glass towers
 {const p=cw(W.landmarks['Nigerian National Petroleum Cooperation Towers'][0]),o=obb(p),y=height(o.x,o.z);extrude(F,p,y,9,[190,186,176],1,44,1,6);solid(p,46);const a=ang(o);
  for(const[u,v]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const x=o.x+(o.ux*u*o.a-o.uz*v*o.b)*.5,z=o.z+(o.uz*u*o.a+o.ux*v*o.b)*.5;extrude(F,cw(rect(x,z,44,44,a)),y,46,[190,196,200],2,40,2,0);extrude(F,cw(rect(x,z,18,18,a)),y+46,7,[210,206,196],7,40,0,0)}PLACES.nnpc=[o.x,o.z,35]}
 // --- Millennium Tower: bundled concrete shafts, saucer and mast (unfinished in real life)
 {const o=obb(W.landmarks['Millennium Tower'][0]),g=group(o.x,o.z);solid(rect(o.x,o.z,26,26,0),100);
  add(g,cyl(6,6.6,150,24),'conc');for(let i=0;i<3;i++){const t=i*2.094,c=new T.CatmullRomCurve3([[17,0],[11,30],[8.2,70],[8,120],[9,146]].map(([r,y])=>new T.Vector3(Math.cos(t)*r,y,Math.sin(t)*r)));add(g,new T.TubeGeometry(c,30,2.4,10),'white')}
  add(g,cyl(19,8,9,40),'white',0,104,0);add(g,cyl(19.4,19.4,4,40),'dark',0,113,0);add(g,cyl(12,19,4,40),'white',0,117,0);add(g,cyl(3,5,8,16),'white',0,150,0);add(g,cyl(.3,1,14,8),'conc',0,158,0);PLACES.tower=[o.x,o.z,90]}
 // --- World Trade Centre podium
 for(const p of W.landmarks['World Trade Centre, Abuja']){const q=cw(p),o=obb(q);extrude(F,q,height(o.x,o.z),7,[200,196,188],3,90,1,5);solid(q,7);PLACES.wtc=[o.x,o.z,60]}
 // --- Velodrome and National Stadium
 {const o=obb(W.landmarks['Abuja Velodrome'][0]),g=group(o.x,o.z,ang(o));const e=(q)=>{q.scale(o.a,1,o.b);return q};add(g,e(cyl(1,.94,13,56)),'white');add(g,e(dome(1.05,9)),'roof',0,13,0);solid(rect(o.x,o.z,o.a*1.7,o.b*1.7,ang(o)),13);PLACES.velo=[o.x,o.z,14]}
 {const all=W.stadium.flat(),o=obb(all),g=group(o.x,o.z,ang(o)),a=Math.min(o.a,142),b=Math.min(o.b,134),y=height(o.x,o.z);g.position.y=y;
  const bowl=new T.LatheGeometry([[.56,1],[.60,3],[.78,13],[.79,16],[.97,31],[1,31],[1,27],[.93,0]].map(p=>new T.Vector2(...p)),72).scale(a,1,b);add(g,bowl,'seat');add(g,cyl(1.006,.94,29,72,true).scale(a,1,b),'cream');
  const fins=new T.InstancedMesh(box(1.4,33,5),M.white,60),d=new T.Object3D();for(let i=0;i<60;i++){const t=i/60*6.2832;d.position.set(Math.cos(t)*a*1.0,0,Math.sin(t)*b*1.0);d.rotation.y=-t+Math.PI/2;d.updateMatrix();fins.setMatrixAt(i,d.matrix)}fins.castShadow=true;g.add(fins);
  add(g,new T.RingGeometry(.60,1.05,72,1).rotateX(-Math.PI/2).scale(a,1,b),'roof',0,40,0);const im=new T.InstancedMesh(cyl(.35,.35,42,6),M.white,30);for(let i=0;i<30;i++){const t=i/30*6.2832;d.position.set(Math.cos(t)*a*.99,0,Math.sin(t)*b*.99);d.updateMatrix();im.setMatrixAt(i,d.matrix)}g.add(im);
  add(g,new T.CircleGeometry(1,48).rotateX(-Math.PI/2).scale(a*.57,1,b*.57),'track',0,1.05,0);add(g,new T.PlaneGeometry(104,66).rotateX(-Math.PI/2),'turf',0,1.2,0);
  const ring=[];for(let i=0;i<28;i++){const t=-i/28*6.2832;ring.push([o.x+Math.cos(t+g.rotation.y*-1)*a,o.z+Math.sin(t+g.rotation.y*-1)*b])}solid(ring,33);PLACES.stadium=[o.x,o.z,35]}
 // --- Unity Fountain
 {const[x,z]=XZ(9.07297,7.49624),g=group(x,z);add(g,cyl(11,11.3,1,40),'white');add(g,cyl(10.4,10.4,.1,40),'teal',0,1,0);add(g,cyl(5,5.4,2,32),'white');add(g,cyl(.5,2.4,8,16),'white');
  const m=new T.MeshStandardMaterial({color:0xe8f4f8,transparent:true,opacity:.4,roughness:.3,depthWrite:false});for(let i=0;i<18;i++){const t=i/18*6.2832,c=new T.QuadraticBezierCurve3(new T.Vector3(Math.cos(t)*4,2,Math.sin(t)*4),new T.Vector3(Math.cos(t)*6,9,Math.sin(t)*6),new T.Vector3(Math.cos(t)*9.4,1,Math.sin(t)*9.4));g.add(new T.Mesh(new T.TubeGeometry(c,12,.12,5),m))}solid(rect(x,z,18,18,0),2);PLACES.fountain=[x,z,5]}
 const fm=F.mesh(facade);scene.add(fm);
 const w=(k,n,h)=>{const b=W.blds.find(b=>b.name==n);if(b)PLACES[k]=[b.x,b.z,h??b.h]};w('ship','Ship House');w('hilton','Transcorp Hilton Hotel');w('silver','Silverbird Cinemas & Shopping Centre');w('banex','Old Banex Plaza');w('cbn','Central Bank of Nigeria (old building');w('ceddi','Ceddi Plaza');
 w('jabi','Jabi Lake Mall');
 PLACES.wonder=[-4257,2001,15];PLACES.utako=[...XZ(9.068960,7.436647),7];PLACES.mabushi=[...XZ(9.08657,7.45651),7];PLACES.wuse=[...XZ(9.06862,7.46601),8];PLACES.villa=[...XZ(9.0833,7.5341),300];PLACES.a1=[-2035,3105,14];PLACES.berger=[-4200,-815,8];PLACES.area1=[...XZ(9.0249,7.4720),12]}
