// Road condition: which streets are worn, where their potholes are, and how they look.
import * as T from 'three';
import{W,height,rng,lerp,clamp,roadsAt}from'./world.js';
import{patch,U}from'./ground.js';
// how worn the local streets are, by district (0 smooth, 1 very rough)
const WEAR={'Garki':.9,'Garki II':.75,'Wuse':.85,'Mabushi':1,'Area 1':.85,'Berger':.7,'Utako':.75,'Jabi':.45,'Wuye':.6,'Dakibiyu':.8,'Kado':.6,'Kukwaba':.9,'Wuse II':.5,'Central Business District':.3,'Maitama':.22,'Asokoro':.22,'Three Arms Zone':0};
// Some small unnamed back streets were never tarred: this share of them, by district. They are red earth, and they are where dust comes from.
const EARTH={'Mabushi':.6,'Area 1':.2,'Berger':.2,'Utako':.3,'Jabi':.25,'Wuye':.35,'Dakibiyu':.5,'Kado':.3,'Kukwaba':.55,'Garki':.24,'Wuse':.16,'Garki II':.14};
// the hump-and-hollow surface of an untarred street, as depth in metres
export const rutAt=(x,z)=>.020+.013*Math.sin(x*2.1+1.5*Math.sin(z*1.3))*Math.sin(z*2.3+1.2*Math.sin(x*.9))+.007*Math.sin(x*5.3+z*4.1);
// block paving: shallow unevenness and the joints between the stones, a few millimetres
export const slabAt=(x,z)=>.006+.0036*Math.sin(x*1.7+z*.9)*Math.sin(z*1.9-x*.6)+.0023*Math.sin(x*8.1)*Math.sin(z*8.1);
export const holes=[];const G=new Map,C=8,gk=(i,j)=>i*8192+j;
export function wearRoads(){const R=rng(404),D=rng(911);
 for(const r of W.roads){const m=r.p[r.p.length>>1];let a=null,bd=1e9;for(const q of W.areas){const d=Math.hypot(q.p[0]-m.x,q.p[1]-m.z);if(d<bd){bd=d;a=q.n}}
  const w=WEAR[a]??.5,u=R();r.bad=r.c<1||r.lift||r.park?0:r.c<=2?clamp(w*(u<.25?.12:.45+.75*u),0,1):r.c==3?w*.22*u:0;
  if(r.c==2&&!r.lift&&!r.one&&!r.name&&r.len>45&&r.p.every(p=>p.o<.05)&&D()<(EARTH[a]||0)){r.dirt=true;continue}
  if(r.bad<.12)continue;let s=4+R()*20;while(s<r.len-4){let k=0;while(k<r.p.length-2&&r.p[k+1].s<s)k++;const a=r.p[k],b=r.p[k+1],t=clamp((s-a.s)/(b.s-a.s||1),0,1);
   if(a.o<.15&&b.o<.15){const n=R()<.3?2+(R()*3|0):1;for(let q=0;q<n;q++){const l=b.s-a.s||1,dx=(b.x-a.x)/l,dz=(b.z-a.z)/l,o=(R()-.5)*(r.w-1.3),e=q?(R()-.5)*3:0,x=lerp(a.x,b.x,t)+dx*e-dz*o,z=lerp(a.z,b.z,t)+dz*e+dx*o,rad=.22+R()**1.7*.62*(.6+.5*r.bad),dep=.035+rad*.09+R()*.03;
     if(roadsAt(x,z,.4).some(h=>h.r!==r&&(h.r.c>r.c||h.r.c==r.c&&h.r.id<r.id&&h.d<h.r.w/2||h.off>.3)))continue;if(holes.some((h,i)=>i>holes.length-6&&Math.hypot(h.x-x,h.z-z)<h.r+rad+.2))continue;
     const h={x,z,r:rad,d:dep,a:Math.atan2(dx,dz)+(R()-.5)*.8,k:1+R()*.6,s:R(),c:r.c,wet:R()<.28};holes.push(h);const i=Math.floor(x/C),j=Math.floor(z/C);for(let p=-1;p<2;p++)for(let v=-1;v<2;v++){const key=gk(i+p,j+v);let l=G.get(key);l||G.set(key,l=[]);l.push(h)}}}
   s+=(7+R()*34)/(r.bad+.12)}}}
// an open manhole is felt like a pothole, but it is drawn by src/waste.js
export function addPit(h){const i=Math.floor(h.x/C),j=Math.floor(h.z/C);for(let p=-1;p<2;p++)for(let v=-1;v<2;v++){const key=gk(i+p,j+v);let l=G.get(key);l||G.set(key,l=[]);l.push(h)}}
// depth of the road surface below normal at a point, in metres
export function holeAt(x,z){const L=G.get(gk(Math.floor(x/C),Math.floor(z/C)));if(!L)return 0;let m=0;for(const h of L){const dx=x-h.x,dz=z-h.z,s=Math.sin(h.a),c=Math.cos(h.a),u=(dx*c-dz*s)/h.r,v=(dx*s+dz*c)/(h.r*h.k),q=u*u+v*v;if(q<1)m=Math.max(m,h.d*(1-q*q))}return m}
export function makeHoles(scene){const n=holes.length;if(!n)return;const g=new T.PlaneGeometry(1,1,4,4).rotateX(-Math.PI/2);
 const m=patch(new T.MeshStandardMaterial({roughness:.9,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-90}),{ph:.8,extra:{uSun:U.sun},
  vh:'varying vec3 vO,vX,vZ;varying vec4 vH;',v:`vO=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vX=normalize(instanceMatrix[0].xyz);vZ=normalize(instanceMatrix[2].xyz);vH=vec4(instanceColor.rgb,length(instanceMatrix[0].xyz)/2.8);`,
  fh:`varying vec3 vO,vX,vZ;varying vec4 vH;uniform vec3 uSun;float R0,K0,S0;
  float dep(vec2 q){float a=atan(q.y/K0,q.x);vec2 n=texture2D(uNoise,q*.16+S0*7.).rg;float r=length(vec2(q.x,q.y/K0))/R0+(n.x-.5)*.55+.10*sin(a*3.+S0*40.)+.05*sin(a*7.+S0*90.);float b=1.-smoothstep(.78,.98,r);return b*(.62+.38*(1.-smoothstep(0.,.8,r)))*(.8+.4*n.y);}
  float edg(vec2 q){float a=atan(q.y/K0,q.x);vec2 n=texture2D(uNoise,q*.16+S0*7.).rg;return length(vec2(q.x,q.y/K0))/R0+(n.x-.5)*.55+.10*sin(a*3.+S0*40.)+.05*sin(a*7.+S0*90.);}`,
  col:`S0=vH.x;K0=1.+vH.y*.6;float wet=step(.5,vH.z);R0=vH.w;float D0=.055+R0*.13;vec3 e3=vW-vO;vec2 q=vec2(dot(e3,vX),dot(e3,vZ));vec3 V=normalize(vW-cameraPosition);vec2 k=vec2(dot(V,vX),dot(V,vZ))/max(-V.y,.10);/* seen almost flat, the depth would turn into black scratches */float gz=smoothstep(.05,.24,-V.y);k*=gz;float dc=length(vW-cameraPosition);
  float r0=edg(q);if(r0>1.75)discard;vec2 s=q;float t=0.;int N=dc<28.?12:4;for(int i=1;i<=12;i++){if(i>N)break;t=float(i)/float(N)*D0;vec2 u=q+k*t;s=u;if(dep(u)*D0<t){t-=D0/float(N)*.5;s=q+k*t;break;}}
  float d=dep(s),ins=smoothstep(.02,.12,dep(q)+d*.5);vec2 wp=vW.xz+(s.x-q.x)*vX.xz+(s.y-q.y)*vZ.xz;
  float e=.03;vec2 gr=vec2(dep(s+vec2(e,0.))-dep(s-vec2(e,0.)),dep(s+vec2(0.,e))-dep(s-vec2(0.,e)))*D0/(2.*e);
  float sh=0.;vec2 sk=vec2(dot(uSun,vX),dot(uSun,vZ))/max(uSun.y,.15);for(int i=1;i<5;i++){float h=float(i)*.25*d*D0;sh=max(sh,smoothstep(0.,.02,d*D0-h-dep(s+sk*h)*D0));}
  vec4 n2=texture2D(uNoise,wp*.37);vec3 soil=mix(vec3(.30,.155,.085),vec3(.36,.25,.17),n2.r)*phA(3.,wp/1.3,.3),base=vec3(.12,.11,.105)*phA(1.,wp/1.1,.3);vec3 bot=mix(base,soil,smoothstep(.35,.75,d+(n2.g-.5)*.6));
  vec3 lip=vec3(.05,.048,.047)*phA(1.,wp/.8,0.);float wall=smoothstep(.8,3.2,length(gr)*10.);vec3 c=mix(bot,lip,wall*mix(.12,.75,gz));vec3 pn=phN(3.,wp/1.3,.3);gN=vX*(gr.x*1.6)+vZ*(gr.y*1.6);gN*=mix(.3,1.,gz);gN+=vec3(pn.x,0.,-pn.y)*.9;gR=.95;c*=1.-.62*sh*mix(.35,1.,gz)*(1.-uNight*.5);c*=1.-.28*d;
  float wl=.45+.12*S0;if(wet>.5&&d>wl){float m=smoothstep(wl,wl+.07,d);c=mix(c,vec3(.075,.052,.035),m);vec4 w1=texture2D(uNoise,wp*.5+uTime*.01);gN=mix(gN,vec3(w1.r-.5,0.,w1.g-.5)*.05,m);gR=mix(gR,.06,m);}else if(wet>.5)c*=.62;
  // broken, dusty rim round the hole
  float ring=(1.-smoothstep(.92,1.7,r0+(n2.b-.5)*.5));float ck=1.-smoothstep(.02,.10,texture2D(uCrack,vW.xz/5.).r);vec3 rim=mix(vec3(.27,.165,.10)*phA(3.,vW.xz/1.5,0.),vec3(.03),ck*.8);
  float al=max(ins,ring*max(ck*.85,.42*smoothstep(.35,.7,n2.g)));c=mix(rim,c,ins);if(ins<.5)gR=1.;al*=1.-smoothstep(70.,120.,dc);if(al<.01)discard;diffuseColor=vec4(c,al);`});
 const by=new Map;for(const h of holes){const k=Math.floor(h.x/300)+','+Math.floor(h.z/300);let a=by.get(k);a||by.set(k,a=[]);a.push(h)}const o=new T.Object3D,out=[],X=new T.Vector3,Y=new T.Vector3,Z=new T.Vector3,M=new T.Matrix4,c=new T.Color;
 for(const a of by.values()){const q=new T.InstancedMesh(g,m,a.length);a.forEach((h,i)=>{const e=1.2,s=Math.sin(h.a),k=Math.cos(h.a),lift=.11+h.c*.012+.03,H=(x,z)=>height(x,z);X.set(k*2*e,H(h.x+k*e,h.z-s*e)-H(h.x-k*e,h.z+s*e),-s*2*e).normalize();Z.set(s*2*e,H(h.x+s*e,h.z+k*e)-H(h.x-s*e,h.z-k*e),k*2*e).normalize();Y.crossVectors(Z,X).normalize();const S=h.r*2.8,Sz=S*h.k;M.makeBasis(X.multiplyScalar(S),Y,Z.multiplyScalar(Sz)).setPosition(h.x,H(h.x,h.z)+lift,h.z);q.setMatrixAt(i,M);q.setColorAt(i,c.setRGB(h.s,(h.k-1)/.6,h.wet?1:0))});q.receiveShadow=true;q.renderOrder=4;q.computeBoundingSphere();q.matrixAutoUpdate=false;scene.add(q);out.push(q)}return out}
