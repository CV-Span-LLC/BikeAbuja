// Cattle egrets feeding on the grass beside the road. They look up as the bike comes near and fly off when it gets close or rings.
import * as T from 'three';
import{height,roadsAt,collide,rng,lerp}from'./world.js';
import{U}from'./ground.js';
const R=rng(77),birds=[],N=42,M=new T.Matrix4,Q=new T.Quaternion,E=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3,S=new T.Vector3;let mesh=null,flocks=[];
function shape(){const p=[],n=[],a=[],c=[],add=(g,col,part=0)=>{g=g.index?g.toNonIndexed():g;const q=g.attributes.position,m=g.attributes.normal;for(let i=0;i<q.count;i++){p.push(q.getX(i),q.getY(i),q.getZ(i));n.push(m.getX(i),m.getY(i),m.getZ(i));a.push(part);c.push(...col)}};
 const W=[.86,.85,.80],Y=[.80,.42,.05],K=[.10,.10,.09];
 add(new T.SphereGeometry(1,9,7).scale(.062,.068,.155).rotateX(-.35).translate(0,.30,0),W);add(new T.ConeGeometry(.045,.16,6).rotateX(-Math.PI/2-.25).translate(0,.27,-.17),W);
 // neck and head bend down together to feed: part 2
 add(new T.TubeGeometry(new T.CatmullRomCurve3([[0,.34,.11],[0,.42,.17],[0,.50,.13],[0,.56,.17]].map(v=>new T.Vector3(...v))),7,.021,6),W,2);add(new T.SphereGeometry(1,8,6).scale(.027,.028,.042).translate(0,.575,.185),W,2);add(new T.ConeGeometry(.011,.075,5).rotateX(Math.PI/2).translate(0,.57,.255),Y,2);
 for(const s of[-1,1]){add(new T.CylinderGeometry(.006,.006,.25,4).translate(s*.028,.125,.01),K,3);add(new T.ConeGeometry(.02,.05,4).scale(1,.2,1).rotateX(Math.PI/2).translate(s*.028,.006,.035),K,3);
  // wing: folded it lies along the body, open it beats. part 1
  const g=new T.BufferGeometry,w=[[0,.05],[0,-.10],[.24,.07],[.24,-.11],[.46,.00],[.44,-.10]],o=[];for(const[i,j,k]of[[0,1,2],[2,1,3],[2,3,4],[4,3,5]])for(const v of s>0?[i,j,k]:[i,k,j])o.push(s*(w[v][0]+.045),.335,w[v][1]);g.setAttribute('position',new T.Float32BufferAttribute(o,3));g.computeVertexNormals();add(g,W,1)}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('aW',new T.Float32BufferAttribute(a,1));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g}
export function makeBirds(scene){const g=shape(),m=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide});g.setAttribute('aB',new T.InstancedBufferAttribute(new Float32Array(N*3),3));
 m.onBeforeCompile=s=>{s.vertexShader='attribute float aW;attribute vec3 aB;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  float fl=aB.x,sd=sign(position.x);
  if(aW>.5&&aW<1.5){float x=abs(position.x)-.045,b=sin(aB.y)*.85*fl;vec3 op=vec3(sd*(.045+x*cos(b*(.6+x))),.335+x*sin(b)*(.8+x),position.z);vec3 sh=vec3(sd*(.058-x*.05),.325-x*.10,.05-x*.52+position.z*.12);transformed=mix(sh,op,fl);}
  if(aW>1.5&&aW<2.5){float k=clamp((position.y-.34)/.24,0.,1.),d=aB.z*k*1.75;vec2 q=position.yz-vec2(.34,.11);float c=cos(d),t=sin(d);transformed.yz=vec2(.34,.11)+vec2(q.x*c-q.y*t,q.x*t+q.y*c);transformed=mix(transformed,vec3(position.x,.31+k*.05,.10+k*.12+(position.z-.17)*k),fl);}
  if(aW>2.5)transformed=mix(transformed,vec3(position.x,.27,-.12-(.25-position.y)*.9),fl);`)};
 mesh=new T.InstancedMesh(g,m,N);mesh.frustumCulled=false;mesh.castShadow=true;mesh.count=0;scene.add(mesh);for(let i=0;i<7;i++)flocks.push({x:1e9,z:1e9});for(let i=0;i<N;i++)birds.push({f:flocks[i%7],on:false,s:.92+R()*.2,ph:R()*6,a:R()*6.283,fly:0,peck:0,wait:R()*3})}
const grass=(x,z)=>!roadsAt(x,z,3.2).length&&!collide(x,z,1).hit;
function settle(f,P,first){for(let i=0;i<10;i++){const a=P.h+(R()-.5)*(first?6.28:2.4),d=(first?22:75)+R()*75,x=P.x+Math.sin(a)*d,z=P.z-Math.cos(a)*d;if(!grass(x,z)||!roadsAt(x,z,16).some(h=>h.r.c>1&&h.off<.3))continue;f.x=x;f.z=z;f.up=0;for(const b of birds)if(b.f===f){const r=1+R()*3.2,t=R()*6.283,X=x+Math.cos(t)*r,Z=z+Math.sin(t)*r;b.on=R()<.86&&grass(X,Z);b.x=X;b.z=Z;b.y=height(X,Z);b.fly=0;b.open=0;b.v=0}return}}
let first=true;
// returns how many took off just now, so the caller can sound the wings
export function updateBirds(dt,P,show){if(!mesh)return 0;if(!show){mesh.count=0;return 0}let n=0,off=0;
 for(const f of flocks){const d=Math.hypot(f.x-P.x,f.z-P.z);if(d>190||f.up&&(f.up+=dt)>9)settle(f,P,first);else if(!f.up&&(d<5.5+P.v*.9||P.rang>0&&d<20)){f.up=.01;for(const b of birds)if(b.f===f&&b.on){off++;b.wait=R()*.45;const a=Math.atan2(b.x-P.x,b.z-P.z)+(R()-.5)*1.1;b.a=a;b.v=0;b.fly=1;b.climb=1.5+R()*1.4}}}first=false;
 for(const b of birds){if(!b.on)continue;const d=Math.hypot(b.x-P.x,b.z-P.z);
  if(b.fly&&(b.wait-=dt)<0){b.open=lerp(b.open,1,1-Math.exp(-dt*11));b.v=lerp(b.v,7.5,1-Math.exp(-dt*1.5));b.y+=b.climb*dt*(b.y-height(b.x,b.z)<9?1:.25);b.ph+=dt*(b.v<4?19:13)}
  else if(!b.fly){b.wait-=dt;if(b.wait<0){b.wait=1+R()*3.5;b.go=R()<.4?.35:0;if(b.go)b.a+=(R()-.5)*2;b.down=!b.go&&R()<.65}const wary=d<13+P.v;b.v=b.go&&!wary?b.go:0;b.peck=lerp(b.peck,b.down&&!wary?.86+.14*Math.sin(U.time.value*7+b.ph):0,1-Math.exp(-dt*7));if(b.v&&!grass(b.x+Math.sin(b.a)*.6,b.z+Math.cos(b.a)*.6))b.a+=2.4}
  b.x+=Math.sin(b.a)*b.v*dt;b.z+=Math.cos(b.a)*b.v*dt;if(!b.fly)b.y=height(b.x,b.z);else if(d>170){b.on=false;continue}
  if(d>150)continue;E.set(b.fly?-.18*b.open:0,b.a,0);M.compose(V.set(b.x,b.y+(b.open?Math.sin(b.ph)*-.03:0),b.z),Q.setFromEuler(E),S.setScalar(b.s*1.12));mesh.setMatrixAt(n,M);mesh.geometry.attributes.aB.setXYZ(n++,b.open||0,b.ph,b.peck)}
 mesh.count=n;if(n){mesh.instanceMatrix.needsUpdate=true;mesh.geometry.attributes.aB.needsUpdate=true}return off}
export const _birds={birds,flocks};
