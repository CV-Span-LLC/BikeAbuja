// Traffic, people, lamp posts and signs.
import * as T from 'three';
import{mergeGeometries as merge}from'three/addons/utils/BufferGeometryUtils.js';
import{W,height,rng,lerp,clamp,roadsAt,inside,collide,bytes}from'./world.js';
import{addPost,setSigns,eachPost}from'./posts.js';
import{approaches,light}from'./signals.js';
import{patch,U,weld}from'./ground.js';
import{unpackPerson}from'./crowd.js';
import{LIGHT,D as FAR}from'./light.js';
import{pack}from'./list.js';
import{styles,realCar,loadCars,forget,FIRST,LATER,baseOf,sizeOf}from'./cars.js';
import{makePlates}from'./plates.js';
import{freeStand,onSlab}from'./places.js';
import{stoneY}from'./gate.js';
import{lots,drawHoses,inLane}from'./fuel.js';
import{makeParked,updateParked,near as standing,fitParked,standBy}from'./parked.js';
import{holeAt,rutAt}from'./holes.js';
import{clearOf}from'./waste.js';
import{keke,okada,bikeMat,SEATS}from'./bikes.js';
const paint=(g,c,m=0)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3),k=new Float32Array(n).fill(m);const q=new T.Color(c);for(let i=0;i<n;i++)a.set([q.r,q.g,q.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.setAttribute('aM',new T.BufferAttribute(k,1));return g};
const mask={vh:'attribute float aM;',v:`\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb=color.rgb*mix(vec3(1.),instanceColor.rgb,min(aM,1.));\n#endif\n`};
const B=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
const PCOL=['#15171a','#15171a','#1b1d20','#f2f2ef','#ecebe6','#c3c7cb','#c3c7cb','#8d9297','#4a4e53','#5e1418','#1b3157','#b09a70','#23392f'],BIG=['#101214','#101214','#f1f1ee','#8d9297','#c3c7cb','#23262a'],cars=[];
// kind, share of traffic, turning circle, horn
export const KIND=[['camry07',.095,5,0],['corolla03',.085,4.9,0],['camry18',.06,5.1,1],['corolla',.05,4.9,0],['accord07',.07,5,0],['accord18',.04,5.1,1],['crv',.04,5.2,1],['es',.04,5.1,1],['rx',.055,5.3,1],['highlander',.045,5.4,1],['sienna',.035,5.6,0],['benz',.035,4.9,1],['ml',.025,5.4,1],['glc',.02,5.3,1],['bmw3',.03,4.9,1],['x5',.025,5.5,1],['sportage',.03,5.1,1],['p406',.025,4.9,2],['golf',.03,4.7,2],['taxi',.075,4.9,2],['taxi2',.075,4.7,2],['hilux',.05,5.8,3],['prado',.035,5.4,3],['cruiser',.022,5.5,3],['range',.012,5.5,3],['gwagon',.006,5.3,3],['urus',.002,5.5,9],['ghost',.002,5.9,3],['van',.06,6,3],['ferrari',.001,5.6,9],['lambo',.001,5.6,9],['escort',0,5.8,3],['ambulance',0,6,7],['bullion',0,6.6,8],['fire',0,8,6],['police',0,5.8,3],['citybus',.022,8.2,8],['coaster',.038,6.4,6],['waste',.02,8.4,8],['keke',.045,3,4],['okada',.03,2.6,5],['courier',.065,2.6,5],['outrider',0,2.8,5]],NK=KIND.length,KI=Object.fromEntries(KIND.map((k,i)=>[k[0],i])),DIM=[],TOT=KIND.reduce((a,k)=>a+k[1],0);// Sports cars live where the money is: their share of the traffic by district, next to almost none elsewhere.
const POSH={'Maitama':.17,'Asokoro':.17,'Wuse II':.14,'Jabi':.10,'Three Arms Zone':.15,'Central Business District':.07},// the big money also drives these, and there they are a common sight
RICH=['gwagon','gwagon','cruiser','cruiser','prado','prado','range','range','ml','glc','x5','benz','es','urus','ghost'],flashy=k=>k==KI.ferrari||k==KI.lambo,SPC=['#c01018','#c01018','#e8b800','#e9e9e6','#e9e9e6','#0c0d0f','#0c0d0f','#e2570c','#1246a8','#1d6b3c','#8f969c'];
export const posh=(x,z)=>{let a='',b=1e9;for(const q of W.areas){const d=Math.hypot(q.p[0]-x,q.p[1]-z);if(d<b){b=d;a=q.n}}return POSH[a]||0};
export const sporty={d:1e9,x:0,z:0,v:0,vx:0,vz:0};// the nearest sports car on the move, for its engine note
let fleet=[],nodes=new Map,Rr=rng(77);
// which kinds have their body; until then another of about the same build stands in
const has=[],late=k=>!!sizeOf(k)&&!FIRST.includes(baseOf(k)),SEDAN=['camry07','corolla03','p406'].map(k=>KI[k]),TALL=['sportage','camry07','corolla03','sportage','p406'].map(k=>KI[k]);
export const standIn=(t,n)=>{if(has[t])return t;const k=KIND[t][0];if(k=='taxi2')return KI.taxi;const L=DIM[t][2]>1.6?TALL:SEDAN;return L[n%L.length]};
const key=p=>Math.round(p.x*5)+','+Math.round(p.z*5);
const pos=(r,s,dir,lane,o={})=>{let k=0;const P=r.p;while(k<P.length-2&&P[k+1].s<s)k++;const a=P[k],b=P[k+1],l=b.s-a.s||1,t=clamp((s-a.s)/l,0,1);let dx=(b.x-a.x)/l*dir,dz=(b.z-a.z)/l*dir;const f=lerp(a.o,b.o,t);o.dx=dx;o.dz=dz;o.x=lerp(a.x,b.x,t)-dz*lane;o.z=lerp(a.z,b.z,t)+dx*lane;o.y=(f>.3?height(lerp(a.x,b.x,t),lerp(a.z,b.z,t)):height(o.x,o.z))+f+.13;const T=a.tp;if(T&&f>.3&&Math.abs(lane)<=r.w/2){const n=T.length/2-1,q=t*n,i=Math.min(n-1,q|0),g=q-i;o.y=lerp(lerp(T[i*2],T[i*2+2],g),lerp(T[i*2+1],T[i*2+3],g),lane*dir/r.w+.5)-(r.c>=2?.01:-.05)}return o};
// a point that runs ahead of the bike along the road network and picks the straightest way on
export function guide(G,P,L){const lane=()=>G.r.w*.27;
 if(!G||Math.hypot(G.o.x-P.x,G.o.z-P.z)>L+16){let b=null;for(const pad of[0,8,30]){for(const h of roadsAt(P.x,P.z,pad)){if(h.r.c<2||h.r.len<8||Math.abs(h.y-P.y)>2.5)continue;let al=h.dx*Math.sin(P.h)-h.dz*Math.cos(P.h),d=1;if(al<0&&!h.r.one){al=-al;d=-1}const sc=al*2-h.d*.08+h.r.c*.05;if(!b||sc>b.sc)b={sc,r:h.r,s:h.s,dir:d}}if(b)break}if(!b)return null;G={...b,o:{},seen:G?.seen||[]};pos(G.r,G.s,G.dir,lane(),G.o)}
 for(let n=0;n<60&&Math.hypot(G.o.x-P.x,G.o.z-P.z)<L;n++){G.s+=G.dir*.6;
  if(G.s<=0||G.s>=G.r.len){const e=G.dir>0?G.r.p.at(-1):G.r.p[0];let b=null;for(const[r,s]of nodes.get(key(e))||[])for(const d of r.one?[1]:[1,-1]){if(d>0?r.len-s<Math.min(1.5,r.len*.5):s<Math.min(1.5,r.len*.5))continue;if(r===G.r&&d!==G.dir&&r.p[0].s!==s&&r.len-s<1)continue;const g=pos(r,clamp(s+d*2,0,r.len),d,0,{}),al=g.dx*G.o.dx+g.dz*G.o.dz,sc=al*2+(al>.3?r.c*.12:0)+(r.name&&r.name==G.r.name?.3:0)-(G.seen.includes(r.id)?1.6:0)-(r.len<12&&!(nodes.get(key(d>0?r.p.at(-1):r.p[0]))?.length>1)?1:0);if(!b||sc>b.sc)b={sc,r,s:s+d*.6,dir:d}}
   if(b){G.seen.push(G.r.id);if(G.seen.length>14)G.seen.shift();G.r=b.r;G.s=b.s;G.dir=b.dir}else{G.dir*=-1;G.s=clamp(G.s,.1,G.r.len-.1)}}
  pos(G.r,G.s,G.dir,lane(),G.o)}return G}
let PH=false,tiny=[];export const parkCars=(scene,lamps,phone)=>{PH=phone;standBy(standIn);makeParked(scene,fleet,tiny,KIND,DIM,lamps,phone,posh,SPC,RICH.map(k=>KI[k]),[...nodes.values()].filter(a=>a.length<2).map(([[r,s]])=>s>r.len/2?r.p.at(-1):r.p[0]))};let solid=cars;const settle=(P,ph)=>{updateParked(P.x,P.z,ph);solid=standing.length?cars.concat(standing):cars};
export const movers=[];// everything that moves: left out of the long-range shadow map
export function makeTraffic(scene,n,phone){
 // roundabouts: one-way pieces that keep bending the same way on a small radius
 for(const r of W.roads){r.ring=false;if(!r.one||r.c<2||r.len>520||r.len<8||r.p.length<3)continue;let t=0,ab=0;for(let i=1;i+1<r.p.length;i++){const a=r.p[i-1],b=r.p[i],c=r.p[i+1];let d=Math.atan2(c.x-b.x,c.z-b.z)-Math.atan2(b.x-a.x,b.z-a.z);d=Math.atan2(Math.sin(d),Math.cos(d));t+=d;ab+=Math.abs(d)}const R=r.len/Math.max(ab,.01);r.ring=ab>.45&&Math.abs(t)>ab*.9&&R>7&&R<85}
 for(const r of W.roads){if(r.c<2||r.len<.5)continue;for(const p of r.p)if(p.j||p===r.p[0]||p===r.p.at(-1)){const k=key(p);let a=nodes.get(k);a||nodes.set(k,a=[]);a.push([r,p.s])}}
 const inst=(g,mt)=>{if(!g.userData.lean)weld(g);if(LIGHT)pack(g);const N=n+8,q=new T.InstancedMesh(g,mt,N);q.instanceColor=new T.InstancedBufferAttribute(new Float32Array(N*3).fill(1),3);q.frustumCulled=false;q.castShadow=q.receiveShadow=true;q.count=0;g.setAttribute('aSpin',new T.InstancedBufferAttribute(new Float32Array(N*4),4));scene.add(q);return q};
 makePlates(phone);const m=bikeMat(),st=styles(KIND.map(k=>k[0]).filter(k=>!/keke|okada|courier|outrider/.test(k)&&!late(k))),none=new T.MeshBasicMaterial,empty=()=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));g.userData.lean=1;return g},bk={keke:l=>keke(l),okada:l=>okada(l),courier:l=>okada(l,'courier'),outrider:l=>okada(l,'escort')};KIND.forEach(([k],i)=>{const z=late(k)&&sizeOf(k),S=z?{L:z[0],W:z[1],H:z[2]}:st[k]?.S;has[i]=!z;DIM[i]=S?[S.L/2+.1,S.W/2+.06,S.H]:k=='keke'?[1.45,.72,1.85]:[1.08,.40,1.85]});
 fleet=[0,1].flatMap(l=>KIND.map(([k],i)=>has[i]?st[k]?inst(l?st[k].far:st[k].geo,st[k].mat):inst(bk[k](l),m):inst(empty(),none)));movers.push(...fleet);tiny=KIND.map(([k],i)=>!has[i]?{geometry:empty(),material:none}:st[k]?.tiny?{geometry:st[k].tiny,material:st[k].mat}:null);
 for(let i=0;i<n+8;i++)cars.push({slot:i>=n&&i<n+6,unit:i==n+6,stand:i==n+7,t:0,o:{x:1e9,z:1e9,y:0,dx:0,dz:1},dead:true})}
// The other bodies, the commonest first, two files at a time and one body a turn, so the ride stays smooth.
export async function joinCars(idle=()=>new Promise(r=>setTimeout(r,250))){const w=K=>KIND.reduce((a,[k,s])=>baseOf(k)==K?a+s:a,0),todo=LATER().sort((a,b)=>w(b)-w(a)),tries={};let busy=Promise.resolve();
 const fit=async K=>{for(let i=0;i<NK;i++){const k=KIND[i][0];if(has[i]||baseOf(k)!=K)continue;await idle();const c=realCar(k);if(!c)continue;if(LIGHT)[c.geo,c.far,c.tiny].forEach(pack);[c.geo,c.far].forEach((g,l)=>{const q=fleet[i+l*NK],old=q.geometry;g.setAttribute('aSpin',old.attributes.aSpin);q.geometry=g;q.material=c.mat;old.deleteAttribute('aSpin');old.dispose()});fitParked(i,[c.geo,c.far,c.tiny],c.mat);has[i]=true}forget(K)};
 const run=async()=>{for(let K;K=todo.shift();){if(await loadCars([K]))await(busy=busy.then(()=>fit(K)));else if((tries[K]=(tries[K]||0)+1)<4){await new Promise(r=>setTimeout(r,4000));todo.push(K)}}};await Promise.all([run(),run()]);performance.mark('all cars')}
const M4=new T.Matrix4,Q=new T.Quaternion,E=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3,ONE=new T.Vector3(1,1,1),C=new T.Color;let started=false;
// ---------- traffic ----------
// Vehicles steer like vehicles: a point runs ahead along the lane and the body chases it with a limited turning circle.
// Each one looks down its own path for people, bikes, other vehicles and red lights, and brakes in time. A last check
// refuses any movement that would make two bodies overlap.
export const horns=[];// {x,z,t} filled each frame, played by the sound engine
const hoot=c=>c.cv&&(conv.kind=='vip'||conv.kind=='bullion')?10:KIND[c.t][3];
const lanes=r=>{const n=Math.max(1,Math.floor(r.w/3.4+.2));return r.one?[...Array(n)].map((_,i)=>-r.w/2+(i+.5)*r.w/n):[r.w*.25]};
const pt=(r,s,dir,lane,o)=>{let k=0;const P=r.p;while(k<P.length-2&&P[k+1].s<s)k++;const a=P[k],b=P[k+1],l=b.s-a.s||1,t=clamp((s-a.s)/l,0,1);o.dx=(b.x-a.x)/l*dir;o.dz=(b.z-a.z)/l*dir;o.x=lerp(a.x,b.x,t)-o.dz*lane;o.z=lerp(a.z,b.z,t)+o.dx*lane;return o};
const tA={},tB={};
// where a vehicle leaves road r: at its end, or by turning off at a junction on the way
const leg=(r,dir,lane,s)=>{const L={r,dir,lane,s,e:dir>0?r.len:0},ps=dir>0?r.p:[...r.p].reverse(),k=r.ring?.42:.13;for(const p of ps){if(!p.j||(p.s-s)*dir<14||(L.e-p.s)*dir<6)continue;if(Rr()<k&&(nodes.get(key(p))||[]).some(q=>q[0]!==r&&!(q[0].one&&q[0].len-q[1]<3))){L.e=p.s;break}}return L};
function addLeg(c){if(c.cv){const i=c.li+c.q.length;if(i>=conv.legs.length){const t={q:[conv.legs.at(-1)]};if(!addLeg(t))return false;const L=t.q[1];L.lane=cvLane(L.r);conv.legs.push(L)}c.q.push({...conv.legs[i]});return true}
 const L=c.q.at(-1),r0=L.r,e=r0.p.find(p=>p.s==L.e)||(L.dir>0?r0.p.at(-1):r0.p[0]),o=pt(r0,L.e,L.dir,L.lane,tA),opt=[],mid=L.e>0&&L.e<r0.len;
 for(const[r,s]of nodes.get(key(e))||[]){if(r===r0&&s==e.s||mid&&r===r0)continue;for(const d of r.one?[1]:[1,-1]){if(d>0?r.len-s<Math.min(3,r.len*.5):s<Math.min(3,r.len*.5))continue;const g=pt(r,clamp(s+d*2,0,r.len),d,0,tB),al=g.dx*o.dx+g.dz*o.dz;if(al>-.35)opt.push([r,s,d,.12+Math.max(0,al)*(r.c/3)])}}
 // a long bus stays on the wide roads while it can
 if(c.L>5&&opt.some(o=>o[0].c<3)){const w=opt.filter(o=>o[0].c>2);if(w.length||mid){opt.length=0;opt.push(...w)}}
 if(!opt.length){if(mid){c.q.push(leg(r0,L.dir,L.lane,L.e));return true}if(r0.one)return false;c.q.push(leg(r0,-L.dir,L.lane,L.e));return true}
 let t=Rr()*opt.reduce((a,b)=>a+b[3],0),k=0;while(k<opt.length-1&&(t-=opt[k][3])>0)k++;const[r,s,d]=opt[k];let lane=null,bd=1e9;for(const l of lanes(r)){const g=pt(r,clamp(s+d*2,0,r.len),d,l,tB),q=Math.hypot(g.x-o.x,g.z-o.z)+Rr()*1.2;if(q<bd){bd=q;lane=l}}c.q.push(leg(r,d,lane,s));return true}
// ---------- the convoy, and the rarer ones ----------
// Now and then a VIP convoy comes through: two police outriders, an escort pick-up with its siren on, then a Land Cruiser,
// a Lexus with the VIP, and a closing Prado. It keeps to the middle, does not stop at lights, and others pull over.
// Much less often it is an ambulance, a bullion van between two police pick-ups, or a fire engine. Each has its own siren.
// who: vehicle, sidestep, colour, plate. gap: metres behind the first. v: pace. lead: which one carries the siren.
const EV={
 vip:{who:[['outrider',-.75,'#f4f4f0'],['outrider',.75,'#f4f4f0'],['escort',0,'#1a2a4a'],['cruiser',0,'#0d0f11'],['gwagon',0,'#0d0f11'],['prado',0,'#0d0f11']],gap:[0,4.5,12,21.5,31,40.5],v:1,lead:2},
 ambulance:{who:[['ambulance',0,'#f1f1ee']],gap:[0],v:1.05,lead:0},
 bullion:{who:[['escort',0,'#1a2a4a'],['bullion',0,'#dfe0da',124],['escort',0,'#1a2a4a']],gap:[0,10.5,21],v:.92,lead:0},
 fire:{who:[['fire',0,'#b8121a']],gap:[0],v:.9,lead:0},
 patrol:{who:[['police',0,'#0c0e12']],gap:[0],v:.6,lead:0}};// not a convoy: it only starts out like one (startPatrol)
let bag=[];const draw=()=>{if(!bag.length)bag=['ambulance','bullion','fire'].sort(()=>Math.random()-.5);return bag.pop()};
export const conv={kind:'vip',E:EV.vip,rare:120+Math.random()*120,on:false,t:50,legs:[],cars:[],x:0,z:0,v:0,near:1e9,n:0};
// Stand a vehicle on the drawn road: sample under both axles (and both sides when it is close), take height and tilt from that.
const under_=(x,z,y0)=>{let y=-1e9,e=-1e9;for(const h of roadsAt(x,z,.8)){if(h.r.c<1)continue;const t=h.y+(h.r.c>=2?.14:.08);if(Math.abs(t-y0)>.9)continue;if(h.d>h.r.w/2)e=Math.max(e,t);else y=Math.max(y,t)}return y>-1e8?y:e>-1e8?e:Math.abs(height(x,z)-y0)<.9?height(x,z)+.05:y0};
const ride=(c,ds,fine)=>{const s=Math.sin(c.h),k=Math.cos(c.h),e=c.L*.62,w=c.W*.8,y0=c.gy===undefined?c.o.y:c.gy,at=(u,l)=>under_(c.sx+s*u+k*l,c.sz+k*u-s*l,y0);let f,r,z=0;
 if(fine&&!c.two){const a=at(e,w),b=at(e,-w),d=at(-e,w),g=at(-e,-w);f=(a+b)/2;r=(d+g)/2;z=Math.atan2((a+d-b-g)/2,2*w)}else{f=at(e,0);r=at(-e,0)}
 let y=Math.max((f+r)/2,at(0,0)-.03);if(Math.abs(y-c.o.y)>1.6)y=c.o.y;const new_=c.gy===undefined,q=(a,b,n)=>new_?b:lerp(a,b,1-Math.exp(-ds*n));c.gy=q(c.gy,y,y>c.gy?6:3);c.rx=q(c.rx,-Math.atan2(f-r,2*e),3);c.rz=q(c.rz,z,3);c.sy=c.gy+.005};
const cvLane=r=>r.one?lanes(r)[0]:r.w*.05,CVV=[0,0,11,13,15,17.5];
export function startConvoy(P,kind='vip'){if(conv.on||EV[kind].who.some(w=>!has[KI[w[0]]]))return false;conv.kind=kind;conv.E=EV[kind];const near=roadsAt(P.x,P.z,16).filter(h=>h.r.c>=2&&h.r.len>12&&Math.abs(h.y-P.y)<3).sort((a,b)=>(a.r.c<3)-(b.r.c<3)||a.d-b.d);for(const own of near)if(routeConvoy(P,own))return true;return false}
function routeConvoy(P,own){const al=own.dx*Math.sin(P.h)-own.dz*Math.cos(P.h)>0?1:-1;
 for(const dir of own.r.one?[1]:Rr()<.6?[al,-al]:[-al,al]){const D=175;let r=own.r,d=dir,need=D-(d>0?own.s:r.len-own.s),legs=[{r,dir,s:d>0?0:r.len,e:d>0?r.len:0}];
  for(let g=0;need>0&&g<30;g++){const n0=d>0?r.p[0]:r.p.at(-1),o={...pt(r,d>0?Math.min(1,r.len/2):Math.max(r.len-1,r.len/2),d,0,{})};let b=null;for(const[q,qs]of nodes.get(key(n0))||[]){if(q===r||q.c<2)continue;for(const e of q.one?[1]:[1,-1]){if((e>0?qs:q.len-qs)<3)continue;const h=pt(q,clamp(qs-e*2,0,q.len),e,0,tB),a=h.dx*o.dx+h.dz*o.dz;if(a<.3)continue;const sc=a*2+q.c*.1;if(!b||sc>b.sc)b={sc,q,qs,e}}}
   if(!b)break;legs.unshift({r:b.q,dir:b.e,s:b.e>0?0:b.q.len,e:b.qs});need-=b.e>0?b.qs:b.q.len-b.qs;r=b.q;d=b.e}
  const total=D-Math.max(0,need);if(total<100)continue;let skip=-Math.min(0,need);// metres of the first leg behind the tail
  for(const L of legs)L.lane=cvLane(L.r);const put=[];for(const g of conv.E.gap){let q=skip+48-g,i=0,L=legs[0],l=Math.abs(L.e-L.s);while(q>l&&legs[i+1]){q-=l;L=legs[++i];l=Math.abs(L.e-L.s)}const s=L.s+L.dir*Math.min(q,l-.5);put.push({i,s,o:{...pos(L.r,s,L.dir,L.lane,{})}})}
  if(Math.hypot(put[0].o.x-P.x,put[0].o.z-P.z)<60)continue;
  conv.legs=legs;conv.cars=cars.filter(c=>conv.E===EV.patrol?c.unit:c.slot).slice(0,put.length);conv.cars.forEach((c,k)=>{const p=put[k];const w=conv.E.who[k];c.t=KI[w[0]];[c.L,c.W]=DIM[c.t];c.cv=true;c.k=k;c.two=c.t>=KI.keke;c.fast=1;c.li=p.i;c.s=p.s;c.q=[{...legs[p.i]}];c.o=p.o;c.h=Math.atan2(p.o.dx,p.o.dz);c.sx=p.o.x;c.sz=p.o.z;c.gy=undefined;c.sy=p.o.y;c.col=w[2];c.pl=(w[3]||128)+(k*3+Math.floor(Rr()*4))%4;c.dead=false;c.v=c.want=CVV[L0(c).c]*.9*conv.E.v;c.jam=c.pw=c.back=c.n=c.idle=0;c.slip=null;c.dodge=w[1];c.saw=false;c.hc=1;c.over=0;c.by=null;c.wait=0});
  for(const c of cars)if(!c.slot&&!c.unit&&!c.stand&&!c.dead&&conv.cars.some(k=>Math.hypot(k.sx-c.sx,k.sz-c.sz)<10))c.dead=true;conv.on=true;conv.n++;return true}return false}
const L0=c=>c.q[0].r;
// ---------- the police (what the officers do: police.js) ----------
// A patrol pick-up sets out from where a convoy would, then drives like everyone else: its own lane, red lights, no siren, and slower.
export const patrol=()=>cars.find(c=>c.unit&&!c.dead),laneOf=r=>lanes(r).at(-1);
export function startPatrol(P){if(conv.on||!has[KI.police]||patrol())return false;const was={...conv};let ok=false;conv.E=EV.patrol;for(const own of roadsAt(P.x,P.z,16).filter(h=>h.r.c>=2&&h.r.len>12&&Math.abs(h.y-P.y)<3).sort((a,b)=>a.d-b.d))if(ok=routeConvoy(P,own))break;
 if(ok){const c=conv.cars[0];c.q=conv.legs.slice(c.li).map(L=>({...L,lane:laneOf(L.r)}));c.cv=c.met=false;c.fast=.78;c.dodge=0;pos(c.q[0].r,c.s,c.q[0].dir,c.q[0].lane,c.o);c.sx=c.o.x;c.sz=c.o.z;c.want=c.v}
 Object.assign(conv,was);return ok}
// the road check: cars in its lane slow down, and some of them have to stop at the line until the officer lets them go
export const check={on:false,work:false,n:0,r:null,dir:1,s:0,lane:0,c:null,g:1e9,pass:1e9};
export function parkHilux(o){const c=cars.find(c=>c.stand);if(!c||!has[KI.police])return false;c.t=KI.police;[c.L,c.W]=DIM[c.t];Object.assign(c,{q:[{r:check.r,dir:check.dir,lane:check.side,s:0,e:check.r.len}],o:{...o},s:0,h:Math.atan2(o.dx,o.dz),sx:o.x,sz:o.z,sy:o.y,gy:undefined,rx:0,rz:0,col:'#0c0e12',pl:29,v:0,want:0,n:0,two:false,fast:1,dodge:0,jam:0,wait:0,over:0,back:0,idle:0,slip:null,by:null,fuel:null,cv:false,dead:false});c.gy=footY(o.x,o.z);return true}
function checkStop(c,D){const K=check;let L=c.q[0],i=0,s=c.s-L.dir*c.pd[1],base=0;for(let k=0;k<4&&L;k++){if(L.r===K.r&&L.dir==K.dir&&Math.abs(L.lane-K.lane)<1.2&&(L.e-K.s)*L.dir>0){const g=base+(K.s-s)*L.dir;if(g<c.L-1.5||g>60)return;if(c.ck!==K.n){c.ck=K.n;c.go=Rr()<(c.two?.8:.3)?1:0}
   if(c.go){if(g<32)c.vt=Math.min(c.vt,Math.max(2.6,brakeTo(g-c.L-2,3.2,1.6)));K.pass=Math.min(K.pass,g-c.L);return}
   if(g<K.g){K.g=g;K.c=c}if(g>D+6)return;c.vt=Math.min(c.vt,brakeTo(g-c.L-.4,0,2.6));c.red=true;let m=c.n;while(m>2&&c.pd[m-1]>g)m--;c.n=m;return}
  base+=Math.max(0,(L.e-s)*L.dir);L=c.q[++i];if(L)s=L.s;if(base>70)return}}
function runConvoy(dt,P){conv.rare-=dt;if(!conv.on){conv.t-=dt;if(conv.rare<0){const k=draw();if(startConvoy(P,k))conv.rare=260+Math.random()*220;else{bag.push(k);conv.rare=6}}else if(conv.t<0)conv.t=startConvoy(P)?0:6;return}const L=conv.cars.filter(c=>!c.dead);if(!L.length){conv.on=false;conv.t=conv.kind=='vip'?95+Rr()*90:Math.max(conv.t,40);conv.near=1e9;return}
 const a=L.find(c=>c.k==conv.E.lead)||L[0];conv.x=a.sx;conv.z=a.sz;conv.v=a.v;conv.vx=Math.sin(a.h)*a.v;conv.vz=Math.cos(a.h)*a.v;conv.near=Math.min(...L.map(c=>Math.hypot(c.sx-P.x,c.sz-P.z)));
 // everyone ahead or alongside moves to their right-hand edge and slows down
 for(const c of cars){if(c.dead||c.cv)continue;for(const k of L){const dx=c.sx-k.sx,dz=c.sz-k.sz;if(dx*dx+dz*dz>14400||Math.abs(c.sy-k.sy)>2.6)continue;const s=Math.sin(k.h),q=Math.cos(k.h),u=dx*s+dz*q;if(u>-7&&Math.abs(dx*q-dz*s)<11&&Math.abs(Math.cos(c.h-k.h))>.7){c.over=1.4;break}}}}
// point on the route, d metres beyond the lead point
function peek(c,d,o){let i=0,L=c.q[0],s=c.s;for(let n=0;n<12;n++){const rem=Math.max(0,(L.e-s)*L.dir);if(d<=rem)return pt(L.r,s+L.dir*d,L.dir,L.lane+(c.dodge||0),o);d-=rem;if(!c.q[++i]&&!addLeg(c))return null;L=c.q[i];s=L.s}return null}
export const overlap=(ax,az,ah,al,aw,bx,bz,bh,bl,bw)=>{const dx=bx-ax,dz=bz-az,R=al+aw+bl+bw;if(dx*dx+dz*dz>R*R)return false;const s1=Math.sin(ah),c1=Math.cos(ah),s2=Math.sin(bh),c2=Math.cos(bh),f=Math.abs(s1*s2+c1*c2),g=Math.abs(s1*c2-c1*s2);return Math.abs(dx*s1+dz*c1)<al+bl*f+bw*g&&Math.abs(dx*c1-dz*s1)<aw+bl*g+bw*f&&Math.abs(dx*s2+dz*c2)<bl+al*f+aw*g&&Math.abs(dx*c2-dz*s2)<bw+al*g+aw*f};
// ---------- buying fuel (lanes and pumps: fuel.js) ----------
const inBay=b=>cars.filter(c=>!c.dead&&c.fuel?.bay===b&&!c.fuel.out),guests=l=>l.bays.reduce((n,b)=>n+inBay(b).length,0);
// the pump a car can still reach: the front one, or the one behind it when only the front one is taken
const freeBay=l=>{let g=null;for(const b of l.bays){const k=inBay(b);if(!k.length)return{b,i:0};if(k.length==1&&k[0].fuel.i==0&&!g)g={b,i:1}}return g};
const backOn=b=>leg(b.lot.road,b.lot.dir,b.lane,b.outS);
// a passing car decides to turn in
function wantFuel(c){if(c.L>3||c.slot||c.unit||c.cv||c.fuel||c.over>0||c.slip||c.ot||c.v<1.5||c.t==KI.keke)return;for(let i=0;i<2&&c.q[i];i++){const L=c.q[i];for(const l of L.r.fuel||[]){if(l===c.no||l.dir!=L.dir)continue;const b0=l.bays[0],in_=Math.min(...l.bays.map(b=>b.inS*l.dir)),q0=c.q[0],d=i?(q0.e-c.s)*q0.dir+in_-L.s*L.dir:in_-c.s*L.dir;if(d<13||d>48||Math.abs(L.lane-b0.lane)>.4)continue;c.no=l;if(Rr()>(guests(l)<3?.85:.4))return;const g=freeBay(l);if(!g||(g.b.inS-L.s)*L.dir<0||(L.e-g.b.inS)*L.dir<0)return;
   const B={r:g.b.r,dir:1,lane:0,s:0,e:g.b.r.len};c.q=[...c.q.slice(0,i),{...L,e:g.b.inS},B,backOn(g.b)];c.dodge=0;c.fuel={bay:g.b,i:g.i,leg:B,st:0,t:0,w:0};return}}}
// is there a gap in the street for a car that wants to leave?
function gap(c,P,F){const b=F.bay,g=pt(b.lot.road,b.outS,b.lot.dir,b.lane,tA),hurry=F.w>9?.5:1;if(F.w>24)return true;const bad=(x,z,v,co)=>{const dx=x-g.x,dz=z-g.z,f=dx*g.dx+dz*g.dz,l=-dx*g.dz+dz*g.dx;return Math.abs(l)<2&&co>.2&&f<4&&f>-13-v*2.3*hurry};
 for(const k of cars)if(k!==c&&!k.dead&&k.fuel?.bay.lot!==b.lot&&level(k.sy,c.sy)&&bad(k.sx,k.sz,k.v,Math.sin(k.h)*g.dx+Math.cos(k.h)*g.dz))return false;return!bad(P.x,P.z,P.v,Math.sin(P.h)*g.dx-Math.cos(P.h)*g.dz)}
// hold the car at its pump, and again at the edge of the street
function pumpStop(c,D){const F=c.fuel;let L=c.q[0],i=0,s=c.s-L.dir*c.pd[1],base=0;F.g=1e9;for(;L&&L!==F.leg;L=c.q[++i]){base+=Math.max(0,(L.e-s)*L.dir);s=c.q[i+1]?.s}if(!L)return;const p=base+-s;if(F.st==2&&F.go)return;const g=F.g=p+(F.st<2?F.bay.stops[F.i]:F.bay.gate);if(g<-1.5&&F.st==2||g>D+4)return;
 c.vt=Math.min(c.vt,brakeTo(g-.1,0,2.2));if(g<9)c.red=true;let m=c.n;while(m>2&&c.pd[m-1]>g+c.L+1.2)m--;c.n=m}
const toGate=c=>c.fuel.go?0:c.fuel.g??99;
function atPump(c,dt,P){const F=c.fuel;F.lag=Math.max(0,(F.lag||0)-dt);if(F.st==0){if(c.v<.2&&F.g<.9){F.st=1;F.t=(c.two?9:16)+Rr()*16;F.lag=2.2}}else if(F.st==1){if(Math.hypot(c.sx-P.x,c.sz-P.z)<130&&(F.t-=dt)<0)F.st=2}else{if(!F.out&&F.g<F.bay.gate-F.bay.stops[F.i]-c.L*2-.8)F.out=true;if(!F.go&&F.g<1.2){F.w+=dt;if(gap(c,P,F))F.go=true}if(!c.q.includes(F.leg)){F.off=(F.off||0)+dt;if(F.off>1.2){c.fuel=null;return}}}
 if(c.q[0].r.pump){c.idle=c.jam=0;if(c.fuel?.st!=2)c.loop=0;c.over=0;c.slip=null;c.dodge-=clamp(c.dodge,-1.5*dt,1.5*dt)}}
// some cars are already at the pumps when a station comes into range
function seat(P,first){const L=[];for(const l of lots){const d=Math.hypot(l.s.x-P.x,l.s.z-P.z);if(d>(first?9:200)&&d<(first?330:400)&&guests(l)<Math.min(3,l.bays.length+1))L.push(l)}if(!L.length||Rr()<.35)return null;const l=L[Rr()*L.length|0],g=freeBay(l);return g&&Math.hypot(l.s.x-P.x,l.s.z-P.z)>9?g:null}
function sitDown(c,P,g){const b=g.b;c.s=b.stops[g.i];const B={r:b.r,dir:1,lane:0,s:c.s,e:b.r.len},t=standIn(Rr()*17|0,Rr()*9|0);c.q=[B,backOn(b)];c.dodge=0;pos(b.r,c.s,1,0,c.o);const x=c.o.x,z=c.o.z,h=Math.atan2(c.o.dx,c.o.dz);c.t=t;[c.L,c.W]=DIM[t];if(Math.hypot(x-P.x,z-P.z)<5||folk.some(f=>f.on&&overlap(x,z,h,c.L+.2,c.W+.2,f.x,f.z,0,.25,.25))||cars.some(k=>k!==c&&!k.dead&&overlap(x,z,h,c.L+.3,c.W+.2,k.sx,k.sz,k.h,k.L,k.W)))return false;
 Object.assign(c,{h,sx:x,sz:z,sy:c.o.y,gy:undefined,two:false,fast:1,over:0,col:PCOL[Rr()*PCOL.length|0],pl:Rr()*24|0,dead:false,v:0,want:3.4,jam:0,pw:0,back:0,idle:0,asked:0,slip:null,ot:null,sh:0,hop:0,byP:false,n:0,saw:false,hc:1+Rr()*2,by:null,wait:0,no:b.lot,fuel:{bay:b,i:g.i,leg:B,st:1,t:3+Rr()*26,w:0}});return true}
function spawn(c,P,first){c.fuel=c.no=null;{const g=lots.length&&seat(P,first);if(g&&sitDown(c,P,g))return}for(let q=0;q<16;q++){const a=Rr()*6.283,d=first?22+Rr()*300:190+Rr()*180,h=roadsAt(P.x+Math.cos(a)*d,P.z+Math.sin(a)*d,14).filter(h=>h.r.c>=2&&h.r.len>14);if(!h.length)continue;const g=h[Rr()*h.length|0],r=g.r;if(r.c==2&&Rr()<.5)continue;
  const dir=r.one?1:Rr()<.5?-1:1,ls=lanes(r);c.s=clamp(g.s,2,r.len-2);c.q=[leg(r,dir,ls[Rr()*ls.length|0],c.s)];c.dodge=0;pos(r,c.s,dir,c.q[0].lane,c.o);c.h=Math.atan2(c.o.dx,c.o.dz);
  let u=Rr()*TOT;c.t=0;while(c.t<NK-1&&(u-=KIND[c.t][1])>0)c.t++;{const w=posh(c.o.x,c.o.z),u=Rr();if(u<w)c.t=Rr()<.5?KI.ferrari:KI.lambo;else if(u<w*2.7)c.t=KI[RICH[Rr()*RICH.length|0]]}if(!has[c.t])c.t=standIn(c.t,Rr()*9|0);c.fast=flashy(c.t)?1.22:1;[c.L,c.W]=DIM[c.t];c.two=c.t>=KI.keke;c.over=0;const x=c.o.x,z=c.o.z;if(clearOf(r,c.s,dir,c.q[0].lane,c.W,c.L))continue;// not on top of tipped waste or a cleaning crew
  if(Math.hypot(x-P.x,z-P.z)<14||cars.some(k=>k!==c&&!k.dead&&Math.hypot(k.sx-x,k.sz-z)<Math.max(9.5,c.L+k.L+3))||c.L>5&&r.c<3||cars.reduce((m,k)=>m+(k!==c&&!k.dead&&Math.hypot(k.sx-x,k.sz-z)<60),0)>8||folk.some(f=>f.on&&Math.hypot(f.x-x,f.z-z)<4.5)||roadsAt(x,z,0).some(h=>h.r!==r&&h.r.c>1&&Math.abs(h.dx*c.o.dx+h.dz*c.o.dz)<.8))continue;
  c.sx=x;c.sz=z;c.sy=c.o.y;c.gy=undefined;{const k=KIND[c.t][0],pick=a=>a[Rr()*a.length|0];c.col=c.t==KI.ferrari?(Rr()<.7?'#c40d14':pick(SPC)):flashy(c.t)?pick(SPC):/taxi/.test(k)?'#1f7a45':k=='van'?'#eceae2':k=='waste'?pick(['#ffffff','#f1ece4','#ded6cc']):k=='citybus'?pick(['#e2c61f','#b5161d','#b5161d','#1c7a45']):k=='coaster'?pick(['#f3f3ef','#f3f3ef','#ece6d4','#dfe4e6']):k=='courier'?pick(['#c8451b','#e8a21c','#1c7a48','#a3182a','#1b4fae']):/range|cruiser|hilux|prado|gwagon|x5|ml|glc|ghost|highlander/.test(k)?pick(BIG):pick(PCOL);c.pl=/taxi|bus|coaster|waste/.test(k)||k=='van'||k=='keke'?24+(Rr()*4|0):/cruiser|hilux|prado/.test(k)&&Rr()<.3?28+(Rr()*4|0):Rr()*24|0}c.dead=false;c.v=5;c.jam=c.pw=c.back=c.idle=c.asked=0;c.slip=c.ot=null;c.sh=c.hop=0;c.byP=false;c.n=0;c.saw=false;c.hc=1+Rr()*2;c.want=c.fast*[0,0,6.5,9,11.5,13.5][r.c]*(.8+Rr()*.35)*(r.dirt?.62:1-.35*(r.bad||0));return}c.dead=true}
const brakeTo=(gap,vk=0,b=3.4)=>gap<=0?Math.max(0,vk*.8-.2):Math.sqrt(vk*vk+2*b*gap);
// how far along car c's path a disc sits, or Infinity when it is clear of the path
function along(c,x,z,rad){const w=c.W+rad;let best=Infinity;for(let i=0;i+1<c.n;i++){const ax=c.px[i],az=c.pz[i],bx=c.px[i+1]-ax,bz=c.pz[i+1]-az,l=bx*bx+bz*bz||1e-6,t=((x-ax)*bx+(z-az)*bz)/l;if(t<0&&i==0)continue;if(t>1&&i+2<c.n&&t>1.6)continue;const k=clamp(t,0,1),qx=x-ax-bx*k,qz=z-az-bz*k;if(qx*qx+qz*qz<w*w){best=c.pd[i]+(c.pd[i+1]-c.pd[i])*k;break}}return best}
function look(c){const o=c.o;c.px||(c.px=new Float32Array(26),c.pz=new Float32Array(26),c.pd=new Float32Array(26));c.px[0]=c.sx;c.pz[0]=c.sz;c.pd[0]=0;c.px[1]=o.x;c.pz[1]=o.z;let d=c.pd[1]=Math.hypot(o.x-c.sx,o.z-c.sz),n=2;const D=c.L+7+c.v*c.v/5.5+c.v*.6;let e=0,vt=c.want;const h0=Math.atan2(o.x-c.sx,o.z-c.sz);
 for(;n<26&&d<D;n++){e+=2;const g=peek(c,e,tA);if(!g)break;c.px[n]=g.x;c.pz[n]=g.z;d+=Math.hypot(g.x-c.px[n-1],g.z-c.pz[n-1]);c.pd[n]=d;let a=Math.atan2(g.dx,g.dz)-c.h;a=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));if(a>.35){const lim=lerp(8,c.two?4:4.6,clamp((a-.35)/.9,0,1));vt=Math.min(vt,Math.sqrt(lim*lim+5*Math.max(0,d-c.L)))}}
 c.n=n;c.vt=vt;
 // red light on the route: the path ends at the stop line
 c.red=false;let i=0,L=c.q[0],s=c.s-L.dir*c.pd[1],base=0;for(let k=0;k<4&&L;k++){if(!c.cv)for(const a of L.r.sig||[])if(a.d==L.dir&&(L.e-a.s)*L.dir>-1){const g=base+(a.s-s)*L.dir;if(g>c.L-1&&g<D+6){const st=light(a);if(st==2||st==1&&g-c.L>c.v*c.v/8){const gap=g-c.L-.4;c.vt=Math.min(c.vt,brakeTo(gap));c.red=true;let m=c.n;while(m>2&&c.pd[m-1]>g)m--;c.n=m}}}base+=Math.max(0,(L.e-s)*L.dir);L=c.q[++i];if(L)s=L.s;if(base>D)break}
 if(c.fuel)pumpStop(c,D);else if(check.work&&!c.cv&&!c.unit&&!(c.over>0))checkStop(c,D)}
const level=(a,b)=>Math.abs(a-b)<2.6,bikePts=P=>[.62,.05,-.52].map(k=>[P.x+Math.sin(P.h)*k,P.z-Math.cos(P.h)*k]);
// A way past something that will not move: the smallest sidestep, left or right, with nothing standing in it and nobody coming.
function passBy(c,P,live,room=.95){const L=c.q[0],lim=L.r.w/2-c.W-.15,s0=Math.sin(c.h),k0=Math.cos(c.h),was=c.dodge,g={};let best=null;
 // already pointing at the next lane: straight on is enough, once it has backed up
 const turned=Math.abs((c.o.x-c.sx)*-k0+(c.o.z-c.sz)*s0)>1.2;for(const o of[...(turned?[was]:[]),-1.3,1,-1.8,1.5,-2.3,2,-2.8,-3.3,-3.8]){if(L.lane+o<-lim||L.lane+o>lim+.4||L.r.one&&Math.abs(o)>3.4)continue;c.dodge=o;let ok=true;
  for(let d=0;d<15&&ok;d+=1.1){const p=peek(c,d,g);if(!p){ok=d>8;break}const h=Math.atan2(p.dx,p.dz);
   for(const k of live)if(k!==c&&level(k.sy,c.sy)&&overlap(p.x,p.z,h,1.4,c.W+.16,k.sx,k.sz,k.h,k.L,k.W)){ok=false;break}
   if(ok&&bikePts(P).some(b=>Math.hypot(b[0]-p.x,b[1]-p.z)<c.W+room)||ok&&feet.some(f=>f.on&&Math.hypot(f.x-p.x,f.z-p.z)<c.W+.5))ok=false}
  // anyone coming the other way, or up from behind on the side it would move to
  if(ok)for(const k of live){if(k===c||k.v<.8||!level(k.sy,c.sy))continue;const dx=k.sx-c.sx,dz=k.sz-c.sz,f=dx*s0+dz*k0,l=-dx*k0+dz*s0,co=Math.cos(k.h-c.h);if(co<-.4&&f>-4&&f<18+k.v*4.5&&Math.abs(l-o)<k.W+c.W+.5||co>.4&&f<3&&f>-7-k.v*2&&Math.abs(l-o)<k.W+c.W+.3){ok=false;break}}
  if(ok){best=o;break}}
 c.dodge=was;return best===null&&room>.7?passBy(c,P,live,.62):best}
// Where a car stands beside the line of car c: how far ahead of it (f) and how far to its right (l).
const beside=(c,x,z,s,k)=>[(x-c.sx)*s+(z-c.sz)*k,-(x-c.sx)*k+(z-c.sz)*s];
// A free lane next to this one, for a driver held up by something doing kv: nobody alongside, nobody coming up fast, and the longest clear stretch ahead.
function freeLane(c,P,live,kv){const q=c.q[0],ls=lanes(q.r);if(ls.length<2||(q.e-c.s)*q.dir<16)return null;const s=c.o.dx,k=c.o.dz;let best=null,far=0;
 for(const l of ls){const o=l-q.lane;if(Math.abs(o)<1||Math.abs(o)>4.6)continue;const m=o-(c.dodge||0);let room=70,ok=true;
  for(const a of live){if(a===c||!level(a.sy,c.sy))continue;const[f,d]=beside(c,a.sx,a.sz,s,k);if(Math.abs(d-m)>a.W+c.W+.3&&!(a.q[0].r===q.r&&Math.abs(a.q[0].lane-l)<1))continue;
   if(f>0){const g=f-a.L-c.L;if(g<1.5+Math.max(0,c.v-a.v)*1.4){ok=false;break}if(a.v<kv+1)room=Math.min(room,g)}else if(-f-a.L-c.L<1.2+Math.max(0,a.v-c.v)*1.7){ok=false;break}}
  if(ok){const[f,d]=beside(c,P.x,P.z,s,k);if(Math.abs(d-m)<c.W+.7&&(f>0?f<34:-f<c.L+3+Math.max(0,P.v-c.v)*2))ok=false}
  if(ok&&feet.some(p=>{if(!p.on)return false;const[f,d]=beside(c,p.x,p.z,s,k);return f>0&&f<16&&Math.abs(d-m)<c.W+.8}))ok=false;
  if(ok&&room>12&&room>far){far=room;best=l}}
 return best}
// Pass the moving bike without a second lane: how far to pull out, or null while somebody is coming, walking there, or a junction is near.
function pullOut(c,P,live){const q=c.q[0],r=q.r;if(r.ring||r.pump||c.L>4.5&&r.w<7)return null;const s=c.o.dx,k=c.o.dz,[f,l]=beside(c,P.x,P.z,s,k),now=c.dodge||0;if(f<0||f>30||Math.sin(P.h)*s-Math.cos(P.h)*k<.7)return null;
 const at=q.lane+now+l,need=c.W+.66,L0=r.one?-r.w/2+c.W+.15:-r.w/2+c.W+.35,R0=r.w/2-c.W-.1,u=Math.max(2.5,Math.min(c.want,P.v+5)-P.v),t=(f+c.L+3)/u+.8,run=(P.v+u)*t;
 if((q.e-c.s)*q.dir<Math.min(run*.8,38))return null;
 for(const to of[at-need,...(at+need<R0&&(r.one||at<.4)?[at+need]:[])]){if(to<L0||to>R0)continue;const o=Math.min(0,to-q.lane)||(to>q.lane&&to>at?to-q.lane:0),m=o-now;let ok=!(o>0&&r.avoid&&clearOf(r,c.s,q.dir,q.lane+o,c.W,c.L));
  for(const a of live){if(a===c||!level(a.sy,c.sy))continue;const[g,d]=beside(c,a.sx,a.sz,s,k),co=Math.sin(a.h)*s+Math.cos(a.h)*k,w=a.W+c.W;
   // coming the other way: enough road to finish first, with a wider margin far off, where the road may bend
   if(co<-.3){if(g>-3&&g<run+a.v*t+5&&Math.abs(d-m)<w+.35+Math.min(1.6,Math.max(0,g-25)*.05)){ok=false;break}}
   else if(Math.abs(d-m)<w+.25&&(g>0?g<c.L+a.L+4+Math.max(0,P.v+u-a.v)*t&&g>f-1||g<c.L+a.L+1.5:-g<a.L+c.L+1.2+Math.max(0,a.v-c.v)*2)){ok=false;break}}
  if(ok&&feet.some(p=>{if(!p.on)return false;const[g,d]=beside(c,p.x,p.z,s,k);return g>0&&g<Math.min(run,30)&&Math.abs(d-m)<c.W+.75}))ok=false;
  if(ok)return o}
 return null}
// While passing: hold the line until the bike is well behind, and drop back in behind it when the road ahead is no longer clear.
function passing(c,dt,P,live){const a=c.ot,[f]=beside(c,P.x,P.z,c.o.dx,c.o.dz);a.t+=dt;if(f<-c.L-2.6||f>40||a.t>14||c.q[0].r.ring||c.over>0||c.slip||c.cv){c.ot=null;return}
 if(f>c.L+.9&&(a.look=(a.look||0)-dt)<0){a.look=.3;const o=pullOut(c,P,live);if(o===null){c.ot=null;c.hop=1.2}else a.o=o}}
// Somebody stuck for a while sorts it out: a hoot, a word, a little reverse, then round it on the clear side.
export const jam={c:null};// the hold-up nearest to the rider, for people on the pavement who like to help
function sortOut(c,dt,P,live,byP,by,walker){c.rq=!!by&&!byP&&(by.red||by.rq);const queue=by&&!byP&&(by.idle>0||by.slip),free=c.rq||c.cv||c.red||c.over>0||c.back>0||c.wait>0&&!c.slip;
 if(c.slip){const q=c.slip;q.t-=dt;q.run+=c.v*dt;
  // still held up half way: back a bit more, bars over
  q.held=c.v<.15&&!(c.back>0)?(q.held||0)+dt:0;if(q.held>1.6&&(q.n=(q.n||0)+1)<4){q.held=0;c.back=2.6;c.wait=0;q.t=Math.max(q.t,8);const w=c.dodge,o=passBy(c,P,live);c.dodge=w;if(o!==null&&Math.sign(o)==Math.sign(q.o)&&Math.abs(o)>Math.abs(q.o))q.o=o}
 if(q.run>q.far||q.t<0||c.cv||c.over>0){c.idle=q.run>q.far?0:4;c.slip=null}}
 else{c.idle=c.v<.5&&!free?(c.idle||0)+dt:c.v>1?0:c.idle||0;
  if(byP&&c.idle>2.6&&!c.asked){c.asked=1;voice(c,'driver',.8,P)}if(c.v>2)c.asked=0;
  if(c.idle>(queue?15:byP?3:5.5)&&(c.try_=(c.try_||0)-dt)<=0){c.try_=1.2;const o=passBy(c,P,live);if(o!==null){c.slip={o,t:13,run:0,far:13+c.L*2};c.back=c.two?1.4:3.5;c.wait=0;c.jam=0;if(byP&&c.idle>7)voice(c,'driver',.5,P)}}}
 const q0=c.q[0],av=c.slip||c.over>0||!q0.r.avoid?0:clearOf(q0.r,c.s,q0.dir,q0.lane,c.W,c.L),to=c.slip?c.slip.o:c.ot?c.ot.o>0?c.ot.o:Math.min(c.ot.o,av):av;c.av=c.cv?0:av;if(c.slip||c.ot||av&&!c.cv||c.dodge<0&&!c.cv&&!(c.over>0)){const m=(c.slip?2.2:c.ot?2.4:1)*dt;c.dodge+=clamp(to-c.dodge,-m,m);if(Math.abs(c.dodge)<.01)c.dodge=0;if(c.slip||c.ot)pos(c.q[0].r,c.s,c.q[0].dir,c.q[0].lane+c.dodge,c.o)}
 if(c.idle>5&&!c.red){const d=Math.hypot(c.sx-P.x,c.sz-P.z);if(d<30&&(!jam.c||d<jam.d)){jam.c=c;jam.d=d;jam.P=byP}}}
export function updateTraffic(dt,P,on){jam.c=null;let near=1e9;const cnt=fleet.map(()=>0);horns.length=0;sporty.d=1e9;
 runConvoy(dt,P);feet=cops.some(a=>a.on)?[...folk,...cops.filter(a=>a.on)]:folk;for(const c of cars){if(c.slot||c.unit||c.stand){if(!c.dead&&Math.hypot(c.sx-P.x,c.sz-P.z)>420)c.dead=true}else if(c.dead||Math.hypot(c.sx-P.x,c.sz-P.z)>420)spawn(c,P,!started);if(!c.dead){if(!c.stand){wantFuel(c);look(c)}c.yv=1e9;c.yf=null}}
 const live=cars.filter(c=>!c.dead);
 // crossing paths: whoever is nearer the crossing point goes first, the other holds back
 for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){const a=live[i],b=live[j],dx=a.sx-b.sx,dz=a.sz-b.sz;if(dx*dx+dz*dz>2600||!level(a.sy,b.sy))continue;const dh=Math.cos(a.h-b.h);if(dh>(a.q[0].r.ring!=b.q[0].r.ring?.985:.93))continue;const w=a.W+b.W+.35;let da=0,db=0;
   out:for(let u=0;u<a.n&&a.pd[u]<34;u++)for(let v=0;v<b.n&&b.pd[v]<34;v++){const x=a.px[u]-b.px[v],z=a.pz[u]-b.pz[v];if(x*x+z*z<w*w){da=a.pd[u];db=b.pd[v];if(!da&&!db)da=.01;break out}}
   if(!da&&!db)continue;const pa=(da<a.L+1.2?-60:0)+da/Math.max(a.v,2)*4-a.q[0].r.c*1.5-(a.q[0].r.ring?40:0)-a.jam*.8-(a.cv?300:0),pb=(db<b.L+1.2?-60:0)+db/Math.max(b.v,2)*4-b.q[0].r.c*1.5-(b.q[0].r.ring?40:0)-b.jam*.8-(b.cv?300:0),[y,g,d]=pa<=pb?[b,a,db]:[a,b,da];
   if(g.v<.3&&(g.jam>2||y.fuel&&g.still>1.5))continue;const lim=brakeTo(d-y.L-1.6);if(lim<y.yv){y.yv=lim;y.yf=g}}
 const bp=bikePts(P),pv=[Math.sin(P.h)*P.v,-Math.cos(P.h)*P.v];
 for(const c of live){if(c.stand){c.hold=true;ride(c,1,true);const ki=c.t+(Math.hypot(c.sx-P.x,c.sz-P.z)>FAR.car?NK:0),k=fleet[ki];k.geometry.attributes.aSpin.setXYZW(cnt[ki],0,0,-1,c.pl);M4.compose(V.set(c.sx,c.sy,c.sz),Q.setFromEuler(E.set(c.rx,c.h,c.rz)),ONE);k.setMatrixAt(cnt[ki],M4);k.setColorAt(cnt[ki]++,C.set(c.col));continue}const tight=c.jam>2.5||!!c.slip;let walker=false;c.wait=Math.max(0,(c.wait||0)-dt);{const q=c.q[0];c.over=Math.max(0,(c.over||0)-dt);let to=0;if(c.over>0){const ls=q.r.one?lanes(q.r):[];if(ls.length>1){
     // two lanes one way: slip into the right-hand lane when there is a gap, otherwise keep ahead of the convoy until there is
     if(q.lane<ls[0]+.5){const w=ls[1]-q.lane,s=Math.sin(c.h),k=Math.cos(c.h);let ok=c.dodge>.5;if(!ok){ok=true;for(const o of live)if(o!==c&&!o.cv&&level(o.sy,c.sy)){const dx=o.sx-c.sx,dz=o.sz-c.sz,f=dx*s+dz*k,l=dz*s-dx*k;if(l>w-1.5&&l<w+1.5&&f>-9-o.v*.6&&f<11+c.v*.5||Math.abs(l)<1.5&&f>0&&f<8&&o.dodge>.3){ok=false;break}}if(ok&&(P.x-c.sx)*s+(P.z-c.sz)*k>-9&&Math.hypot(P.x-c.sx,P.z-c.sz)<15)ok=false}
      if(ok){to=w;c.vt=Math.min(c.vt,8)}else c.vt=Math.max(c.vt,c.red?0:Math.min(15,conv.v+2))}else c.vt=Math.min(c.vt,6)}
    else{to=Math.max(0,Math.max(q.r.w/2-c.W-.22,2.75-(c.two?.6:0))-q.lane);c.vt=Math.min(c.vt,2.6)}}
   if(c.cv){to=!q.r.one&&q.r.w<7.2?0:conv.E.who[c.k][1];if(c.pw>2.5&&c.v<1){const l=(P.x-c.sx)*-Math.cos(c.h)+(P.z-c.sz)*Math.sin(c.h);c.side=l>0?-1.9:1.9;c.pass=5}if((c.pass=(c.pass||0)-dt)>0)to+=c.side}
   if(c.over>0||c.cv||c.dodge>.76&&!c.ot){const m=2.4*dt;c.dodge+=clamp(to-c.dodge,-m,m)}}
  c.blk=Math.max(0,(c.blk||0)-dt);if(c.slip)c.vt=Math.min(c.vt,3.2);if(c.av)c.vt=Math.min(c.vt,c.q[0].r.c>3?9:5);let v=c.wait>0?0:c.blk>0?Math.max(c.vt,5):Math.min(c.vt,c.yv),hold=c.red,byP=false,slow=0,by=null;const s0=Math.sin(c.h),k0=Math.cos(c.h),R2=(c.pd[c.n-1]+6)**2;
  for(const k of live)if(k!==c&&level(k.sy,c.sy)){const dx=k.sx-c.sx,dz=k.sz-c.sz;if(dx*dx+dz*dz>R2)continue;if(c.fuel?.st==2&&k.fuel?.st==2&&k.fuel.bay.lot===c.fuel.bay.lot&&toGate(k)>toGate(c)+.3)continue;let g=Infinity;const s=Math.sin(k.h),q=Math.cos(k.h),e=k.L-k.W;for(const u of[-e,0,e])g=Math.min(g,along(c,k.sx+s*u,k.sz+q*u,k.W+(tight?-.12:.12))-k.W);if(g==Infinity)continue;const co=s*s0+q*k0,vk=Math.max(0,k.v*co),lim=brakeTo(g-c.L-(tight?.45:1.5),vk);if(lim<v){v=tight?Math.min(lim,1.6):lim;by=k;slow=k.v<c.want*(k.byP?.88:.6)?1:0;if(k.hold)hold=true}if(co<-.6&&g<c.L+7&&c.v<2&&!c.slip&&!c.ot)c.dodge=lerp(c.dodge,.75,1-Math.exp(-dt))}
  const pushy=c.fuel&&c.q[0].r.pump&&c.fuel.pat>3;for(const f of feet)if(f.on&&!pushy){const dx=f.x-c.sx,dz=f.z-c.sz;if(dx*dx+dz*dz>R2||!level(f.y,c.sy))continue;let g=along(c,f.x,f.z,f.cop?.22:c.q[0].r.pump?.3:.55);if(f.cross)g=Math.min(g,along(c,f.x+f.vx*.8,f.z+f.vz*.8,.5),along(c,f.x+f.vx*1.6,f.z+f.vz*1.6,.4));if(g<Infinity){v=Math.min(v,brakeTo(g-c.L-(c.slip?.5:c.q[0].r.pump?.8:1.7),0,3));if(g-c.L<6)hold=walker=true}}
  if(on&&level(P.y,c.sy)){let g=Infinity;for(const[x,z]of bp)g=Math.min(g,along(c,x,z,c.slip?.15:.45));/* where the bike will be soon counts too, but not for a bike that follows: it would seem to be in front, and the driver would brake for nothing */if(P.v>1&&((P.x-c.sx)*s0+(P.z-c.sz)*k0>c.L*.4||pv[0]*s0+pv[1]*k0<P.v*.5)){for(const t of[.5,1])g=Math.min(g,along(c,P.x+pv[0]*t,P.z+pv[1]*t,.3))}
   if(g<Infinity){const vk=Math.max(0,pv[0]*s0+pv[1]*k0),gap=g-c.L-(c.slip?.4:c.ot||c.sh?1.2:P.v<1?3:2.3),rel=Math.max(0,c.v-vk),lim=brakeTo(gap,vk);
     if(!c.saw&&rel>2.2&&rel*rel/(2*Math.max(gap,.4))>2.4&&c.hc<=0){horns.push({x:c.sx,z:c.sz,t:hoot(c),long:1});c.hc=2.2+Rr()*2}c.saw=true;c.sn=0;if(lim<v){v=lim;byP=true;hold=true;slow=P.v<c.want*.88?1:0}}else if((c.sn=(c.sn||0)+dt)>1.2)c.saw=false}
  c.pw=byP&&c.v<.6&&P.v<1?(c.pw||0)+dt:0;c.hc-=dt;if(c.pw>1.8&&c.hc<=0){horns.push({x:c.sx,z:c.sz,t:hoot(c),long:c.pw>7?1:0});c.hc=2.6+Rr()*3.5}
  // held up by something slower: take a free lane, or pull out round the bike when the road is clear. A driver behind the bike decides quickly, and so does the queue behind it
  const L0=c.q[0],tail=byP||!!by?.byP&&by.v<c.want*.88;c.byP=(byP&&slow||tail&&!byP)&&!c.red;c.hop=Math.max(0,(c.hop||0)-dt);c.stuck=slow&&!c.red&&!c.cv&&!c.fuel&&!c.ot&&(!(c.over>0)||c.pw>3)?(c.stuck||0)+dt:0;if(c.ot)passing(c,dt,P,live);
  else if(c.stuck>(tail?.45:1.8)&&!c.hop&&!c.slip&&!(c.back>0)){c.stuck=tail?.2:.8;const l=L0.r.one?freeLane(c,P,live,byP?P.v:by?by.v:0):null;if(l!==null){const m=(L0.lane-l)*clamp((c.v-1.5)/5,0,.85);L0.lane=l;c.sh=(c.sh||0)+m;c.hop=3;c.stuck=0;if(c.v<1&&(byP||by&&Math.hypot(by.sx-c.sx,by.sz-c.sz)-by.L-c.L<4.5))c.back=c.two?.8:2;pos(L0.r,c.s,L0.dir,L0.lane+(c.dodge||0)+c.sh,c.o)}
   else if(byP&&P.v>.8){const o=pullOut(c,P,live);if(o!==null){c.ot={o,t:0};c.stuck=0}}}
  // whoever stands in the way of a car at the filling station steps aside after a moment
  if(c.fuel?.pat>1.2&&c.q[0].r.pump)for(const f of folk)if(f.on){const dx=f.x-c.sx,dz=f.z-c.sz,fw=dx*s0+dz*k0,sd=dx*k0-dz*s0;if(fw>-c.L&&fw<c.L+3&&(Math.abs(sd)<c.W+.75||along(c,f.x,f.z,.6)<Infinity)){if(!(f.way>0)){const q=Math.sign(sd)||1;f.wx=k0*q;f.wz=-s0*q}f.way=.5}}
  if(c.fuel){const F=c.fuel;F.pat=pushy?(F.pat-=dt*.5):walker&&c.v<.3?(F.pat||0)+dt:0;if(pushy){v=Math.min(v,.7);if(F.pat<=3.05)F.pat=c.v>.2?0:6}}
  sortOut(c,dt,P,live,byP,by,walker);if(c.fuel)atPump(c,dt,P);
  c.by=by||(c.touch>0?c.by:null);c.touch=Math.max(0,(c.touch||0)-dt);if(c.cv&&c.v<1.2&&c.by&&!c.by.cv){const k=c.by;if((c.bt=(c.bt||0)+dt)>.4){k.over=1.4;if(Math.cos(k.h-c.h)<-.3){if(!(k.back>0)){k.back=1.9;k.wait=0;c.bt=-1.6}}else k.blk=.6}}else c.bt=0;c.hold=hold;if(c.dodge>0&&c.v>4&&!c.cv&&!c.ot&&!(c.over>0))c.dodge*=Math.exp(-dt*.5);
  const was=c.v;c.v+=clamp(v-c.v,-(v<c.v*.5?8.5:5)*dt,(c.two?2.2:c.fast>1?4:2.5)*dt);if(c.v<.04&&v<.1)c.v=0;c.br=lerp(c.br||0,c.v<was-.8*dt||c.v<.25&&c.fuel?.st!=1?1:0,1-Math.exp(-dt*9));
  // move the body
  let ds=c.v*dt;if(c.back>0){c.back-=dt;ds=-1.1*dt;c.v=0}let dx=c.o.x-c.sx,dz=c.o.z-c.sz,ld=Math.hypot(dx,dz),al=Math.atan2(dx,dz)-c.h;al=Math.atan2(Math.sin(al),Math.cos(al));const cv=(c.back>0&&c.slip?-1:1)*clamp(2*Math.sin(clamp(al,-1.5,1.5))/Math.max(ld,2.2),-1/KIND[c.t][2],1/KIND[c.t][2]);
  const h=c.h+cv*ds,x=c.sx+Math.sin(h)*ds,z=c.sz+Math.cos(h)*ds;let stop=false;
  const worse=(bx,bz)=>Math.hypot(bx-x,bz-z)<Math.hypot(bx-c.sx,bz-c.sz)+1e-6;
  const fresh=(bx,bz,bh,bl,bw)=>overlap(x,z,h,c.L+.03,c.W+.03,bx,bz,bh,bl,bw)&&!overlap(c.sx,c.sz,c.h,c.L+.03,c.W+.03,bx,bz,bh,bl,bw)||overlap(x,z,h,c.L+.01,c.W+.01,bx,bz,bh,bl,bw)&&!overlap(c.sx,c.sz,c.h,c.L+.01,c.W+.01,bx,bz,bh,bl,bw);
  if(ds){for(const k of live)if(k!==c&&level(k.sy,c.sy)&&overlap(x,z,h,c.L+.12,c.W+.08,k.sx,k.sz,k.h,k.L,k.W)&&(worse(k.sx,k.sz)||fresh(k.sx,k.sz,k.h,k.L,k.W))){stop=true;c.by=k;c.touch=1;break}
   if(!stop)for(const f of feet)if(f.on&&level(f.y,c.sy)&&overlap(x,z,h,c.L+.15,c.W+.12,f.x,f.z,0,.24,.24)&&(worse(f.x,f.z)||fresh(f.x,f.z,0,.2,.2))){stop=true;if(c.fuel&&c.q[0].r.pump&&c.fuel.pat!==undefined)c.fuel.pat=Math.max(c.fuel.pat,1.3);break}
   if(!stop&&on&&level(P.y,c.sy)&&overlap(x,z,h,c.L+.12,c.W+.1,P.x,P.z,Math.PI-P.h,.95,.3)&&(worse(P.x,P.z)||fresh(P.x,P.z,Math.PI-P.h,.9,.25)))stop=true}
  if(stop){c.v=0;if(c.back>0&&c.back<2){c.back=0;c.wait=Math.min(c.wait,.5)}}else{c.sx=x;c.sz=z;c.h=h;c.roll=((c.roll||0)+ds/.33)%6.2832}
  c.still=c.v<.3?(c.still||0)+dt:0;c.jam=c.v<.3&&!hold&&!(by&&Math.cos(by.h-c.h)>.94&&by.v>.3)?(c.jam||0)+dt:0;const away0=Math.hypot(c.sx-P.x,c.sz-P.z),ang=P.h+(P.lx||0),seen=P.all||(c.sx-P.x)*Math.sin(ang)-(c.sz-P.z)*Math.cos(ang)>away0*.1;if((c.jam>10||c.loop>.8||c.idle>18)&&(!seen&&away0>25||away0>55)){c.dead=true;c.jam=0;continue}c.nb=Math.max(0,(c.nb||0)-dt);
  // a ring of vehicles each waiting for the next: exactly one of them reverses to open a gap
  if(c.v<.3&&c.by){let k=c.by,n=0,pick=c,ring=c.v<.3;const rank=a=>(a.nb>0?100:0)+(a.q[0].r.ring?10:0)+cars.indexOf(a)*.01;while(k&&k!==c&&n++<14&&!k.dead&&k.v<.3){if(k.back>0||k.wait>0){ring=false;break}if(rank(k)<rank(pick))pick=k;k=k.by}c.loop=ring&&k===c?(c.loop||0)+dt:0;if(c.loop>1.6&&pick===c&&c.nb<=0){c.back=2.4;c.wait=4;c.nb=9;c.loop=0}
   if(c.by&&c.by.back>.3&&Math.cos(c.by.h-c.h)>.7&&!(c.back>0)&&c.nb<=7){c.back=c.by.back;c.wait=c.by.wait;c.nb=8}}else c.loop=0;
  // run the lead point on
  if(c.sh){const m=3.2*dt;c.sh-=clamp(c.sh,-m,m);if(Math.abs(c.sh)<.01)c.sh=0;pos(c.q[0].r,c.s,c.q[0].dir,c.q[0].lane+(c.dodge||0)+c.sh,c.o)}const LA=(c.two?2.8:c.L>3?3+c.L*.75:4.4)+c.v*.22;for(let n=0;n<40&&Math.hypot(c.o.x-c.sx,c.o.z-c.sz)<LA;n++){const L=c.q[0];c.s+=L.dir*.4;if((L.e-c.s)*L.dir<=0){if(!c.q[1]&&!addLeg(c)){if(!seen||away0>60)c.dead=true;else c.v=0;c.s=clamp(c.s,0,L.r.len);break}const pump=c.q.shift().r.pump;c.li++;c.s=c.q[0].s;c.want=c.q[0].r.pump?3.4:lerp(c.want,c.cv?CVV[c.q[0].r.c]*conv.E.v*(c.k?1.12:1):c.fast*[0,0,6.5,9,11.5,13.5][c.q[0].r.c]*(.8+Rr()*.35)*(c.q[0].r.dirt?.62:1-.35*(c.q[0].r.bad||0)),pump?1:.7)}pos(c.q[0].r,c.s,c.q[0].dir,c.q[0].lane+(c.dodge||0)+(c.sh||0),c.o)}
  if(c.dead)continue;
  ride(c,Math.abs(ds),Math.hypot(c.sx-P.x,c.sz-P.z)<70);
  E.set(c.rx-clamp((c.v-was)/Math.max(dt,.001),-6,3)*.0035,c.h,c.rz);const ax=c.sx-P.x,az=c.sz-P.z,away=Math.hypot(ax,az);{let hp=0,hr=0,hy=0;if(away<45&&(c.q[0].r.bad||0)>.1){const s=Math.sin(c.h),q=Math.cos(c.h),f=c.L*.6,w=c.two?0:c.W*.75,D=(u,l)=>(c.q[0].r.dirt?rutAt:holeAt)(c.sx+s*u+q*l,c.sz+q*u-s*l),a=D(f,w),b=D(f,-w),d=D(-f,w),e=D(-f,-w);hp=(a+b-d-e)/(4*f)*.8;hr=(b+e-a-d)/Math.max(1,4*w)*.8;hy=(a+b+d+e)/4}const k=1-Math.exp(-dt*13);c.bp=lerp(c.bp||0,hp,k);c.br2=lerp(c.br2||0,hr,k);c.by2=lerp(c.by2||0,hy,k);E.x+=c.bp;E.z+=c.br2-clamp(cv*c.v*c.v*(c.two?-.09:.006),-.4,.4)}near=Math.min(near,away/(1+c.v*.05));if(c.fast>1&&away<sporty.d){sporty.d=away;sporty.x=c.sx;sporty.z=c.sz;sporty.v=c.v;sporty.vx=Math.sin(c.h)*c.v;sporty.vz=Math.cos(c.h)*c.v}c.fs=lerp(c.fs||0,Math.atan(cv*2.6),1-Math.exp(-dt*6));if(away>30&&!seen)continue;const ki=c.t+(away>FAR.car?NK:0),k=fleet[ki];k.geometry.attributes.aSpin.setXYZW(cnt[ki],c.roll,c.fs,c.br,c.pl||0);M4.compose(V.set(c.sx,c.sy-c.by2,c.sz),Q.setFromEuler(E),ONE);k.setMatrixAt(cnt[ki],M4);k.setColorAt(cnt[ki]++,C.set(c.col))}
 riders.forEach(q=>{q.count=cnt[q.userData.t]});drawHoses(cars,P);started=true;fleet.forEach((k,i)=>{k.count=cnt[i];if(!cnt[i])return;k.instanceMatrix.needsUpdate=true;k.instanceColor.needsUpdate=true;k.geometry.attributes.aSpin.needsUpdate=true});return near}
export function resetTraffic(){started=false;conv.on=false;conv.near=1e9;conv.t=Math.max(conv.t,25);conv.rare=Math.max(conv.rare,45);for(const c of cars)c.dead=true;check.on=check.work=false;for(const a of cops)a.on=false;for(const p of folk){p.on=false;p.first=true}}
// Solid contact for the player's bike: three discs along the bike against every vehicle, person and post nearby.
export function bump(P,x,z){let hit=null,nx=0,nz=0;const s=Math.sin(P.h),q=-Math.cos(P.h),R=.33;
 for(let it=0;it<2;it++)for(const u of[.62,.05,-.56]){
  for(const c of solid)if(!c.dead&&level(c.sy,P.y)){const px=x+s*u,pz=z+q*u,ax=px-c.sx,az=pz-c.sz;if(ax*ax+az*az>(c.L+c.W+.4)**2)continue;const cs=Math.sin(c.h),cc=Math.cos(c.h),f=ax*cs+az*cc,l=ax*cc-az*cs,of=Math.abs(f)-c.L,ol=Math.abs(l)-c.W;if(of>R||ol>R)continue;let ux,uz,d;
    if(of>0&&ol>0){const e=Math.hypot(of,ol);if(e>R)continue;d=R-e;const a=Math.sign(f)*of/e,b=Math.sign(l)*ol/e;ux=cs*a+cc*b;uz=cc*a-cs*b}else if(of>ol){d=R-of;ux=cs*Math.sign(f);uz=cc*Math.sign(f)}else{d=R-ol;ux=cc*Math.sign(l);uz=-cs*Math.sign(l)}
    x+=ux*(d+.005);z+=uz*(d+.005);nx+=ux;nz+=uz;hit='car'}
  for(const f of all_)if(f.on&&level(f.y,P.y)){const ax=x+s*u-f.x,az=z+q*u-f.z,d=Math.hypot(ax,az)||.01,m=R+.24;if(d>=m)continue;x+=ax/d*(m-d+.005);z+=az/d*(m-d+.005);nx+=ax/d;nz+=az/d;hit=hit||'person';f.shove=.9;const sd=Math.sign(ax*-q+az*s)||1;f.sx=q*sd;f.sz=-s*sd}
  eachPost(x+s*u,z+q*u,1.2,P.y,p=>{const ax=x+s*u-p.x,az=z+q*u-p.z,d=Math.hypot(ax,az)||.01,m=.27+p.r;if(d>=m)return;x+=ax/d*(m-d+.005);z+=az/d*(m-d+.005);nx+=ax/d;nz+=az/d;hit=hit||p.kind})}
 if(!hit)return null;const l=Math.hypot(nx,nz)||1;return{x,z,hit,on:Math.max(0,-(nx*s+nz*q)/l),side:(nz*s-nx*q)/l}}
// Is a point inside a vehicle, a person or a trunk? For the camera that follows the bike. A vehicle gaining on the bike (going faster than v) counts a little ahead of itself.
export function inBody(x,y,z,pad=.3,ahead=.4,v=0){for(const c of solid){if(c.dead)continue;const dx=x-c.sx,dz=z-c.sz,g=Math.max(0,(c.v||0)-v)*ahead,R=c.L+pad+g+1;if(dx*dx+dz*dz>R*R||y>c.sy+(DIM[c.t][2]||1.9)+pad||y<c.sy-1)continue;const s=Math.sin(c.h),k=Math.cos(c.h),f=dx*s+dz*k;if(f<c.L+pad+g&&f>-c.L-pad&&Math.abs(dx*k-dz*s)<c.W+pad+.08)return true}
 for(const f of all_)if(f.on&&Math.abs(f.x-x)<.5&&Math.abs(f.z-z)<.5&&y<f.y+1.95+pad*.5&&y>f.y-1)return true;
 let t=false;eachPost(x,z,1,y-1.4,p=>{t=t||Math.hypot(p.x-x,p.z-z)<p.r+.24});return t}
// Looking ahead from the saddle. Everything in the way, where it will be when the bike gets there, becomes a blocked stretch
// across the path; the answer is the smallest sidestep that clears it. curve is how the bike is already turning (1/m, right is plus).
// Returns null when the way is clear, and gap:false when there is no way round.
const ways=[];
export function wayRound(P,curve,cars_=true){const v=Math.max(P.v,1.2),s=Math.sin(P.h),q=-Math.cos(P.h),far=2.6,reach=4+v*far;ways.length=0;
 const add=(x,z,r,vx,vz)=>{const ax=x-P.x,az=z-P.z,u=ax*s+az*q;if(u<-.2)return;const c=v-(vx*s+vz*q);if(c<.6)return;const t=Math.max(0,u-.6-r)/c;if(t>far)return;const d=v*t,l=az*s-ax*q+(vz*s-vx*q)*t-curve*d*d/2;if(Math.abs(l)<6)ways.push([d,l-r-.33,l+r+.33])};
 for(const f of all_)if(f.on&&level(f.y,P.y)&&Math.hypot(f.x-P.x,f.z-P.z)<reach+4)add(f.x,f.z,.24+.26,f.vx,f.vz);
 eachPost(P.x+s*reach/2,P.z+q*reach/2,reach/2+3,P.y,p=>add(p.x,p.z,p.r+.2,0,0));
 for(const c of solid)if(!c.dead&&(cars_||c.parked)&&level(c.sy,P.y)&&Math.hypot(c.sx-P.x,c.sz-P.z)<reach+(c.v||0)*far+4){const a=Math.sin(c.h),b=Math.cos(c.h),e=c.L-c.W,k=c.parked?0:c.v||0;for(const m of e>.5?[-e,0,e]:[0])add(c.sx+a*m,c.sz+b*m,c.W+.38,a*k,b*k)}
 let d0=1e9;for(const w of ways)if(w[1]<0&&w[2]>0)d0=Math.min(d0,w[0]);if(d0>1e8)return null;
 let best=null,cost=1e9;for(const w of ways)for(const c of[w[1]-.01,w[2]+.01]){if(Math.abs(c)>3||ways.some(o=>o[0]<d0+3.5&&c>o[1]&&c<o[2]))continue;
  let k=Math.abs(c)+(c<0?.15:0)-(P.way===Math.sign(c)?.6:0);if(k>=cost)continue;const at=Math.max(1.2,d0),x=P.x+s*at-q*c,z=P.z+q*at+s*c;if(collide(x,z,.35).hit)continue;const on=roadsAt(x,z,-.25).some(h=>Math.abs(h.y-P.y)<1.6);if(!on){if(P.on&&P.on.off>.3)continue;if(P.on)k+=.8}if(k<cost){cost=k;best=c}}
 return best===null?{gap:false,d:d0}:{gap:true,d:d0,to:best}}
// which way out when the bike is held up against something: -1 left, 1 right
export function wayOut(P,lean=0){let b=1,bc=1e9;for(const k of[-1,1])for(const a of[.6,1.1,1.7]){let c=a-(lean===k?1:0)-(P.way===k?.2:0);const h=P.h+k*a,s=Math.sin(h),q=-Math.cos(h);for(const d of[.6,1.3,2.1]){const x=P.x+s*d,z=P.z+q*d;if(collide(x,z,.4).hit)c+=3/d;let t=false;eachPost(x,z,1,P.y,p=>{t=t||Math.hypot(p.x-x,p.z-z)<p.r+.4});if(t||solid.some(o=>!o.dead&&level(o.sy,P.y)&&overlap(o.sx,o.sz,o.h,o.L,o.W,x,z,0,.4,.4))||folk.some(f=>f.on&&Math.hypot(f.x-x,f.z-z)<.6))c+=3/d}if(c<bc){bc=c;b=k}}return b}
// what a careful rider would slow to: used when the bike follows the road by itself
export function carefulSpeed(P){let v=99;const s=Math.sin(P.h),q=-Math.cos(P.h),see=(x,z,r,vk=0,stop=1.6)=>{const ax=x-P.x,az=z-P.z,f=ax*s+az*q,l=Math.abs(ax*q-az*s);if(f>.3&&f<24&&l<r+.55)v=Math.min(v,brakeTo(f-stop-r,vk,3))};
 for(const c of cars)if(!c.dead&&level(c.sy,P.y))for(const u of[-c.L+c.W,0,c.L-c.W])see(c.sx+Math.sin(c.h)*u,c.sz+Math.cos(c.h)*u,c.W,Math.max(0,c.v*(Math.sin(c.h)*s+Math.cos(c.h)*q)),1.5);
 for(const f of feet)if(f.on&&level(f.y,P.y))see(f.x,f.z,.3);
 for(const a of approaches){if(Math.abs(height(a.x,a.z)+a.o-P.y)>2.6)continue;const ax=a.x-P.x,az=a.z-P.z,f=ax*a.dx+az*a.dz;if(f<.2||f>30||a.dx*s+a.dz*q<.75||Math.abs(ax*a.dz-az*a.dx)>a.r.w/2+1)continue;const st=light(a);if(st==2||st==1&&f>P.v*P.v/7)v=Math.min(v,brakeTo(f-1,0,3))}return v}
// ---------- people ----------
const folk=[];let crowd=[],riders=[],feet=folk;
// the two officers on the road at a road check
export const cops=[];
// Skinned walkers: every bone of the baked walk cycle sits in a small float texture, so one draw call animates a crowd.
const SK=`attribute vec4 aB,aBW,aP,aE,aF;uniform highp sampler2D uB;mat4 bn(float f,float b){int y=int(f+.5),x=int(b+.5)*3;vec4 r0=texelFetch(uB,ivec2(x,y),0),r1=texelFetch(uB,ivec2(x+1,y),0),r2=texelFetch(uB,ivec2(x+2,y),0);return transpose(mat4(r0,r1,r2,vec4(0.,0.,0.,1.)));}
 mat4 fr(float f){return bn(f,aB.x)*aBW.x+bn(f,aB.y)*aBW.y+bn(f,aB.z)*aBW.z+bn(f,aB.w)*aBW.w;}
 mat4 SKm;mat4 sk(){mat4 m;if(aP.z<.99||aP.w<.99){float f=fract(aP.x)*FR,a=floor(f);if(aP.y>.99)m=fr(FR);else{m=fr(a)*(1.-f+a)+fr(mod(a+1.,FR))*(f-a);if(aP.y>.01)m=m*(1.-aP.y)+fr(FR)*aP.y;}}
  if(aP.z>.01){float f=fract(aE.x)*RN,a=floor(f);mat4 r=fr(FR+1.+a)*(1.-f+a)+fr(FR+1.+mod(a+1.,RN))*(f-a);m=aP.z>.99?r:m*(1.-aP.z)+r*aP.z;}
  if(aP.w>.01){float a=floor(aE.y+.001),f=aE.y-a;mat4 q=fr(a);if(f>.004)q=q*(1.-f)+fr(a+1.)*f;m=aP.w>.99?q:m*(1.-aP.w)+q*aP.w;}return m;}
 float hdw(){return dot(aBW,step(abs(aB-5.),vec4(.4)));}
 vec3 turn(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
 vec3 pose(vec3 p){vec3 q=(SKm*vec4(p+aF.xyz*FSC*aE.w,1.)).xyz;float w=hdw();if(w>.01&&abs(aE.z)>.01){vec3 h=(SKm*vec4(HD,1.)).xyz;q=h+turn(q-h,aE.z*w);}return q;}`;
// Clothes for hot weather. Shape, colours, fabric and skin tone are chosen per person and kept in a small look-up texture.
const LINEN=['#f6f3ea','#f6f3ea','#efe6d0','#bcd3e6','#d9e6ee','#cfd8c4','#d8c7a8','#b9bfc6','#e9d9e0'],DEEP=['#1f3358','#4b1f2c','#2f4a3a','#5a4630','#31343a'],BRIGHT=['#e4572e','#f3a712','#2a9d8f','#d64078','#3a6ecf','#7cb342','#f4d35e','#8e4fa8','#00a0a8'],SHIRT=['#f7f7f4','#f7f7f4','#cfe0f2','#dfe9d8','#f3dfe2','#e6dcf0','#f6eec9'],TROU=['#20242b','#2a3142','#3b3d40','#6a5f4c','#b7a57f','#56606b','#8a7a5e'],DENIM=['#2b3f5e','#3c5678','#58728f','#1e2a3d'],
 SKIN=['#3a2318','#432a1c','#4d3021','#573726','#613e2b','#6b4530','#754c36','#80543b','#8a5c41','#8f6047','#986a4e'],WAX=[['#16386b','#e9a01b'],['#a3221f','#f1c232'],['#0f5a4a','#f3e2b0'],['#f08a24','#3a1a55'],['#c2185b','#ffe08a'],['#1d6fa3','#ffffff'],['#5d2a7e','#7fd1ae'],['#2c2c2c','#e8b23a'],['#7a1f3d','#8ecae6'],['#0b7a75','#ff9f5a']];
// pattern: 0 plain, 1 stripes, 2 checks, 3 rings, 4 diamonds, 5 flowers, 6 adire, 7 bands
const FITS={kaftan:7,elder:4,senator:7,tee:8,capboy:7,ankara:6,office:8,clerk:5,jeans:7,hijab:8,abaya:6,lady:6,gown:6,trader:4,dress:6,gele:4,modest:7},pick=a=>a[Rr()*a.length|0];
function outfit(k){if(k=='police')return{top:'#0b0d13',pt:9,b:'#ffffff',bot:'#0a0b10',pb:0,head:'#0b0c10',ph:0,trim:'#07080b',emb:0,shoe:.1};const wax=pick(WAX),pt=3+(Rr()*4|0),o={top:pick(LINEN),pt:0,b:'#ffffff',bot:pick(TROU),pb:0,head:pick(BRIGHT),ph:0,trim:pick(['#7a1f1f','#1f3a6b','#2b2b2b','#b8860b','#3f5f46']),emb:0,shoe:Rr()};
 if(k=='kaftan'||k=='senator'||k=='elder'){o.top=Rr()<.7?pick(LINEN):pick(DEEP);o.bot=o.top;o.b=pick(['#c9a24a','#7d8792','#f4f1e6','#5b3a20','#8b1e2b']);o.emb=k=='elder'?.17:Rr()<.75?.034:0;o.head=k=='elder'?pick(['#7a1f2e','#1f3358','#2f4a3a','#c9a24a','#3a2a20']):pick(['#f1ece0','#23406b','#7a2a2a','#2f5a44','#c8b48a']);o.ph=k=='kaftan'?4:0}
 else if(k=='tee'||k=='capboy'){o.top=Rr()<.6?pick(BRIGHT):pick(SHIRT);o.pt=pick([0,0,0,7,1]);o.b=pick(['#ffffff','#20242b','#f4d35e']);o.bot=pick(Rr()<.6?DENIM:TROU);o.head=pick([...BRIGHT,'#f2f2ee','#22252b','#22252b'])}
 else if(k=='ankara'){[o.top,o.b]=wax;o.pt=pt}
 else if(k=='office'){o.top=pick(SHIRT);o.pt=pick([0,0,1,2]);o.b=pick(['#5c7fa8','#8a5a6a','#7f8a92']);o.bot=pick(TROU.slice(0,4));o.shoe*=.4}
 else if(k=='clerk'){o.top=pick(SHIRT);o.pt=pick([0,1,2,2]);o.b=pick(['#3c6ea5','#b0413e','#3f7d5a']);o.trim=pick(['#3a2618','#1b1c1f','#5b4632'])}
 else if(k=='jeans'){o.top=pick([...BRIGHT,...SHIRT]);o.pt=pick([0,0,7,5]);o.b='#ffffff';o.bot=pick(DENIM)}
 else if(k=='hijab'||k=='modest'){o.top=pick([...LINEN,...SHIRT]);if(Rr()<.5){[o.bot,o.b]=wax;o.pb=pt}else o.bot=pick([...TROU,...DEEP]);o.head=pick(['#e8d5c0','#b8c9d9','#d9b8c4','#1f2a44','#5b2a3a','#2f5a50','#c9a77c','#f3efe6','#7a5a7a']);o.trim=o.top}
 else if(k=='abaya'){o.top=pick(['#1c1d22','#2a2038','#3a1f2a','#203a3a','#6b5a4a','#8a7f9a','#c8b6a0']);o.head=pick([o.top,o.top,'#d9c7b2','#8a7f9a','#1c1d22']);o.b='#c9a24a'}
 else if(k=='lady'){o.top=pick(SHIRT);o.bot=pick(['#20242b','#2a3142','#6b1f33','#4a4d55','#8a6a4a']);if(Rr()<.3){[o.bot,o.b]=wax;o.pb=pt}o.trim=pick(['#5b2a1a','#1b1c1f','#b03a2e','#c9a27a'])}
 else{[o.top,o.b]=wax;o.pt=pt;o.head=k=='gele'?pick(['#c9a24a','#b03a5b','#3a6ecf','#5d2a7e','#d8743a']):wax[Rr()*2|0];if(k=='trader'){o.top=pick([...SHIRT,...BRIGHT]);o.pt=0;[o.bot,o.b]=wax;o.pb=pt;o.trim=pick(['#b9bec2','#2f6fb0','#c23b3b'])}else o.trim=k=='dress'?pick(['#3a2618','#1b1c1f',wax[1]]):o.top}
 return o}
let looks=null,CAST0=0;
// people of the places in venues.js (worshippers, players, dancers...): they are told what to do there and only drawn here
export const cast=[],POSE={};let all_=[];
const WOMEN=/jeans|hijab|abaya|lady|gown|trader|dress|gele|modest/;
export function dressCast(a,name,top){let i=crowd.findIndex(K=>K.name==name);a.wish=i<0?[name,top]:null;if(i<0){const s=+WOMEN.test(name),L=crowd.map((K,k)=>K.sex==s&&K.name!='police'?k:-1).filter(k=>k>=0);i=L[a.id%L.length]??0}a.t=i;setLook(a.id,crowd[i].name);if(top){const c=new T.Color(top);looks.image.data.set([c.r,c.g,c.b,0],a.id*LW*4)}}
// move somebody over the ground: legs keep time with the distance covered
export function walkTo(a,x,z,dt,face){const mx=x-a.x,mz=z-a.z,m=Math.hypot(mx,mz),sv=m/Math.max(dt,.001),K=crowd[a.t];a.x=x;a.z=z;a.vx=mx/Math.max(dt,.001);a.vz=mz/Math.max(dt,.001);if(K){a.ph=(a.ph+m/(K.h.travel*a.h))%1;a.rp=(a.rp+m/(K.h.runTravel*a.h))%1}const k=1-Math.exp(-dt*8);a.st=lerp(a.st,sv>.18?0:1,k);a.run=lerp(a.run,clamp((sv-1.7)/1.1,0,1),k);a.y=lerp(a.y,footY(x,z),1-Math.exp(-dt*14));const want=face??(sv>.3?Math.atan2(mx,mz):a.hd),dh=Math.atan2(Math.sin(want-a.hd),Math.cos(want-a.hd));a.hd+=dh*(1-Math.exp(-dt*7));return sv}
export{footY,pos};export const womanly=f=>f.t!==undefined&&crowd[f.t]?.sex==1;export const sayAs=(f,what,odds)=>speak(f,what,odds);
const LW=6,setLook=(i,k)=>{const o=outfit(k),d=looks.image.data,c=new T.Color,put=(j,h,a)=>{c.set(h);d.set([c.r,c.g,c.b,a],(i*LW+j)*4)};put(0,o.top,o.pt);put(1,o.b,.8+Rr()*.7);put(2,o.bot,o.pb);put(3,o.head,o.ph);const u=Rr();put(4,SKIN[u<.12?9+(Rr()*2|0):Rr()*9|0],o.emb);put(5,o.trim,o.shoe);looks.needsUpdate=true};
const DRESS={fh:`varying vec3 vP;varying vec2 vG;uniform highp sampler2D uL;uniform sampler2D uCop;vec3 fab(float id,vec2 p,vec3 a,vec3 b,float s){if(id<.5||id>8.5)return a;float w=clamp(length(fwidth(p))*14.,0.,1.);vec3 c=a,k=b.gbr*.35+a*.25;p/=s;
  if(id<1.5)c=mix(a,b,.75*step(.72,fract(p.x/.034)));else if(id<2.5){vec2 q=step(.62,fract(p/.055));c=mix(a,b,(q.x+q.y)*.38);}
  else if(id<3.5){vec2 q=p/.15;q.x+=.5*step(1.,mod(q.y,2.));q=fract(q)-.5;float r=length(q);c=r<.12?b:r<.19?k:r<.31?mix(a,vec3(1.),.75):r<.36?k:mix(a,b,.35*step(.5,fract((atan(q.y,q.x))*2.5)));}
  else if(id<4.5){vec2 q=abs(fract(p/vec2(.11,.16))-.5);float r=q.x+q.y;c=r<.14?k:r<.26?b:r<.33?mix(a,vec3(1.),.6):a;}
  else if(id<5.5){vec2 q=p/.12;q+=.37*vec2(step(1.,mod(q.y,2.)),0.);vec2 g=fract(q)-.5;float r=length(g),t=atan(g.y,g.x);c=r<.09?b:r<.27+.09*cos(t*5.)?mix(b,vec3(1.),.45):a;}
  else if(id<6.5){vec2 g=fract(p/.19)-.5;float r=length(g)*9.;c=mix(a,mix(a,vec3(.85,.90,.95),.8),smoothstep(.2,.9,.5+.5*sin(r*6.283+2.*texture2D(uNoise,p*.9).r)));}
  else c=mix(a,b,step(.5,fract(p.y/.13)));
  return mix(c,mix(a,b,.35),w);}`,
 col:`{ivec2 R=ivec2(0,int(vG.y+.5));float pt=floor(vG.x+.5);vec4 L4=texelFetch(uL,R+ivec2(4,0),0);vec3 tx=diffuseColor.rgb;float sk=(1.-diffuseColor.a)*2.,lum=tx.g*2.;vec2 pp=vec2(vP.x+vP.z*.9,vP.y);
  if(pt<1.5)diffuseColor.rgb=mix(tx*(texelFetch(uL,R,0).a>8.5&&vP.y<1.35?.05:1.),tx*2.*L4.rgb,clamp(sk,0.,1.));
  else if(pt<2.5){vec4 a=texelFetch(uL,R,0),b=texelFetch(uL,R+ivec2(1,0),0);vec3 c=fab(a.a,pp,a.rgb,b.rgb,b.a);float e=L4.a;if(e>.01&&vP.z>0.&&vP.y>1.52-e*3.2-.2&&vP.y<1.62&&abs(vP.x)<e){vec2 q=vP.xy/.022;float m=max(step(.55,abs(sin(q.x*1.57+sin(q.y*1.57)))),step(e-.008,abs(vP.x)));c=mix(c,b.rgb,.8*m*(1.-clamp(length(fwidth(q))*.5,0.,.7)));}if(a.a>8.5){vec2 q=vP.z<0.?vec2(.5-vP.x/.27,(vP.y-1.31)/.0675):vec2((vP.x-.085)/.088+.5,(vP.y-1.315)/.022);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)c=mix(c,vec3(.78),texture2D(uCop,q).r);}diffuseColor.rgb=c*lum;}
  else if(pt<3.5){vec4 a=texelFetch(uL,R+ivec2(2,0),0),b=texelFetch(uL,R+ivec2(1,0),0);diffuseColor.rgb=fab(a.a,pp,a.rgb,b.rgb,b.a)*lum;}
  else if(pt<4.5){vec4 a=texelFetch(uL,R+ivec2(3,0),0),b=texelFetch(uL,R+ivec2(5,0),0);diffuseColor.rgb=fab(a.a,pp*1.8,a.rgb,b.rgb,1.)*lum;}
  else if(pt<5.5)diffuseColor.rgb=texelFetch(uL,R+ivec2(5,0),0).rgb*lum;
  else if(pt<6.5)diffuseColor.rgb=mix(vec3(.012,.011,.011),vec3(.11,.045,.02),step(.55,texelFetch(uL,R+ivec2(5,0),0).a));
  else if(pt>7.5)diffuseColor.rgb=mix(vec3(.75,.24,.02),vec3(.35,.42,.03),step(.5,fract(L4.r*97.)));
  skn=pt<1.5?clamp(sk,0.,1.):0.;diffuseColor.a=1.;}`,rough:'roughnessFactor=mix(.86,.52,skn);'};DRESS.fh+='float skn=0.;';
const RIDERS=8;
// ---------- people inside the cars ----------
// Twelve of the same detailed people are photographed from eight sides (front to back; the other side is the mirror image)
// when the game loads. The glass shader in cars.js shows these pictures, lined up on a head and a chest shape.
export const CREW=['tee','office','jeans','kaftan','hijab','clerk','lady','senator','ankara','dress','elder','modest'],SIDES=8;
let snap=null;
export function bakeCrew(R,phone,first){const C=phone?128:256,rt=(w,h,o)=>new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,...o}),big=rt(C*SIDES,C*CREW.length,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),one=rt(C*2,C*2,{}),s=new T.Scene,cam=new T.OrthographicCamera(-.42,.42,.42,-.42,.1,6),k=new T.DirectionalLight(0xfff4e6,2.5);k.position.set(.7,1.5,2.2);s.add(k,new T.HemisphereLight(0xdfe9f5,0x6a5848,1.7));
 const qs=new T.Scene,qc=new T.OrthographicCamera(-1,1,1,-1,0,1);qs.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:one.texture}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=texture2D(t,u);}'})));
 snap=(rows,fresh)=>{const col=new T.Color,a0=R.getClearAlpha(),auto=R.autoClear,sh=R.shadowMap.enabled,rt0=R.getRenderTarget();R.getClearColor(col);R.setClearColor(0,0);R.autoClear=false;R.shadowMap.enabled=false;if(fresh){big.scissorTest=false;R.setRenderTarget(big);R.clear()}
 rows.forEach(row=>{const L=crowd.filter(q=>q.sex==+WOMEN.test(CREW[row])&&q.name!='police'),K=crowd.find(q=>q.name==CREW[row])||L[row%L.length],name=K.name,src=K.lod[0],q=new T.InstancedMesh(src.geometry,src.material,1),g=src.geometry.attributes,hd=K.h.head;setLook(first+row,name);q.frustumCulled=false;q.setMatrixAt(0,new T.Matrix4);g.aT.setX(0,first+row);g.aP.setXYZW(0,0,1,0,0);g.aE.setXYZW(0,0,0,0,0);g.aT.needsUpdate=g.aP.needsUpdate=g.aE.needsUpdate=true;s.add(q);
  for(let i=0;i<SIDES;i++){const a=i/(SIDES-1)*Math.PI,y=hd[1]-.08;cam.position.set(hd[0]+Math.sin(a)*3,y,hd[2]+Math.cos(a)*3);cam.lookAt(hd[0],y,hd[2]);R.setRenderTarget(one);R.clear();R.render(s,cam);big.viewport.set(i*C,row*C,C,C);big.scissor.set(i*C,row*C,C,C);big.scissorTest=true;R.setRenderTarget(big);R.render(qs,qc)}s.remove(q);q.dispose()});
 R.setRenderTarget(rt0);R.setClearColor(col,a0);R.autoClear=auto;R.shadowMap.enabled=sh};snap(CREW.map((_,i)=>i),true);U.crew.value=big.texture}
// the other clothes, fetched while riding
let dressMore=null,looksMap=null;export const peopleMap=()=>looksMap;
export async function joinPeople(idle=()=>new Promise(r=>setTimeout(r,200))){for(let i=0;i<4;i++)try{await dressMore(idle);performance.mark('all people');return}catch(e){console.warn('more people',e.message);if(crowd.length>6)return;await new Promise(r=>setTimeout(r,4000))}}
export async function makePeople(scene,n,phone){CAST0=n+RIDERS*4+CREW.length;const ROWS=CAST0+(phone?34:72),rowsL=ROWS+2;for(let i=CAST0;i<rowsL;i++)(i<ROWS?cast:cops).push({id:i,on:false,x:1e9,z:1e9,y:0,vx:0,vz:0,ph:0,rp:0,st:1,run:0,pw:0,pose:0,yaw:0,h:1,hd:0,fear:0,shove:0});looks=new T.DataTexture(new Float32Array(LW*rowsL*4),LW,rowsL,T.RGBAFormat,T.FloatType);
 const bin=async f=>{const buf=await bytes('./people/'+f+'.bin'),L=new DataView(buf).getUint32(0,true);return[buf,JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,L))),4+L]};
 const[[buf,h,o],map]=await Promise.all([bin('first'),new T.TextureLoader().loadAsync(`./people/people-s.webp`).then(t=>{if(!phone)return t;const c=document.createElement('canvas');c.width=2048;c.height=1024;c.getContext('2d').drawImage(t.image,0,0,2048,1024);return new T.CanvasTexture(c)})]);
 map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=8;map.premultiplyAlpha=false;looksMap=map;const uL={value:looks},uCop={value:copText()};
 const sex=h.sex.map(x=>{const bt=new T.DataTexture(Float32Array.from(new Int16Array(buf,o+x.anim,x.rows*h.bones*12),v=>v/8192),h.bones*3,x.rows,T.RGBAFormat,T.FloatType);bt.needsUpdate=true;
  const vh='\n#define FR '+x.frames.toFixed(1)+'\n#define RN '+h.run.toFixed(1)+'\n#define FSC '+h.fs.toFixed(3)+'\n#define HD vec3('+x.head.map(v=>v.toFixed(4)).join(',')+')\n'+SK,extra={uB:{value:bt},uL,uCop};
  return{head:x.head,frames:x.frames,run:h.run,travel:x.travel,runTravel:x.runTravel,m:patch(new T.MeshStandardMaterial({map,roughness:.82,side:T.DoubleSide}),{extra,vh:vh+'attribute float aT;varying vec3 vP;varying vec2 vG;',vn:'SKm=sk();objectNormal=turn(mat3(SKm)*objectNormal,aE.z*hdw());',v:'vP=position;vG=vec2(aF.w*127./8.,aT);transformed=pose(transformed);',...DRESS}),dm:patch(new T.MeshDepthMaterial(),{extra,vh,v:'SKm=sk();transformed=pose(transformed);'})}});
 const wear=(buf,o,f,name=f.name)=>{const S=sex[f.sex];return{name,sex:f.sex,h:S,n:0,lod:f.lod.map(l=>{const g=new T.BufferGeometry();let d=unpackPerson(new Uint8Array(buf),o+l.at,l.n,l.i);if(name=='police')d=beret(d);const A=(k,a,N,norm)=>g.setAttribute(k,new T.BufferAttribute(a,N,norm));A('position',d.pos,3);A('normal',d.nor,4,true);A('uv',d.uv,2,true);A('aB',d.bi,4);A('aBW',d.bw,4,true);A('aF',d.fd,4,true);g.setIndex(new T.BufferAttribute(d.idx,1));
  const N=phone?24:44;g.setAttribute('aP',new T.InstancedBufferAttribute(new Float32Array(N*4),4));g.setAttribute('aE',new T.InstancedBufferAttribute(new Float32Array(N*4),4));g.setAttribute('aT',new T.InstancedBufferAttribute(new Float32Array(N),1));const q=new T.InstancedMesh(g,S.m,N);q.customDepthMaterial=S.dm;q.frustumCulled=false;q.castShadow=q.receiveShadow=true;q.count=0;scene.add(q);movers.push(q);return q})}};crowd=h.fit.map(f=>wear(buf,o,f));crowd.push(wear(buf,o,h.fit.find(f=>f.name=='office'),'police'));for(const a of cops){a.cop=true;a.fit=()=>crowd.findIndex(K=>K.name=='police');a.t=a.fit();setLook(a.id,'police')}
 dressMore=async idle=>{const[b,H,O]=await bin('more');for(const f of H.fit){await idle();crowd.push(wear(b,O,f));const r=CREW.indexOf(f.name);if(r>=0&&snap){await idle();snap([r])}}};
 // people on the motorbikes and in the kekes travel with their vehicle
 const[ok,driver,fare]=SEATS();riders=(await Promise.all([['okada',KI.okada,ok,0],['okada2',KI.courier,ok,1],['okada',KI.outrider,ok,2],['driver',KI.keke,driver,3],['fare',KI.keke,fare,3],['guard',KI.escort,null,2],['guard',KI.police,null,2]].map(async([name,t,at,bank])=>{const[buf,h,o]=await bin(name);let g=new T.BufferGeometry(),nr=new Int8Array(buf,o+h.nor,h.n*4),part=new Float32Array(h.n);for(let i=0;i<h.n;i++)part[i]=Math.round(nr[i*4+3]/8);
  const ps=new Float32Array(buf.slice(o+h.pos,o+h.pos+h.n*12)),rest=ps.map((v,i)=>i%3==1?v+.9:v);g.setAttribute('position',new T.BufferAttribute(ps,3));g.setAttribute('aO',new T.BufferAttribute(rest,3));g.setAttribute('normal',new T.BufferAttribute(nr,4,true));g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(buf,o+h.uv,h.n*2),2,true));g.setAttribute('aG',new T.BufferAttribute(part,1));g.setIndex(new T.BufferAttribute(new Uint16Array(buf,o+h.idx,h.i),1));if(t==KI.keke)g.scale(.9,.9,.9);if(at)g.translate(...at);else{g.scale(.95,.95,.95);g=merge([-1,1].flatMap(s=>(t==KI.police?[-1.32-(s+1)*.3]:[-1.32,-1.98]).map(z=>g.clone().rotateY(s*Math.PI/2).translate(s*.13,1.21,z))))}
  const m=patch(new T.MeshStandardMaterial({map,roughness:.82,side:T.DoubleSide}),{...DRESS,extra:{uL,uCop},vh:`attribute vec3 aO;attribute float aG;attribute vec4 aSpin;varying vec3 vP;varying vec2 vG;`,v:`vP=aO;vG=vec2(aG,${n+bank*RIDERS}.+mod(floor(abs(aSpin.w)*3.+.5),${RIDERS}.));`}),mk=t=>{const q=new T.InstancedMesh(g.clone(),m,1);q.geometry.setAttribute('aSpin',fleet[t].geometry.attributes.aSpin);q.instanceMatrix=fleet[t].instanceMatrix;q.count=0;q.userData.t=t;q.frustumCulled=false;q.castShadow=q.receiveShadow=true;scene.add(q);return q};return[mk(t),mk(t+NK)]}))).flat();movers.push(...riders);
 for(let i=0;i<RIDERS;i++){setLook(n+i,'tee');setLook(n+RIDERS+i,'capboy');setLook(n+RIDERS*3+i,'ankara');setLook(n+RIDERS*2+i,'police')}
 for(let i=0;i<n;i++)folk.push({id:i,on:false,o:{},x:1e9,z:1e9});makeBlobs(scene,n+92+cast.length);Object.assign(POSE,h.poses)}
// what people at work wear
const WEAR_={fuel:['tee','capboy'],suya:['kaftan','elder'],tea:['kaftan'],water:['capboy','tee'],buka:['ankara','trader','gele'],corn:['trader','ankara','hijab'],fruit:['trader','hijab','ankara'],guard:['office'],watch:['office'],pos:['jeans','lady','modest'],vulc:['tee','capboy'],man:['tee','capboy'],flowers:['tee','capboy'],news:['tee','elder'],cane:['elder','kaftan'],clothes:['jeans','lady']},LIN=new T.Color;
const chooseFit=(f,role)=>{const want=WEAR_[role];if(want){const n=want[Rr()*want.length|0],i=crowd.findIndex(K=>K.name==n);if(i>=0){if(f.t!==undefined&&f.has)crowd[f.t].n--;f.has=true;crowd[i].n++;f.t=i;setLook(f.id,n);if(role=='fuel'||role=='watch'){const t=f.stand.o.trim,c=LIN.set(role=='watch'?'#1b2b52':t[0]=='#ffffff'?t[2]:t[0]);looks.image.data.set([c.r,c.g,c.b,0],f.id*LW*4)}return}}let b=0,bs=1e9;crowd.forEach((K,i)=>{const s=(K.n+.4)/FITS[K.name]*(.6+Rr()*.8);if(s<bs){bs=s;b=i}});if(f.t!==undefined&&f.has)crowd[f.t].n--;f.has=true;crowd[b].n++;f.t=b;setLook(f.id,crowd[b].name)};
const V1=new T.Vector3;
// a black beret on the office outfit: a band round the head and soft cloth that hangs to the right. It is skinned to the head like a cap.
function beret(d){const n=d.pos.length/3,o={x:0,z0:9,z1:-9,top:0,n:0},hd=i=>[0,1,2,3].some(k=>d.bi[i*4+k]==5&&d.bw[i*4+k]>200);for(let i=0;i<n;i++)if(hd(i))o.top=Math.max(o.top,d.pos[i*3+1]);for(let i=0;i<n;i++)if(hd(i)&&d.pos[i*3+1]>o.top-.10&&d.pos[i*3+1]<o.top-.055){o.x=Math.max(o.x,Math.abs(d.pos[i*3]));o.z0=Math.min(o.z0,d.pos[i*3+2]);o.z1=Math.max(o.z1,d.pos[i*3+2])}
 const cz=(o.z0+o.z1)/2,rz=(o.z1-o.z0)/2,rx=o.x,N=n>2000?30:14,P=[],I=[],row=[[1.05,-.074,0],[1.075,-.070,0],[1.08,-.046,0],[1.13,-.036,.3],[1.24,-.012,.75],[1.25,.008,1],[1.12,.026,1],[.72,.036,1],[.30,.038,1],[.01,.038,1]];
 for(const[k,y,e]of row)for(let i=0;i<N;i++){const a=i/N*6.2832,s=Math.sin(a),c=Math.cos(a),r=Math.max(0,-s)*e;P.push(s*rx*k-e*.016-r*.022*k,o.top+y-r*k*.050+.012*c*(1-e)+.004*Math.sin(a*3+1)*e*k,cz+c*rz*k-(k>1.1?.004:0))}
 for(let j=0;j<row.length-1;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;I.push(a,b,b+N,a,b+N,a+N)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const q=g.attributes.normal.array,m=P.length/3,cat=(A,a,b)=>{const r=new A(a.length+b.length);r.set(a);r.set(b,a.length);return r};
 // cloth of the shirt for the grain: any point of it will do, the colour comes from the look
 let u=0;while(u<n-1&&Math.round(d.fd[u*4+3]/8)!=2)u++;const fill=(A,k,f)=>{const r=new A(m*k);for(let i=0;i<m;i++)r.set(f(i),i*k);return r};
 return{pos:cat(Float32Array,d.pos,P),nor:cat(Int8Array,d.nor,fill(Int8Array,4,i=>[q[i*3]*127,q[i*3+1]*127,q[i*3+2]*127,0])),uv:cat(Uint16Array,d.uv,fill(Uint16Array,2,()=>[d.uv[u*2],d.uv[u*2+1]])),bi:cat(Uint8Array,d.bi,fill(Uint8Array,4,()=>[5,0,0,0])),bw:cat(Uint8Array,d.bw,fill(Uint8Array,4,()=>[255,0,0,0])),fd:cat(Int8Array,d.fd,fill(Int8Array,4,()=>[0,0,0,32])),idx:cat(Uint16Array,d.idx,I.map(i=>i+n))}}
const copText=()=>{const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,512,128);g.fillStyle='#fff';g.font='800 128px "Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('POLICE',256,70,480);const t=new T.CanvasTexture(c);t.anisotropy=8;return t};
// what is underfoot: carriageway, pavement or bare ground, matching how the roads are drawn
function footY(x,z){let y=height(x,z);y=Math.max(y+onSlab(x,z),stoneY(x,z));for(const h of roadsAt(x,z,2.7)){if(h.off>.5||h.r.c<1)continue;const e=h.d-h.r.w/2,l=e<0?.11+h.r.c*.012:e<.3&&h.r.c>1?.085:e<(h.r.c>=3?2.7:h.r.c==2?1.9:.6)?.05:0;if(l)y=Math.max(y,h.y+l)}return y}
const street=(x,z,r)=>roadsAt(x,z,.15).some(h=>h.r!==r&&h.r.c>1&&h.off<.6);
const ramp=(x,z,r)=>roadsAt(x,z,.4).some(h=>h.r!==r&&h.off>=.6&&h.off<3.6);
let blob=null,blobs=0,under=null,unders=0;
function makeBlobs(scene,n){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(.45,'rgba(0,0,0,.42)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);blob=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.7,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-20}),n);{const N=64,q=document.createElement('canvas');q.width=q.height=N;const k=q.getContext('2d'),im=k.createImageData(N,N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=Math.max(0,Math.abs((i+.5)/N*2-1)-.44)/.56,v=Math.max(0,Math.abs((j+.5)/N*2-1)-.66)/.34,a=Math.max(0,1-Math.hypot(u,v));im.data[(j*N+i)*4+3]=255*.90*a*a*(3-2*a)}k.putImageData(im,0,0);under=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(q),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-20}),90);under.frustumCulled=false;under.count=0;under.renderOrder=3;scene.add(under)}blob.frustumCulled=false;blob.count=0;blob.renderOrder=3;scene.add(blob)}
// somebody who sells, serves or waits at one spot
function post(f,P){const s=freeStand(P,f.first?5:32,105,s=>!folk.some(k=>k!==f&&k.on&&Math.hypot(k.x-s.x,k.z-s.z)<.65)&&!solid.some(c=>!c.dead&&Math.hypot(c.sx-s.x,c.sz-s.z)<c.L+.3&&overlap(c.sx,c.sz,c.h,c.L+.1,c.W+.1,s.x,s.z,0,.3,.3)));if(!s)return false;let b=null;for(const dx of[0,-20,20])for(const dz of[0,-20,20])for(const h of roadsAt(s.x+dx,s.z+dz,14)){if(h.r.c<1||h.off>.3)continue;const P=h.r.p;for(let k=0;k+1<P.length;k++){const a=P[k],c=P[k+1],l=c.s-a.s;if(l<.01)continue;const ux=(c.x-a.x)/l,uz=(c.z-a.z)/l,t=clamp((s.x-a.x)*ux+(s.z-a.z)*uz,0,l),d=Math.hypot(s.x-a.x-ux*t,s.z-a.z-uz*t);if(t>.05&&t<l-.05&&(!b||d<b.d))b={d,r:h.r,s:a.s+t,l:(s.x-a.x)*-uz+(s.z-a.z)*ux}}}if(!b||b.d>45)return false;s.f=f;f.stand=s;f.r=b.r;f.s=b.s;f.side=b.l;f.dir=1;f.x=s.x;f.z=s.z;f.v=0;f.look=s.h;f.call=2+Rr()*3;return true}
const leave=f=>{if(f.stand){f.stand.f=null;f.stand=null}};
function put(f,P){leave(f);const at=f.id%5<2&&post(f,P);for(let q=0;q<5;q++){let x,z;if(at)({x,z}=f);else{const a=Rr()*6.283,d=f.first?10+Rr()*140:70+Rr()*95,h=roadsAt(P.x+Math.cos(a)*d,P.z+Math.sin(a)*d,10).filter(h=>h.r.c>=2&&h.r.c<4&&h.off<.2&&h.r.len>20);if(!h.length)continue;const g=h[0];f.r=g.r;f.s=clamp(g.s,1,g.r.len-1);f.dir=Rr()<.5?-1:1;f.side=(g.r.one||Rr()<.5?1:-1)*(g.r.w/2+(g.r.c>=3?1.05+Rr()*1.1:.95+Rr()*.6));if(g.r.ring)continue;pos(f.r,f.s,1,f.side,f.o);({x,z}=f.o);
  if(street(x,z,null)||ramp(x,z,f.r)||collide(x,z,.4).hit||Math.hypot(x-P.x,z-P.z)<5||folk.some(k=>k!==f&&k.on&&Math.hypot(k.x-x,k.z-z)<1.1)||solid.some(c=>!c.dead&&Math.hypot(c.sx-x,c.sz-z)<(c.parked?3:c.L+1.6)))continue;{let t=false;eachPost(x,z,1,footY(x,z),p=>{t=t||Math.hypot(p.x-x,p.z-z)<p.r+.45});if(t)continue}}
  f.x=x;f.z=z;f.y=footY(x,z);f.ox=f.oz=f.vx=f.vz=0;f.cross=false;f.w=f.way=f.shove=f.give=f.start=f.miss=f.glare=f.run=f.pw=f.yaw=f.fear=f.angry=f.rt=f.cut=0;f.conf=f.help=null;f.seen=false;f.rp=0;f.pr=0;f.sx=f.sz=0;chooseFit(f,f.stand?.role);f.X=null;f.did=null;f.jay=Rr()<.13?3+Rr()*16:0;f.v=at||Rr()<.14&&!inLane(x,z)?0:.95+Rr()*.45;if(!at&&f.first===false&&!(P.v>.7)){/* the rider waits: new passers-by come this way */const o={};pos(f.r,clamp(f.s+3*f.dir,0,f.r.len),1,f.side,o);if(Math.hypot(o.x-P.x,o.z-P.z)>Math.hypot(x-P.x,z-P.z))f.dir*=-1}f.st=f.v?0:1;f.h=.95+Rr()*.1;f.ph=Rr();f.look=at?f.stand.h:Rr()*6.283;f.hd=undefined;return true}return false}
// is it safe to step off the kerb and walk e metres?
function safe(f,ex,ez,e,P){const T0=e/1.25+1.2,near=(x,z,w)=>{const bx=ex-f.x,bz=ez-f.z,l=bx*bx+bz*bz||1,t=clamp(((x-f.x)*bx+(z-f.z)*bz)/l,0,1);return Math.hypot(x-f.x-bx*t,z-f.z-bz*t)<w};
 for(const c of cars){if(c.dead||!level(c.sy,f.y)||Math.hypot(c.sx-f.x,c.sz-f.z)>70)continue;if(near(c.sx,c.sz,c.L))return false;if(c.v<.5)continue;const reach=c.L+c.v*T0;for(let i=1;i<c.n&&c.pd[i]<reach;i++)if(near(c.px[i],c.pz[i],c.W+.9))return false;const m=c.n-1,ux=Math.sin(c.h),uz=Math.cos(c.h);if(!c.red)for(let d=c.pd[m]||0;d<reach;d+=3)if(near(c.sx+ux*d,c.sz+uz*d,c.W+.9))return false}
 if(P.v>1)for(let d=0;d<P.v*T0;d+=1.5)if(near(P.x+Math.sin(P.h)*d,P.z-Math.cos(P.h)*d,1))return false;return true}
// A way over the road from the pavement at s: where to stop and look (each kerb), where it ends, and which light rules it.
function route(f,s){const a=pos(f.r,s,1,f.side,{}),k=-Math.sign(f.side),nx=-a.dz*k,nz=a.dx*k,halt=[],sig=[];let on=false,last=0,end=null;
 for(let d=0;d<52;d+=.5){const x=a.x+nx*d,z=a.z+nz*d;if(ramp(x,z,null)||collide(x,z,.35).hit||solid.some(c=>c.parked&&overlap(c.sx,c.sz,c.h,c.L+.1,c.W+.1,x,z,0,.3,.3)))return null;const h=roadsAt(x,z,.15).filter(h=>h.r.c>1&&h.off<.6);if(h.length){if(!on){on=true;halt.push(Math.max(0,d-.65));sig.push((h[0].r.xs||[]).find(c=>c.sig&&Math.abs(c.s-h[0].s)<4)?.sig||null)}end=h[0]}else if(on){on=false;last=d}if(!on&&halt.length&&d-last>13)break}
 if(on||!end)return null;const len=last+.75+Rr()*.5,x=a.x+nx*len,z=a.z+nz*len,q=roadsAt(x,z,4).filter(h=>h.r===end.r)[0];if(!q||q.s<1||q.s>q.r.len-1)return null;const side=(x-q.px)*-q.dz+(z-q.pz)*q.dx;if(q.r.one&&side<0&&halt.length<2)return null;return{ax:a.x,az:a.z,nx,nz,len,halt,sig,i:0,u:0,r:q.r,s:q.s,side}}
// words for the rider, and near misses, for the page to show and sound: one voice at a time, never a chorus
export const talk=[],near1=[],startled=[];let hush=0;
let said='';const LOUD={bump:2,miss:1};
// someone who is hit or nearly hit always speaks up, even over a seller's call
function speak(f,what,odds){if(hush>0&&!(LOUD[what]>(LOUD[said]||0))||Rr()>odds)return false;said=what;hush=what=='bump'?2.2:what=='row'?2.7:what=='miss'?3:5;talk.push({f,what});return true}
// a driver calling out of the window
function voice(c,what,odds,P){if(Math.hypot(c.sx-P.x,c.sz-P.z)<22)speak({get x(){return c.sx},get z(){return c.sz},get y(){return c.sy},get on(){return !c.dead},h:.86},what,odds)}
// One person at a time comes over to have it out with the rider: they walk up, say their piece with open hands, and go on their way.
let row=null,helper=null;export const facing=()=>row?.conf&&!row.conf.gone?row:null;const rowEnd=()=>{if(row){row.conf=null;row.angry=0;row=null}};
function startRow(f,P,l){if(row||f.X||f.cross||f.help)return;row=f;f.angry=0;f.glare=0;f.conf={t:7+Rr()*5,n:0,side:Math.sign(l)||1,say:.4,near:false,wait:0}}
export function updatePeople(dt,P,show){all_=cast.length?[...folk,...cast.filter(a=>a.on),...cops.filter(a=>a.on)]:folk;hush-=dt;if(row&&(!row.on||!row.conf))rowEnd();if(helper&&(!helper.on||!helper.help))helper=null;
 // a hold-up: somebody on the pavement nearby directs the drivers
 if(show&&jam.c&&!helper&&!row&&(jam.t=(jam.t||0)+dt)>1.5){let b=null,bd=15;for(const f of folk)if(f.on&&!f.X&&!f.cross&&!(f.shove>0)&&!(f.give>0)){const d=Math.hypot(f.x-jam.c.sx,f.z-jam.c.sz);if(d<bd){bd=d;b=f}}if(b){helper=b;b.help={c:jam.c,t:7,say:.7}}}else if(!jam.c)jam.t=0;near1.length=0;const pumping=cars.filter(c=>!c.dead&&c.fuel&&c.fuel.st!=1&&c.q[0].r.pump&&c.n);const cnt=crowd.map(()=>[0,0]);blobs=unders=0;settle(P,PH);if(show&&blob)for(const c of solid)if(!c.dead&&unders<90&&Math.hypot(c.sx-P.x,c.sz-P.z)<70){E.set(c.rx||0,c.h,c.rz||0);M4.compose(V.set(c.sx,c.sy+(c.parked?.03:.015),c.sz),Q.setFromEuler(E),V1.set(c.W*2*(c.two?1.1:1.30),1,c.L*2*1.14));under.setMatrixAt(unders++,M4)}if(show&&blob){E.set(0,Math.PI-P.h,0);M4.compose(V.set(P.x,P.y+.02,P.z),Q.setFromEuler(E),V1.set(.55,1,1.9));blob.setMatrixAt(blobs++,M4)}const bp=bikePts(P),ps=Math.sin(P.h),pc=-Math.cos(P.h);if(show)for(const f of folk){
  if(!f.on||Math.hypot(f.x-P.x,f.z-P.z)>(f.stand?118:170)){f.first=!f.on&&f.first!==false;f.on=put(f,P);f.first=false;if(!f.on)continue}
  let sp=f.v,tw=null;
  // a road to cross: at a zebra crossing when they reach one, or (a few people) wherever they happen to be
  if(f.v&&!f.X&&!f.cross&&!(f.give>0)&&Math.hypot(f.ox,f.oz)<.3){const c=(f.r.xs||[]).find(c=>Math.abs(c.s-f.s)<.5);let go=false;if(c&&f.did!==c){f.did=c;go=Rr()<.42}if(f.jay>0&&(f.jay-=dt)<=0){f.jay=9+Rr()*20;go=2}if(go){const X=route(f,f.s);if(X){f.X=X;X.jay=go===2;X.hold=0;f.ox=f.oz=0}}}
  const X=f.X,at=X?s=>({x:X.ax+X.nx*(X.u+s-f.s),z:X.az+X.nz*(X.u+s-f.s),dx:X.nx,dz:X.nz}):s=>pos(f.r,clamp(s,0,f.r.len),1,f.side,{});
  if(X){const h=X.halt[X.i];f.cross=X.i>0&&street(f.x,f.z,null);if(h!==undefined&&X.u>=h-.03){const e=(X.halt[X.i+1]??X.len)-X.u,q=X.sig[X.i];f.w+=dt;if((!q||X.jay||light(q)==2||f.w>45)&&safe(f,X.ax+X.nx*(X.u+e),X.az+X.nz*(X.u+e),e*(X.jay?.62:1),P)){X.i++;f.w=0;X.hold=0}else{sp=0;if(X.i==0&&f.w>40){f.X=null;f.w=0}}}
   if(X.i>0)sp*=X.jay?1.55:1.2}
  else if(f.v){if(f.s+f.dir*1<.5||f.s+f.dir*1>f.r.len-.5)f.dir*=-1;
   const a=at(f.s+f.dir*1.1),now=street(f.x,f.z,f.r),nxt=street(a.x,a.z,f.r);
   if(ramp(a.x,a.z,f.r)){f.dir*=-1;sp=0}else if(!now&&nxt){let e=0,q;for(let d=2;d<24;d+=1){const s=f.s+f.dir*d;if(s<.5||s>f.r.len-.5)break;q=at(s);if(ramp(q.x,q.z,f.r))break;if(!street(q.x,q.z,f.r)){e=d;break}}
     if(!e){f.dir*=-1;f.w=0;sp=0}else if(!f.cross){if(safe(f,q.x,q.z,e,P)){f.cross=true;f.w=0}else{sp=0;f.w+=dt;if(f.w>22){f.dir*=-1;f.w=0}}}}else if(!now&&!nxt)f.cross=false;
   if(f.cross)sp*=1.18}
  // a car turning into or out of a fuel station: wait for it, or get clear of its way
  if(f.v&&!X)for(const c of pumping){if(Math.hypot(c.sx-f.x,c.sz-f.z)>9)continue;const a=at(f.s+f.dir*1.1);let now=false,nxt=false;for(let i=0;i<c.n&&c.pd[i]<c.L+4.5;i++){if(Math.hypot(c.px[i]-f.x,c.pz[i]-f.z)<c.W+.75)now=true;if(Math.hypot(c.px[i]-a.x,c.pz[i]-a.z)<c.W+.75)nxt=true}if(!now&&nxt){sp=0;break}if(now){sp*=1.3;const dx=f.x-c.sx,dz=f.z-c.sz,s=Math.sin(c.h),k=Math.cos(c.h),q=dx*k-dz*s;if(Math.abs(q)<c.W+.7&&(c.v<.8||f.b>.8)){const e=q>=0?1:-1;tw=[k*e,-s*e]}}}
  const wd=X?null:pos(f.r,f.s,1,f.side,f.o),fx=X?X.nx:wd.dx*f.dir,fz=X?X.nz:wd.dz*f.dir;let tx=tw?tw[0]*1.6:0,tz=tw?tw[1]*1.6:0;if(f.v)for(const g of folk)if(g!==f&&g.on){const ax=g.x-f.x,az=g.z-f.z;if(ax*ax+az*az>9)continue;const u=ax*fx+az*fz,l=ax*-fz+az*fx;if(u<-.2||u>2.6||Math.abs(l)>.8)continue;const same=g.v&&(g.vx*fx+g.vz*fz)>.2;if(same){if(u<1.1)sp=Math.min(sp,g.v*.8)}else{const k=l>.25?-1:1;tx+=-fz*.75*k;tz+=fx*.75*k}}
  // round lamp posts and trees
  if(f.v)eachPost(f.x+fx*.9,f.z+fz*.9,1.3,f.y,p=>{const ax=p.x-f.x,az=p.z-f.z,u=ax*fx+az*fz,l=ax*-fz+az*fx,w=p.r+.42;if(u<-.1||u>2||Math.abs(l)>w)return;const k=l>0?-1:1;tx+=-fz*1.1*k;tz+=fx*1.1*k});
  // The bike coming near. They notice and turn their head; if it is heading for them they step out of its way without hurry and
  // keep an eye on it; if it is suddenly very close they start, and step quicker. Nobody runs.
  let late=false,fearT=0,poseT=0;{const ax=f.x-P.x,az=f.z-P.z,u=ax*ps+az*pc,l=ax*-pc+az*ps,v=P.v,t=u/Math.max(v,.6),lp=l+(f.vx*-pc+f.vz*ps)*Math.min(t,1.5),d=Math.hypot(ax,az),
    rung=P.rang>0&&u>0&&u<18&&Math.abs(l)<1.2,danger=v>1.1&&u>-.3&&u<2.5+v*2.4&&(Math.abs(l)<.9||Math.abs(lp)<.8);
   const pick=()=>{const side=k=>{const x=f.x+-pc*k*1.2,z=f.z+ps*k*1.2;let c=(collide(x,z,.35).hit?5:0)+(ramp(x,z,f.r)?5:0)+(street(x,z,f.r)||roadsAt(x,z,0).some(h=>h.r.c>1)?.8:0)-l*k*2.4;eachPost(x,z,1,f.y,p=>{if(Math.hypot(p.x-x,p.z-z)<p.r+.4)c+=3});return c};return side(1)<=side(-1)?1:-1};
   // sellers call out to a rider who comes by slowly, and talk prices with one who stops
   if(f.stand?.say&&(f.call-=dt)<=0&&d<(v<.6?6.5:10)&&u>-2&&v<6.5&&!f.conf&&!(f.glare>0)&&!(f.shove>0)){f.call=v<.6?7:16;f.watch=2.5;if(speak(f,(v<.6?'at_':'to_')+f.stand.say,v<.6?1:.6)){f.pr=1;f.wave=1.1}}
   if(f.wave>0){f.wave-=dt;poseT=.7}
   if(d>24)f.seen=false;else if(!f.seen&&v>1&&u>0&&d<5+v*2.4&&Math.abs(l)<5){f.seen=true;f.notice=Rr()<.82?Rr()*.7:1e9}
   if(f.seen){if(P.rang>0&&d<18||danger)f.notice=Math.min(f.notice,.12);f.notice-=dt;if(f.notice<0&&u>-3&&d<16)f.watch=Math.max(f.watch||0,.35)}
   if(danger||rung){if(!(f.give>0)){f.fk=pick();if(rung&&d<11)speak(f,'bell',.35)}f.give=.45;late=danger&&t<.75;if(late&&!(f.start>0)&&Math.abs(l)<.7){f.start=2.2;f.pr=0;if(d<5&&hush<=0)startled.push(f)}}
   if(f.give>0){f.give-=dt;if(Math.abs(l)<1.15||l*f.fk<0){tx+=-pc*(late?2.4:1.7)*f.fk;tz+=ps*(late?2.4:1.7)*f.fk}sp*=u<5?.3:.7;f.watch=1.3;fearT=late?.5:.1}
   if(f.start>0){f.start-=dt;if(f.start>1.85){poseT=1;fearT=.7}}
   // a near miss: look after the bike, some with a word or an open hand
   f.miss=Math.max(0,(f.miss||0)-dt);if(v>3&&u<.35&&u>-1&&Math.abs(l)<1.05&&!(f.miss>0)&&!(f.shove>0)){f.miss=7;near1.push(Math.abs(l));f.watch=2.4;if(Rr()<.5){f.glare=1.3+Rr();f.pr=1}if(Rr()<.4)f.angry=9;speak(f,'miss',.92)}
   if(f.glare>0){f.glare-=dt;sp=0;f.watch=Math.max(f.watch,.6);poseT=f.glare>.4&&d<16?.8:0;fearT=-.3;if(danger)f.glare=0}
   // still cross, and the rider has stopped close by: go over
   if(f.angry>0){f.angry-=dt;if(P.v<.8&&d<10&&!(f.shove>0)&&!(f.give>0))startRow(f,P,l)}
   if(f.conf){const q=f.conf;q.t-=dt;f.watch=.7;if(danger)q.t-=dt*2;
    if(d>13||P.v>2&&d>4.5){speak(f,'left',.9);rowEnd()}else if(q.t<0&&hush<=0){speak(f,'calm',1);rowEnd();f.glare=.9}
    else if(q.t<-4)rowEnd();
    else{sp=0;if(!danger){const gx=P.x-pc*q.side*.85+ps*1.75-f.x,gz=P.z+ps*q.side*.85+pc*1.75-f.z,g=Math.hypot(gx,gz);q.wait+=dt;if(g>.3&&d>1.25&&!(q.near&&g<.9)&&q.wait<8){tx=gx/g;tz=gz/g}else q.near=true;
      if(q.near||d<2.6||q.wait>3){q.say-=dt;if(q.say<=0&&q.n<3&&speak(f,'row',1)){q.n++;q.say=2.4+Rr()*.8;q.arm=1.5}}q.arm=(q.arm||0)-dt;f.pr=1;f.conf.d=d;poseT=q.arm>0?.85:0;fearT=-.3}}}
   if(f.help){const q=f.help,c=q.c;q.t-=dt;if(q.t<0||c.dead||c.v>2.2||danger||f.shove>0){f.help=null;helper=null}else{sp=0;if((q.say-=dt)<=0){if(speak(f,jam.P&&jam.c===c?'driver':'help',1))q.say=9;else q.say=.4;c.idle=Math.max(c.idle||0,c.idle+2)}f.pr=1;poseT=.45+.4*Math.sin(q.t*4.2);fearT=0}}}
  if(f.shove>0){f.shove-=dt;tx+=f.sx*1.4;tz+=f.sz*1.4;fearT=.8;late=true;if(!f.told){f.told=true;speak(f,'bump',1)}if(f.shove<=0){f.told=false;f.glare=2;f.pr=1;if(Rr()<.65)f.angry=6}else{poseT=1;f.pr=0}}
  if(f.way>0){f.way-=dt;sp=0;if(f.b>.4){f.b=0;const q=f.wx;f.wx=-f.wz;f.wz=q}tx+=f.wx*1.6;tz+=f.wz*1.6}
  {const road=X?X.i>0:f.cross;f.rt=road?(f.rt||0)+dt:0;if(road&&f.b>.7&&!(f.cut>0)){let b=null,bd=9;for(const c of solid)if(!c.dead&&level(c.sy,f.y)){const d=Math.hypot(c.sx-f.x,c.sz-f.z)-c.L;if(d<bd){bd=d;b=c}}if(b){const s=Math.sin(b.h),k=Math.cos(b.h),u=(f.x-b.sx)*s+(f.z-b.sz)*k,e=u>-b.L*.2?1:-1;f.cut=2.6;f.cx=s*e;f.cz=k*e}}
   if(f.cut>0){f.cut-=dt;tx+=f.cx*1.6;tz+=f.cz*1.6;if(f.cut>.8)sp=0}else if(f.rt>9&&!f.conf)sp*=1.35}
  if(tx||tz){const l=Math.hypot(tx,tz),m=(late?2.5:1.6)*dt,lim=f.conf?9:f.way>0?4.5:Math.max(1.8,Math.hypot(f.ox,f.oz));f.ox+=tx/l*m;f.oz+=tz/l*m;const q=Math.hypot(f.ox,f.oz);if(q>lim){f.ox*=lim/q;f.oz*=lim/q}}else if(!(f.glare>0)){const q=Math.hypot(f.ox,f.oz);if(q>.01){const k=Math.max(0,1-(q>1.2?1.15:.45)*dt/q);f.ox*=k;f.oz*=k;if(q>1.2)sp*=.5}}
  const s2=f.s+sp*dt*(X?1:f.dir),o=at(s2);let x=o.x+f.ox,z=o.z+f.oz;
  // nobody walks through anybody or anything
  const free=(x,z)=>{for(const g of folk)if(g!==f&&g.on){const d=Math.hypot(g.x-x,g.z-z);if(d<.58&&d<Math.hypot(g.x-f.x,g.z-f.z)+1e-7)return false}for(const g of cops)if(g.on&&Math.hypot(g.x-x,g.z-z)<.58&&Math.hypot(g.x-x,g.z-z)<Math.hypot(g.x-f.x,g.z-f.z)+1e-7)return false;let hitP=false;eachPost(x,z,1,f.y,p=>{const d=Math.hypot(p.x-x,p.z-z);if(d<p.r+.24&&d<Math.hypot(p.x-f.x,p.z-f.z)+1e-7)hitP=true});if(hitP)return false;for(const[bx,bz]of bp){const d=Math.hypot(bx-x,bz-z);if(d<.62&&d<Math.hypot(bx-f.x,bz-f.z)+1e-7)return false}
   for(const c of solid)if(!c.dead&&level(c.sy,f.y)&&overlap(c.sx,c.sz,c.h,c.L+.12,c.W+.12,x,z,0,.26,.26)&&(Math.hypot(c.sx-x,c.sz-z)<Math.hypot(c.sx-f.x,c.sz-f.z)+1e-7||!overlap(c.sx,c.sz,c.h,c.L+.05,c.W+.05,f.x,f.z,0,.2,.2)&&overlap(c.sx,c.sz,c.h,c.L+.05,c.W+.05,x,z,0,.2,.2)||!overlap(c.sx,c.sz,c.h,c.L+.01,c.W+.01,f.x,f.z,0,.19,.19)&&overlap(c.sx,c.sz,c.h,c.L+.01,c.W+.01,x,z,0,.19,.19)))return false;return true};
  const mv=Math.hypot(x-f.x,z-f.z),cap=(sp+(late?2.6:1.7))*dt;if(mv>cap&&mv<4){x=f.x+(x-f.x)/mv*cap;z=f.z+(z-f.z)/mv*cap}
  let ok=free(x,z)&&!((f.ox||f.oz)&&collide(x,z,.3).hit);if(ok){if(X){X.u+=s2-f.s;if(X.u>=X.len){f.X=null;f.cross=false;f.r=X.r;f.s=X.s;f.side=X.side;f.did=(f.r.xs||[]).find(c=>Math.abs(c.s-f.s)<3)||null;f.dir=Rr()<.5?-1:1;const y=pos(f.r,f.s,1,f.side,{});f.ox=x-y.x;f.oz=z-y.z}}else f.s=s2}else{if(f.give>0&&f.b>.35)f.fk*=-1,f.b=0;f.b=(f.b||0)+dt;const y=at(f.s);x=f.x+(y.x+f.ox-f.x)*.0;z=f.z;f.ox=f.x-y.x;f.oz=f.z-y.z;if(f.b>3.5&&f.v){if(!X)f.dir*=-1;f.b=0}}
  if(ok)f.b=0;const mx=x-f.x,mz=z-f.z,m=Math.hypot(mx,mz);f.x=x;f.z=z;const sv=m/Math.max(dt,.001);f.vx=lerp(f.vx,mx/Math.max(dt,.001),.2);f.vz=lerp(f.vz,mz/Math.max(dt,.001),.2);f.y=lerp(f.y,footY(x,z),1-Math.exp(-dt*14));
  const K=crowd[f.t];if(!K)continue;f.ph=(f.ph+m/(K.h.travel*f.h))%1;f.rp=(f.rp+m/(K.h.runTravel*f.h))%1;f.run=0;f.pw=lerp(f.pw,poseT,poseT?1-Math.exp(-dt*(f.pr?6:18)):1-Math.exp(-dt*8));f.fear=lerp(f.fear,fearT,1-Math.exp(-dt*(fearT>.5?20:3)));f.st=lerp(f.st,sv>.18?0:1,1-Math.exp(-dt*7));const want=f.help?Math.atan2(f.help.c.sx-x,f.help.c.sz-z):(f.glare>0||f.start>1.85||f.conf&&(f.conf.near||sv<.3))?Math.atan2(P.x-x,P.z-z):sv>.3?Math.atan2(f.vx,f.vz):f.v?Math.atan2(fx,fz):f.look;if(f.hd===undefined)f.hd=want;let dh=((want-f.hd+9.4248)%6.2832+6.2832)%6.2832-3.1416;f.hd+=dh*(1-Math.exp(-dt*(late?8:5)));f.watch=(f.watch||0)-dt;{let y=0;if(f.watch>0){y=Math.atan2(P.x-x,P.z-z)-f.hd;y=Math.atan2(Math.sin(y),Math.cos(y));y=Math.abs(y)>2.5?0:clamp(y,-1.15,1.15)}f.yaw=lerp(f.yaw,y,1-Math.exp(-dt*8))}
  const ax=x-P.x,az=z-P.z,aw=Math.hypot(ax,az);if(aw>25&&!P.all&&ax*Math.sin(P.h+(P.lx||0))-az*Math.cos(P.h+(P.lx||0))<-aw*.1)continue;if(aw>FAR.folk&&!P.all)continue;const l=aw<FAR.man?0:1,k=K.lod[l];if(cnt[f.t][l]>=k.instanceMatrix.count)continue;const i=cnt[f.t][l]++;E.set(0,f.hd,0);M4.compose(V.set(x,f.y,z),Q.setFromEuler(E),V1.set(f.h,f.h,f.h));k.setMatrixAt(i,M4);k.geometry.attributes.aT.setX(i,f.id);k.geometry.attributes.aP.setXYZW(i,f.ph,f.st,f.run,f.pw);k.geometry.attributes.aE.setXYZW(i,f.rp,K.h.frames+1+K.h.run+f.pr,f.yaw,f.fear);
  if(aw<60&&blob){M4.compose(V.set(x,f.y+.012,z),Q.identity(),V1.set(.95,1,.95));blob.setMatrixAt(blobs++,M4)}}
 if(show)for(const f of cops[0]?.on?[...cast,...cops]:cast){if(!f.on)continue;let K=crowd[f.t];if(!K)continue;const ax=f.x-P.x,az=f.z-P.z,aw=Math.hypot(ax,az);if(f.wish&&aw>70&&crowd.some(q=>q.name==f.wish[0])){dressCast(f,...f.wish);K=crowd[f.t]}if(aw>25&&!P.all&&ax*Math.sin(P.h+(P.lx||0))-az*Math.cos(P.h+(P.lx||0))<-aw*.1)continue;if(aw>FAR.folk&&!P.all)continue;const l=aw<FAR.man?0:1,k=K.lod[l];if(cnt[f.t][l]>=k.instanceMatrix.count)continue;const i=cnt[f.t][l]++;E.set(0,f.hd,0);M4.compose(V.set(f.x,f.y,f.z),Q.setFromEuler(E),V1.set(f.h,f.h,f.h));k.setMatrixAt(i,M4);k.geometry.attributes.aT.setX(i,f.id);k.geometry.attributes.aP.setXYZW(i,f.ph,f.st,f.run,f.pw);k.geometry.attributes.aE.setXYZW(i,f.rp,f.pose,f.yaw,f.fear);
  if(aw<60&&blob&&blobs<blob.instanceMatrix.count){M4.compose(V.set(f.x,f.y+.012,f.z),Q.identity(),V1.set(.95,1,.95));blob.setMatrixAt(blobs++,M4)}}
 if(blob){under.count=unders;under.instanceMatrix.needsUpdate=true;blob.count=blobs;blob.instanceMatrix.needsUpdate=true}
 crowd.forEach((K,a)=>K.lod.forEach((k,i)=>{k.count=cnt[a][i];if(k.count)k.instanceMatrix.needsUpdate=k.geometry.attributes.aP.needsUpdate=k.geometry.attributes.aE.needsUpdate=k.geometry.attributes.aT.needsUpdate=true}))}
// for tests: every pair of solid things that overlaps right now
export function contacts(P,who){const o=[],L=solid.filter(c=>!c.dead),F=folk.filter(f=>f.on);for(let i=0;i<L.length;i++){const a=L[i];for(let j=i+1;j<L.length;j++){const b=L[j];if(!(a.parked&&b.parked)&&level(a.sy,b.sy)&&overlap(a.sx,a.sz,a.h,a.L,a.W,b.sx,b.sz,b.h,b.L,b.W)){o.push('cc');who&&who.push([a,b])}}for(const f of F)if(level(a.sy,f.y)&&overlap(a.sx,a.sz,a.h,a.L,a.W,f.x,f.z,0,.18,.18))o.push('cp');if(level(a.sy,P.y)&&overlap(a.sx,a.sz,a.h,a.L,a.W,P.x,P.z,Math.PI-P.h,.8,.2))o.push('cb')}for(let i=0;i<F.length;i++){for(let j=i+1;j<F.length;j++)if(Math.hypot(F[i].x-F[j].x,F[i].z-F[j].z)<.42)o.push('pp');for(const[x,z]of bikePts(P))if(Math.hypot(F[i].x-x,F[i].z-z)<.42){o.push('pb');break}}return o}
export const _street={cars,folk,get solid(){return solid}};
// for tests: put given outfits on the first people and draw them where they stand
export function dress(a,n){for(let i=0;i<n;i++){const f=folk[i],t=(a+i)%crowd.length;if(f.has)crowd[f.t].n--;f.has=true;f.t=t;crowd[t].n++;f.h=1;setLook(f.id,crowd[t].name)}}
export function lineup(P){const cnt=crowd.map(()=>[0,0]);for(const f of folk)if(f.on){const l=0,k=crowd[f.t].lod[0],i=cnt[f.t][l]++;E.set(0,f.hd,0);M4.compose(V.set(f.x,f.y,f.z),Q.setFromEuler(E),V1.set(f.h,f.h,f.h));k.setMatrixAt(i,M4);k.geometry.attributes.aT.setX(i,f.id);k.geometry.attributes.aP.setXYZW(i,f.ph,f.st,f.run,f.pw);k.geometry.attributes.aE.setXYZW(i,0,0,0,0)}crowd.forEach((K,a)=>K.lod.forEach((k,i)=>{k.count=cnt[a][i];k.instanceMatrix.needsUpdate=k.geometry.attributes.aP.needsUpdate=k.geometry.attributes.aE.needsUpdate=k.geometry.attributes.aT.needsUpdate=true}))}
// ---------- lamps ----------
export function makeLamps(scene,L){for(const l of L)addPost(l.x,l.z,.11,l.y);const g=merge([paint(new T.CylinderGeometry(.07,.11,9,6).translate(0,4.5,0),0x8b9094),paint(new T.BoxGeometry(.07,.07,2.2).rotateX(-.12).translate(0,9.1,1.05),0x8b9094),paint(new T.BoxGeometry(.26,.1,.7).translate(0,9.22,2.2),0xf6efd8)]);
 const m=patch(new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.4}),{emis:'totalEmissiveRadiance+=step(.75,vColor.r)*uNight*vec3(1.,.72,.38)*6.;'}),q=new T.InstancedMesh(g,m,L.length),o=new T.Object3D;
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
 const pm=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0xffc488,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-40}),NQ=LIGHT?3:6,lay=()=>{const pp=new Float32Array(L.length*(NQ+1)**2*3),pu=new Float32Array(L.length*(NQ+1)**2*2),pi=new Uint32Array(L.length*NQ*NQ*6);
 // each pool of light is laid over the ground it falls on, so a slope does not cut it off; with light graphics only once night has come
 let vi=0,ii=0;for(const l of L){const cx=l.x+Math.sin(l.a)*3,cz=l.z+Math.cos(l.a)*3,up=l.y-height(l.x,l.z)>.6,b=vi;for(let j=0;j<=NQ;j++)for(let i=0;i<=NQ;i++){const x=cx+(i/NQ-.5)*26,z=cz+(j/NQ-.5)*26;pp[vi*3]=x;pp[vi*3+1]=up?l.y+.3:height(x,z)+.34;pp[vi*3+2]=z;pu[vi*2]=i/NQ;pu[vi*2+1]=j/NQ;vi++}for(let j=0;j<NQ;j++)for(let i=0;i<NQ;i++){const a=b+j*(NQ+1)+i;pi.set([a,a+NQ+1,a+1,a+1,a+NQ+1,a+NQ+2],ii);ii+=6}}
 const pg=new T.BufferGeometry;pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('uv',new T.BufferAttribute(pu,2));pg.setIndex(new T.BufferAttribute(pi,1));return pg};let laid=!LIGHT;const pool=new T.Mesh(laid?lay():new T.BufferGeometry,pm);
 L.forEach((l,i)=>{o.position.set(l.x,l.y,l.z);o.rotation.y=l.a;o.updateMatrix();q.setMatrixAt(i,o.matrix)});q.frustumCulled=pool.frustumCulled=false;q.castShadow=true;pool.visible=false;pool.renderOrder=9;scene.add(q,pool);
 return n=>{pool.visible=n>.05;if(pool.visible&&!laid){laid=true;pool.geometry=lay()}pm.opacity=n*.2}}
// ---------- street-name and shop signs, reused as you move ----------
const signs=[];let shops=[],last=null,juncs=null;
export function makeSigns(scene){
 const mk=(w,h,cw,chh,shop)=>{const c=document.createElement('canvas');c.width=cw;c.height=chh;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const g=new T.Group,m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.5,side:T.DoubleSide,emissiveMap:t,emissive:0xffffff,emissiveIntensity:0}));m.castShadow=true;g.add(m);if(!shop){m.position.y=2.75;m.material.side=T.FrontSide;const k=new T.Mesh(m.geometry,m.material);k.rotation.y=Math.PI;k.position.z=-.012;m.add(k);const p=new T.Mesh(new T.CylinderGeometry(.035,.035,3,6).translate(0,1.5,0),new T.MeshStandardMaterial({color:0x9aa0a3,roughness:.5}));p.position.z=-.05;p.castShadow=true;g.add(p)}g.visible=false;scene.add(g);return{g,m,c,t,cw,ch:chh}};
 for(let i=0;i<14;i++)signs.push(mk(1.9,.44,512,118));for(let i=0;i<16;i++)shops.push(mk(1,1,768,128,1));
 const seen=new Map;for(const r of W.roads)if(r.c>=2&&r.name)for(const p of r.p)if(p.j&&p.o<.2){const k=key(p);let a=seen.get(k);a||seen.set(k,a={p,n:[]});if(!a.n.some(q=>q.name==r.name))a.n.push(r)}juncs=[...seen.values()].filter(a=>a.n.length>1)}
const fit=(x,s,w,px)=>{do x.font=`700 ${px}px Overpass, "Helvetica Neue", Arial, sans-serif`;while(x.measureText(s).width>w&&(px-=3)>14);return px};
const SC=['#0b5d3b','#a51c1c','#123a7a','#1b1b1b','#d07a10','#5a1f5c'];
export function updateSigns(P,night){for(const s of shops)s.m.material.emissiveIntensity=night*.7;if(last&&Math.hypot(last[0]-P.x,last[1]-P.z)<14)return;last=[P.x,P.z];
 const j=[];for(const a of juncs){const d=Math.hypot(a.p.x-P.x,a.p.z-P.z);if(d<230)j.push([d,a])}j.sort((a,b)=>a[0]-b[0]);
 const stand=[];signs.forEach((s,i)=>{const a=j[i]?.[1];s.g.visible=false;if(!a)return;const r=a.n[0],q=a.n[1],o=pos(r,clamp(a.p.s,.5,r.len-.5),1,0,{}),e=pos(q,.5,1,0,{});let w=r.w/2+1.4,u=q.w/2+1.6;const x=a.p.x-o.dz*w+o.dx*u,z=a.p.z+o.dx*w+o.dz*u;if(roadsAt(x,z,.3).some(h=>h.r.c>0))return;s.g.visible=true;s.g.position.set(x,height(x,z),z);stand.push([x,z,height(x,z)]);s.g.rotation.y=Math.atan2(-o.dx,-o.dz);
  const g=s.c.getContext('2d');g.fillStyle='#0a5a38';g.fillRect(0,0,s.cw,s.ch);g.strokeStyle='#f5f5f0';g.lineWidth=6;g.strokeRect(8,8,s.cw-16,s.ch-16);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';fit(g,q.name,s.cw-50,58);g.fillText(q.name,s.cw/2,s.ch/2+4);s.t.needsUpdate=true});
 setSigns(stand);const b=W.blds.filter(b=>b.name&&!b.front&&Math.abs(b.x-P.x)<180&&Math.abs(b.z-P.z)<180).map(b=>[Math.hypot(b.x-P.x,b.z-P.z),b]).sort((a,b)=>a[0]-b[0]);
 shops.forEach((s,i)=>{const k=b[i]?.[1];s.g.visible=false;if(!k)return;
  if(!k.face){let best=-1e9;for(let i=0;i<k.p.length;i++){const a=k.p[i],c=k.p[(i+1)%k.p.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<3)continue;const nx=-(c[1]-a[1])/l,nz=(c[0]-a[0])/l,x=(a[0]+c[0])/2,z=(a[1]+c[1])/2;let sc=Math.min(l,18);for(let d=6;d<48;d+=6){const h=roadsAt(x+nx*d,z+nz*d,0).filter(h=>h.r.c>0);if(h.length){sc+=(h[0].r.c*9)-d*.5;break}}if(sc>best){best=sc;k.face={x,z,nx,nz,l}}}}
  if(!k.face)return;const f=k.face,w=Math.min(f.l*.8,11),h=w/6;s.g.visible=true;s.m.scale.set(w,h,1);const hy=k.h>9?Math.min(k.h-1.2,k.h*.0+k.h-h*.5-.2):Math.max(2.7,k.h-h*.5-.1);s.g.position.set(f.x+f.nx*.22,k.y+hy,f.z+f.nz*.22);s.g.rotation.y=Math.atan2(f.nx,f.nz);
  const g=s.c.getContext('2d'),nm=k.name.replace(/\s*\(.*$/,'');g.fillStyle=SC[k.id%SC.length];g.fillRect(0,0,s.cw,s.ch);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';fit(g,nm,s.cw-60,78);g.fillText(nm,s.cw/2,s.ch/2+5);s.t.needsUpdate=true})}
