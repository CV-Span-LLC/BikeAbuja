// The Abuja City Gate as it stands since the 2026 remodelling: white concrete, 25 m high, with a flag on crossed cables, the coat of arms
// on the beam and a round fountain with 37 jets (36 states and the FCT). Proportions measured from photographs; small details are estimates.
import * as T from 'three';
import{W,height,roadsAt}from'./world.js';
import{patch,U}from'./ground.js';
import{addPost}from'./posts.js';
export const GATE={x:-4511,z:2683,a:Math.atan2(-.85,.53),u:3,v:63};
const local=(x,z)=>{const s=Math.sin(GATE.a),c=Math.cos(GATE.a),X=x-GATE.x,Z=z-GATE.z;return[X*c-Z*s,X*s+Z*c]};
// A small track in the map data runs on to where the plaza now lies. It bends to meet the rim square on, and stops there.
// `p` is the road's points in order; gives back the points to use, or null when the road has nothing to do with the plaza.
export function endAtStone(p){const R=32.96,at=q=>{const[u,v]=local(q.x,q.z);return[u,v,Math.hypot(u,v-6)]},n=p.length,e=at(p[n-1]);if(n<3||e[2]>R)return null;
 let k=n-1;while(k>0&&at(p[k])[2]<R+7)k--;if(k<1||at(p[k])[2]>60)return null;
 const[bu,bv,br]=at(p[k]),[au,av]=at(p[k-1]),l=Math.hypot(bu-au,bv-av),f=Math.min(1,8/l),su=bu+(au-bu)*f,sv=bv+(av-bv)*f,ru=bu/br*R,rv=6+(bv-6)/br*R,s=Math.sin(GATE.a),c=Math.cos(GATE.a),out=p.slice(0,k).map(q=>({x:q.x,z:q.z,o:q.o,j:q.j}));
 for(let i=0;i<=8;i++){const t=i/8,m=1-t,u=m*m*su+2*m*t*bu+t*t*ru,v=m*m*sv+2*m*t*bv+t*t*rv;out.push({x:GATE.x+u*c+v*s,z:GATE.z-u*s+v*c,o:0,j:0})}return out}
// stone underfoot: the round plaza and the way up to it
export const paved=(x,z)=>{if(Math.abs(x-GATE.x)>95||Math.abs(z-GATE.z)>95)return false;const[u,v]=local(x,z);return Math.hypot(u,v-6)<33||Math.abs(u)<5.5&&v>30&&v<GATE.end};
// how high the stone lies there: the round plaza is level, the way up follows the ground
export const stoneY=(x,z)=>{if(!paved(x,z))return-1e9;const[u,v]=local(x,z);return Math.hypot(u,v-6)<33?Math.max(height(GATE.x,GATE.z)+.14,v>30&&Math.abs(u)<5.5?height(x,z)+.07:-1e9):height(x,z)+.07};
// where a ride from the gate begins, facing it
export const gateStart=()=>{const s=Math.sin(GATE.a),c=Math.cos(GATE.a),{u,v}=GATE,x=GATE.x+u*c+v*s,z=GATE.z-u*s+v*c;let r=null,b=1e9;for(const q of W.roads)if(q.c==3)for(const p of q.p){const d=Math.hypot(p.x-x,p.z-z);if(d<b){b=d;r=q}}return{x,z,h:Math.atan2(GATE.x-x,-(GATE.z-z)),r}};   // a: which way the front looks (south-west, towards traffic from the airport)
const mirror=g=>{const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){p.setX(i,-p.getX(i));n.setX(i,-n.getX(i))}for(let i=0;i<p.count;i+=3)for(const a of[p,n]){const v=[a.getX(i+1),a.getY(i+1),a.getZ(i+1)];a.setXYZ(i+1,a.getX(i+2),a.getY(i+2),a.getZ(i+2));a.setXYZ(i+2,...v)}return g};
export function armsPicture(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),P=(f,q,s)=>{g.beginPath();q(g);g.closePath();g.fillStyle=f;g.fill();if(s){g.strokeStyle=s;g.lineWidth=5;g.stroke()}};
 // eagle over the wreath
 P('#b3161b',g=>{g.moveTo(256,18);g.bezierCurveTo(272,22,280,36,272,52);g.bezierCurveTo(300,40,338,40,372,66);g.bezierCurveTo(352,74,344,84,350,96);g.bezierCurveTo(330,92,322,102,322,116);g.bezierCurveTo(304,108,292,116,286,130);g.lineTo(226,130);g.bezierCurveTo(220,116,208,108,190,116);g.bezierCurveTo(190,102,182,92,162,96);g.bezierCurveTo(168,84,160,74,140,66);g.bezierCurveTo(174,40,212,40,240,52);g.bezierCurveTo(232,38,240,22,256,18)});
 for(let i=0;i<6;i++){g.fillStyle=i&1?'#f5f5ee':'#0b7a3e';g.fillRect(190+i*22,128,22,15)}
 // horses, one each side
 for(const s of[1,-1]){g.save();g.translate(256,0);g.scale(s,1);P('#cfccc2',g=>{g.moveTo(96,214);g.bezierCurveTo(100,178,122,146,152,140);g.lineTo(156,126);g.lineTo(166,142);g.bezierCurveTo(178,152,176,166,168,174);g.bezierCurveTo(188,206,196,250,190,292);g.bezierCurveTo(206,318,204,360,192,398);g.lineTo(172,398);g.bezierCurveTo(176,362,170,338,152,322);g.lineTo(140,398);g.lineTo(120,398);g.bezierCurveTo(124,356,120,316,122,286);g.lineTo(98,262);g.lineTo(84,238);g.lineTo(92,226);g.lineTo(120,246);g.bezierCurveTo(126,220,124,206,118,200);g.lineTo(104,222)},'#3f3d38');P('#3f3d38',g=>{g.moveTo(166,150);g.bezierCurveTo(192,176,202,214,196,250);g.bezierCurveTo(186,220,178,196,160,172)});g.restore()}
 // black shield, white Y for the Niger and the Benue
 P('#101211',g=>{g.moveTo(176,150);g.lineTo(336,150);g.lineTo(336,262);g.bezierCurveTo(336,322,296,356,256,378);g.bezierCurveTo(216,356,176,322,176,262)},'#e9e6da');
 g.strokeStyle='#fbfbf7';g.lineWidth=20;g.lineJoin='round';for(const s of[1,-1]){g.beginPath();g.moveTo(256+s*74,166);g.bezierCurveTo(256+s*50,184,256+s*56,206,256+s*30,222);g.bezierCurveTo(256+s*10,236,256+s*8,246,256,262);g.lineTo(256,362);g.stroke()}
 P('#2c8a44',g=>{g.ellipse(256,404,170,28,0,0,6.3)});for(let i=0;i<14;i++){g.fillStyle=['#c8202a','#f3c23a'][i&1];g.beginPath();g.arc(104+i*23.4,400+(i%3)*7,5,0,7);g.fill()}
 P('#eebf3c',g=>{g.moveTo(66,420);g.bezierCurveTo(180,462,332,462,446,420);g.lineTo(452,462);g.bezierCurveTo(336,506,176,506,60,462)},'#8a6714');
 g.fillStyle='#1a1a14';g.font='800 21px Arial,sans-serif';g.textAlign='center';const t='UNITY AND FAITH, PEACE AND PROGRESS';[...t].forEach((q,i)=>{const u=(i-(t.length-1)/2)/t.length,x=256+u*362;g.save();g.translate(x,475-u*u*88);g.rotate(-u*.42);g.scale(.62,1);g.fillText(q,0,0);g.restore()});
 return c}
const arms=()=>{const x=new T.CanvasTexture(armsPicture());x.colorSpace=T.SRGBColorSpace;x.anisotropy=8;return x}
export function makeGate(scene,PLACES,solid){
 const{x,z,a}=GATE,S=Math.sin(a),C=Math.cos(a),w=(u,v)=>[x+u*C+v*S,z-u*S+v*C],y=height(x,z)+.06,G=new T.Group;G.position.set(x,y,z);G.rotation.y=a;scene.add(G);
 const white=patch(new T.MeshStandardMaterial({color:0xf3f2ec,roughness:.62}),{ph:.25,extra:{gY:{value:y}},fh:'uniform float gY;',col:'float hh=vW.y-gY;diffuseColor.rgb*=.93+.12*texture2D(uNoise,vec2(vW.x+vW.z,vW.y*.3)*.06).r;diffuseColor.rgb*=mix(.86,1.,smoothstep(0.,1.1,hh));',emis:'totalEmissiveRadiance+=diffuseColor.rgb*uNight*(.10+.62*exp(-max(hh,0.)*.085));'});
 const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.7,...o}),add=(g,m,u=0,h=0,v=0,r=0)=>{const k=new T.Mesh(g,m);k.position.set(u,h,v);k.rotation.y=r;k.castShadow=k.receiveShadow=true;G.add(k);return k};
 // a leg: straight inside, sweeping out to a broad foot
 const L=new T.Shape;L.moveTo(5.85,-.6);L.lineTo(16,-.6);L.lineTo(16,2.9);L.quadraticCurveTo(9.35,8.7,8.03,15.4);L.lineTo(8.03,25);L.lineTo(6.55,25);L.lineTo(6.55,14.3);L.lineTo(5.85,14.3);L.closePath();
 const leg=()=>new T.ExtrudeGeometry(L,{depth:2.1,curveSegments:28,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2}).translate(0,0,-1.05);add(leg(),white);add(mirror(leg()),white);
 add(new T.BoxGeometry(13.2,3.1,1.7),white,0,12.75,0);add(new T.BoxGeometry(13.24,.10,1.74),M(0xd3d1c8),0,11.35,0);
 // fins that prop each leg, front and back
 const f=new T.Shape;f.moveTo(1,-.6);f.lineTo(4.3,-.6);f.lineTo(4.3,.6);f.quadraticCurveTo(2.0,4.8,1.75,10.2);f.lineTo(1,10.2);f.closePath();
 for(const s of[1,-1])for(const e of[1,-1])add(new T.ExtrudeGeometry(f,{depth:1.5,curveSegments:14,bevelEnabled:false}).translate(0,0,-.75).rotateY(-Math.PI/2*e),white,s*7.75,0,0);
 // flag on four cables
 const steel=M(0x9da3a5,{metalness:.7,roughness:.4});for(const s of[1,-1])for(const[p,q]of[[23.3,20.6],[15.6,18.7]])for(const o of[0,.16]){const A=new T.Vector3(s*6.55,p+o,0),B=new T.Vector3(s*1.12,q,0),d=B.clone().sub(A),k=new T.Mesh(new T.CylinderGeometry(.028,.028,d.length(),5),steel);k.position.copy(A).add(B).multiplyScalar(.5);k.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());G.add(k)}
 const cv=document.createElement('canvas');cv.width=96;cv.height=48;const c=cv.getContext('2d');c.fillStyle='#fafaf5';c.fillRect(0,0,96,48);c.fillStyle='#0a7a3c';c.fillRect(0,0,32,48);c.fillRect(64,0,32,48);const ft=new T.CanvasTexture(cv);ft.colorSpace=T.SRGBColorSpace;ft.anisotropy=8;
 const wave=(m,k)=>{m.onBeforeCompile=s=>{s.uniforms.uTime=U.time;s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n${k}`)};m.customProgramCacheKey=()=>'gateflag'+k;return m};
 add(new T.PlaneGeometry(2.3,2.2,12,6),wave(M(0xffffff,{map:ft,side:T.DoubleSide,emissive:0xffffff,emissiveMap:ft,emissiveIntensity:.06}),'transformed.z+=sin(position.x*2.6+uTime*2.2)*.14*(1.-pow(abs(position.x)/1.15,4.));'),0,19.65,0);
 // coat of arms, both faces, lit from behind at night
 const am=arms(),mm=patch(M(0xffffff,{map:am,alphaTest:.5,roughness:.5}),{emis:'totalEmissiveRadiance+=diffuseColor.rgb*uNight*.8;'});for(const s of[1,-1])add(new T.PlaneGeometry(2.9,2.9),mm,0,12.78,s*.93,s>0?0:Math.PI);
 // plaza, fountain bowl
 const pave=patch(M(0xb9b2a5,{roughness:.88}),{col:'vec2 g=abs(fract(vW.xz/1.2)-.5);float r=length(vW.xz-vec2('+w(0,14).map(v=>v.toFixed(1)).join(',')+'));diffuseColor.rgb*=(.86+.22*texture2D(uNoise,vW.xz*.05).r)*mix(1.,.74,smoothstep(.482,.497,max(g.x,g.y)));diffuseColor.rgb*=mix(vec3(1.),vec3(.72,.66,.62),step(15.,r)*step(r,16.2));'});
 add(new T.CylinderGeometry(33,33.6,1.0,72),pave,0,-.42,6);
 // the way up from the road, laid over the ground
 let E=38;while(E<100&&!roadsAt(...w(0,E),-.2).some(h=>h.r.c>1))E+=1;GATE.end=E;{const p=[],n=[],ix=[],m=E-36;for(let j=0;j<=m;j++)for(let i=0;i<=6;i++){const u=-5.5+i*11/6,v=36+j,[X,Z]=w(u,v),e=1.5;p.push(u,height(X,Z)-y+.07,v);const gx=(height(X+e,Z)-height(X-e,Z))/(2*e),gz=(height(X,Z+e)-height(X,Z-e))/(2*e),q=new T.Vector3(-gx,1,-gz).applyAxisAngle(new T.Vector3(0,1,0),-a).normalize();n.push(q.x,q.y,q.z);if(i<6&&j<m){const k=j*7+i;ix.push(k,k+7,k+1,k+1,k+7,k+8)}}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);const k=add(g,pave);k.castShadow=false}
 W.trees=W.trees.filter(t=>{if(Math.abs(t.x-x)>110||Math.abs(t.z-z)>110)return true;const[u,v]=local(t.x,t.z);return!(v>0&&v<E+14&&Math.abs(u)<17)});
 const stone=M(0xdedad0,{roughness:.5}),R0=9.4,fy=.08,fv=17;add(new T.TorusGeometry(R0,.34,10,72).rotateX(Math.PI/2).scale(1,.9,1),stone,0,fy+.22,fv);add(new T.CylinderGeometry(R0,R0,.24,72),new T.MeshStandardMaterial({color:0x2f6a75,roughness:.12,metalness:.15}),0,fy+.12,fv);
 // 37 jets: one in the middle, rings of 12 and 24. Each drop flies its own arc, worked out on the graphics chip
 const J=[[0,0,8.2]];for(let i=0;i<12;i++){const t=i/12*6.283;J.push([Math.cos(t)*3.4,Math.sin(t)*3.4,i&1?4.2:5.4])}for(let i=0;i<24;i++){const t=i/24*6.283;J.push([Math.cos(t)*7.2,Math.sin(t)*7.2,i%3?2.2:3.2])}
 const ps=[],q=[],N=230;J.forEach(([u,v,h],j)=>{for(let i=0;i<N;i++){ps.push(u,fy+.3,v);q.push(i/N+Math.random()*.01,h,j,Math.random())}});const pg=new T.BufferGeometry;pg.setAttribute('position',new T.Float32BufferAttribute(ps,3));pg.setAttribute('q',new T.Float32BufferAttribute(q,4));
 const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.time,n:U.night,px:{value:innerHeight}},vertexShader:`attribute vec4 q;uniform float t,n,px;varying vec4 c;void main(){float beat=.72+.28*sin(t*.55+q.z*.52)*sin(t*.31+1.3),h=q.y*beat,T1=2.*sqrt(2.*h/9.8),k=fract(q.x+t/T1),s=k*T1;vec3 p=position;float v0=sqrt(19.6*h);p.y+=v0*s-4.9*s*s;float a=q.w*6.283,r=(.03+.05*fract(q.w*7.))*s*sqrt(h)*.55;p.x+=cos(a)*r+s*.06;p.z+=sin(a)*r;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float sz=.055+.10*k;gl_PointSize=clamp(px*projectionMatrix[1][1]*.5*sz/-m.z,1.6,22.);
  vec3 hue=.5+.5*cos(6.283*(q.z*.17+t*.03+vec3(0.,.33,.67)));c=vec4(mix(vec3(.93,.97,1.)*1.15,mix(vec3(1.),hue,.8)*1.5,n),mix(.50,.62,n)*(1.-.45*k)*clamp(sz*px*projectionMatrix[1][1]*.5/-m.z,.25,1.));}`,fragmentShader:'varying vec4 c;void main(){vec2 p=gl_PointCoord-.5;float a=smoothstep(.5,.1,length(p*vec2(1.6,1.)));if(a*c.a<.02)discard;gl_FragColor=vec4(c.rgb,a*c.a);\n#include <colorspace_fragment>\n}'});
 const jets=new T.Points(pg,pm);jets.position.set(0,0,fv);jets.frustumCulled=false;jets.renderOrder=9;jets.onBeforeRender=(r)=>{pm.uniforms.px.value=r.getDrawingBufferSize(new T.Vector2).y};G.add(jets);
 // flags of the nation in a curve behind the gate
 const pole=[];for(let i=0;i<74;i++){const t=i/73*4.5-2.25,u=Math.sin(t)*37.5,v=6-Math.cos(t)*37.5,[X,Z]=w(u,v);if(roadsAt(X,Z,1.4).length)continue;pole.push([u,v,height(X,Z)-y,X,Z])}
 const pi=new T.InstancedMesh(new T.CylinderGeometry(.04,.065,8,7).translate(0,4,0),M(0xe9ebea,{roughness:.4}),pole.length),fi=new T.InstancedMesh(new T.PlaneGeometry(1.35,.8,8,3).translate(.70,7.5,0),wave(M(0xffffff,{map:ft,side:T.DoubleSide}),'float ph=float(gl_InstanceID)*.9;transformed.z+=sin(position.x*5.-uTime*5.+ph)*.10*position.x;transformed.y-=position.x*.10;'),pole.length),o=new T.Object3D;
 pole.forEach((p,i)=>{o.position.set(p[0],p[2],p[1]);o.rotation.y=0;o.updateMatrix();pi.setMatrixAt(i,o.matrix);o.rotation.y=-a+.5;o.updateMatrix();fi.setMatrixAt(i,o.matrix);addPost(p[3],p[4],.07,y+p[2])});for(const m of[pi,fi]){m.castShadow=true;m.computeBoundingSphere();G.add(m)}
 // what can be run into
 for(const s of[1,-1]){solid([w(s*5.8,-1.1),w(s*5.8,1.1),w(s*16,1.1),w(s*16,-1.1)],25);solid([w(s*7-0,-4.2),w(s*7,4.2),w(s*8.5,4.2),w(s*8.5,-4.2)],6)}
 solid(Array.from({length:20},(_,i)=>{const t=i/20*6.283;return w(Math.cos(t)*(R0+.3),fv+Math.sin(t)*(R0+.3))}),.7);
 PLACES.gate=[x,z,25]}
