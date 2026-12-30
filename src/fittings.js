// What is fixed to the walls of ordinary buildings near the rider: window frames, burglar bars, sills, hoods, air conditioners, balconies,
// doors, pipes, dishes, shop names, and what stands on flat roofs. The walls themselves are drawn in buildings.js; the window grid here is the same one.
// A building is worked out the first time the rider comes near it, always with the same result, and only the near ones are shown.
import * as T from 'three';
import{W,height,roadsAt,inside}from'./world.js';
import{patch,U}from'./ground.js';
import{addPost}from'./posts.js';
import{reserved}from'./places.js';
const col=new T.Color,lin=h=>{col.set(h);return[col.r,col.g,col.b]};
// ---------- shapes ----------
// A corner is a share of the part's size (-.5 to .5) plus metres, so that a wide window and a narrow one have frames of the same thickness.
class Shape{constructor(){this.p=[];this.o=[];this.n=[];this.c=[];this.k=[];this.u=[];this.stretch=false}
 vert(p,o,n,c,k,u=[.001,.999]){this.p.push(...p);this.o.push(...o);this.n.push(...n);this.c.push(...c);this.k.push(k);this.u.push(...u);if(o[0]||o[1]||o[2])this.stretch=true}
 // x, y, z: [share, metres, share, metres] from one side to the other. k: 1 takes the colour given to this copy, 2 glass, 3 bright metal, 4 the shop's name
 box(x,y,z,c,k=0,skip=''){c=typeof c=='string'?lin(c):c;const a=[x,y,z],F=[[0,1,2],[1,2,0],[2,0,1]];for(const[i,j,l]of F)for(const s of[0,1]){if(skip.includes('xyz'[i]+(s?'+':'-')))continue;const q=[[0,0],[1,0],[1,1],[0,1]],V=q.map(([u,v])=>{const p=[0,0,0],o=[0,0,0];for(const[A,b]of[[i,s],[j,u],[l,v]]){p[A]=a[A][b*2];o[A]=a[A][b*2+1]}return[p,o]}),n=[0,0,0];n[i]=s?1:-1;for(const t of s?[0,1,2,0,2,3]:[0,2,1,0,3,2])this.vert(V[t][0],V[t][1],n,c,k,k==4?[V[t][0][0]+.5,V[t][0][1]+.5]:undefined)}return this}
 // a plain box in metres
 b(w,h,d,x,y,z,c,k=0){return this.geo_(new T.BoxGeometry(w,h,d).translate(x,y,z),c,k)}
 geo_(g,c,k=0){g=g.index?g.toNonIndexed():g;c=lin(c);const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++)this.vert([p.getX(i),p.getY(i),p.getZ(i)],[0,0,0],[n.getX(i),n.getY(i),n.getZ(i)],c,k);return this}
 cyl(r,h,x,y,z,c,k=0,rx=0,rz=0,n=12,r2=r){const g=new T.CylinderGeometry(r2,r,h,n);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);return this.geo_(g.translate(x,y,z),c,k)}
 done(){const g=new T.BufferGeometry,f=(k,a,n)=>g.setAttribute(k,new T.Float32BufferAttribute(a,n));f('position',this.p,3);f('aOff',this.o,3);f('normal',this.n,3);f('color',this.c,3);f('aK',this.k,1);f('uv',this.u,2);g.userData.stretch=this.stretch;return g}}
const L=(a,b)=>[-.5,a,-.5,b],Rr=(a,b)=>[.5,a,.5,b],FULL=[-.5,0,.5,0],M=(s,w)=>[s,-w/2,s,w/2];
const SHAPES={
 // aluminium frame standing a little proud of the wall, with sliding panes behind
 win(){const s=new Shape,z=[0,-.02,0,.05],w='#ffffff';s.box(FULL,L(0,.06),z,w,1,'z-');s.box(FULL,Rr(-.06,0),z,w,1,'z-');for(const f of[L(0,.055),Rr(-.055,0)])s.box(f,[-.5,.06,.5,-.06],z,w,1,'y+y-z-');s.box(M(0,.05),[-.5,.06,.5,-.06],[0,-.02,0,.035],w,1,'y+y-');s.box([-.5,.055,.5,-.055],M(.22,.03),[0,-.02,0,.025],w,1,'x+x-');return s},
 // burglar proof
 bars(){const s=new Shape,w='#ffffff';for(const y of[-.42,0,.42])s.box([-.5,-.05,.5,.05],M(y,.022),[0,.085,0,.105],w,1);for(let i=0;i<9;i++)s.box(M(-.48+i*.12,.016),[-.5,-.03,.5,.03],[0,.07,0,.086],w,1,'y+y-');for(const x of[-.5,.5])for(const y of[-.42,.42])s.box([x,-.03,x,.03],M(y,.03),[0,0,0,.09],w,1);return s},
 // a finer one with bands, for the grander houses
 grille(){const s=new Shape,w='#ffffff';for(const y of[-.5,.5])s.box([-.5,-.04,.5,.04],M(y,.03),[0,.075,0,.105],w,1);for(let i=0;i<=6;i++)s.box(M(-.5+i/6,.02),[-.5,0,.5,0],[0,.08,0,.1],w,1,'y+y-');for(const y of[-.3,-.24,.24,.3])s.box([-.5,0,.5,0],M(y,.014),[0,.084,0,.096],w,1,'x+x-');for(let i=0;i<6;i++){const x=-.5+(i+.5)/6;s.box(M(x,.014),[-.24,0,.24,0],[0,.084,0,.096],w,1,'y+y-')}return s},
 box(){return new Shape().box(FULL,FULL,FULL,'#ffffff',1)},
 // the same without a shadow of its own: sills, bands and other thin things
 trim(){return new Shape().box(FULL,FULL,FULL,'#ffffff',1,'z-')},
 pipe(){return new Shape().cyl(.5,1,0,0,0,'#ffffff',1,0,0,8)},
 // split unit on two brackets, pipe running back into the wall
 ac(){const s=new Shape;s.b(.82,.56,.30,0,0,.27,'#d9d8d1');s.b(.84,.03,.32,0,.28,.27,'#c4c3bc');s.cyl(.225,.02,-.13,0,.425,'#17181a',0,Math.PI/2,0,20);for(const r of[.09,.15,.21]){const g=new T.TorusGeometry(r,.006,4,22);s.geo_(g.translate(-.13,0,.44),'#a9aaa6',3)}for(let i=0;i<4;i++)s.b(.45,.008,.008,-.13,0,.44,'#a9aaa6',3);for(let i=0;i<7;i++)s.b(.16,.012,.01,.27,-.18+i*.06,.424,'#9c9c96');for(const x of[-.28,.28]){s.b(.035,.035,.44,x,-.30,.22,'#55504a');s.b(.035,.26,.035,x,-.42,.02,'#55504a')}s.b(.05,.05,.24,.38,.05,.10,'#e9e6dc');s.b(.05,.7,.05,.42,.38,.03,'#e9e6dc');return s},
 dish(){const s=new Shape,g=new T.SphereGeometry(.62,18,6,0,6.2832,0,.62).scale(1,.75,1).translate(0,-.62*.75,0).rotateX(Math.PI/2+.55).rotateY(Math.PI);s.geo_(g.rotateY(Math.PI).translate(0,.12,.42),'#cfd1d0');s.cyl(.022,.5,0,-.05,.14,'#6d6f70',3,.9);s.b(.03,.03,.5,0,.02,.72,'#6d6f70',3);s.b(.08,.08,.1,0,.05,.95,'#3a3b3d');s.b(.16,.22,.03,0,-.22,.015,'#6d6f70',3);return s},
 rail(){const s=new Shape,w='#ffffff';for(const y of[-.5,.44])s.box(FULL,[y,0,y,.045],[.5,-.05,.5,-.01],w,1);for(let i=0;i<=16;i++)s.box(M(-.5+i/16,i%8?.018:.05),[-.5,0,.5,0],[.5,-.042,.5,-.018],w,1,'y+y-');for(const x of[-.5,.5]){for(const y of[-.5,.44])s.box([x,-.02,x,.02],[y,0,y,.045],[-.5,0,.5,-.02],w,1);for(let i=1;i<5;i++)s.box(M(x,.018),[-.5,0,.5,0],[-.5+i/5,-.01,-.5+i/5,.01],w,1,'y+y-')}return s},
 // turned concrete balusters
 balu(){const s=new Shape,w='#ffffff';s.box([-.5,-.03,.5,.03],Rr(-.12,0),[.5,-.22,.5,.02],w,1);s.box(FULL,L(0,.08),[.5,-.2,.5,0],w,1);for(const x of[-.5,.5]){s.box([x,-.09,x,.09],FULL,[.5,-.2,.5,0],w,1);s.box([x,-.09,x,.09],Rr(-.12,0),[-.5,0,.5,0],w,1);for(let i=0;i<3;i++)s.box(M(x,.09),FULL,[-.38+i*.3,-.045,-.38+i*.3,.045],w,1,'y+y-')}for(let i=1;i<13;i++){const x=-.5+i/13;s.box(M(x,.06),FULL,[.5,-.13,.5,-.07],w,1,'y+y-');s.box(M(x,.115),[-.5,.18,-.5,.42],[.5,-.158,.5,-.042],w,1)}return s},
 // two carved leaves, brass handle, light over the door
 door(){const s=new Shape,w='#ffffff',D='#5b3220';s.box(FULL,FULL,[0,-.03,0,.03],w,1);s.box([-.5,.11,.5,-.11],[-.5,0,.5,-.11],[0,.02,0,.045],D);for(const e of[-1,1]){const x=(a,b)=>e<0?[-.5,.11+a,0,-b]:[0,b,.5,-.11-a];for(const[y0,y1]of[[-.44,-.12],[-.06,.18],[.24,.40]])s.box(x(.09,.08),[y0,0,y1,0],[0,.04,0,.062],y0>-.1?'#1d2327':'#6d3f28',y0>-.1?2:0);s.box([e*.0,e*.05-.012,e*.0,e*.05+.012],[-.08,0,.06,0],[0,.06,0,.10],'#caa24a',3)}return s},
 // glass and steel door of an office or a block of shops
 gate(){const s=new Shape;s.box(FULL,FULL,[0,-.03,0,.04],'#2b2d30',3);for(const e of[-1,1]){s.box(e<0?[-.5,.07,0,-.03]:[0,.03,.5,-.07],[-.5,.05,.5,-.07],[0,.03,0,.05],'#0c1216',2);s.box([0,e*.09-.014,0,e*.09+.014],[-.18,0,.14,0],[0,.05,0,.1],'#c9cdd0',3)}return s},
 lamp(){const s=new Shape;s.b(.10,.16,.03,0,0,.015,'#2b2c2e');s.b(.12,.16,.1,0,0,.10,'#fff1d0',5);s.b(.15,.02,.13,0,.09,.09,'#2b2c2e');return s},
 meter(){const s=new Shape;s.b(.32,.42,.14,0,0,.07,'#7f8584');s.b(.16,.10,.01,0,.08,.146,'#12181a',2);s.b(.04,1.6,.04,.05,.95,.03,'#3b3d3e');return s},
 solar(){const s=new Shape;for(const x of[-1.05,0,1.05]){s.b(1,.035,1.7,x,.03,0,'#b8bcbf',3);s.b(.95,.02,1.64,x,.045,0,'#0c1734',2)}return s.tilt(.22)},
 cond(){const s=new Shape;s.b(1.1,1.0,1.1,0,.6,0,'#b9b9b2');for(const y of[.35,.5,.65,.8])s.b(1.12,.05,1.12,0,y,0,'#6d6f6c');s.cyl(.42,.08,0,1.13,0,'#2a2b2c',0,0,0,18);for(const x of[-.45,.45])s.b(.1,.12,1,x,.05,0,'#4c4a46');return s},
 mast(){const s=new Shape;s.cyl(.035,5,0,2.5,0,'#a7abad',3,0,0,6);for(const[y,w]of[[4.7,.9],[4.4,1.1],[4.1,1.3]])s.b(w,.02,.02,0,y,0,'#a7abad',3);s.b(.02,.02,1.2,0,4.4,0,'#a7abad',3);s.b(.3,.05,.3,0,.03,0,'#6d6f70');return s},
 // the generator every compound has
 gen(){const s=new Shape;s.b(1.7,.14,.86,0,.07,0,'#2a2a2a');s.b(1.6,.95,.78,0,.62,0,'#ffffff',1);s.b(1.64,.04,.82,0,1.11,0,'#d9d9d4');for(let i=0;i<7;i++)s.b(.45,.03,.80,.45,.40+i*.08,0,'#1b1b1b');s.b(.34,.26,.80,-.42,.78,0,'#15181a',2);s.cyl(.045,.6,.55,1.38,0,'#5b4a3f',0);s.b(.5,.12,.80,-.42,.45,0,'#e8e8e4');return s},
 sign(){const s=new Shape;s.box(FULL,FULL,[0,0,0,.16],'#dcdcd8',0,'z+');s.box(FULL,FULL,[0,.15,0,.165],'#ffffff',4,'x+x-y+y-z-');for(const y of[-.5,.5])s.box([-.5,-.03,.5,.03],M(y,.05),[0,0,0,.19],'#3a3d40',3);return s},
 awn(){const s=new Shape;const n=10;for(let i=0;i<n;i++){const x0=-.5+i/n,x1=x0+1/n,c=lin(i%2?'#f3efe6':'#ffffff'),k=i%2?0:1,q=[[x0,.5,-.5],[x0,-.3,.5],[x1,-.3,.5],[x1,.5,-.5]],N=[0,.78,.62];for(const t of[0,1,2,0,2,3])s.vert(q[t],[0,0,0],N,c,k);const f=[[x0,-.3,.5],[x0,-.5,.5],[x1,-.5,.5],[x1,-.3,.5]];for(const t of[0,1,2,0,2,3])s.vert(f[t],[0,0,0],[0,0,1],c,k)}return s},
};
Shape.prototype.tilt=function(a){const c=Math.cos(a),s=Math.sin(a);for(const A of[this.p,this.n])for(let i=0;i<A.length;i+=3){const y=A[i+1],z=A[i+2];A[i+1]=y*c-z*s+(A===this.p?.45:0);A[i+2]=y*s+z*c}for(const x of[-1.3,1.3])for(const z of[-.6,.6])this.b(.05,.45-z*s*1,.05,x,(.45-z*s)/2,z,'#8f9396',3);return this};
// how many of each can be shown, on a computer and on a phone, and how far away
const ROOM={win:[2600,700,90],bars:[900,260,52],grille:[500,160,52],box:[2600,700,125],trim:[8000,2000,105],pipe:[700,200,95],ac:[700,200,110],dish:[160,60,120],rail:[260,80,95],balu:[260,80,95],door:[260,90,85],gate:[90,40,100],lamp:[260,80,60],meter:[240,60,45],solar:[160,40,170],cond:[240,60,170],mast:[90,30,170],gen:[140,40,85],sign:[420,130,130],awn:[260,90,95]};
const KEYS=Object.keys(SHAPES),NAMES=['BLESSED HANDS TAILORS','GOD IS ABLE PHONES','ZUMA CYBER CAFE','KOLA & SONS ELECTRICAL','UNIQUE BOUTIQUE','AMINA FABRICS','CHUKS SPARE PARTS','DE-LIGHT PHARMACY','ROYAL FURNITURE','SMART PRINTS','ARIYA EVENTS','HAJIYA KITCHEN','MR FIX COMPUTERS','GOLDEN HAIR SALON','FAITH PROVISIONS','PRIME PROPERTIES','NORTHERN TRAVELS','EBUKA GADGETS','OLA OPTICALS','MAMA T CATERING','KINGS BARBERS','SOLAR WORLD','ALHAJI TEXTILES','PEACE BOOKSHOP','TOP CLASS LAUNDRY','JAH BLESS VENTURES','CITY GLASS & ALUMINIUM','GRACE BEAUTY','EAGLE SECURITY','SUNSHINE SCHOOL WEARS'],INK=[['#0b5d3b','#fff'],['#8f1d1d','#ffe9a8'],['#17356f','#fff'],['#efe8d6','#8a1c16'],['#f0b429','#1d1d1d'],['#1f6f78','#fff'],['#ffffff','#174a7c'],['#5a2d6b','#ffe7ff'],['#1c1d20','#ffcf3c'],['#c65a1e','#fff']];
let pools=null,small=0,far=130,px=1e9,pz=1e9,grid=null;export let shown=0;
function names(small){const S=small?.5:1,c=document.createElement('canvas');c.width=2048*S;c.height=1024*S;const g=c.getContext('2d');g.scale(S,S);g.fillStyle='#fff';g.fillRect(0,0,2048,1024);NAMES.forEach((n,i)=>{const x=(i%4)*512,y=24+(i>>2)*122,[b,f]=INK[(i*7)%INK.length];g.save();g.beginPath();g.rect(x,y,512,118);g.clip();g.fillStyle=b;g.fillRect(x,y,512,118);g.fillStyle=f;g.textAlign='center';g.textBaseline='middle';let s=64;do g.font=`800 ${s}px Overpass,"Helvetica Neue",Arial,sans-serif`;while(g.measureText(n).width>470&&(s-=2)>20);g.fillText(n,x+256,y+50);g.font='600 20px Arial';g.globalAlpha=.85;g.fillText(`Tel: 080${(i*7919+13)%10}${String((i*104729)%1e7).padStart(7,'0').replace(/\d{4}$/,'xxxx')}`,x+256,y+99);g.restore()});const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const uvOf=i=>[(i%4)/4,1-(24+(i>>2)*122+118)/1024];
export function makeFittings(scene,phone){small=phone?1:0;const map=names(phone),grow='{vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));transformed+=aOff/sc;}';
 const mat=patch(new T.MeshStandardMaterial({vertexColors:true,map,roughness:.7,side:T.DoubleSide}),{vh:'attribute vec3 aOff;attribute float aK;attribute vec3 aC;attribute vec2 aO;varying float vK;',v:grow+'vK=aK;if(aK>.5&&aK<1.5)vColor.rgb*=aC;if(aK>3.5&&aK<4.5)vMapUv=aO+uv*vec2(.25,118./1024.);',fh:'varying float vK;',
  col:'{float a=texture2D(uNoise,vec2(vW.x+vW.z,vW.y)*.21).r,b=texture2D(uNoise,vec2(vW.x-vW.z,vW.y*.35)*.9).g;if(vK<1.5||vK>3.5)diffuseColor.rgb*=.74+.22*a+.16*b;}',
  rough:'if(vK>1.5&&vK<2.5){roughnessFactor=.06;metalnessFactor=.4;}else if(vK>2.5&&vK<3.5){roughnessFactor=.38;metalnessFactor=.7;}',
  emis:'if(vK>4.5)totalEmissiveRadiance+=vec3(1.,.72,.38)*uNight*3.;else if(vK>3.5)totalEmissiveRadiance+=diffuseColor.rgb*uNight*.55;'});
 pools=Object.fromEntries(KEYS.map(k=>{const n=ROOM[k][small],g=SHAPES[k]().done(),aC=new T.InstancedBufferAttribute(new Float32Array(n*3),3),aO=new T.InstancedBufferAttribute(new Float32Array(n*2),2);g.setAttribute('aC',aC);g.setAttribute('aO',aO);const m=new T.InstancedMesh(g,mat,n);for(const a of[m.instanceMatrix,aC,aO])a.setUsage(T.DynamicDrawUsage);m.count=0;m.frustumCulled=false;m.castShadow=!g.userData.stretch&&!/lamp|meter|trim/.test(k);m.receiveShadow=true;m.name='fit-'+k;scene.add(m);return[k,{m,M:m.instanceMatrix.array,C:aC.array,O:aO.array,aC,aO,n,d:ROOM[k][2],c:0}]}));
 grid=new Map;for(const b of W.blds)if(!b.own){const k=(Math.floor(b.x/80)+4096)*8192+Math.floor(b.z/80)+4096;(grid.get(k)||grid.set(k,[]).get(k)).push(b)}}
// ---------- what one building gets ----------
const OPEN=(st,sd)=>{if(st==0)return[.23,.32,.77,.80];if(st==1)return[[.08,.30,.92,.82],[.22,.18,.78,.86],[0,.34,1,.80]][sd%3];return[.12,.28,.88,.82]};
const TRIM=['#f4f1ea','#efe9dc','#e7e2d6','#ffffff','#d8d2c6','#cfc3ad'].map(lin),FRAME=['#f2f2ef','#8d9296','#4a3426','#23262a','#c7b793'].map(lin),IRON=['#1b1c1e','#f0efea','#5a2a1f','#2f4a3a'].map(lin),PIPE=lin('#8f9390'),WHITE=lin('#efeee8'),GEN=['#d9a514','#2f6f3f','#c5541e','#2b4f86','#d8d8d2'].map(lin),AWN=['#a8241c','#1e5a3a','#1d3f7a','#c9801a'].map(lin),STEP=lin('#a59b8c'),DARK=lin('#33363a');
function plan(b){const out=[],st=b.st,sd=(b.id*37)%251,fh=st==2?3.5:3.4,cw=[3.1,2.7,1.6,4.2][st]||3,hB=Math.min(255,b.h*2|0)*.5,fl=Math.max(1,Math.floor((hB-.2)/fh+.2)),y0=b.y;let q=(b.id*2654435761>>>0)||1;const R=()=>{q^=q<<13;q>>>=0;q^=q>>>17;q^=q<<5;q>>>=0;return q/4294967296};
 let E=null;const put=(k,u,y,z,sx,sy,sz,c=WHITE,o)=>out.push([k,E.x+E.ux*u+E.nx*z,y,E.z+E.uz*u+E.nz*z,E.ux,E.uz,sx,sy,sz,c,o]);
 const trim=TRIM[R()*TRIM.length|0],frame=FRAME[st==0?R()*5|0:st==3?R()*2|0:1+(R()*3|0)],iron=IRON[R()*4|0],hood=R(),posh=st==0&&b.o.A>170,barsUp=R()<.45,kind=posh&&R()<.6?'grille':'bars',rail=R()<.5?'balu':'rail',hip=b.hip,O=OPEN(st,sd);let doors=0,dish=0;
 const edges=[];for(let i=0;i<b.p.length;i++){const a=b.p[i],c=b.p[(i+1)%b.p.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<.4)continue;const ux=(c[0]-a[0])/l,uz=(c[1]-a[1])/l,nx=-uz,nz=ux,mx=(a[0]+c[0])/2+nx,mz=(a[1]+c[1])/2+nz;let hide=0;for(const o of W.bh.at(mx,mz))if(o!==b&&inside(o.p,mx,mz))hide=Math.max(hide,o.y+o.h+(o.hip?1.2:.9)-y0);if(hide>b.h-2)continue;edges.push({i,hide,l,x:a[0],z:a[1],ux,uz,nx,nz,used:(b.used||[]).filter(e=>e.i==i),road:l>5?Math.min(99,...roadsAt(mx+nx*9,mz+nz*9,14).filter(h=>h.r.c>0).map(h=>h.d)):99})}
 const front=edges.filter(e=>e.l>5&&!e.hide).sort((a,b)=>a.road-b.road||b.l-a.l)[0];
 for(E of edges){const{l}=E,top=y0+b.h;
  // plinth, floor bands, coping
  if(l>1){if(!E.hide)put('trim',l/2,y0+.02,.035,l+.07,1.1,.07,STEP);if(!hip)put('box',l/2,top+(b.h>5?.93:.38),0,l+.24,.11,.30,trim);if(st==1||st==3)for(let j=1;j<fl;j++)put('trim',l/2,y0+j*fh+(st==3&&j==1?.12:0),.09,l+.18,.14,.18,trim);else if(st==0&&fl>1&&hood>.35)put('trim',l/2,y0+fh,.03,l+.06,.16,.06,trim)}
  if(st==2){const k=l<1.7?0:Math.max(1,Math.round(l/cw));for(let i=0;i<=k&&k;i++)put('trim',i*l/k,y0+(b.h+.9)/2,.07,.06,b.h+.9,.14,DARK);for(let j=1;j<=fl&&k;j++)put('trim',l/2,y0+j*fh,.05,l,.10,.10,DARK);continue}
  if(l<1.7)continue;const k=Math.max(1,Math.round(l/cw)),w=l/k,sx=(O[2]-O[0])*w,sy=(O[3]-O[1])*fh;
  if(l>4&&!E.hide)put('pipe',.18,y0+b.h/2,.09,.11,b.h,.11,R()<.5?PIPE:trim);
  if(st==1&&sd%3==1)for(let i=0;i<=k;i++)put('box',i*w,y0+b.h/2,.11,.34,b.h,.22,trim);
  const doorAt=E===front&&!(E.used.length&&st==3)&&st!=3?Math.min(k-1,Math.floor(k*(.3+R()*.4))):-1,balc=st==0&&fl>1&&(E===front||posh&&R()<.4)?Math.floor(R()*k):-1,wide=k>3&&R()<.5?2:1;
  for(let j=0;j<fl;j++)for(let i=0;i<k;i++){const u=(i+.5)*w,yb=y0+j*fh,busy=j==0&&E.used.some(e=>Math.abs(e.t-u)<(e.w+w)/2),r=R(),r2=R();if(busy||E.hide>(j+.35)*fh)continue;
   if(st==3&&j==0){const n=(sd*3+i*7+E.i*11)%NAMES.length;{const T=Math.min(3.31,b.h-(hip?.32:-.2)),B=Math.min(2.52,T-.5);put('sign',u,yb+(T+B)/2,.02,w*.95,T-B,1,WHITE,n)}if(r<.4)put('awn',u,yb+2.18,.55,w*.92,.55,1.1,AWN[r2*4|0]);put('box',i*w,yb+1.35,.08,.22,2.7,.16,trim);put('box',u,yb+.02,.5,w,.16,1,STEP);continue}
   if(j==0&&i==doorAt&&!doors){doors=1;const dw=st==1?Math.min(2.2,w*.9):Math.max(1.35,sx+.12),dh=st==1?2.5:2.3;put(st==1?'gate':'door',u,yb+dh/2+.12,.03,dw,dh,1,trim);put('box',u,yb+dh+.42,.75,dw+1.1,.16,1.5,trim);for(const e of(posh||st==1)&&!roadsAt(E.x+E.ux*u+E.nx*1.35,E.z+E.uz*u+E.nz*1.35,dw/2+.8).some(h=>h.r.c>0)?[-1,1]:[]){put('pipe',u+e*(dw/2+.4),yb+dh/2+.1,1.35,.2,dh+.55,.2,trim);const X=E.x+E.ux*(u+e*(dw/2+.4))+E.nx*1.35,Z=E.z+E.uz*(u+e*(dw/2+.4))+E.nz*1.35;addPost(X,Z,.13,height(X,Z))}put('box',u,yb-.02,.75,dw+1.2,.18,1.6,STEP);put('box',u,yb-.14,1.0,dw+1.5,.20,1.7,STEP);put('lamp',u+dw/2+.28,yb+2.05,0,1,1,1);put('meter',u-dw/2-.55,yb+1.5,0,1,1,1);
    if(st==1&&b.h>6)put('sign',u,yb+dh+.95,.25,Math.min(5,w*2),.8,1,WHITE,(sd*5)%NAMES.length);continue}
   const y=yb+(O[1]+O[3])/2*fh;if(j==0&&y+sy/2<height(E.x+E.ux*u,E.z+E.uz*u)+.7)continue;put('win',u,y,0,sx,sy,1,frame);
   if(sd%3!=2||st!=1)put('trim',u,y-sy/2-.05,.10,sx+.22,.08,.24,trim);
   const deck=j>0&&j<3&&(st==0?i>=balc&&i<balc+wide&&balc>=0:false);
   if(deck){put('box',u,yb-.02,.62,w+.1,.16,1.24,trim);if(i==balc){const n=Math.min(wide,k-balc);put(rail,u+(n-1)*w/2,yb+.52,.60,n*w,.95,1.16,rail=='balu'?trim:iron)}}
   else if(st==0&&hood<.55||st==1&&sd%3==1&&hood<.5)put('box',u,y+sy/2+.13,.27,sx+.36,.09,.54,trim);else if(st==0&&hood<.8){put('trim',u,y+sy/2+.06,.04,sx+.26,.12,.09,trim);for(const e of[-1,1])put('trim',u+e*(sx/2+.07),y,.03,.12,sy+.02,.07,trim)}
   if(st==0&&(j==0||barsUp&&!deck))put(kind,u,y,0,sx,sy,1,iron);
   // the same rule stands in the wall shader for buildings farther off
   if((i*7+j*3+sd)%10<3&&!deck&&!(j==1&&(E.used.some(e=>Math.abs(e.t-u)<e.w/2+1)||st==1&&E===front&&Math.abs(i-doorAt)<3))&&!(j==0&&yb+(O[1]-.17)*fh<height(E.x+E.ux*u,E.z+E.uz*u)+.35))put('ac',u+(st==0?-.14:-.2)*w,yb+(O[1]-.17)*fh,0,1,1,1);
   if(st==0&&!dish&&j==fl-1&&i==k-1&&r<.4&&l>6){dish=1;put('dish',l-.45,yb+fh*.8,0,1,1,1)}}}
 // roof
 const o=b.o;if(!hip&&o.b>3.5&&b.h>4){const n=st==2?6:Math.min(7,1+o.A/140|0);for(let i=0;i<n;i++){const u=(R()*1.5-.75)*o.a,v=(R()*1.4-.7)*o.b,x=o.x+o.ux*u-o.uz*v,z=o.z+o.uz*u+o.ux*v;if(![[2,0],[-2,0],[0,2],[0,-2]].every(([a,c])=>inside(b.p,x+a,z+c)))continue;const t=R(),k=t<.42?'cond':t<.72?'solar':t<.86?'dish':'mast',c=k=='solar'?0:R()*6,ux=k=='solar'?1:Math.cos(c),uz=k=='solar'?0:Math.sin(c);out.push([k,x,y0+b.h+(k=='dish'?.55:0),z,ux,uz,1,1,1,WHITE])}}
 // generator against a side wall
 if((st==0&&o.A>150&&R()<.45||st==1&&R()<.6||st==3)){const c=edges.filter(e=>e!==front&&e.l>4&&!e.hide&&!e.used.length);if(c.length){E=c[R()*c.length|0];const u=E.l*(.25+R()*.5),X=E.x+E.ux*u+E.nx*.75,Z=E.z+E.uz*u+E.nz*.75;if(!roadsAt(X,Z,1.2).some(h=>h.r.c>0)&&!W.bh.at(X,Z).some(o=>o!==b&&inside(o.p,X,Z))&&!reserved(X,Z)){const y=height(X,Z);put('gen',u,y,.75,1,1,1,GEN[R()*5|0]);for(const e of[-.5,.5])addPost(X+E.ux*e,Z+E.uz*e,.42,y)}}}
 return out}
// show what is near (x, z): called every frame, works only when the rider has moved a few metres
export function updateFittings(x,z,alt=0){if(!pools)return;const off=alt>260;if(off){if(px<1e8){for(const k of KEYS)pools[k].m.count=0;px=1e9;shown=0}return}if(Math.hypot(x-px,z-pz)<5)return;px=x;pz=z;
 const reach=small?90:170,n=Math.ceil(reach/80)+0,I=Math.floor(x/80)+4096,J=Math.floor(z/80)+4096,L=[];for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const b of grid.get((I+i)*8192+J+j)||[]){const d=Math.max(0,Math.hypot(b.x-x,b.z-z)-Math.hypot(b.o.a,b.o.b));if(d<reach)L.push([d,b])}
 L.sort((a,b)=>a[0]-b[0]);for(const k of KEYS)pools[k].c=0;const t0=performance.now();shown=0;
 for(const[d,b]of L){if(!b.fit){if(performance.now()-t0>5&&d>40){px=1e9;continue}b.fit=plan(b)}
  for(const f of b.fit){const p=pools[f[0]];if(d>p.d*(small?.7:1)||p.c>=p.n)continue;const i=p.c++,a=i*16,M=p.M,[,X,Y,Z,ux,uz,sx,sy,sz,c,o]=f;M[a]=ux*sx;M[a+1]=0;M[a+2]=uz*sx;M[a+3]=0;M[a+4]=0;M[a+5]=sy;M[a+6]=0;M[a+7]=0;M[a+8]=-uz*sz;M[a+9]=0;M[a+10]=ux*sz;M[a+11]=0;M[a+12]=X;M[a+13]=Y;M[a+14]=Z;M[a+15]=1;const q=i*3;p.C[q]=c[0];p.C[q+1]=c[1];p.C[q+2]=c[2];if(o!==undefined){const v=uvOf(o);p.O[i*2]=v[0];p.O[i*2+1]=v[1]}}shown++}
 for(const k of KEYS){const p=pools[k];p.m.count=p.c;if(!p.c)continue;for(const[a,s]of[[p.m.instanceMatrix,16],[p.aC,3],[p.aO,2]]){a.clearUpdateRanges();a.addUpdateRange(0,p.c*s);a.needsUpdate=true}}}
export const fittings=()=>Object.fromEntries(KEYS.map(k=>[k,pools[k].c+'/'+pools[k].n]));
