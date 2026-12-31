// The untidy side of the streets: bins on wheels by the estates, steel skips at the markets, waste tipped at the roadside in the busier
// districts, and manholes, a few of them with the cover gone. Everything here belongs to the map: it is worked out once, in the same places
// on every visit, and drawn near the rider only. The shapes come from tools/make_props.py, their picture from tools/make_props_tex.py.
import * as T from 'three';
import{W,height,roadsAt,collide,wet,rng,clamp}from'./world.js';
import{patch,U}from'./ground.js';
import{addPost,eachPost}from'./posts.js';
import{area,HOT,verge,reserved,stalls}from'./places.js';
import{spots}from'./parked.js';
import{holeAt,addPit}from'./holes.js';
import{bytes}from'./file.js';
import{LIGHT}from'./light.js';
import{venues,held}from'./venues.js';
import{parkAt}from'./parked.js';
export const items=[],heaps=[],pits=[],sites=[];// what stands where; the spills; the open manholes
const grid=new Map,CELL=60,key=(x,z)=>Math.floor(x/CELL)*8192+Math.floor(z/CELL),put=(k,x,z,h,o={})=>{const i={k,x,z,h,y:height(x,z),s:1,c:0xffffff,...o},q=key(x,z);items.push(i);const a=grid.get(q);a?a.push(i):grid.set(q,[i]);return i};
// a point on a road: s metres along it, m metres to the right of its middle
const at=(r,s,m)=>{const p=r.p;let k=0;while(k<p.length-2&&p[k+1].s<s)k++;const a=p[k],b=p[k+1],l=b.s-a.s||1,t=clamp((s-a.s)/l,0,1),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;return{x:a.x+(b.x-a.x)*t-dz*m,z:a.z+(b.z-a.z)*t+dx*m,dx,dz,o:Math.max(a.o,b.o)}};
const posts=(x,z,R)=>{let t=false;eachPost(x,z,R,height(x,z),p=>{t=t||Math.hypot(p.x-x,p.z-z)<R+p.r});return t};
const free=(x,z,R,r)=>!collide(x,z,R).hit&&!reserved(x,z)&&!wet(x,z)&&!posts(x,z,R)&&!roadsAt(x,z,R*.7).some(h=>h.r!==r&&h.r.c>0)&&!stalls.some(s=>Math.abs(s.x-x)<R+3&&Math.abs(s.z-z)<R+3)&&!spots.some(s=>Math.abs(s.x-x)<R+2.6&&Math.abs(s.z-z)<R+2.6);
// solid parts along a long thing that lies along (dx,dz)
const block=(x,z,h,u0,u1,v,r)=>{const c=Math.cos(h),s=Math.sin(h);for(let u=u0;u<=u1+.01;u+=r*1.2)addPost(x+c*u+s*v,z-s*u+c*v,r,height(x,z),'thing')};
const BIN=[0x1f7a3f,0x1f7a3f,0x2b2e31,0x2b2e31,0x1f5fae,0x55595c,0x8f1d1d],SKIP=[0xffffff,0xffffff,0xe8e0d0,0xffb090,0xc8d8ff];
const MARKETS=[[-2640,-960],[-2450,-1040],[-5860,-960],[-5720,-620],[-4840,-600],[-4290,-900],[-4120,-880],[-2150,3180],[-2010,3160],[-3680,-2930],[-3760,-2860],[-2260,690],[-5110,980],[-900,2700],[950,3060],[1010,3140]];
let gap=0;
export function planWaste(few){const R=rng(2207),pick=a=>a[R()*a.length|0],hot=(x,z)=>HOT[area(x,z)]??1,side=(r,s,sd,out)=>{const p=at(r,s,sd*(r.w/2+out));return{...p,h:Math.atan2(p.dz*sd,-p.dx*sd)}};
 // skips: the markets first, then here and there in the busy districts
 const skip=(x0,z0,reach)=>{let b=null;for(const r of W.roads){if(r.c<2||r.c>4||r.len<30||r.lift||r.ring||!r.p.some(p=>Math.abs(p.x-x0)<reach*2&&Math.abs(p.z-z0)<reach*2))continue;for(const sd of r.one?[1,-1]:[1,-1])for(let s=10;s<r.len-10;s+=6){const p=side(r,s,sd,verge(r)+1.5),d=Math.hypot(p.x-x0,p.z-z0);if(p.o>.1||d>reach||b&&d>b.d||!free(p.x,p.z,2.1,r)||items.some(i=>/skip/.test(i.k)&&Math.hypot(i.x-p.x,i.z-p.z)<26))continue;b={...p,d,r}}}
  if(!b)return;const k=['skip_over','skip_over','skip_full','skip_empty'][items.length%4];put(k,b.x,b.z,b.h+(R()-.5)*.12,{c:pick(SKIP)});block(b.x,b.z,b.h,-1.5,1.5,0,.95);return b};
 for(const[x,z]of MARKETS){skip(x,z,130);if(R()<.55)skip(x+40,z+30,130)}
 // tipped waste: local roads of the busy districts, one every few hundred metres at most
 const near=[[-2210,3160],[-4400,-990],[-2700,-900],[-5790,-1010],[-4950,-560],[-4560,-2480],[-5230,1040],[-1000,2760],[-4420,2800]];
 const roads=W.roads.filter(r=>r.c==2&&!r.lift&&!r.one&&r.len>46&&hot(r.p[r.p.length>>1].x,r.p[r.p.length>>1].z)==0).map(r=>[R()+Math.min(1,Math.min(...near.map(n=>Math.hypot(n[0]-r.p[0].x,n[1]-r.p[0].z)))/500),r]).sort((a,b)=>a[0]-b[0]);
 for(const[,r]of roads){if(heaps.length>=(few?60:90))break;for(let t=0;t<5;t++){const s=14+R()*(r.len-28),sd=R()<.5?1:-1,big=r.w>=6&&R()<.4,out=big?-.15:.35,p=side(r,s,sd,out);if(p.o>.05||heaps.some(h=>Math.hypot(h.x-p.x,h.z-p.z)<170))continue;const e=side(r,s,sd,1.5);if(!free(e.x,e.z,1.6,r)||[-4,4].some(d=>{const q=side(r,s+d,sd,1.4);return!free(q.x,q.z,.9,r)}))continue;
   const k=big?'heap_b':R()<.6?'heap_a':'heap_c',L=big?4.2:k=='heap_a'?2.9:1.9,D=big?1.45:k=='heap_a'?1.25:1,H=big?1:k=='heap_a'?.8:.55;put(k,p.x,p.z,p.h,{pile:1});const h={x:p.x,z:p.z,h:p.h,L,D,H,road:{r,s,sd,out}};heaps.push(h);const q=key(h.x,h.z);HG.has(q)?HG.get(q).push(h):HG.set(q,[h]);
   // the high part cannot be ridden over; the rest can, slowly
   block(p.x,p.z,p.h,-L*.45,L*.45,-D*.42,D*.42);const f=side(r,s+(R()-.5)*3,sd,-1.9);put('litter',f.x,f.z,f.h+(R()<.5?Math.PI:0),{flat:1});for(const q of[-1,1])if(R()<.6){const b=side(r,s+q*(L+1.6+R()*1.5),sd,.9+R()*.6);if(free(b.x,b.z,.5,r))put('bags',b.x,b.z,R()*6)}
   (r.avoid||(r.avoid=[])).push({s,sd,half:L+1.5,need:Math.max(0,D-out+.35)});break}}
 // some of the heaps are being cleared: a refuse truck stands past the heap, half on the verge, and its crew is at work round it
 for(const h of heaps){if(sites.length>=(few?9:16))break;const{r,s,sd,out}=h.road;if(sites.some(q=>Math.hypot(q.x-h.x,q.z-h.z)<430))continue;const S=s+sd*(h.L+5.6);if(S<12||S>r.len-12)continue;const p=side(r,S,sd,.1);if(p.o>.05||[-3.6,0,3.6].some(d=>{const q=side(r,S+d,sd,1);return!free(q.x,q.z,1.15,r)}))continue;const q=parkAt.put?.(p.x,p.z,Math.atan2(p.dx*sd,p.dz*sd),'waste','#ffffff');if(!q)continue;
  (r.avoid||(r.avoid=[])).push({s:S,sd,half:5,need:1.75});const c=Math.cos(h.h),sn=Math.sin(h.h),v={k:'clean',n:'Refuse collection',x:h.x,z:h.z,y:height(h.x,h.z),cx:c,cz:-sn,nx:sn,nz:c,w:12,d:5,dir:Math.sign((p.x-h.x)*c-(p.z-h.z)*sn),L:h.L,kerb:out,tail:{x:p.x-p.dx*sd*3.6,z:p.z-p.dz*sd*3.6}};venues.push(v);sites.push(v);const g=side(r,s-sd*(h.L+3.6),sd,.75);if(free(g.x,g.z,.6,r)){put('cart',g.x,g.z,R()*6);addPost(g.x,g.z,.5,height(g.x,g.z),'thing')}}
 // bins on wheels: the estates put them out, the busy districts let them run over
 for(const r of W.roads){if(r.c!=2||r.lift||r.len<40||r.park)continue;const m=r.p[r.p.length>>1],q=hot(m.x,m.z);let s=8+R()*50;for(;s<r.len-8;s+=38+R()*(q==2?70:110)){if(R()>[.40,.55,.8,.3][q])continue;const sd=R()<.5?1:-1,out=verge(r)+.42,p=side(r,s,sd,out);if(p.o>.1||!free(p.x,p.z,.62,r))continue;
   // only where somebody lives or works
   if(![9,17,26].some(d=>collide(p.x+-p.dz*sd*d,p.z+p.dx*sd*d,3).hit))continue;const n=1+(R()<.4)+(R()<.15),c=pick(BIN);for(let i=0;i<n;i++){const b=i?side(r,s+i*.72,sd,out):p;if(i&&!free(b.x,b.z,.34,r))break;const u=R(),k=q==0?u<.45?'bin_over':u<.75?'bin_full':u<.92?'bin_shut':'bin_open':q==1?u<.18?'bin_over':u<.5?'bin_full':u<.88?'bin_shut':'bin_open':u<.05?'bin_over':u<.3?'bin_full':u<.92?'bin_shut':'bin_open';put(k,b.x,b.z,b.h+(R()-.5)*.35,{c:R()<.8?c:pick(BIN)});addPost(b.x,b.z,.31,height(b.x,b.z),'thing');if(k=='bin_over')break}}}
 // manholes: covers in the lanes, and some gaps where a cover should be, on the big roads too
 let open=0,seen=0;for(const r of W.roads){if(r.c<2||r.lift||r.dirt||r.park||r.len<50||r.pump)continue;const m=r.p[r.p.length>>1],q=hot(m.x,m.z);if(q==3)continue;for(let s=20+R()*90;s<r.len-14;s+=70+R()*170){const n=Math.max(1,Math.floor(r.w/3.4+.2)),sd=r.one?-r.w/2+((R()*n|0)+.5)*r.w/n:(R()<.5?-1:1)*r.w*.25,o=sd+(R()-.5)*1.1,p=at(r,s,o);if(p.o>.05||roadsAt(p.x,p.z,.6).some(h=>h.r!==r||h.off>.05))continue;let bad=false;for(const a of[[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]])if(holeAt(p.x+a[0],p.z+a[1])>0)bad=true;if(bad||heaps.some(h=>Math.hypot(h.x-p.x,h.z-p.z)<9))continue;
   const lift=.11+r.c*.012;seen++;put('ring',p.x,p.z,R()*6,{road:lift});if(R()<(r.c>=3?.08:[.11,.05,.02][q])){open++;const i={x:p.x,z:p.z,r:.31,d:.17,a:0,k:1};pits.push(i);addPit(i);put('shaft',p.x,p.z,0,{road:lift+.016});(r.avoid||(r.avoid=[])).push({s,at:o,half:2.2});
     // the cover lies at the kerb, or somebody has put a branch in the hole
     if(R()<.5)put('branch',p.x,p.z,R()*6,{road:lift});else if(R()<.7){const e=Math.sign(o)||1,b=at(r,s+1.5+R()*2,e*(r.w/2+.55));if(free(b.x,b.z,.35,r))put('lid',b.x,b.z,R()*6,{road:.06})}}
   else put('lid',p.x,p.z,R()*6,{road:lift})}}
 return{sites:sites.length,bins:items.filter(i=>/bin/.test(i.k)).length,skips:items.filter(i=>/skip/.test(i.k)).length,heaps:heaps.length,manholes:seen,open}}
// for others who want a prop of their own: src/venues.js puts a heap, a handcart and brooms by the cleaners
export const addProp=put;
const HG=new Map;
// how high the soft edge of a heap stands here, in metres
export function heapAt(x,z){let m=0;const a=Math.floor(x/CELL),b=Math.floor(z/CELL);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const h of HG.get((a+i)*8192+b+j)||[]){const X=x-h.x,Z=z-h.z,c=Math.cos(h.h),s=Math.sin(h.h),u=(X*c-Z*s)/h.L,v=(X*s+Z*c)/h.D;if(Math.abs(u)<1&&Math.abs(v)<1)m=Math.max(m,h.H*(1-u*u)*(1-v*v)*(.75+.25*Math.sin(x*5.1)*Math.sin(z*4.3)))}return m}
export const pitNear=(x,z,d=.42)=>pits.find(p=>Math.abs(p.x-x)<d&&Math.abs(p.z-z)<d);
// drivers keep clear of tipped waste and open manholes: how far to move over (left is minus) and whether to slow down
export function clearOf(r,s,dir,lane,W2,L){if(!r.avoid)return 0;let o=0;for(const a of r.avoid){const d=(a.s-s)*dir;if(d>a.half+13||d<-a.half-L)continue;const m=(a.sd?a.sd*(r.w/2-a.need):a.at)*dir;if(a.sd){if(m<0)continue;/* on the other side of the road */const k=m-(lane+W2+.15);if(k<0)o=Math.min(o,Math.max(k,-(lane+r.w/2-W2-.2)))}else{const e=m-lane;if(Math.abs(e)<W2+.35){/* pass it between the wheels, or beside it */const t=e>0?e-(W2+.4):e+(W2+.4);o=Math.abs(e)<.3?0:clamp(t,-1.5,.9)}}}return o}
// ---------- drawing ----------
let pool=null;const N={bin:40,skip:14,heap:14,litter:14,bags:26,lid:60,ring:60,shaft:14,branch:8,broom:12,cart:6,bags1:8};
async function shapes(url){const b=await bytes(url),n=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),at=4+n,o={};
 for(const k in H){const h=H[k],[p,q,u,c,i]=h.o.map(x=>x+at),g=new T.BufferGeometry,C=new Uint8Array(b,c,h.n*4),K=new Float32Array(h.n),P=new Float32Array(h.n*3),I=new Int16Array(b,p,h.n*3);for(let j=0;j<h.n*3;j++)P[j]=I[j]/32767*h.s;for(let j=0;j<h.n;j++){K[j]=C[j*4+3]/255}const Q=new Uint8Array(h.n*3);for(let j=0;j<h.n;j++)for(let e=0;e<3;e++)Q[j*3+e]=C[j*4+e];
  const Z=new Int8Array(b,q,h.n*4),NN=new Int8Array(h.n*3);for(let j=0;j<h.n;j++)for(let e=0;e<3;e++)NN[j*3+e]=Z[j*4+e];g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(NN,3,true));g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(b,u,h.n*2).slice(),2,true));g.setAttribute('color',new T.BufferAttribute(Q,3,true));g.setAttribute('aM',new T.BufferAttribute(K,1));g.setIndex(new T.BufferAttribute(h.w==2?new Uint16Array(b,i,h.i).slice():new Uint32Array(b,i,h.i).slice(),1));o[k]=g}return o}
function skin(map,nor){const m=patch(new T.MeshStandardMaterial({map,normalMap:nor,vertexColors:true,roughness:1}),{vh:'attribute float aM;',v:`
#ifdef USE_INSTANCING_COLOR
vColor.rgb=color.rgb*mix(vec3(1.),instanceColor.rgb,aM);
#endif
`,rough:'roughnessFactor=clamp(texture2D(normalMap,vNormalMapUv).b,.2,1.);'}),f=m.onBeforeCompile;
 // the blue of the relief picture holds the roughness, so the third part of the normal is worked out
 m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;','vec3 mapN;mapN.xy=texture2D(normalMap,vNormalMapUv).xy*2.-1.;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));'))};return m}
// an open shaft, drawn on a flat disc: the eye is followed down to the wall or to the water at the bottom
function shaft(){return patch(new T.MeshStandardMaterial({color:0xffffff,roughness:.95,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-90}),{vh:'varying vec3 vO;',v:'vO=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;',fh:'varying vec3 vO;',
 col:`vec2 q=vW.xz-vO.xz;float A=.30;if(dot(q,q)>A*A)discard;vec3 V=normalize(vW-cameraPosition);vec2 k=V.xz;float a=max(dot(k,k),1e-5),b=dot(q,k),t=(-b+sqrt(max(0.,b*b-a*(dot(q,q)-A*A))))/a,z=t*max(-V.y,.02);vec2 e=q+k*t;float an=atan(e.y,e.x);vec3 c=vec3(.33,.30,.26)*(.75+.5*texture2D(uNoise,vec2(an*.35,z*.6)+vO.xz*.1).r);
 c*=1.-.45*smoothstep(.03,.0,abs(fract(z/.36)-.5)-.46);float st=smoothstep(.13,.10,abs(sin((an-.9)*.5))*1.4)*step(.55,fract(z/.30));c=mix(c,vec3(.16,.09,.05),st);c*=exp(-z*3.4)*.62;c=mix(c*1.4,c,smoothstep(.0,.05,z));
 if(z>1.15){float r=1.15/max(-V.y,.05);vec2 w=q+k*r;c=vec3(.012,.014,.012)+.02*texture2D(uNoise,w*2.+uTime*.02).r;}c*=1.-.35*uNight;diffuseColor=vec4(c,1.);`,rough:'roughnessFactor=1.;',matte:true})}
export async function makeWaste(scene){const[near,far,map,nor]=await Promise.all([LIGHT?null:shapes('./data/waste.bin'),shapes('./data/waste-s.bin'),new T.TextureLoader().loadAsync(`./data/waste${LIGHT?'-s':''}.webp`),new T.TextureLoader().loadAsync(`./data/waste-n${LIGHT?'-s':''}.webp`)]);map.colorSpace=T.SRGBColorSpace;map.anisotropy=LIGHT?2:8;nor.anisotropy=LIGHT?1:4;
 const m=skin(map,nor),hole=shaft(),disc=new T.CircleGeometry(.31,28).rotateX(-Math.PI/2);pool={};const add=(g,mat,n,sh)=>{const q=new T.InstancedMesh(g,mat,n);q.count=0;q.frustumCulled=false;q.castShadow=sh;q.receiveShadow=true;if(mat===m){q.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3)}scene.add(q);return q};
 far.bags1=bagOf(far.bags);if(near)near.bags1=bagOf(near.bags);
 far.broom=broom(5);if(near)near.broom=broom(8);const wood=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
 for(const k in far){const n=N[k.split('_')[0]]||10;pool[k]={n,near:near?add(near[k],k=='broom'?wood:m,Math.max(4,n*.5|0),!/lid|ring|litter/.test(k)):null,far:add(far[k],k=='broom'?wood:m,n,!!LIGHT&&/bin|skip|heap/.test(k))}}
 pool.shaft={n:N.shaft,near:null,far:add(disc,hole,N.shaft,false)};pool.shaft.far.renderOrder=4;gap=0}
// the street sweeper's broom: a long stick and a fan of palm ribs bound with cord
function broom(n){const P=[],Q=[],C=[],I=[],cy=(x0,y0,z0,r0,x1,y1,z1,r1,c0,c1,sz=1,n_=n)=>{const b=P.length/3;for(let i=0;i<=n_;i++){const a=i/n_*Math.PI*2,s=Math.sin(a),c=Math.cos(a);for(const[x,y,z,r,k]of[[x0,y0,z0,r0,c0],[x1,y1,z1,r1,c1]]){P.push(x+s*r,y,z+c*r*sz);Q.push(s,0,c);C.push(...k)}}for(let i=0;i<n_;i++){const a=b+i*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}};
 cy(0,.40,0,.016,0,1.52,0,.013,[.30,.17,.08],[.42,.26,.14]);cy(0,.36,0,.05,0,.50,0,.022,[.16,.08,.035],[.10,.05,.03]);
 for(let i=0;i<n*4;i++){const a=i*2.4,k=Math.sqrt((i+.5)/(n*4)),x=Math.sin(a)*k,z=Math.cos(a)*k;cy(x*.17,.0+.03*((i*7)%5)/5,z*.05,.004,x*.03,.42,z*.025,.011,[.52,.36,.16],[.34,.21,.09],1,3)}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g}
// one bag out of the pile, for carrying
function bagOf(g){const o=g.clone(),I=g.index.array,n=Math.floor(I.length/3),P=g.attributes.position,keep=[];for(let i=0;i<n;i++){const a=I[i*3];if(P.getX(a)>.24&&P.getX(a)<.8&&P.getZ(a)<.45&&P.getY(a)>.03)keep.push(I[i*3],I[i*3+1],I[i*3+2])}o.setIndex(keep);o.translate(-.45,-.18,-.12);return o}
// brooms and bags in people's hands move every frame
export function updateHeld(){if(!pool)return;const c={broom:0,bags1:0};for(const h of held){const p=pool[h.k],g=p.near||p.far;if(c[h.k]>=g.instanceMatrix.count)continue;E_.set(h.t||0,h.h,h.r||0,'YXZ');M.makeRotationFromEuler(E_).setPosition(h.x,h.y??height(h.x,h.z)+.12,h.z);M.toArray(g.instanceMatrix.array,c[h.k]++*16)}for(const k in c){const p=pool[k],g=p.near||p.far;g.count=c[k];g.visible=c[k]>0;if(c[k])g.instanceMatrix.needsUpdate=true}}
const E_=new T.Euler,X=new T.Vector3,Y=new T.Vector3,Z=new T.Vector3,M=new T.Matrix4,C=new T.Color;
// stand on the ground, or lie on it: long things follow the slope
function lay(i){if(i.m)return i.m;const s=Math.sin(i.h),c=Math.cos(i.h),e=i.pile?1.6:.6,H=(u,v)=>height(i.x+c*u+s*v,i.z-s*u+c*v),up=i.road??(i.flat?.13:i.pile?.06:.05),y=height(i.x,i.z);
 if(/bin|cart|broom|bags|branch/.test(i.k)&&i.k!='branch')X.set(c,0,-s),Z.set(s,0,c);else{X.set(c*2*e,H(e,0)-H(-e,0),-s*2*e).normalize();Z.set(s*2*e,H(0,e)-H(0,-e),c*2*e).normalize()}if(i.tilt){const t=i.tilt;Y.crossVectors(Z,X);Z.multiplyScalar(Math.cos(t)).addScaledVector(Y,Math.sin(t)).normalize()}Y.crossVectors(Z,X).normalize();M.makeBasis(X,Y,Z).setPosition(i.x,y+up,i.z);return i.m=Float32Array.from(M.elements)}
export function updateWaste(x,z,alt,dt){if(!pool)return;if((gap-=dt)>0)return;gap=.35;const far=LIGHT?105:alt>120?0:210,by={};if(alt<260){const n=Math.ceil(far/CELL),a=Math.floor(x/CELL),b=Math.floor(z/CELL);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const q of grid.get((a+i)*8192+b+j)||[]){const d=Math.hypot(q.x-x,q.z-z);if(d<(/lid|ring|shaft|litter|broom/.test(q.k)?Math.min(far,90):far))(by[q.k]||(by[q.k]=[])).push([d,q])}}
 for(const k in pool){if(k=='broom'||k=='bags1')continue;const p=pool[k],L=(by[k]||[]).sort((a,b)=>a[0]-b[0]);let n=0,f=0;for(const[d,q]of L){const g=p.near&&d<48&&n<p.near.instanceMatrix.count?p.near:p.far,i=g===p.far?f++:n++;if(i>=g.instanceMatrix.count){f--;break}g.instanceMatrix.array.set(lay(q),i*16);if(g.instanceColor){C.set(q.c);g.instanceColor.array[i*3]=C.r;g.instanceColor.array[i*3+1]=C.g;g.instanceColor.array[i*3+2]=C.b}}
  for(const[g,c]of[[p.near,n],[p.far,f]])if(g){g.count=c;g.visible=c>0;if(c){g.instanceMatrix.needsUpdate=true;if(g.instanceColor)g.instanceColor.needsUpdate=true}}}}
