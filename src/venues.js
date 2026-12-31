// Places where people gather: car washes, motor parks, night spots, prayer and church crowds, football on bare ground.
// The mosques, churches and motor parks are where OpenStreetMap has them (public/data/places.json). Everything else is made up.
// Each venue has: a plot (x,z, c = along, n = towards the road), build() for what stands there, crew() for who is there and what they do, on() for when.
import*as T from'three';
import{W,height,roadsAt,collide,rng,clamp,lerp,inside,wet}from'./world.js';
import{patch}from'./ground.js';
import{addPost}from'./posts.js';
import{parkAt}from'./parked.js';
import{Kit,newKit,kitMesh,UP,SPH,plot,clearPlot,verge,reserved,area,HOT,table,chair,pot,fire,bulb,U3,TYRE,bush}from'./places.js';
import{cast,POSE,dressCast,walkTo,sayAs,footY,_street,KIND}from'./life.js';
export const venues=[],env={night:0,time:'Afternoon',day:'Weekday'};// env is set by main.js
export const DAYS=['Weekday','Friday','Sunday'];
const MECCA=64.6*Math.PI/180;// direction of prayer from Abuja, clockwise from north
const Rr=Math.random,pick=a=>a[Rr()*a.length|0],P2=6.2832;
// ---------- where ----------
const free=(x,z,cx,cz,nx,nz,w,d)=>{let lo=1e9,hi=-1e9;for(let u=-w;u<=w;u+=1.7)for(let v=-d;v<=d;v+=1.7){const X=x+cx*u+nx*v,Z=z+cz*u+nz*v,y=height(X,Z);lo=Math.min(lo,y);hi=Math.max(hi,y);if(hi-lo>1.7||roadsAt(X,Z,2.6).some(h=>h.r.c>0)||collide(X,Z,.5).hit||reserved(X,Z)||wet(X,Z))return false}return true};
// open ground close to a building, with its long side set at an angle that is given (rows of worshippers all face one way)
function court(x0,z0,w,d,face,r0){let b=null;for(let r=r0;r<150;r+=6)for(let i=0;i<28;i++){const a=i/28*P2,x=x0+Math.cos(a)*r,z=z0+Math.sin(a)*r,h=face===null?Math.atan2(x0-x,z0-z):face,nx=Math.sin(h),nz=Math.cos(h),cx=nz,cz=-nx;let rd=70;for(const q of[14,26,40])if(rd==70&&[0,1,2,3,4,5,6,7].some(k=>roadsAt(x+Math.cos(k*.785)*q,z+Math.sin(k*.785)*q,2).some(h=>h.r.c>1&&h.off<.3)))rd=q;const c=r+rd*2.2;if(b&&c>=b.c||!free(x,z,cx,cz,nx,nz,w,d))continue;b={c,x,z,cx,cz,nx,nz,w,d,kill:[]}}return b}
export function planVenues(LIST){venues.length=0;const R=rng(1207),put=(k,n,p,o={})=>{if(!p)return false;venues.push(clearPlot(Object.assign(p,{k,n},o)));return true};
 for(const[k,n,x,z]of[...LIST,['park','Berger Bus Stop',-4290,-880],['park','Area 1 Bus Stop',-2150,3215]]){
  if(k=='park'&&!put('park',n,plot(x,z,{w:15,d:8.5,reach:260,big:500,most:2})))console.warn('no room for park',n);
  if(k=='mosque'){const big=/National/.test(n);if(!put('mosque',n,court(x,z,big?14:8.5,big?10:7,Math.PI-MECCA,big?72:12)))console.warn('no room at',n)}
  if(k=='church'){const big=/National/.test(n);if(!put('church',n,court(x,z,9,7.5,null,big?56:14)))console.warn('no room at',n)}}
 const nm={wash:['Sparkle Car Wash','Executive Car Wash','Shine Shine Car Wash','Water No Get Enemy Car Wash'],joint:['Moonlight Garden','Capital Fish & Suya','Cool Breeze Garden','Point & Kill Corner'],ball:['the red-earth pitch','the evening pitch']},n_={};
 // near the places people start from first, then spread over the busy districts
 const near={wash:[[-2350,-250],[-3500,-2700],[-900,2700]],joint:[[-2500,350],[-1200,-2700],[-3000,-900]],ball:[[-2050,-650],[-3300,-2500],[300,1900],[-600,-900]]},size={wash:{w:11,d:7.5},joint:{w:11.5,d:8.5},ball:{w:15.5,d:9.5,flat:1.5}},want={wash:15,joint:11,ball:15},gap={wash:520,joint:620,ball:560};
 for(const k of['ball','joint','wash']){let left=want[k],tries=0;const L=[...near[k]];while(left>0&&tries++<260){let x,z;if(L.length)[x,z]=L.shift();else{const r=W.roads[R()*W.roads.length|0];if(r.c<2||r.c>4||r.len<60||(HOT[area(r.p[0].x,r.p[0].z)]??1)>1)continue;({x,z}=r.p[r.p.length>>1]);const E=W.box;if(x<E[0]+260||x>E[1]-260||z<E[2]+260||z>E[3]-260)continue}
   if(venues.some(v=>v.k==k&&Math.hypot(v.x-x,v.z-z)<gap[k]))continue;const p=plot(x,z,{...size[k],reach:150,big:260,most:1});if(p&&!venues.some(v=>v.k==k&&Math.hypot(v.x-p.x,v.z-p.z)<gap[k]*.7)){const i=n_[k]=(n_[k]||0);put(k,nm[k][i%nm[k].length],p);n_[k]++;left--}}}}
// ---------- signs ----------
const DEST=['WUSE · BERGER','NYANYA · MARARABA','KUBWA · ZUBA','AREA 1 · GARKI','LUGBE · AIRPORT','GWARINPA · KADO','KARU · JIKWOYI'];let uv;
export function signs(A,u){uv=u;uv.v={};uv.dest=DEST.map((s,i)=>A.hand(s,['#f4efe0','#ffd23c'][i&1],['#8f1d1d','#17356f'][i&1],256,48));
 for(const v of venues)if(!uv.v[v.n]&&/wash|joint|park|church/.test(v.k))uv.v[v.n]=v.k=='wash'?A.hand(v.n.toUpperCase(),'#1663a8','#ffffff',384,72,'Cars · Jeeps · Bikes · Rugs'):v.k=='joint'?A.hand(v.n.toUpperCase(),'#7a1512','#ffe14d',384,72,'Suya · Roasted catfish · Cold drinks'):v.k=='park'?A.hand(v.n.toUpperCase(),'#0b5d3b','#ffffff',384,72,'All passengers, queue here'):A.hand('SUNDAY SERVICE','#5a2d8a','#ffffff',384,72,v.n);
 uv.prayer=A.hand('JUMA’AT PRAYER','#0b6b3f','#ffffff',256,64,'Please slow down')}
// ---------- what stands there ----------
const parts=[],glow=[];let ball=null;
// light under the bulbs of the closest night spot, and a coloured one that turns over the dancers. They only exist at night.
export const setGlow=on=>{for(const l of glow)l.visible=on};
const yAt=(v,a,b)=>height(v.x+v.cx*a+v.nx*b,v.z+v.cz*a+v.nz*b)-v.y,wx=(v,a,b)=>v.x+v.cx*a+v.nx*b,wz=(v,a,b)=>v.z+v.cz*a+v.nz*b,post=(v,a,b,r,kind='thing')=>addPost(wx(v,a,b),wz(v,a,b),r,height(wx(v,a,b),wz(v,a,b)),kind);
const face=(v,du,dv)=>Math.atan2(v.cx*du+v.nx*dv,v.cz*du+v.nz*dv);
const on2=(k,v,a,b,f)=>{const g=k.g;k.g=g.clone().multiply(new T.Matrix4().makeTranslation(a,yAt(v,a,b)+(v.pad?.06:0),b));f();k.g=g};
const tent=(k,w,d,h,c)=>{for(const x of[-1,1])for(const z of[-1,1])k.rod([x*w/2,0,z*d/2],[x*w/2,h,z*d/2],.035,'#d9dcdd',6);for(let i=0;i<4;i++){const g=new T.ConeGeometry(1,1,1,1,true,i*Math.PI/2+Math.PI/4,Math.PI/2);k.add(g,i&1?c:'#f6f6f2',0,h+.45,0,0,0,0,w*.7071,.9,d*.7071)}for(const z of[-1,1])k.box(w,.26,.02,c,0,h-.12,z*d/2);for(const x of[-1,1])k.box(.02,.26,d,'#f6f6f2',x*w/2,h-.12,0)};
const speaker=(k,x,z,a=0,n=2)=>{for(let i=0;i<n;i++){k.box(.62,.88,.5,'#17181a',x,.44+i*.9,z,a);for(const[y,r]of[[.30,.22],[.66,.12]])k.cyl(r,.03,'#3b3e42',x+Math.sin(a)*.26,y+i*.9,z+Math.cos(a)*.26,Math.PI/2,0,r*.8,14)}};
const lights=(k,A,n=9)=>{for(let i=0;i<A.length-1;i++){const a=A[i],b=A[i+1];let p=a;for(let j=1;j<=n;j++){const t=j/n,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*.45,a[2]+(b[2]-a[2])*t];k.rod(p,q,.008,'#1c1c1c',3);if(j<n)k.with(0,1,()=>k.ball(.06,['#ffe9b0','#ffb35c','#fff6da'][j%3],q[0],q[1]-.06,q[2],1,6));p=q}}};
const BUILD={
 wash(k,v,R){v.pad=true;const s=uv.v[v.n];
  // tower with the water tank, and the shed it feeds
  on2(k,v,-9.2,-5,()=>{for(const x of[-.8,.8])for(const z of[-.8,.8])k.box(.10,3.2,.10,'#6f7478',x,1.6,z);k.box(1.9,.08,1.9,'#6f7478',0,3.2,0);for(const s of[-1,1])k.rod([s*.8,.2,.8],[-s*.8,3.1,.8],.03,'#6f7478',5);k.cyl(.85,1.7,'#1b1d1f',0,4.1,0,0,0,.85,18);k.cyl(.25,.12,'#111',0,5.0,0);k.rod([.7,3.2,.4],[.7,.6,.4],.03,'#dfe3e4',5)});post(v,-9.2,-5,1);
  on2(k,v,1.5,-4.2,()=>{for(const x of[-4,0,4])for(const z of[-2,2])k.box(.12,2.9,.12,'#c9ced1',x,1.45,z);for(let i=0;i<13;i++)k.box(1.02,.05,4.9,i&1?'#2c6fae':'#3a80c2',-6.12+i*1.02,3.0+(i&1?.02:0),0,0,.05);k.box(13,.06,.06,'#c9ced1',0,2.85,2)});for(const x of[-2.5,1.5,5.5])for(const z of[-6.2,-2.2])post(v,x,z,.12,'pole');
  // sign, buckets, suds, hose, pump
  on2(k,v,-8.6,6.2,()=>{for(const x of[-1.7,1.7])k.box(.1,2.9,.1,'#8a8f92',x,1.45,0);for(const[z,a]of[[.05,0],[-.05,Math.PI]])k.pic(3.7,.70,s,0,2.6,z,a,.5)});for(const x of[-10.3,-6.9])post(v,x,6.2,.1,'pole');
  for(const[a,b]of[[-2.6,-3],[-2.4,1],[1.6,-3.4],[5.6,-2.6]])on2(k,v,a,b,()=>{k.cyl(.15,.28,['#c8202a','#1f6fb0','#e6b800'][R()*3|0],0,.14,0,0,0,.18,12);k.cyl(.17,.03,'#eef6fa',0,.27,0,0,0,.17,12)});
  for(let i=0;i<34;i++){const c=[-.5,3.5][i&1],s=R()<.5?-1:1,a=c+s*(.95+R()*.35),b=-4.2+(R()-.5)*5;for(let j=0;j<9;j++)on2(k,v,a+(R()-.5)*.34,b+(R()-.5)*.42,()=>k.ball(.018+R()*.045,'#eef5f8',0,.004,0,.42,8))}
  on2(k,v,7.9,-5.6,()=>{k.box(.7,.5,.5,'#d8a512',0,.35,0);k.cyl(.12,.5,'#26282a',0,.70,0,0,Math.PI/2)});{let p=null;for(let i=0;i<26;i++){const t=i/25,a=7.6-t*3.4+Math.sin(t*9)*.7,b=-5.2+t*3.2+Math.cos(t*7)*.6,q=[a,yAt(v,a,b)+.09,b];if(p)k.rod(p,q,.02,'#2f7d46',4);p=q}}
  for(const[a,b,h]of[[8.4,3.2,-1.9],[8.9,4.6,-1.9],[7.6,5.2,-2.5]])on2(k,v,a,b,()=>chair(k,0,0,h,'#1f5fae'));on2(k,v,8.4,3.9,()=>U3(k,'#1f6fb0',1.7,2.35));
  // wet concrete gutter
  k.box(13,.03,.3,'#4a4e50',1.5,yAt(v,1.5,-1.4)+.07,-1.4)},
 park(k,v,R){v.pad=true;const s=uv.v[v.n];for(const x of[-13.6,-9.0])post(v,x,7.6,.12,'pole');
  on2(k,v,-11.3,7.6,()=>{for(const x of[-2.3,2.3])k.box(.12,3.8,.12,'#8a8f92',x,1.9,0);for(const[z,a]of[[.05,0],[-.05,Math.PI]])k.pic(4.9,.92,s,0,3.3,z,a,.5)});
  // ticket stand, waiting shed, bags, tyres
  on2(k,v,11.6,4.6,()=>{U3(k,'#0b7a4b',1.7,2.4);table(k,1.3,.6,.76,'#8a6238',0,.1);k.box(.4,.05,.3,'#e8e2d0',-.2,.81,.1);chair(k,0,-.6,0,'#c8202a')});post(v,11.6,4.7,.6);
  on2(k,v,-8,-7,()=>{for(const x of[-3,0,3])for(const z of[-.8,.8])k.box(.1,2.6,.1,'#7b8084',x,1.3,z);k.box(6.8,.07,2.3,'#93999c',0,2.65,0,0,-.05);for(const x of[-1.9,1.5]){k.box(2.7,.06,.34,'#7a5530',x,.45,.2);for(const q of[-1.1,1.1])k.box(.06,.44,.3,'#5b3f22',x+q,.22,.2)}});for(const x of[-11,-8,-5])for(const z of[-7.8,-6.2])post(v,x,z,.1,'pole');
  const C=['#7a3b8c','#c8342a','#2b5fa8','#1b1d20','#8a6238','#2f7d46'];for(const[a,b]of[[-3.6,5.4],[-3.1,5.0],[1.2,5.6],[1.7,5.2],[5.4,5.4],[9.8,2.2],[10.2,2.8],[-7,-5.2]])on2(k,v,a,b,()=>{const c=C[R()*6|0];if(R()<.5){k.box(.62,.40,.34,c,0,.20,0,R()*3);k.box(.2,.05,.05,'#111',0,.43,0)}else{k.box(.46,.62,.28,'#e9e4d8',0,.31,0,R()*3);k.box(.47,.10,.29,c,0,.36,0,0)}});
  for(let i=0;i<4;i++)on2(k,v,13.2,-6.4,()=>k.add(TYRE,'#1a1b1d',0,.12+i*.21,0,Math.PI/2,0,0,1.25));post(v,13.2,-6.4,.4)},
 joint(k,v,R){v.pad=true;const s=uv.v[v.n];
  on2(k,v,-7.6,7.4,()=>{for(const x of[-2.1,2.1])k.box(.1,3.2,.1,'#5b3f22',x,1.6,0);for(const[z,a]of[[.05,0],[-.05,Math.PI]])k.pic(4.4,.92,s,0,2.85,z,a,.75);k.with(0,1,()=>{for(let i=0;i<14;i++)k.ball(.05,i&1?'#ffd98a':'#ff8a5c',-2.1+i*.323,3.36,0,1,6)})});for(const x of[-9.7,-5.5])post(v,x,7.4,.1,'pole');
  // kitchen shed at the back
  on2(k,v,-6.2,-6,()=>{for(const x of[-3.4,0,3.4])for(const z of[-1.4,1.4])k.box(.1,2.7,.1,'#5b3f22',x,1.35,z);for(let i=0;i<24;i++)k.box(.32,.05,3.6,i&1?'#a88a52':'#8f7440',-3.68+i*.32,2.78+(i&1?.02:0),0,0,.09);k.box(7,1.2,.06,'#8f6a3a',0,.6,-1.4);
   k.box(1.9,.40,.72,'#33302d',-2,.62,.9);fire(k,-2,.83,.9,1.75,.6);for(let i=0;i<13;i++){const x=-2.8+i*.133;k.rod([x,.93,.45],[x,.93,1.35],.006,'#d9b77c',3);for(let j=0;j<4;j++)k.ball(.045,j&1?'#7a3a18':'#8f4a1e',x,.93,.74+j*.11,.6,6)}
   k.box(1.7,.40,.72,'#33302d',1.2,.62,.9);fire(k,1.2,.83,.9,1.55,.6);for(let i=0;i<5;i++){const x=.56+i*.32;k.add(SPH(9),'#5a3a22',x,.94,.88,0,0,0,.075,.055,.26);k.box(.12,.02,.10,'#4a2f1c',x,.94,1.17,.78);k.ball(.02,'#e8d9b0',x+.04,.975,.70,1,5)}
   for(const x of[-2.8,-1.2,.5,1.9])k.box(.06,.45,.6,'#262321',x,.22,.9);k.box(1.1,.95,.65,'#f1f3f3',2.7,.5,-.7);k.box(1.12,.08,.67,'#1f6fb0',2.7,1.0,-.7);pot(k,-2.9,.0,-.7,.28,'#1f1f1f');bulb(k,-2,2.1,.3);bulb(k,1.2,2.1,.3)});for(const x of[-8.2,-5.0])post(v,x,-5.1,.75);post(v,-3.5,-6.7,.5);
  // tables, some with four chairs, and the floor for dancing with its speakers
  v.tables=[[-7.8,-1.2],[-4.0,-.6],[-8.2,3.0],[-4.3,3.6],[-.4,4.4],[-.2,-3.4]];v.seats=[];for(const[a,b]of v.tables){post(v,a,b,.5);const t=['#f4f4f1','#c8202a','#1f5fae'][R()*3|0];on2(k,v,a,b,()=>{k.cyl(.52,.03,'#f4f4f1',0,.72,0,0,0,.52,18);k.cyl(.05,.7,'#e4e4e0',0,.36,0);for(let i=0;i<4;i++){const c=i*1.571+.785;chair(k,Math.sin(c)*.98,Math.cos(c)*.98,c+Math.PI,t)}for(const[c,q]of[[.4,'#2f7d3a'],[2.2,'#7a4a1c'],[4,'#e8831f'],[5.2,'#1b1b1b']])k.cyl(.035,.24,q,Math.cos(c)*.27,.85,Math.sin(c)*.27);k.cyl(.13,.02,'#d9cfae',.05,.745,-.1,0,0,.15,12);for(let i=0;i<4;i++)k.ball(.04,'#7a3a18',.05+(i-1.5)*.05,.77,-.1,.6,5);k.with(0,1,()=>k.cyl(.03,.05,'#ffd98a',-.1,.76,.12))});for(let i=0;i<4;i++){const c=i*1.571+.785;v.seats.push([a+Math.sin(c)*.98,b+Math.cos(c)*.98,Math.sin(c+Math.PI),Math.cos(c+Math.PI)])}}
  on2(k,v,9.6,-5.6,()=>{speaker(k,-1.6,0,-.25,3);speaker(k,1.0,0,-.7,3);table(k,1.2,.6,.95,'#1d1e20',-.3,-.6);k.box(.8,.1,.4,'#2b2e33',-.3,1.02,-.6);k.with(0,1,()=>{k.box(.6,.02,.25,'#3fd0ff',-.3,1.08,-.6)})});for(const x of[8,10.6])post(v,x,-5.6,.45);
  const Q=[[-10.8,3.3,-7.8],[-10.8,3.5,7],[-1,3.6,7.6],[10.8,3.6,6.8],[10.8,3.6,-7.4],[-1,3.4,-7.6],[-10.8,3.3,-7.8]].map(([a,h,b])=>[a,yAt(v,a,b)+h,b]);for(const q of Q.slice(1)){k.box(.08,3.7,.08,'#5b3f22',q[0],q[1]-1.75,q[2]);post(v,q[0],q[2],.08,'pole')}lights(k,Q);lights(k,[Q[1],[2,yAt(v,2,0)+3.9,0],Q[4]],14);lights(k,[Q[5],[2,yAt(v,2,0)+3.9,0],Q[3]],12);
  for(const b of[-3,0,3])for(let i=0;i<7;i++)on2(k,v,-11.2,b+(i-3)*.42,()=>bush(k,0,.05,0,.34,i%3?null:'#d8328a',R,14))},
 mosque(k,v,R){const big=v.w>10;v.rows=big?5:4;v.cols=big?13:9;const C=['#7a1f2e','#1f4f3a','#23406b','#8a6a2a','#5a2a4a','#2f5a50'];
  for(let j=0;j<v.rows;j++)for(let i=0;i<v.cols;i++){const a=(i-(v.cols-1)/2)*.86,b=v.d-3.0-j*1.7,c=C[(j*2+(i>>1))%6];on2(k,v,a,b,()=>{k.box(.76,.02,1.32,c,0,.045,0);k.box(.60,.006,1.14,'#d9c48a',0,.058,0);k.box(.54,.006,1.08,c,0,.062,0);k.box(.22,.006,.22,'#d9c48a',0,.066,.32,.785)})}
  on2(k,v,0,v.d-1.35,()=>{k.box(.9,.02,1.4,'#1f4f3a',0,.045,0);k.box(.7,.006,1.2,'#e9dcae',0,.058,0);k.box(.62,.006,1.12,'#1f4f3a',0,.062,0)});
  // shoes left behind the last row, kettles for washing, a notice for drivers
  for(let i=0;i<v.cols*2;i++){const a=(i-v.cols)*.42+R()*.1,b=v.d-3-v.rows*1.7-.2-R()*.4;on2(k,v,a,b,()=>{const c=['#3a2618','#1b1c1f','#7a5a3a','#5b4632'][R()*4|0],h=(R()-.5)*.6;for(const s of[-.06,.06])k.box(.085,.06,.26,c,s,.07,0,h)})}
  for(let i=0;i<6;i++)on2(k,v,-v.w+.9+(i%3)*.4,-v.d+1+(i>2?.4:0),()=>{k.cyl(.11,.22,['#2f7d46','#1f6fb0','#c8342a'][i%3],0,.12,0,0,0,.13,12);k.rod([.1,.16,0],[.24,.27,0],.018,'#d9d9d2',4)});
  on2(k,v,v.w-1.2,-v.d+.8,()=>{for(const x of[-.7,.7])k.box(.06,1.5,.06,'#777',x,.75,0);for(const[z,a]of[[.035,0],[-.035,Math.PI]])k.pic(1.7,.38,uv.prayer,0,1.35,z,a,.1)});
  for(let i=0;i<8;i++){const t=i/7*2-1;on2(k,v,t*(v.w-.4),-v.d+.1,()=>{k.cyl(.02,.5,'#e8641e',0,.29,0,0,0,.14,10);k.cyl(.085,.09,'#f4f4f1',0,.32,0,0,0,.10,10);k.box(.32,.03,.32,'#e8641e',0,.03,0)})}},
 church(k,v,R){const s=uv.v[v.n];v.seats=[];
  for(const x of[-4.4,0,4.4])on2(k,v,x,-1.4,()=>tent(k,4.3,5.6,2.6,x?'#5a2d8a':'#2b5fa8'));
  for(let j=0;j<4;j++)for(let i=0;i<14;i++){if(i==6||i==7)continue;const a=(i-6.5)*.86,b=.6-j*1.15;on2(k,v,a,b,()=>chair(k,0,0,0,'#f4f4f1'));v.seats.push([a,b,0,1])}
  on2(k,v,0,4.6,()=>{k.box(8,.32,3,'#6d4c2a',0,.10,0);k.box(8.1,.06,3.1,'#8f1d2e',0,.28,0);k.box(.62,1.05,.42,'#7a4a24',0,.83,-.9);k.box(.72,.05,.5,'#5b3418',0,1.37,-.88,0,.2);k.box(.07,.42,.02,'#e6c86a',0,.95,-1.12);k.box(.25,.07,.02,'#e6c86a',0,1.02,-1.12);
   k.box(1.3,.12,.36,'#1b1c1f',2.6,1.1,-.2);k.box(1.2,.02,.16,'#f4f4f1',2.6,1.17,-.28);for(const x of[2.1,3.1])k.rod([x-.2,.3,-.2],[x+.2,1.05,-.2],.02,'#555',4);
   for(const[x,y,r,h]of[[-2.9,.62,.28,.42],[-3.4,.85,.17,.22],[-2.5,.85,.17,.22]])k.cyl(r,h,'#b3202e',x,y,.1,h>.3?Math.PI/2:.2,0,r,16);for(const x of[-3.7,-2.1]){k.rod([x,.3,.2],[x,1.25,.2],.015,'#aaa',4);k.cyl(.24,.015,'#d9b24a',x,1.27,.2,.2,0,.24,16)}
   for(const x of[-4.2,4.2])k.box(.08,3.2,.08,'#8a8f92',x,1.5,1.4);for(const[z,a]of[[1.36,Math.PI],[1.44,0]])k.pic(6.6,1.24,s,0,2.7,z,a,.2)});
  on2(k,v,-5.4,3.6,()=>speaker(k,0,0,Math.PI-.3,2));on2(k,v,5.4,3.6,()=>speaker(k,0,0,Math.PI+.3,2));for(const x of[-5.4,5.4])post(v,x,3.6,.45);for(const x of[-3,-1,1,3])post(v,x,5.2,1.1);
  on2(k,v,7.6,-5.4,()=>{table(k,1.4,.6,.76,'#f4f4f1');for(let i=0;i<9;i++)k.cyl(.035,.18,'#cfe6f2',-.5+(i%5)*.2,.87,i>4?.12:-.08)})},
 ball(k,v,R){for(const s of[-1,1]){const u=s*13.4;for(const b of[-1.6,1.6]){on2(k,v,u,b,()=>k.rod([0,-.1,0],[(R()-.5)*.06,1.85,0],.04,'#8a6a42',6));post(v,u,b,.07,'pole')}const y=yAt(v,u,-1.6),z=yAt(v,u,1.6);k.rod([u,y+1.82,-1.7],[u,z+1.82,1.7],.035,'#8a6a42',6)}
  // a line scratched in the sand, sandals, water sachets, a log and old tyres to sit on
  for(let i=0;i<64;i++){const a=i/64*P2,x=Math.cos(a)*2.4,z=Math.sin(a)*2.4;k.box(.24,.012,.05,'#e6d6bd',x,yAt(v,x,z)+.055,z,-a-Math.PI/2)}for(let i=0;i<16;i++){const z=-7.4+i*.99;k.box(.05,.012,.9,'#e6d6bd',0,yAt(v,0,z)+.055,z)}
  on2(k,v,-4,-8.9,()=>k.cyl(.17,3.4,'#6d4c2a',0,.2,0,0,Math.PI/2,.15,10));for(const a of[2.2,3.1,4.0])on2(k,v,a,-8.9,()=>{k.add(TYRE,'#1a1b1d',0,.12,0,Math.PI/2,0,0,1.2);k.add(TYRE,'#1d1e20',0,.32,0,Math.PI/2,0,0,1.15)});post(v,-4,-8.9,.2);
  for(let i=0;i<12;i++)on2(k,v,6+R()*2.4,-8.9+R()*.8,()=>k.box(.09,.05,.25,['#1f5fae','#c8202a','#1b1c1f','#e6b800'][i&3],0,.05,0,R()*3))}};
export function build({scene,solid,pad,R,phone,frame}){for(const c of phone?[0xffc27a]:[0xffc27a,0xff5fa8]){const l=new T.PointLight(c,0,30,1.25);l.visible=false;glow.push(l);scene.add(l)}
 for(const v of venues){v.y=height(v.x,v.z);v.pad=/wash|park|joint/.test(v.k);const k=newKit();k.g=frame(v,v.y);BUILD[v.k](k,v,R);const m=kitMesh(k,solid);m.visible=false;scene.add(m);parts.push([v,m]);if(v.pad)pad(v,-v.w,v.w,-v.d,v.d+(v.r?verge(v.r)+.3:0));
  const a=Math.atan2(v.nx,v.nz);
  if(v.k=='wash')for(const[u,b]of[[-.5,-4.2],[3.5,-4.2],[-2.2,2.6]])parkAt.put?.(wx(v,u,b),wz(v,u,b),a+(R()<.3?Math.PI:0),['camry18','corolla','corolla03','accord18','crv','hilux','prado','camry07','accord07'].sort(()=>R()-.5).find(n=>KIND.some(q=>q[0]==n))||KIND[0][0]);
  if(v.k=='park'){v.bus=[];for(let i=0;i<6;i++){const u=-9+i*3.7,b=-1.2,q=parkAt.put?.(wx(v,u,b),wz(v,u,b),a,i==5?'keke':'van');if(q)v.bus.push([u,b,q])}const K=new Kit;K.g=frame(v,v.y);v.bus.forEach(([u,b,q],i)=>{if(q.H<1.9)return;const y=q.y-v.y+q.H+.22,s=uv.dest[(i+venues.indexOf(v))%uv.dest.length];for(const[z,r]of[[.04,0],[-.04,Math.PI]])K.pic(1.75,.33,s,u,y,b+q.L*.35+z,r,.5);K.box(1.8,.36,.05,'#2b2e31',u,y,b+q.L*.35);for(const e of[-.6,.6])K.rod([u+e,y-.28,b+q.L*.35],[u+e,y-.1,b+q.L*.35],.02,'#444',4)});if(v.bus.length){const h=new T.Mesh(K.geo(),solid);h.geometry.computeBoundingSphere();h.castShadow=true;h.visible=false;scene.add(h);parts.push([v,h])}}}
 // trodden earth of the pitches
 {const P=[],I=[],A=[];for(const v of venues)if(v.k=='ball'){const nu=26,nv=16,b0=P.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=(i/nu*2-1)*(v.w-.3),b=(j/nv*2-1)*(v.d-.2),x=wx(v,u,b),z=wz(v,u,b);P.push(x,height(x,z)+.045,z);A.push(Math.min(1,Math.min(v.w-Math.abs(u),v.d-Math.abs(b))/2.2))}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=b0+j*(nu+1)+i;I.push(a,a+nu+1,a+1,a+1,a+nu+1,a+nu+2)}}
  if(P.length){const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aA',new T.Float32BufferAttribute(A,1));g.setIndex(I);g.computeVertexNormals();const m=new T.Mesh(g,patch(new T.MeshStandardMaterial({color:0xa8663f,roughness:.97,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-6}),{vh:'attribute float aA;varying float vA;',v:'vA=aA;',fh:'varying float vA;',col:'float n1=texture2D(uNoise,vW.xz*.05).r,n2=texture2D(uNoise,vW.xz*.55).g,n3=texture2D(uNoise,vW.xz*.17+.4).r;diffuseColor.rgb*=.74+.34*n1+.22*n2;diffuseColor.a=smoothstep(.10,.75,vA+(n3-.5)*.9);'}));m.receiveShadow=true;scene.add(m)}}
 {const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');x.fillStyle='#f2f0e8';x.fillRect(0,0,128,64);x.fillStyle='#1b1c1e';for(const[a,b]of[[8,32],[34,14],[34,50],[60,32],[86,14],[86,50],[112,32],[60,4],[60,62]]){x.beginPath();for(let i=0;i<5;i++)x.lineTo(a+Math.cos(i*1.257)*8,b+Math.sin(i*1.257)*6);x.fill()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;ball=new T.Mesh(new T.SphereGeometry(.12,18,12),patch(new T.MeshStandardMaterial({map:t,roughness:.6}),{}));ball.castShadow=true;ball.visible=false;ball.frustumCulled=false;scene.add(ball)}}
// ---------- when ----------
const day=()=>env.night<.5,ON={wash:day,park:()=>true,joint:()=>env.night>.5||env.time=='Golden hour',mosque:()=>env.day=='Friday'&&env.time=='Afternoon',church:()=>env.day=='Sunday'&&env.time=='Morning',ball:day,clean:day};
export const isOn=v=>ON[v.k]();const SHOW=v=>v.k=='mosque'||v.k=='church'?isOn(v):true;
// ---------- who, and what they do. A person: where (u,v), facing (du,dv), outfit, and act(a,dt) ----------
const to=(a,pose,w=1,dt=1)=>{a.pose=pose;a.pw=w>a.pw?Math.min(w,a.pw+dt*3.5):Math.max(w,a.pw-dt*3.5)},swing=(a,row,f)=>{a.pose=row+.5+.5*Math.sin(f)};
const PRAY=[[0,4],[8,4],[9.4,0],[12.6,0],[13.8,4],[15.4,4],[17.6,12],[21.6,12],[22.9,16],[25,16],[26.2,12],[30,12],[32.4,4],[34,4]];
const along=(L,t)=>{let i=0;while(i<L.length-2&&L[i+1][0]<t)i++;const[a,x]=L[i],[b,y]=L[i+1],k=clamp((t-a)/(b-a),0,1);return x+(y-x)*k*k*(3-2*k)};
let clock=0;
const still=a=>to(a,a.pose,0,a.dt),sit=(q=0)=>a=>{const e=Math.sin(clock*.55+a.id*2.1);a.pw=1;a.pose=q&&e>.55?POSE.eat:q&&e>.35?POSE.seat+(e-.35)/.2:POSE.seat},call=say=>a=>{const c=(clock+a.id*1.7)%7;to(a,a.pose,c<4?1:0,a.dt);if(a.pw>.02)swing(a,POSE.call,clock*6+a.id);a.say=say};
const step=(L,sp=1.1,wait=2)=>a=>{a.w??=0;a.i??=0;if(a.hold>0){a.hold-=a.dt;walkTo(a,a.x,a.z,a.dt);return}const[u,b]=L[a.i%L.length],x=wx(a.v,u,b),z=wz(a.v,u,b),d=Math.hypot(x-a.x,z-a.z);if(d<.15){a.i++;a.hold=wait*(.5+Rr());return}const k=Math.min(1,sp*a.dt/d);walkTo(a,a.x+(x-a.x)*k,a.z+(z-a.z)*k,a.dt)};
// sweeping: slow steps along the kerb, the broom going from side to side in front
const sweep=(u0,u1,b,sp=.22)=>a=>{const v=a.v,m=(u0+u1)/2,w=(u1-u0)/2,t=clock*sp/Math.max(.4,w)+a.id,u=m+w*Math.sin(t),d=Math.cos(t)>0?1:-1,f=clock*3.1+a.id;walkTo(a,wx(v,u,b),wz(v,u,b),a.dt,face(v,d*.5,-.8));a.i=0;a.pw=1;swing(a,POSE.scrub,f);
 const s=Math.sin(a.hd),c=Math.cos(a.hd),o=.22*Math.sin(f);held.push({k:'broom',x:a.x+s*1.16+c*o,z:a.z+c*1.16-s*o,h:a.hd,t:-.42,r:o*.5});if(Rr()<a.dt*1.6)puffs.push({x:a.x+s*1.2,y:a.y+.06,z:a.z+c*1.2,dust:1})};
// carrying bags from the heap to the back of the truck
const carry=(from,to_)=>a=>{const full=a.i%2==1;step([from,to_],1.05,1.5)(a);if(a.i===undefined)return;const s=Math.sin(a.hd),c=Math.cos(a.hd);if(a.hold>0&&a.i%2==1){a.pw=Math.min(1,a.pw+a.dt*4);a.pose=POSE.bow}else if(full){a.pw=1;a.pose=POSE.scrub+.5;held.push({k:'bags1',x:a.x+s*.40,y:a.y+.72,z:a.z+c*.40,h:a.hd,t:0})}else to(a,a.pose,0,a.dt)};
const CREW={
 clean(v){const L=[],add=(u,b,du,dv,fit,act,o)=>L.push({u,b,du,dv,fit,act,top:'#f0641a',...o}),d=v.dir,e=v.L;
  add(-d*(e+.6),v.kerb+.7,0,-1,'capboy',sweep(-d*(e+2.4)-.8,-d*(e+2.4)+.8,v.kerb+.9),{say:'clean'});add(0,v.kerb+1.9,0,-1,'tee',sweep(-e*.6,e*.6,v.kerb+1.9));
  add(d*e*.4,v.kerb+1.3,d,0,'capboy',carry([d*e*.45,v.kerb+1.35],[d*(e+1.5),v.kerb+.1]));add(d*e*.2,-1.9,d,0,'tee',carry([d*e*.35,-1.75],[d*(e+1.5),v.kerb-.5]));
  add(-d*(e+5.2),v.kerb+.5,-d,.25,'capboy',call('clean'),{say:'clean'});add(d*(e+.6),-2.3,-d,.2,'office',still,{say:'clean',top:'#e8d21a'});return L},
 wash(v){const L=[],add=(u,b,du,dv,fit,act,o)=>L.push({u,b,du,dv,fit,act,...o}),scrub=a=>{a.pw=1;swing(a,POSE.scrub,clock*5.2+a.id)};
  add(-1.85,-3.6,1,0,'tee',scrub);add(4.85,-4.8,-1,0,'capboy',scrub);add(.85,-5.2,-1,0,'tee',scrub);add(1.55,-3.2,1,-.2,'capboy',a=>{a.pw=1;a.pose=POSE.spray;a.hd=a.hd0+Math.sin(clock*.8)*.5;a.spray=true});add(-3.55,2.2,1,0,'tee',scrub);
  add(-5.5,6.9,.2,1,'capboy',call('wash'),{say:'wash'});add(8.4,3.2,Math.sin(-1.9),Math.cos(-1.9),'office',sit());add(8.9,4.6,Math.sin(-1.9),Math.cos(-1.9),'lady',sit());return L},
 park(v){const L=[],add=(u,b,du,dv,fit,act,o)=>L.push({u,b,du,dv,fit,act,...o});
  v.bus.forEach(([u,b,q],i)=>{add(u+1.65,b+q.L+.5,.15,1,['capboy','tee'][i&1],call('park'),{say:'park'});add(u+1.5,b-.6-(i%2)*.7,-1,.1,['jeans','trader','modest','office','lady','ankara'][i%6],still)});
  for(const[u,b,f]of[[-10.2,-6.75,'trader'],[-9.2,-6.75,'hijab'],[-7.0,-6.75,'elder'],[-5.9,-6.75,'jeans']])add(u,b,0,1,f,sit());add(11.6,3.95,0,1,'office',sit(),{say:'ticket'});
  add(10.6,6.2,.6,-1,'jeans',still);add(9.8,6.9,.6,-1,'modest',still);add(9.0,7.6,.6,-1,'tee',still);
  add(-12,4.2,1,0,'trader',step([[-12,5.0],[-3,6.4],[6,6.4],[8.6,4.6],[-2,4.6]],1.05,3),{say:'hawk'});add(0,6.6,1,0,'capboy',step([[1,6.9],[7.8,6.6],[-7.5,6.9],[-4,4.4]],1.25,2),{say:'one'});return L},
 joint(v){const L=[],add=(u,b,du,dv,fit,act,o)=>L.push({u,b,du,dv,fit,act,...o});add(-8.2,-6.0,0,1,'kaftan',a=>{to(a,a.pose,.75,a.dt);swing(a,POSE.scrub,clock*2.2)},{say:'suya'});add(-5.0,-6.0,0,1,'ankara',a=>{to(a,a.pose,.6,a.dt);swing(a,POSE.scrub,clock*1.8+2)},{say:'fish'});
  const D=[[4.2,-.6],[5.6,.6],[7.0,-.8],[5.0,-2.2],[8.4,.8],[6.6,2.2],[3.4,1.6],[8.8,-2.2]],F=['jeans','lady','tee','ankara','capboy','dress','jeans','senator'];D.forEach(([u,b],i)=>add(u,b,(9.4-u)*.3+(i%3-1),(-5.6-b)*.5,F[i],a=>{a.pw=1;const t=beat*Math.PI/2*(i%3==1?.5:1)+(i&1)*Math.PI;swing(a,POSE.dance,t);a.y=a.y0+.03*Math.abs(Math.cos(t))},{say:i==0?'joint':null}));
  v.seats.forEach(([u,b,x,z],i)=>{if(i*7%10<7)add(u,b,x,z,['senator','lady','office','jeans','ankara','gele','tee','dress'][i*3%8],sit(1))});add(-6,1,0,1,'office',step([[-6,-3.6],[-6.2,1.2],[-2.2,1.4],[-2.4,5.9],[-6.2,5.4]],1.3,2.5));add(1.6,6.9,-.3,1,'tee',call('joint'),{say:'joint'});return L},
 mosque(v){const L=[],F=['kaftan','kaftan','elder','senator','kaftan','capboy','senator','kaftan','elder'],act=a=>{a.pw=1;a.pose=POSE.bow+along(PRAY,(clock+34-a.lag)%34);a.calm=true};L.push({u:0,b:v.d-1.75,du:0,dv:1,fit:'elder',act,lag:0,top:'#f4f1e6'});
  for(let j=0;j<v.rows;j++)for(let m=0;m<v.cols;m++){const i=(v.cols>>1)+(m&1?-(m+1>>1):m>>1);if((i*5+j*3)%17==0)continue;L.push({u:(i-(v.cols-1)/2)*.86,b:v.d-3.55-j*1.7,du:0,dv:1,fit:F[(i*7+j*4)%9],act,lag:.12+Rr()*.55,h:.94+Rr()*.08})}
  L.push({u:v.w-2.4,b:-v.d+.4,du:0,dv:-1,fit:'office',act:call('traffic'),say:'friday'});return L},
 church(v){const L=[],add=(u,b,du,dv,fit,act,o)=>L.push({u,b,du,dv,fit,act,...o});
  const clap=a=>{a.pw=1;a.pose=POSE.clap+Math.max(0,Math.cos(beat*Math.PI))**2},praise=a=>{a.pw=1;swing(a,POSE.praise,beat*Math.PI/4+a.id*.2)};
  add(0,4.1,0,-1,'senator',a=>{const c=(clock+3)%14;to(a,a.pose,1,a.dt);swing(a,c<7?POSE.call:POSE.praise,clock*(c<7?3:1.4))},{lift:.31,say:'sunday'});for(let i=0;i<6;i++)add(-1.7+i*.68,5.5,0,-1,i&1?'gown':'gele',clap,{lift:.31,top:'#5a2d8a'});add(2.6,5.0,0,-1,'office',a=>{to(a,POSE.spray,1,a.dt)},{lift:.31});
  const F=['gele','senator','lady','office','dress','ankara','gown','kaftan','hijab','jeans'].filter(f=>f!='hijab');v.seats.forEach(([u,b,x,z],i)=>{const q=(i*11)%10;if(q>7)return;add(u,b+(q<3?.42:0),x,z,F[(i*5)%F.length],q==0?praise:q<3?clap:sit())});
  for(const[u,b,x,z,f]of[[-7.8,-5.2,1,.3,'gele'],[-6.7,-4.9,-1,-.3,'senator'],[-7.2,-6.2,.2,1,'dress'],[6.4,-6.2,1,.6,'lady'],[7.6,-6.4,-.2,1,'office']])add(u,b,x,z,f,still,{say:u==-6.7?'sunday':null});return L},
 ball(v){const L=[],n=v.few?3:5,T2=['#d8232a','#f0c419'],F=[[-11.8,0],[-7,-3.6],[-7,3.6],[-2.6,-1.4],[-3.2,3]];v.g={u:0,v:0,h:.12,du:1.2,dv:.7,dh:0,hold:0,cool:0,own:null,score:[0,0],joy:0,last:0};for(let t=0;t<2;t++)for(let i=0;i<n;i++){const s=t?-1:1,[u,b]=F[i];L.push({u:u*s,b:b*s,du:s,dv:0,fit:i%3==1?'capboy':'tee',top:T2[t],team:t,num:i,home:[u*s,b*s],act:player,say:i==0?null:'ball'})}
  for(const[u,b,f]of[[-5,-9.25,'jeans'],[-4.2,-9.25,'tee'],[-1.6,-9.0,'capboy'],[.2,-9.1,'ankara'],[6.8,-9.1,'lady']])L.push({u,b,du:(0-u)*.1,dv:1,fit:f,act:a=>{const j=v.g.joy>0;to(a,a.pose,j?1:0,a.dt);if(j)swing(a,POSE.praise,clock*9+a.id)}});return L}};
// ---------- football ----------
const locU=(v,a)=>(a.x-v.x)*v.cx+(a.z-v.z)*v.cz,locV=(v,a)=>(a.x-v.x)*v.nx+(a.z-v.z)*v.nz;let RP=null;
function player(a){const v=a.v,g=v.g,dt=a.dt,u=locU(v,a),b=locV(v,a),s=a.team?-1:1;a.kt=(a.kt??9)+dt;let tu=a.home[0],tv=a.home[1],sp=2.6;
 if(g.joy>0){const won=g.last==a.team;to(a,a.pose,won?1:0,dt);if(won){swing(a,POSE.praise,clock*8+a.id);tu=u+(g.u-u)*.2;tv=b+(g.v-b)*.2}else{tu=u;tv=b}sp=won?2.2:0}
 else{if(a.num==0){tu=-12.6*s;tv=clamp(g.v*.45,-1.3,1.3);sp=2.8;const c=Math.hypot(g.u-u,g.v-b);if(c<4.2&&g.own?.team!=a.team){tu=g.u;tv=g.v;sp=4}}
  else if(g.own===a){tu=13.4*s;tv=b*.6+Math.sin(clock*.9+a.id)*2.4;sp=3.5}
  else if(a.chase){tu=g.u+g.du*.35;tv=g.v+g.dv*.35;sp=4.5}
  else{const push=g.own?(g.own.team==a.team?3.4:-1.6):0;tu=clamp(a.home[0]+g.u*.55+push*s,-11.5,11.5);tv=clamp(a.home[1]+g.v*.35,-7,7);sp=3}}
 let du=tu-u,dv=tv-b,d=Math.hypot(du,dv);if(d>.01){du/=d;dv/=d}for(const q of v.crew_)if(q!==a&&q.team!==undefined){const x=u-locU(v,q),y=b-locV(v,q),e=Math.hypot(x,y);if(e<1.15&&e>.01){du+=x/e*(1.15-e)*2.2;dv+=y/e*(1.15-e)*2.2}}
 if(RP){const x=u-RP.u,y=b-RP.v,e=Math.hypot(x,y);if(e<2.4&&e>.01){du+=x/e*(2.4-e)*2;dv+=y/e*(2.4-e)*2;a.watch=1}}
 const m=Math.hypot(du,dv)||1,want=d<.25&&m<1.2?0:Math.min(sp,d*2.2+(m>1.2?1.5:0));a.sp=lerp(a.sp||0,want,1-Math.exp(-dt*5));a.mu=lerp(a.mu||0,du/m,1-Math.exp(-dt*7));a.mv=lerp(a.mv||0,dv/m,1-Math.exp(-dt*7));let nu=clamp(u+a.mu*a.sp*dt,-13.1,13.1),nv=clamp(b+a.mv*a.sp*dt,-8,8);if(a.kt<.42)nu=lerp(u,nu,.35),nv=lerp(b,nv,.35);
 const look=a.sp<.7?face(v,g.u-u,g.v-b):undefined;walkTo(a,wx(v,nu,nv),wz(v,nu,nv),dt,look);
 if(a.kt<.5){a.pw=Math.min(1,Math.min(a.kt/.08,(.5-a.kt)/.14));a.pose=POSE.kick+clamp(a.kt/.17,0,2)}else if(!(g.joy>0)){to(a,a.num==0&&Math.abs(g.u-u)<9?POSE.keeper:a.pose,a.num==0&&Math.abs(g.u-u)<9&&a.sp<1.6?1:0,dt)}}
function game(v,dt,P){const g=v.g,L=v.crew_.filter(a=>a.team!==undefined);if(!L.length)return;const pu=locU(v,P),pv=locV(v,P);RP=Math.abs(pu)<v.w+3&&Math.abs(pv)<v.d+3?{u:pu,v:pv}:null;
 if(g.joy>0){g.joy-=dt;if(g.joy<=0)Object.assign(g,{u:0,v:0,h:.12,du:(Rr()-.5)*2,dv:(Rr()-.5)*2,dh:0,own:null,cool:.4})}
 for(let t=0;t<2;t++){let b=null,bd=1e9;for(const a of L){a.chase=a.team==t?false:a.chase;if(a.team!=t||a.num==0)continue;const d=Math.hypot(locU(v,a)-g.u,locV(v,a)-g.v)-(a===g['c'+t]?.8:0);if(d<bd){bd=d;b=a}}if(b){b.chase=true;g['c'+t]=b}}
 g.cool-=dt;if(!(g.joy>0)&&g.cool<=0&&g.h<.9){let b=null,bd=g.own?.42:.62;for(const a of L){if(a===g.own)continue;const d=Math.hypot(locU(v,a)-g.u,locV(v,a)-g.v);if(d<bd){bd=d;b=a}}if(b){g.own=b;g.hold=0;g.cool=.35}}
 const o=g.own;if(o&&g.joy<=0){const s=o.team?-1:1,u=locU(v,o),b=locV(v,o),gu=13.4*s;g.hold+=dt;const near=(gu-u)*s,wants=o.num==0?g.hold>.6:near<7.5?g.hold>.35:g.hold>1.1+(o.id%5)*.35;
  if(g.shot!==undefined){g.shot-=dt;if(g.shot<=0){const[x,y,h]=g.aim;Object.assign(g,{du:x,dv:y,dh:h,own:null,cool:.28,shot:undefined});kicks.push({x:wx(v,g.u,g.v),z:wz(v,g.u,g.v)});if(Math.hypot(x,y)>5)for(let i=0;i<3;i++)puffs.push({x:wx(v,g.u,g.v),y:v.y+yAt(v,g.u,g.v)+.1,z:wz(v,g.u,g.v),dust:1})}}
  else if(wants&&o.kt>.6){let tu=gu,tv=(Rr()-.5)*3.4,sp=9+Rr()*3,h=1+Rr()*2;if(near>=7.5){let q=null,bs=-1e9;for(const a of L)if(a!==o&&a.team==o.team&&a.num){const au=locU(v,a),av=locV(v,a),c=(au-u)*s*.8-Math.abs(av-b)*.2+Rr()*3;let block=0;for(const e of L)if(e.team!=o.team){const l=Math.hypot(au-u,av-b)||1,k=clamp(((locU(v,e)-u)*(au-u)+(locV(v,e)-b)*(av-b))/l/l,0,1);if(Math.hypot(locU(v,e)-u-(au-u)*k,locV(v,e)-b-(av-b)*k)<.9)block+=4}if(c-block>bs){bs=c-block;q=a}}if(q){tu=locU(v,q)+s*1.2;tv=locV(v,q);const l=Math.hypot(tu-u,tv-b);sp=4.5+l*.55;h=Rr()<.3?2.4:.6}}
   const l=Math.hypot(tu-u,tv-b)||1;o.kt=0;g.shot=.17;g.aim=[(tu-u)/l*sp,(tv-b)/l*sp,h]}
  if(g.own){const f=.42+.13*Math.sin(clock*9);g.u=lerp(g.u,u+(o.mu||s)*f,1-Math.exp(-dt*14));g.v=lerp(g.v,b+(o.mv||0)*f,1-Math.exp(-dt*14));g.h=lerp(g.h,.12,1-Math.exp(-dt*12));g.du=(o.mu||0)*o.sp;g.dv=(o.mv||0)*o.sp;g.dh=0}}
 if(!g.own){g.shot=undefined;const f=Math.exp(-dt*(g.h<.16?.75:.12));g.du*=f;g.dv*=f;g.dh-=9.8*dt;const u0=g.u;g.u+=g.du*dt;g.v+=g.dv*dt;g.h+=g.dh*dt;if(g.h<.12){g.h=.12;g.dh=g.dh<-1?-g.dh*.55:0;g.du*=.94;g.dv*=.94}
  // the rider can kick it too
  if(RP){const x=g.u-RP.u,y=g.v-RP.v,e=Math.hypot(x,y);if(e<.75&&g.h<1){const k=2+P.v*1.1;g.du=x/(e||1)*k;g.dv=y/(e||1)*k;g.dh=1.6;kicks.push({x:P.x,z:P.z})}}
  if(!(g.joy>0)&&Math.abs(g.u)>13.4&&Math.abs(u0)<=13.45&&Math.abs(g.v)<1.55&&g.h<1.8){const t=g.u>0?0:1;g.last=t;g.score[t]++;g.joy=4.2;goals.push({x:wx(v,g.u,g.v),z:wz(v,g.u,g.v)});const w=v.crew_.filter(a=>a.team==t);if(w.length)sayAs(pick(w),'goal',1)}
  if(Math.abs(g.v)>7.9){g.v=Math.sign(g.v)*7.9;g.dv*=-.5}if(Math.abs(g.u)>14.6){g.u=Math.sign(g.u)*14.6;g.du*=-.45}}
 const x=wx(v,g.u,g.v),z=wz(v,g.u,g.v);if(ball){ball.visible=true;const dx=x-ball.position.x,dz=z-ball.position.z,m=Math.hypot(dx,dz);ball.position.set(x,height(x,z)+.05+g.h,z);if(m>1e-4&&m<2)ball.quaternion.premultiply(q_.setFromAxisAngle(ax_.set(dz/m,0,-dx/m),m/.12))}}
const q_=new T.Quaternion,ax_=new T.Vector3;
// ---------- every frame ----------
export const music={kind:null,d:1e9,x:0,z:0},puffs=[],kicks=[],goals=[],smokes=[],held=[];/* held: brooms and bags in the hands of the street cleaners, drawn by waste.js */let beat=0,tick=0,few=false;
export const setFew=v=>{few=v};
function enter(v,n){v.few=few;v.crew_=[];const L=CREW[v.k](v);for(const s of L){if(n--<=0)break;const a=cast.find(a=>!a.on);if(!a)break;Object.assign(a,{on:true,v,act:s.act,team:s.team,num:s.num,home:s.home,lag:s.lag||0,say:s.say||null,talk:3+Rr()*5,x:wx(v,s.u,s.b),z:wz(v,s.u,s.b),hd:face(v,s.du,s.dv),h:(s.h||.95+Rr()*.09),ph:Rr(),rp:Rr(),st:1,run:0,pw:0,pose:POSE.stand,yaw:0,fear:0,shove:0,vx:0,vz:0,i:undefined,w:undefined,hold:0,kt:9,sp:0,mu:0,mv:0,spray:false,calm:false,chase:false,watch:0});a.hd0=a.hd;a.lift=(v.pad?.06:0)+(s.lift||0);a.y=a.y0=(s.act===player?footY(a.x,a.z):height(a.x,a.z)+a.lift);dressCast(a,s.fit,s.top);v.crew_.push(a)}}
function gone(v){for(const a of v.crew_||[])a.on=false;v.crew_=null;if(v.k=='ball'&&ball)ball.visible=false}
export function clearVenues(){for(const v of venues)if(v.crew_)gone(v)}
export function updateVenues(dt,P,show,sync,C=P,alt=0){clock+=dt;beat=sync??beat+dt*1.85;smokes.length=0;held.length=0;puffs.length=0;kicks.length=0;goals.length=0;music.kind=null;music.d=1e9;
 for(const[v,m]of parts)m.visible=alt<700&&SHOW(v)&&Math.hypot(v.x-C.x,v.z-C.z)<(few?240:420);if(!show){clearVenues();return}
 if((tick-=dt)<=0){tick=.4;const A=venues.map(v=>[Math.hypot(v.x-P.x,v.z-P.z),v]).filter(([d,v])=>d<(v.crew_?150:122)&&isOn(v)).sort((a,b)=>a[0]-b[0]);for(const v of venues)if(v.crew_&&!A.some(q=>q[1]===v))gone(v);for(const[,v]of A)if(!v.crew_)enter(v,cast.length)}
 for(const l of glow)l.intensity=0;let nearBall=null;for(const v of venues){const d=Math.hypot(v.x-P.x,v.z-P.z);if((v.k=='joint'||v.k=='church')&&d<150&&isOn(v)&&d<music.d){music.kind=v.k;music.d=d;const u=v.k=='joint'?9.6:0,b=v.k=='joint'?-5.6:4;music.x=wx(v,u,b);music.z=wz(v,u,b);if(v.k=='joint'&&env.night>.5){glow[0].position.set(wx(v,-2.5,.5),v.y+3.9,wz(v,-2.5,.5));glow[0].intensity=46;if(glow[1]){glow[1].position.set(wx(v,6.4,-1),v.y+3.8,wz(v,6.4,-1));glow[1].intensity=30+9*Math.cos(beat*Math.PI);glow[1].color.setHSL((beat*.03)%1,.75,.62)}}}
  if(v.k=='joint'&&d<75&&isOn(v))for(const u of[-8.2,-5])smokes.push({x:wx(v,u,-5),y:v.y+1.1,z:wz(v,u,-5)});
  if(!v.crew_)continue;if(v.k=='ball'){if(!nearBall||d<nearBall[0])nearBall=[d,v]}
  for(const a of v.crew_){a.dt=dt;const px=a.x,pz=a.z;if(a.shove>0){a.shove-=dt;a.pose=POSE.bow-2;a.pw=Math.min(1,a.pw+dt*9);a.fear=.6;const x=a.x+a.sx*dt*1.2,z=a.z+a.sz*dt*1.2;if(!collide(x,z,.3).hit)walkTo(a,x,z,dt,a.hd);if(!a.told){a.told=true;sayAs(a,'bump',1)}if(a.shove<=0){a.told=false;a.back=2.5}continue}
   a.fear=Math.max(0,a.fear-dt);if(a.back>0&&a.team===undefined&&!a.i){a.back-=dt}
   a.act(a);if(a.act!==player&&a.i===undefined){a.vx=a.vz=0;const dx=P.x-a.x,dz=P.z-a.z,e=Math.hypot(dx,dz);let y=0;if(e<9&&!a.calm&&P.v!==undefined){y=Math.atan2(dx,dz)-a.hd;y=Math.atan2(Math.sin(y),Math.cos(y));y=Math.abs(y)>2.2?0:clamp(y,-1.1,1.1)}a.yaw=lerp(a.yaw,y,1-Math.exp(-dt*5))}
   if(a.spray&&Rr()<dt*26){const s=Math.sin(a.hd),c=Math.cos(a.hd);puffs.push({x:a.x+s*.75,y:a.y+1.02,z:a.z+c*.75,vx:s*3.4,vz:c*3.4})}
   if(a.say&&(a.talk-=dt)<=0){const e=Math.hypot(a.x-P.x,a.z-P.z);if(e<13&&!(P.v>7)){sayAs(a,'v_'+a.say,.8);a.talk=9+Rr()*8}else a.talk=1}}}
 for(const v of venues)if(v.crew_&&v.k=='ball'&&v===nearBall?.[1])game(v,Math.min(dt,.05),P);
 // bus conductors shout from passing buses too
 if(Rr()<dt*.35)for(const c of _street.cars)if(!c.dead&&!c.parked&&KIND[c.t][0]=='van'&&Math.hypot(c.sx-P.x,c.sz-P.z)<20){sayAs({get x(){return c.sx},get z(){return c.sz},get y(){return c.sy},get on(){return!c.dead},h:.9},'v_one',.7);break}}
// the closest place of one kind that is busy now
export const nearest=(k,P)=>venues.filter(v=>v.k==k).map(v=>[Math.hypot(v.x-P.x,v.z-P.z),v]).sort((a,b)=>a[0]-b[0])[0];
