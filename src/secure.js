// Perimeter fences, gates and security posts. planSecure() runs before the city is drawn: it draws a boundary round offices, hotels, ministries
// and landmarks that keeps off every road, pavement, neighbour and shopfront, and finds the side from which a gate can be reached.
// The solid part of a fence joins W.fences (drawn far away by buildings.js); pillars, railings, wires, gates and gatehouses are built for the
// blocks near the rider and thrown away behind them.
import * as T from 'three';
import{PAID}from'./park.js';
import{W,height,roadsAt,inside,rng}from'./world.js';
import{obb}from'./buildings.js';
import{addPost}from'./posts.js';
import{patch}from'./ground.js';
import{Kit,UP,verge,reserved,hold,fronts,stands}from'./places.js';
import{parkAt}from'./parked.js';
export const gates=[],lines=[],yards=[];
const CELL=130,cells=new Map,cell=(x,z)=>{const k=Math.floor(x/CELL)+','+Math.floor(z/CELL);let c=cells.get(k);c||cells.set(k,c={x:(Math.floor(x/CELL)+.5)*CELL,z:(Math.floor(z/CELL)+.5)*CELL,lines:[],gates:[],m:null});return c};
const WALLS=[[214,202,178],[226,221,208],[205,190,164],[196,192,184],[222,208,186]],IRON=['#1b1d1f','#1b1d1f','#23402f','#e7e5de','#4a2f22'];
const block=(f,h)=>W.fh.add(Math.min(f[0],f[2])-1,Math.min(f[1],f[3])-1,Math.max(f[0],f[2])+1,Math.max(f[1],f[3])+1,f);
// a stretch of fence, cut into bays of about 4 m. s: 0 railings on a low wall, 1 high wall with wires, 2 waist-high railing
export function fence(x0,z0,x1,z1,s,c=0,iron=0){const l=Math.hypot(x1-x0,z1-z0);if(l<.8)return;const n=Math.max(1,Math.round(l/4)),q={s,c,iron,p:[]};for(let i=0;i<=n;i++)q.p.push([x0+(x1-x0)*i/n,z0+(z1-z0)*i/n]);
 for(let i=0;i<n;i++){const f=[...q.p[i],...q.p[i+1]];block(f);if(s<2){f.h=s?2.5:.78;f.c=WALLS[c%WALLS.length];W.fences.push(f)}}
 lines.push(q);for(const a of split(q))cell((a.p[0][0]+a.p.at(-1)[0])/2,(a.p[0][1]+a.p.at(-1)[1])/2).lines.push(a)}
const split=q=>{const o=[];for(let i=0;i<q.p.length-1;i+=12)o.push({...q,p:q.p.slice(i,i+13),end:i+13>=q.p.length});return o};
// what is on this spot: 0 nothing, 1 a footpath, 2 something small that a fence may go round, 3 a road, water, a building or somebody else's wall
const yg=new Map,yk=(x,z)=>Math.floor(x/60)*4096+Math.floor(z/60),addYard=y=>{yards.push(y);for(let i=Math.floor((y.x-y.r)/60);i<=Math.floor((y.x+y.r)/60);i++)for(let j=Math.floor((y.z-y.r)/60);j<=Math.floor((y.z+y.r)/60);j++){const k=i*4096+j;yg.has(k)?yg.get(k).push(y):yg.set(k,[y])}};
const yardAt=(x,z)=>(yg.get(yk(x,z))||[]).find(y=>Math.abs(y.x-x)<y.r&&Math.abs(y.z-z)<y.r&&inside(y.p,x,z));
// the same question roadsAt() answers, without the parts that are not needed here: it is asked a million times
const near2=(a,b,x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,t=((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1e-6),u=t<0?0:t>1?1:t,X=x-a.x-dx*u,Z=z-a.z-dz*u;return X*X+Z*Z};
function what(x,z,own){let r=0;for(const s of W.rh.at(x,z)){const c=s.r.c,m=s.r.w/2+(c<1?.5:verge(s.r)+.55);if(r&&c<1)continue;if(near2(s.a,s.b,x,z)<m*m){if(c>0)return 3;r=1}}
 for(const b of W.bh.at(x,z)){if(b===own||own?.p&&b.p===own.p)continue;if(x<b.x0-.7||x>b.x1+.7||z<b.z0-.7||z>b.z1+.7)continue;const in_=inside(b.p,x,z)||[[.7,0],[-.7,0],[0,.7],[0,-.7]].some(([a,c])=>inside(b.p,x+a,z+c));if(in_){if(b.name||b.own||b.used?.length||b.id<0||(b.x1-b.x0)*(b.z1-b.z0)>240)return 3;r=2}}
 for(const f of W.fh.at(x,z)){const dx=f[2]-f[0],dz=f[3]-f[1],t=Math.max(0,Math.min(1,((x-f[0])*dx+(z-f[1])*dz)/(dx*dx+dz*dz||1e-6)));if(Math.hypot(x-f[0]-dx*t,z-f[1]-dz*t)<.6)return 3}
 if(yardAt(x,z)||reserved(x,z))return 3;
 for(const w of W.water)if(!w.pool&&x>(w.bx??=box(w))[0]&&x<w.bx[1]&&z>w.bx[2]&&z<w.bx[3]&&inside(w.p,x,z))return 3;return r}
const box=w=>{const a=w.p.map(p=>p[0]),b=w.p.map(p=>p[1]);return[Math.min(...a)-2,Math.max(...a)+2,Math.min(...b)-2,Math.max(...b)+2]};
// how far it is from here to a street, straight on, with nothing in the way
function reach(x,z,nx,nz,own){for(let d=.6;d<42;d+=1.2){const X=x+nx*d,Z=z+nz*d;for(const s of W.rh.at(X,Z))if(s.r.c>0&&Math.max(s.a.o,s.b.o)<.5&&near2(s.a,s.b,X,Z)<s.r.w*s.r.w/4)return{d,r:s.r};for(const b of W.bh.at(X,Z))if(inside(b.p,X,Z))return null;for(const f of W.fh.at(X,Z)){const dx=f[2]-f[0],dz=f[3]-f[1],t=Math.max(0,Math.min(1,((X-f[0])*dx+(Z-f[1])*dz)/(dx*dx+dz*dz||1e-6)));if(Math.hypot(X-f[0]-dx*t,Z-f[1]-dz*t)<.7)return null}}return null}
export function addGate(g){gates.push(g);cell(g.x,g.z).gates.push(g);if(g.d>1.5&&!g.home)hold({x:g.x+g.nx*g.d/2,z:g.z+g.nz*g.d/2,cx:g.cx,cz:g.cz,nx:g.nx,nz:g.nz,w:g.w/2+.8,d:g.d/2+.6});return g}
// a boundary along a closed outline: every stretch that is free gets a fence. open(x,z): leave this spot open
export function enclose(poly,s,c,iron,own,open){let n=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(l/.5));let run=-1;const P=k=>[a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m];for(let k=0;k<=m;k++){const ok=!open?.(...P(k))&&what(...P(k),own)==0;if(ok&&run<0)run=k;if(run>=0&&(!ok||k==m)){const e=ok?k:k-1;if((e-run)*l/m>2.2){fence(...P(run),...P(e),s,c,iron);n+=(e-run)*l/m}run=-1}}}return n}
function compound(b,o,s,big,R,max=14){const own=b,ax=[[o.ux,o.uz],[-o.uz,o.ux]],U=[],V=[];for(const p of b.p){U.push((p[0]-o.x)*ax[0][0]+(p[1]-o.z)*ax[0][1]);V.push((p[0]-o.x)*ax[1][0]+(p[1]-o.z)*ax[1][1])}
 const e=[Math.max(...U),Math.max(...V),-Math.min(...U),-Math.min(...V)],m=[0,0,0,0],on=[1,1,1,1],go=[0,0,0,0],at=(u,v)=>[o.x+ax[0][0]*u+ax[1][0]*v,o.z+ax[0][1]*u+ax[1][1]*v];
 // side i: 0 +u, 1 +v, 2 -u, 3 -v
 const line=(i,d)=>{const q=(i+1)%2,lo=-(e[(q==0?2:3)]+m[q==0?2:3]),hi=e[q]+m[q],w=(e[i]+d)*(i<2?1:-1);return t=>i%2==0?at(w,lo+(hi-lo)*t):at(lo+(hi-lo)*t,w)};
 for(let r=0;r<max/2;r++)for(let i=0;i<4;i++){if(!on[i])continue;const d=go[i]+2,f=line(i,d),l=2*(e[(i+1)%2]+6),n=Math.max(4,Math.ceil(l/5));let hard=0,soft=0;for(let k=0;k<=n&&hard<=n*.12;k++){const q=what(...f(k/n),own);if(q==3)hard++;else if(q==2)soft++}if(hard>n*.12){on[i]=0;continue}go[i]=d;if(!soft)m[i]=d}
 if(m.filter(q=>q>=2).length<3)return null;const poly=[at(e[0]+m[0],e[1]+m[1]),at(-e[2]-m[2],e[1]+m[1]),at(-e[2]-m[2],-e[3]-m[3]),at(e[0]+m[0],-e[3]-m[3])];
 // the gate: the side with a street in front of it, as near the middle as can be
 let g=null;const w=big?7.4:5.6;for(let i=0;i<4;i++){if(m[i]<2)continue;const f=line(i,m[i]),a=f(0),z=f(1),l=Math.hypot(z[0]-a[0],z[1]-a[1]),ux=(z[0]-a[0])/l,uz=(z[1]-a[1])/l,N=i%2?[ax[1][0],ax[1][1]]:[ax[0][0],ax[0][1]],sg=i<2?1:-1,nx=N[0]*sg,nz=N[1]*sg;if(l<w+4)continue;
  for(let t=w/2+1.6;t<=l-w/2-1.6;t+=1.5){const x=a[0]+ux*t,y=a[1]+uz*t;if([-w/2-.4,0,w/2+.4].some(k=>what(x+ux*k,y+uz*k,own)))continue;const q=reach(x,y,nx,nz,own);if(!q||!reach(x+ux*w*.4,y+uz*w*.4,nx,nz,own)||!reach(x-ux*w*.4,y-uz*w*.4,nx,nz,own))continue;let c=q.d*1.1+Math.abs(t-l/2)*.45-Math.min(q.r.c,3)*4;if(g&&c>=g.c)continue;
   // unbroken fence on both sides of the gate, or it looks silly
   for(const k of[1.2,2.6,4,5.4])for(const e of[-1,1]){const T=t+e*(w/2+k);if(T>0&&T<l&&what(a[0]+ux*T,a[1]+uz*T,own))c+=9}if(!g||c<g.c)g={c,x,z:y,nx,nz,cx:nz,cz:-nx,w,d:q.d,r:q.r,m:m[i]}}}
 if(!g)return null;
 const col=R()*5|0,iron=IRON[R()*IRON.length|0],n=enclose(poly,s,col,iron,own,(x,z)=>Math.abs((x-g.x)*g.cx+(z-g.z)*g.cz)<g.w/2+.35&&Math.abs((x-g.x)*g.nx+(z-g.z)*g.nz)<1);if(n<25)return null;
 const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]),y={p:poly,x:o.x,z:o.z,r:Math.max(...xs.map(x=>Math.abs(x-o.x)),...zs.map(z=>Math.abs(z-o.z))),b,g};addYard(y);Object.assign(g,{col,iron,s,big,name:b.name||'',b});post(g,own);addGate(g);return y}
// room for the gatehouse, just inside, on one side or the other
export function post(g,own){for(const sd of[1,-1]){const u=sd*(g.w/2+2.5),P=(a,b)=>[g.x+g.cx*(u+a)+g.nx*b,g.z+g.cz*(u+a)+g.nz*b];if([[-1.6,.3],[1.6,.3],[-1.6,-2.4],[1.6,-2.4],[0,-1.1]].every(q=>{const p=P(...q);return!W.bh.at(...p).some(b=>inside(b.p,...p))&&!roadsAt(...p,.4).length})){g.hut=sd;const p=[[-1.55,-2.4],[1.55,-2.4],[1.55,.3],[-1.55,.3]].map(q=>P(...q)),xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),b={id:-2,p,h:2.9,st:9,name:'',own:true,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};b.x=(b.x0+b.x1)/2;b.z=(b.z0+b.z1)/2;W.bh.add(b.x0-1,b.z0-1,b.x1+1,b.z1+1,b);break}}
 if(!g.wide)for(const s of[-1,1])block([g.x+g.cx*s*(g.w/2-.1),g.z+g.cz*s*(g.w/2-.1),g.x+g.cx*s*(g.w/2-.1)-g.nx*(g.w/2-.4),g.z+g.cz*s*(g.w/2-.1)-g.nz*(g.w/2-.4)])}
const GOV=/minist|commission|bank|secretariat|federal|embassy|high commission|court|police|army|agency|authority|board|council|national|corporation|defen[cs]e|headquarter|tower/i,NO=/market|mosque|church|station|filling|petrol|park|jabi lake|stadium|gate/i;
// Working all this out takes seconds, so tools/make_fences.mjs does it once and the game reads the result. After a change to the map, to
// places.js, venues.js or to the rules here, run that tool again.
export const MARKS=[['Abuja National Mosque',36],['National Assembly Service Commission',20]];
let PLAN=null;export async function loadSecure(){try{PLAN=await(await fetch('./data/fences.json',{cache:'no-cache'})).json()}catch(e){console.warn('no fences',e)}}
const r1=v=>Math.round(v*10)/10,r3=v=>Math.round(v*1e3)/1e3;
export const packSecure=()=>({lines:lines.map(l=>[...l.p[0].map(r1),...l.p.at(-1).map(r1),l.s,l.c,IRON.indexOf(l.iron)]),gates:gates.map(g=>[r1(g.x),r1(g.z),r3(g.nx),r3(g.nz),r1(g.w),r1(g.d),g.home?1:0,g.col,g.home?HOME.indexOf(g.iron):IRON.indexOf(g.iron),g.home?g.k:g.big?1:0,r1(g.m||0),g.b?.id??-1]),yards:yards.filter(y=>y.g).map(y=>[...y.p.flat().map(r1),gates.indexOf(y.g)])});
const HOME=['#1d2023','#4b2a1c','#23402f','#23375c','#e4e1d8','#7a1f1a'];
export function raiseSecure(first){const homes=W.fences.length;first?.();if(!PLAN)return;const G=[],byId=new Map(W.blds.map(b=>[b.id,b]));
 for(const[x,z,nx,nz,w,d,home,c,ir,k,m,id]of PLAN.gates){if(!home&&(reserved(x,z)||inside(PAID,x,z))){G.push(null);continue}const g={x,z,nx,nz,cx:nz,cz:-nx,w,d,col:c,m};if(home){Object.assign(g,{home:1,k,iron:HOME[ir]});block([x-g.cx*w/2,z-g.cz*w/2,x+g.cx*w/2,z+g.cz*w/2])}else{const b=byId.get(id);Object.assign(g,{big:!!k,iron:IRON[ir],b,name:b?.name||''});post(g)}G.push(g)}
 for(const[a,b,c,d,s,cl,ir]of PLAN.lines)if(!inside(PAID,a,b)&&!inside(PAID,c,d))fence(a,b,c,d,s,cl,IRON[ir]);for(const g of G)if(g)addGate(g);
 for(const q of PLAN.yards){const g=G[q[8]];if(!g)continue;const p=[0,2,4,6].map(i=>[q[i],q[i+1]]),x=(p[0][0]+p[2][0])/2,z=(p[0][1]+p[2][1])/2;yards.push({p,x,z,r:Math.max(...p.map(a=>Math.max(Math.abs(a[0]-x),Math.abs(a[1]-z)))),g,b:g.b})}
 dress(homes)}
export function planSecure(marks=MARKS,keep){const R=rng(909),t0=performance.now(),homes=W.fences.length;if(keep)addYard(keep);
 const L=[];for(const b of W.blds){const A=(b.x1-b.x0)*(b.z1-b.z0);if(b.bare||b.used?.length||b.name&&NO.test(b.name)||b.st==0&&!b.name||b.st==3&&!b.own||A<280||b.h<6||reserved(b.x,b.z))continue;L.push([b.name||b.own?A+9e3:A,b])}
 L.sort((a,b)=>b[0]-a[0]);
 for(const m of marks){const p=W.landmarks[m[0]]?.[0];if(!p)continue;const y=compound({p,name:m[0],id:-3},obb(p),0,1,R,m[1]);if(!y)console.warn('no boundary for',m[0])}
 for(const[,b]of L){if(yardAt(b.x,b.z))continue;const gov=GOV.test(b.name||'')||b.h>24;compound(b,obb(b.p),gov?(R()<.45?1:0):R()<.5?0:1,!!(b.name||b.own||b.h>16),R,b.name||b.own?18:12)}
 // houses: the wall already leaves a gap for a car; hang a gate in it
 for(let i=0;i+1<homes;i++){const a=W.fences[i],b=W.fences[i+1],la=Math.hypot(a[2]-a[0],a[3]-a[1]),lb=Math.hypot(b[2]-b[0],b[3]-b[1]),ux=(a[2]-a[0])/la,uz=(a[3]-a[1])/la,gx=b[0]-a[2],gz=b[1]-a[3],w=Math.hypot(gx,gz);if(w<2.6||w>6.4||(gx*ux+gz*uz)/w<.998||(ux*(b[2]-b[0])+uz*(b[3]-b[1]))/lb<.998)continue;const x=a[2]+gx/2,z=a[3]+gz/2;if(roadsAt(x,z,.5).length||W.bh.at(x,z).some(q=>inside(q.p,x,z)))continue;
  let g=null;for(const s of[1,-1]){const q=reach(x,z,-uz*s,ux*s);if(q&&(!g||q.d<g.d))g={x,z,nx:-uz*s,nz:ux*s,cx:ux*s,cz:uz*s,w,d:q.d,r:q.r}}if(!g)continue;Object.assign(g,{home:1,iron:HOME[R()*6|0],col:R()*5|0,k:R()*3|0});block([a[2],a[3],b[0],b[1]]);addGate(g)}
 return{yards:yards.length,gates:gates.length,homes:gates.filter(g=>g.home).length,ms:Math.round(performance.now()-t0)}}
function dress(homes){
 // the walls of houses near the rider get a coping, pillars and wires as well
 for(let i=0;i<homes;i++){const f=W.fences[i],s=((f[0]*7+f[1]*13)%97+97)%97|0;cell((f[0]+f[2])/2,(f[1]+f[3])/2).lines.push({s:3,k:s%5,p:[[f[0],f[1]],[f[2],f[3]]]})}
 // no tree grows through a wall or in a drive
 {const GG=new Map;for(const g of gates)for(const a of[-30,30])for(const b of[-30,30]){const k=Math.floor((g.x+a)/60)*8192+Math.floor((g.z+b)/60);(GG.get(k)||GG.set(k,[]).get(k)).push(g)}const G=new Map,k=(x,z)=>Math.floor(x/4)*8192+Math.floor(z/4);for(const l of lines)for(const p of l.p)(G.get(k(...p))||G.set(k(...p),[]).get(k(...p))).push(l);W.trees=W.trees.filter(t=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const l of G.get(k(t.x+i*4,t.z+j*4))||[])for(let n=0;n+1<l.p.length;n++){const[a,b]=[l.p[n],l.p[n+1]],dx=b[0]-a[0],dz=b[1]-a[1],q=Math.max(0,Math.min(1,((t.x-a[0])*dx+(t.z-a[1])*dz)/(dx*dx+dz*dz)));if(Math.hypot(t.x-a[0]-dx*q,t.z-a[1]-dz*q)<.75)return false}return!(GG.get(Math.floor(t.x/60)*8192+Math.floor(t.z/60))||[]).some(g=>Math.abs((t.x-g.x)*g.cx+(t.z-g.z)*g.cz)<g.w/2+4.2&&(t.x-g.x)*g.nx+(t.z-g.z)*g.nz>-6&&(t.x-g.x)*g.nx+(t.z-g.z)*g.nz<g.d)})}}
// ---------- signs ----------
export function secureSigns(A,uv){const S=uv.s={},F='800 38px Overpass,Arial,sans-serif',one=(k,b,f,s,w=250,h=56)=>S[k]={a:w/h,uv:A.cell(w,h,(c,W,H)=>{A.bg(c,W,H,b);c.fillStyle=f;c.font=F;c.textAlign='center';c.textBaseline='middle';const L=s.split('|');L.forEach((t,i)=>{A.fit(t,W-20,H/L.length*.78);c.textAlign='center';c.fillText(t,W/2,H*(i+.54)/L.length)})})};
 one('sec','#12305c','#ffffff','SECURITY');one('stop','#c8202a','#ffffff','STOP',120,120);one('visit','#f4f2ea','#1b1b1b','ALL VISITORS MUST|REPORT TO SECURITY',250,84);one('nopark','#f4f2ea','#c8202a','NO PARKING|KEEP GATE CLEAR',220,84)}
// ---------- railings and wires: drawn as a pattern whose bars fade evenly with distance instead of shimmering ----------
const railMat=()=>patch(new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35,side:T.DoubleSide,transparent:true,depthWrite:false}),{vh:'attribute vec4 aR;varying vec4 vR;',v:'vR=aR;',fh:'varying vec4 vR;float pls(float x,float w){float f=max(fwidth(x),1e-4),a=x+f*.5,b=x-f*.5;return clamp(((floor(a)*w+min(fract(a),w))-(floor(b)*w+min(fract(b),w)))/f,0.,1.);}float bar(float y,float c,float w){float f=max(fwidth(y),1e-4);return clamp((w*.5+f*.5-abs(y-c))/f,0.,1.)*min(1.,w/f+.0);}',
 col:'float ra;if(vR.w<.5){float p=pls(vR.x/.125,.19);ra=max(p*step(vR.y,vR.z-.02),max(bar(vR.y,.12,.05),max(bar(vR.y,vR.z-.18,.05),vR.z<1.3?bar(vR.y,vR.z-.03,.06):0.)));float s=fract(vR.x/.125)/.19;if(s<1.)diffuseColor.rgb*=.7+.6*s*(1.-s)*2.;}else if(vR.w<1.5){ra=pls(vR.y/.105+.45,.075);}else{float p=fract(vR.x/.42);ra=1.;diffuseColor.rgb*=.86+.2*smoothstep(.0,.05,p)*smoothstep(1.,.95,p);}diffuseColor.a*=ra;if(diffuseColor.a<.01)discard;'});
const Rail=()=>({P:[],N:[],C:[],R:[]}),col=new T.Color,quad=(o,a,b,y0,y1,h,k,c,off=0,L=null)=>{const l=L??Math.hypot(b[0]-a[0],b[2]-a[2]);let nx=-(b[2]-a[2]),nz=b[0]-a[0];const n=Math.hypot(nx,nz)||1;nx/=n;nz/=n;col.set(c);for(const[p,u,v]of[[a,off,0],[b,off+l,0],[b,off+l,1],[a,off,0],[b,off+l,1],[a,off,1]]){o.P.push(p[0],p[1]+(v?y1:y0),p[2]);o.N.push(nx,0,nz);o.C.push(col.r,col.g,col.b);o.R.push(u,v*h,h,k)}};
let scene,solid,rail,uv,far=230,arms=null,near=[],lx=1e9,lz=1e9;const live=[],D=new T.Object3D;
const css=c=>`rgb(${c.map(v=>Math.round(v)).join(',')})`;
function drawLine(k,o,q){const w=WALLS[(q.c||0)%WALLS.length],c=css(w),cap=css(w.map(v=>v*.82)),P=q.p.map(p=>[p[0],height(...p),p[1]]);k.g=null;const a=Math.atan2(P.at(-1)[0]-P[0][0],P.at(-1)[2]-P[0][2]);let s=0;
 if(q.s==3){const[A,B]=P,l=Math.hypot(B[0]-A[0],B[2]-A[2]),n=Math.max(1,Math.round(l/3.6));if(q.k==4)return;for(let i=0;i<=n;i++){const t=i/n,x=A[0]+(B[0]-A[0])*t,z=A[2]+(B[2]-A[2])*t,y=A[1]+(B[1]-A[1])*t;k.box(.34,2.75,.34,'#cfc6b4',x,y+1.15,z,a);k.box(.44,.09,.44,'#a89f8d',x,y+2.56,z,a);if(q.k==1)k.box(.03,.7,.03,'#5b5f61',x,y+2.85,z)}
  k.box(.30,.09,l,'#b3aa98',(A[0]+B[0])/2,(A[1]+B[1])/2+2.38,(A[2]+B[2])/2,a,-Math.asin((B[1]-A[1])/l));if(q.k==1)quad(o,A,B,2.45,3.1,.65,1,'#6a6d6f');return}
 for(let i=0;i<P.length;i++){const[x,y,z]=P[i],b=P[i+1];if(i==P.length-1&&!q.end)break;
  if(q.s==2){k.with(4,0,()=>k.box(.07,1.15,.07,'#2b2f31',x,y+.55,z,a));if(b){quad(o,P[i],b,.02,1.1,1.08,0,q.iron||'#2b2f31',s);s+=Math.hypot(b[0]-x,b[2]-z)}continue}
  const H=q.s?2.78:2.42;k.box(.44,H+.6,.44,c,x,y+H/2-.3,z,a);k.box(.58,.12,.58,cap,x,y+H+.05,z,a);if(!q.s&&i%4==0){k.box(.16,.05,.16,'#2b2f31',x,y+H+.13,z);k.with(0,1,()=>k.ball(.15,'#fff3d8',x,y+H+.29,z))}if(q.s)k.box(.04,.75,.04,'#4d5153',x,y+H+.4,z);
  if(!b)continue;const l=Math.hypot(b[0]-x,b[2]-z),m=[(x+b[0])/2,(y+b[1])/2,(z+b[2])/2],p=-Math.atan2(b[1]-y,l),L=Math.hypot(l,b[1]-y);k.box(.34,.09,L,cap,m[0],m[1]+(q.s?2.53:.81),m[2],a,p);if(q.s){quad(o,P[i],b,2.62,3.35,.73,1,'#5c6062');k.box(.27,1.0,L,css(w.map(v=>v*.7)),m[0],m[1]-.02,m[2],a,p)}else{quad(o,P[i],b,.8,2.25,1.45,0,q.iron,s);s+=l}}}
const frame=(g,y)=>new T.Matrix4().makeBasis(new T.Vector3(g.cx,0,g.cz),UP,new T.Vector3(g.nx,0,g.nz)).setPosition(g.x,y,g.z);
function drawGate(k,o,g){const y=g.y??=Math.max(height(g.x,g.z),height(g.x+g.cx*g.w/2,g.z+g.cz*g.w/2),height(g.x-g.cx*g.w/2,g.z-g.cz*g.w/2)),w=g.w,wc=WALLS[(g.col||0)%5],c=css(wc),cap=css(wc.map(v=>v*.8)),at=(u,v)=>[g.x+g.cx*u+g.nx*v,y,g.z+g.cz*u+g.nz*v];k.g=frame(g,y);
 if(g.home){for(const s of[-1,1]){k.box(.46,3.1,.46,c,s*(w/2-.1),1.25,0);k.box(.6,.12,.6,cap,s*(w/2-.1),2.86,0);if(g.k==1)k.with(0,1,()=>k.ball(.13,'#fff3d8',s*(w/2-.1),3.05,0));const m=s*(w/4-.08),l=w/2-.4;k.with(4,0,()=>{k.box(l,2.15,.05,g.iron,m,1.16,0);k.box(l,.08,.09,g.iron,m,2.22,0);k.box(l,.08,.09,g.iron,m,.14,0);for(let i=0;i<=5;i++)k.box(.035,2.1,.1,g.iron,m-l/2+l*i/5,1.18,0);if(g.k==2)for(let i=0;i<8;i++)k.box(.02,.24,.02,g.iron,m-l/2+l*(i+.5)/8,2.36,0);k.box(.05,.22,.12,'#c9a24a',s*.12,1.15,.02)})}if(w>4.4){k.box(w+.4,.22,1.5,cap,0,2.99+(g.k==1?.4:0),0)}return}
 // piers with lamps
 const H=g.big?3.7:3.0,pw=g.big?.95:.7;for(const s of[-1,1]){const x=s*(w/2+pw/2);k.box(pw,H+.8,pw,c,x,H/2-.4,0);k.box(pw+.18,.16,pw+.18,cap,x,H+.02,0);k.box(pw+.06,.10,pw+.06,cap,x,.6,0);k.with(0,1,()=>k.box(.26,.34,.26,'#fff0cf',x,H+.30,0));k.box(.34,.05,.34,'#26292b',x,H+.49,0);k.box(pw-.3,.9,.05,css(wc.map(v=>v*.72)),x,H*.62,pw/2+.01)}
 // the two leaves stand open, folded back into the yard
 if(!g.wide)for(const s of[-1,1]){const l=w/2-.4,a=at(s*(w/2-.1),-.1),b=at(s*(w/2-.1),-.1-l);quad(o,a,b,.12,2.2,2.08,0,g.iron);k.with(4,0,()=>{for(const v of[-.12,-.1-l])k.box(.07,2.2,.07,g.iron,s*(w/2-.1),1.14,v);for(const h of[.12,1.15,2.22])k.box(.05,.07,l,g.iron,s*(w/2-.1),h,-.1-l/2)})}
 // posts of the barrier; the arm itself moves and is drawn apart
 k.with(4,0,()=>{for(const q of g.arm||[[-1,1]]){k.box(.34,1.05,.34,'#e8b400',q[0]*(w/2-.42),.5,.95);k.box(.36,.12,.36,'#1b1d1f',q[0]*(w/2-.42),1.06,.95)}if(!g.arm)k.box(.1,.86,.1,'#d9d9d4',w/2-.35,.42,.95)});
 const S=uv.s;if(g.hut){const X=g.hut*(w/2+2.5),Z=-1.02;k.box(3.1,.5,2.65,'#8f897e',X,-.12,Z);k.box(3.0,1.05,2.55,c,X,.62,Z);k.with(3,.9,()=>k.box(2.94,1.05,2.49,'#31434b',X,1.66,Z));for(const a of[-1,1])for(const b of[-1,1])k.box(.16,2.3,.16,c,X+a*1.44,1.3,Z+b*1.21);for(const a of[-.5,.5])k.box(.06,1.05,2.56,'#e6e3da',X+a,1.66,Z);k.box(3.0,.42,2.55,c,X,2.38,Z);k.box(3.75,.16,3.3,cap,X,2.68,Z);k.box(3.0,.10,2.6,'#d9d4c6',X,2.80,Z);k.pic(1.9,1.9/S.sec.a,S.sec.uv,X,2.39,Z+1.29,0,.7);k.box(.06,1.95,.8,'#4a3524',X-g.hut*1.51,1.08,Z-.5);k.with(0,1,()=>k.box(.5,.05,.2,'#fff3d8',X,2.58,Z+1.45));k.box(.62,.42,.26,'#dcdad2',X+g.hut*1.62,2.15,Z-.4,Math.PI/2);
  k.pic(1.15,1.15/S.visit.a,S.visit.uv,X,.68,Z+1.285,0,.25)}
 {const x=-(g.hut||1)*(w/2+pw/2);k.box(.62,.62,.04,'#c8202a',x,1.75,pw/2+.03);k.pic(.6,.6,S.stop.uv,x,1.75,pw/2+.056,0,.3);k.pic(pw-.1,(pw-.1)/S.nopark.a,S.nopark.uv,x,1.2,pw/2+.04,0,.25)}
 // the plate with the name, for the buildings that have a sign of their own
 const n=g.sign&&uv.o?.[g.sign];if(n){const l=Math.min(6.5,n.a*.62),x=-(g.hut||1)*(w/2+pw+.3+l/2+.4);k.box(l+.5,1.5,.34,c,x,1.75,.12);k.box(l+.7,.12,.5,cap,x,2.55,.12);k.pic(l,l/n.a,n.uv,x,1.85,.31,0,.35)}}
const mesh=(g,m,cast)=>{g.computeBoundingSphere();const q=new T.Mesh(g,m);q.castShadow=cast;q.receiveShadow=true;q.matrixAutoUpdate=false;scene.add(q);return q};
function build(c){const k=new Kit,o=Rail();for(const l of c.lines)drawLine(k,o,l);for(const g of c.gates)drawGate(k,o,g);c.m=[];if(k.P.length)c.m.push(mesh(k.geo(),solid,true));if(o.P.length){const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(o.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(o.N,3));g.setAttribute('color',new T.Float32BufferAttribute(o.C,3));g.setAttribute('aR',new T.Float32BufferAttribute(o.R,4));const q=mesh(g,rail,false);q.renderOrder=2;c.m.push(q)}live.push(c)}
const drop=c=>{for(const m of c.m){scene.remove(m);m.geometry.dispose()}c.m=null};
export function makeSecure(e){({scene,solid,uv}=e);far=e.phone?150:240;rail=railMat();const R=rng(515);for(const q of e.offices||[]){const y=yards.find(y=>y.b===q.b);if(y&&!y.g.sign&&uv.o?.[q.k]?.a)y.g.sign=q.k}
 for(const g of gates){if(g.home)continue;const a=Math.atan2(g.nx,g.nz),P=(u,v)=>({x:g.x+g.cx*u+g.nx*v,z:g.z+g.cz*u+g.nz*v}),s=g.hut||1;
  // the drive from the kerb through the gate
  if(!g.wide)e.pad({...g,d:1e9},-g.w/2+.1,g.w/2-.1,g.hut||g.big?-Math.max(4,Math.min(g.m||4,14)):-3,Math.max(1.2,g.d+.4));
  stands.push({...P(s*(g.w/2-.75),1.9),h:a-s*.35,role:'watch',say:g.big?'gate':null,f:null,o:g});if(g.big&&R()<.6)stands.push({...P(-s*(g.w/2+.5),-1.3),h:a,role:'watch',say:null,f:null,o:g});
  for(const x of[-1,1]){const p=P(x*(g.w/2+.42),0);addPost(p.x,p.z,.45,height(p.x,p.z),'thing')}{const p=P(-(g.w/2-.42),.95);addPost(p.x,p.z,.2,height(p.x,p.z),'thing')}
  // a few cars in the yard, along the inside of the front fence
  if(g.m>=7&&parkAt.free)for(let i=0,n=0;i<8&&n<5;i++){const u=(i&1?1:-1)*(g.w/2+(((i&1?1:-1)==g.hut)?6.2:2.6)+(i>>1)*2.75),p=P(u,-3.4);if(R()<.7&&parkAt.free(p.x,p.z,a)){parkAt.add(p.x,p.z,a+(R()<.5?Math.PI:0));n++}}}
 const k=new Kit;for(let i=0;i<8;i++)k.with(4,.1,()=>k.box(1/8,.11,.06,i&1?'#f3f1ea':'#d0202a',(i+.5)/8,0,0));k.box(.05,.34,.05,'#222',-.06,0,0);arms=new T.InstancedMesh(k.geo(),solid,e.phone?10:24);arms.count=0;arms.frustumCulled=false;arms.castShadow=true;scene.add(arms);lx=1e9}
export function updateSecure(P,dt,alt=0,cars=[]){if(!arms)return;const show=alt<420;let made=0;
 if(Math.hypot(P.x-lx,P.z-lz)>6){lx=P.x;lz=P.z;near=gates.filter(g=>!g.home&&Math.abs(g.x-P.x)<95&&Math.abs(g.z-P.z)<95).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z)).slice(0,arms.instanceMatrix.count>>1)}
 for(let i=live.length-1;i>=0;i--){const c=live[i],d=Math.hypot(c.x-P.x,c.z-P.z);if(d>far+110){drop(c);live.splice(i,1)}else for(const m of c.m)m.visible=show}
 if(show){const n=Math.ceil(far/CELL),I=Math.floor(P.x/CELL),J=Math.floor(P.z/CELL);let b=null,bd=far+40;for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const c=cells.get((I+i)+','+(J+j));if(!c||c.m)continue;const d=Math.hypot(c.x-P.x,c.z-P.z);if(d<bd){bd=d;b=c}}if(b)build(b)}
 // the guard lifts the bar for whoever comes up to it
 let n=0;if(show)for(const g of near){const u=(P.x-g.x)*g.cx+(P.z-g.z)*g.cz,v=(P.x-g.x)*g.nx+(P.z-g.z)*g.nz,open=Math.abs(u)<g.w&&v<13&&v>-9||g.wide&&cars.some(c=>{if(c.dead)return false;const a=c.sx-g.x,b=c.sz-g.z;return Math.abs(a*g.cx+b*g.cz)<g.w*.6&&Math.abs(a*g.nx+b*g.nz)<11});g.a=(g.a||0)+Math.max(-dt*1.1,Math.min(dt*1.6,(open?1.35:0)-(g.a||0)));if(g.y===undefined)continue;for(const[s,f]of g.arm||[[-1,1]]){if(n>=arms.instanceMatrix.count)break;const x=s*(g.w/2-.42);D.position.set(g.x+g.cx*x+g.nx*.95,g.y+.94,g.z+g.cz*x+g.nz*.95);D.rotation.set(0,Math.atan2(-g.cz*-s,g.cx*-s),0,'YXZ');D.rotation.z=g.a;D.scale.set((g.w-.9)*f,1,1);D.updateMatrix();arms.setMatrixAt(n++,D.matrix)}}arms.count=n;arms.instanceMatrix.needsUpdate=true;return n}
export const secureStats=()=>({yards:yards.length,gates:gates.length,homes:gates.filter(g=>g.home).length,live:live.length,arms:arms?.count,km:Math.round(lines.reduce((s,l)=>s+Math.hypot(l.p[0][0]-l.p.at(-1)[0],l.p[0][1]-l.p.at(-1)[1]),0)/100)/10});
