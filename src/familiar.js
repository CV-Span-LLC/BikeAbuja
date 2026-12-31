// Area 1 in Garki and Berger between Wuse and Utako: the shopping complex, the old Federal Secretariat, the Julius Berger house and yard,
// the park beside the roundabout and the boards that point the way. Outlines and roads follow OpenStreetMap; which house at Berger is the
// company's, the heights and the finer details are estimates. The two bus stops are venues (src/venues.js).
import * as T from 'three';
import{W,height,roadsAt}from'./world.js';
import{extrude}from'./buildings.js';
import{addPost}from'./posts.js';
import{newKit,kitMesh,verge,bush,U3}from'./places.js';
const L=h=>{const c=new T.Color(h);return[c.r*255,c.g*255,c.b*255]},FONT='Overpass,"Helvetica Neue",Arial,sans-serif';
export const FAMILIAR=[
 {k:'a1c',n:'Area 1 Shopping Complex',p:[-2050,3100],h:14},
 {k:'olds',n:'Old Federal Secretariat, Block C',p:[-1958,3805],full:1,h:17,sub:'olds_c'},
 {k:'olds',n:'Old Federal Secretariat, Block D',p:[-2050,3785],full:1,h:17,sub:'olds_d'},
 {k:'jbn',n:'Julius Berger Nigeria',p:[-4362,-859],h:14.2}];
const BOARDS=[['#0b5d3b','#ffffff','PHOTOCOPY & TYPING'],['#8f1d1d','#ffe9b0','GARKI FABRICS'],['#17356f','#ffffff','PHONES & LAPTOPS'],['#f0b429','#1b1c1e','TRAVELS & TOURS'],['#6b2f7a','#ffffff','UNISEX SALON'],['#e9e4d6','#a3271f','BOOKS & STATIONERY'],['#0f7f8c','#ffffff','TAILORING']];
export function familiarSigns(A,S,sign){
 sign('a1c','#f1ead8','#0b5d3b','AREA 1 SHOPPING COMPLEX',.62,'900',2);sign('olds','#dedacd','#1c3a2c','OLD FEDERAL SECRETARIAT',.6,'800',3);sign('olds_c','#dedacd','#1c3a2c','BLOCK C',.62,'800',3);sign('olds_d','#dedacd','#1c3a2c','BLOCK D',.62,'800',3);
 sign('jbn','#f4f5f4','#14407a','JULIUS BERGER',.7,'900',3);sign('jbn2','#14407a','#ffffff','NIGERIA PLC',.6,'800',4);sign('jby','#14407a','#ffffff','JULIUS BERGER  UTAKO CAMP',.56,'800',2);sign('bpark','#0b5d3b','#ffffff','BERGER PARK, WUSE',.62,'900',2);
 S.a1b=BOARDS.map(([b,f,s])=>A.cell(256,48,(c,w,h)=>{A.bg(c,w,h,b);c.fillStyle=f;c.font=`800 ${s.length>16?21:25}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText(s,w/2,h*.55)}));
 // the green boards over the big roads: a name and where the arrows lead
 const way=(k,top,rows)=>{S[k]={a:2,uv:A.cell(320,160,(c,w,h)=>{A.bg(c,w,h,'#0b6b3f');c.scale(.8,.8);w=400;h=200;c.strokeStyle='#ffffff';c.lineWidth=5;c.strokeRect(9,9,w-18,h-18);c.fillStyle='#ffffff';c.textBaseline='middle';c.textAlign='left';c.font=`800 38px ${FONT}`;c.fillText(top,28,43);c.fillRect(28,68,w-56,3);rows.forEach(([t,a],i)=>{const y=100+i*40;c.font=`700 29px ${FONT}`;c.fillText(t,76,y);c.save();c.translate(44,y-1);c.rotate(a);c.lineWidth=5;c.beginPath();c.moveTo(0,13);c.lineTo(0,-11);c.moveTo(-9,-2);c.lineTo(0,-12);c.lineTo(9,-2);c.stroke();c.restore()})})}};
 sign('bbr','#0b6b3f','#ffffff','BERGER ROUNDABOUT',.66,'900',4);
 way('w_b1','BERGER',[['Utako, Jabi',0],['Kubwa, Zuba',1.57]]);way('w_b2','BERGER',[['Wuse Market',0],['City Centre, Garki',1.57]]);way('w_b3','BERGER',[['Mabushi, Kubwa',0],['Utako',-1.57]]);way('w_a1','AREA 1, GARKI',[['Wuse, Berger',0],['Garki II, Asokoro',1.57]])}
const G=(o,y,u,v)=>height(...o.world(u,v))-y;
export const FAMILIAR_MODELS={
 // four floors of small shops behind open balconies: every bay has its own door, board, washing of cables and cold-air box
 a1c({k,F,S,uv,edge,sign,o,y,wall,bush}){const C='#e6dcc3',B='#7d5a3c',fl=3.35;extrude(F,o.poly,y,14,L(C),7,32,1,o.below);let q=0;
  edge((l,e)=>{const n=Math.max(1,Math.round(l/3.7)),s=l/n,rooms=['phone','cloth','beauty','super','cloth','phone','shop'].filter(r=>uv.room[r]);
   if(l>5)for(let i=0;i<n;i++)for(let j=0;j<4;j++){const x=-l/2+(i+.5)*s,b=j*fl,t=(i*5+j*3+q)%7,w=Math.min(3.1,s-.5);
    if(j==0||t<3)k.pic(w,2.35,uv.room[rooms[(i+j*2+q)%rooms.length]],x,b+1.35,.08,0,.6,3);
    else{k.box(1.0,2.15,.1,['#5b3f22','#2f4a3a','#7a2a22','#46515a'][(i+j)%4],x-w*.28,b+1.2,.06);k.with(3,.5,()=>k.box(w*.48,1.15,.1,'#27343a',x+w*.24,b+1.5,.06));for(let z=0;z<4;z++)k.box(.03,1.15,.06,'#d9d4c6',x+w*(.05+z*.127),b+1.5,.13)}
    if(t!=5)k.pic(w,.52,S.a1b[(i*3+j*2+q)%S.a1b.length],x,b+2.82,.17,0,.5);if(t==1||t==4){k.box(.8,.5,.34,'#e4e3dc',x+w*.36,b+2.3,.3);k.cyl(.19,.03,'#54595c',x+w*.32,b+2.3,.49,Math.PI/2,0,.19,10)}}
   for(let j=1;j<5;j++)k.box(l+1.7,.24,1.75,'#f3ecd9',0,j*fl-.05,.86);
   for(let j=1;j<4;j++){k.box(l+1.6,.09,.09,B,0,j*fl+1.05,1.66);k.box(l+1.6,.42,.08,C,0,j*fl+.28,1.66);for(let i=0;i<=l/.36;i++)k.box(.035,.6,.035,B,-l/2+i*.36,j*fl+.74,1.66)}
   if(l>4)for(let i=0;i<=n;i++){const x=-l/2+i*s;k.box(.34,14+o.below,.34,'#d9cdb0',x,7-o.below/2,1.58);const p=new T.Vector3(x,0,1.58).applyMatrix4(e.g),[u,v]=o.local(p.x,p.z);o.posts.push([u,v,.24])}
   k.box(l+2,1.15,.28,'#f3ecd9',0,14.2,1.7);k.box(l+2,.2,.32,B,0,14.75,1.72);k.box(l,.3+o.below,1.7,'#a9a294',0,.0-o.below/2,.85);q++});
  // on the roof: water tanks on stands, dishes, a mast
  for(const[u,v]of[[-14,-6],[8,-10],[18,4]]){for(const a of[-.8,.8])for(const b of[-.8,.8])k.box(.1,1.6,.1,'#6f7478',u+a,14.8,v+b);k.cyl(.95,1.7,'#1b1d1f',u,16.5,v,0,0,.95,16)}k.rod([2,14,-4],[2,23,-4],.06,'#b9bec1');for(let i=0;i<3;i++)k.rod([2,21,-4],[2+Math.cos(i*2.1)*5,14.3,-4+Math.sin(i*2.1)*5],.012,'#777',3);
  k.box(19,2.5,.3,'#f1ead8',0,17.2,o.f+.2);for(const e of[-8,-2.7,2.7,8])k.rod([e,14.4,o.f+.1],[e,17.6,o.f+.1],.07,'#777');sign('a1c',18,0,17.2,o.f+.37,.9);k.box(19.2,.14,.36,'#0b5d3b',0,15.9,o.f+.2)},
 // a plain long block of the first years of the city: deep white fins, weathered below every window, a flat porch with the arms
 olds({leg,k,F,S,edge,sign,o,y,wall,bush}){const C='#d8d2c0',fin='#efebdf';extrude(F,o.poly,y,16.4,L(C),1,37,1,o.below);
  edge((l,g)=>{const n=Math.max(1,Math.round(l/3.1)),s=l/n;for(let i=0;i<n;i++)for(let j=0;j<5;j++){const x=-l/2+(i+.5)*s,b=j*3.25;k.with(3,.45,()=>k.box(s*.74,1.45,.1,(i*3+j)%5?'#2a3437':'#4d5148',x,b+1.95,.05));k.box(.05,1.45,.12,'#c9c4b4',x,b+1.95,.1);k.box(s*.8,.1,.5,fin,x,b+1.15,.24);if((i*7+j*5)%4==0){k.box(.8,.5,.36,'#e6e4da',x+.35,b+.72,.28);k.cyl(.19,.03,'#54595c',x+.28,b+.72,.47,Math.PI/2,0,.19,10);k.box(.3,1.1,.03,'#a89f88',x+.55,b-.1,.03)}}
   for(let i=0;i<=n;i++)k.box(.2,15.8,.85,fin,-l/2+i*s,8.3,.36);for(let j=1;j<6;j++)k.box(l,.22,.95,'#e3decf',0,j*3.25-.05,.42);k.box(l+1,1.0,1.15,fin,0,16.9,.36);k.box(l+.2,.7+o.below,.3,'#8f8773',0,.35-o.below/2,.12)});
  const f=o.v0;k.box(12.5,.5,6,fin,0,4.1,f+3.4);k.box(12.7,.9,.3,'#dedacd',0,4.5,f+6.4);sign('olds',11.6,0,4.5,f+6.57,.4);for(const x of[-5.4,-1.9,1.9,5.4])leg(x,f+5.6,3.9,.22,'#e6e1d2',1);k.with(3,.8,()=>k.box(6.4,2.8,.12,'#27343a',0,1.5,f+.7));k.pic(2.4,2.4,S.arms,0,9.6,f+1.05,0,.4);k.box(5.2,1.3,.16,'#dedacd',0,7.3,f+.95);sign(o.sub,3.2,0,7.3,f+1.05,.5);
  bush(-o.w*.4,-7.5,f+2.4);bush(7.5,o.w*.4,f+2.4);for(const[i,x]of[-9.6,-8.4].entries()){const h=G(o,y,x,f+8);k.cyl(.05,8,'#eef0ef',x,h+4,f+8);for(let j=0;j<3;j++)k.box(.42,.95,.03,j==1?'#ffffff':'#0a7a3c',x+.26+j*.42,h+7.3-i*.4,f+8);o.posts.push([x,f+8,.1])}},
 // white panels and long blue glass
 jbn({leg,k,F,S,edge,sign,o,y,bush}){extrude(F,o.poly,y,13.6,L('#eceeed'),7,40,.6,o.below);
  edge((l,g)=>{for(let j=0;j<4;j++){k.with(3,.6,()=>k.box(l-.8,1.7,.1,'#24506f',0,j*3.4+1.9,.05));for(let i=1;i<l/1.6;i++)k.box(.07,1.7,.14,'#e8ecee',-l/2+i*1.6,j*3.4+1.9,.08);k.box(l+.1,.16,.34,'#cfd5d8',0,j*3.4+2.85,.16)}k.box(l+.3,1.1,.5,'#14407a',0,13.7,.12);k.box(l+.1,.6+o.below,.24,'#8b9094',0,.3-o.below/2,.1)});
  const f=o.v0;k.box(11,2.3,.24,'#f4f5f4',0,15.6,f+.1);for(const e of[-4.6,4.6])k.rod([e,13.6,f],[e,16,f],.07,'#777');sign('jbn',10.4,0,15.9,f+.24,.9);sign('jbn2',5,0,14.85,f+.24,.7);k.box(8,.4,4.2,'#f4f5f4',0,3.5,f+2.4);k.box(8.1,.5,.14,'#14407a',0,3.5,f+4.5);for(const e of[-3.5,3.5])leg(e,f+4,3.4,.16,'#dfe3e5',1);k.with(3,.9,()=>k.box(4,2.7,.1,'#1d2f3b',0,1.4,f+.1));bush(-o.w*.42,-5,f+1.5);bush(5,o.w*.42,f+1.5)}};
// a clear spot beside the nearest road, facing the traffic that comes from (fx,fz)
function side(x,z,fx,fz,out=1.1){let b=null;for(const p of[3,10,22]){for(const h of roadsAt(x,z,p))if(h.r.c>1&&h.off<.4&&(!b||h.d<b.d))b=h;if(b)break}if(!b)return null;const s=Math.sign((x-b.px)*-b.dz+(z-b.pz)*b.dx)||1;for(let e=0;e<14;e+=1){const m=s*(b.r.w/2+verge(b.r)+out+e),X=b.px-b.dz*m,Z=b.pz+b.dx*m;if(roadsAt(X,Z,.8).length)continue;const q=(fx-X)*b.dx+(fz-Z)*b.dz<0?-1:1;return{x:X,z:Z,h:Math.atan2(b.dx*q,b.dz*q),y:height(X,Z)}}return null}
export function buildFamiliar({scene,solid,uv,pad,R}){const S=uv.o,k=newKit(),at=(x,z,h,f,y=height(x,z))=>{k.g=new T.Matrix4().makeRotationY(h).setPosition(x,y,z);f();k.g=null},local=(x,z,h,u,v)=>[x+Math.cos(h)*u+Math.sin(h)*v,z-Math.sin(h)*u+Math.cos(h)*v];
 // boards on two legs
 for(const[key,x,z,fx,fz]of[['w_b1',-4040,-812,-3900,-800],['w_b2',-4395,-812,-4600,-850],['w_b3',-4140,-600,-4120,-400],['w_b2',-4246,-1000,-4240,-1200],['w_a1',-2200,3290,-2400,3420],['w_a1',-1905,3050,-1700,2920]]){const q=side(x,z,fx,fz,1.6);if(!q||!S[key]){console.warn('no room for board',key);continue}at(q.x,q.z,q.h,()=>{for(const e of[-1.7,1.7])k.cyl(.075,4.9,'#9aa0a4',e,2.45,0);k.box(4.3,2.2,.07,'#8e9498',0,3.9,.04);k.pic(4.2,2.1,S[key].uv,0,3.9,.09,0,.55)});for(const e of[-1.7,1.7])addPost(...local(q.x,q.z,q.h,e,0),.1,q.y,'pole')}
 // the park beside the roundabout: a gate board, benches round low tables, shades and flower beds along a path
 {const q=side(-4060,-800,-4060,-700,.6);if(q){const h=Math.atan2(-4040-q.x+1e-6,-880-q.z)+Math.PI;at(q.x,q.z,h,()=>{for(const e of[-3,3]){k.box(.6,3.9,.6,'#e9e4d6',e,1.95,0);k.box(.8,.2,.8,'#0b5d3b',e,4,0)}k.box(6.6,1.1,.3,'#0b5d3b',0,3.6,0);sign2(k,S.bpark,5.9,0,3.6,.17);sign2(k,S.bpark,5.9,0,3.6,-.17,Math.PI)});for(const e of[-3,3])addPost(...local(q.x,q.z,h,e,0),.45,q.y,'thing');
   const r=()=>R();for(let i=0;i<11;i++){const u=(r()-.5)*70,v=-12-r()*46,[x,z]=local(q.x,q.z,h,u,v);if(roadsAt(x,z,3.4).length||W.bh.at(x,z).some(b=>x>b.x0-4&&x<b.x1+4&&z>b.z0-4&&z<b.z1+4))continue;at(x,z,r()*6,()=>{if(i%3==2){for(let j=0;j<9;j++)bush(k,Math.cos(j*.7)*1.5,.05,Math.sin(j*.7)*1.5,.42,j%3?null:['#d8328a','#f0b429','#e8641e'][i%3],R,12);return}U3(k,['#0b7a4b','#c8202a','#e6b400'][i%3],2,2.5);k.cyl(.55,.05,'#efece2',0,.74,0,0,0,.55,16);k.cyl(.06,.72,'#cfcabd',0,.36,0);for(let j=0;j<4;j++){const a=j*1.571;k.box(1.1,.07,.34,'#7a5530',Math.sin(a)*1.35,.45,Math.cos(a)*1.35,a);for(const e of[-.42,.42])k.box(.07,.44,.3,'#b9b4a6',Math.sin(a)*1.35+Math.cos(a)*e,.22,Math.cos(a)*1.35-Math.sin(a)*e,a)}});if(i%3!=2)addPost(x,z,.6,height(x,z),'thing')}}}
 // the name along both sides of the bridge
 for(const[x,z,h]of[[-4205,-807,-Math.PI/2],[-4180,-810,Math.PI/2]]){const d=roadsAt(x,z,2,).find(q=>q.off>3);if(!d){console.warn('no bridge for the name');continue}const s=Math.sin(h)>0?1:-1,m=d.r.w/2+.72,X=d.px+s*Math.abs(d.dz)*m,Z=d.pz-s*Math.sign(d.dz)*d.dx*m,a=Math.atan2(s*Math.abs(d.dz),-s*Math.sign(d.dz)*d.dx);at(X,Z,a,()=>{k.box(15.4,1.55,.08,'#8e9498',0,.15,-.05);sign2(k,S.bbr,15,0,.15,0)},d.y)}
 // the yard at Utako: a board by the way in, stacked containers, a yellow tower crane
 {const free=(x,z,w)=>!roadsAt(x,z,w).length&&!W.bh.at(x,z).some(b=>x>b.x0-w&&x<b.x1+w&&z>b.z0-w&&z<b.z1+w),find=(x0,z0,w)=>{for(let r=0;r<90;r+=6)for(let a=0;a<6.28;a+=.5){const x=x0+Math.cos(a)*r,z=z0+Math.sin(a)*r;if(free(x,z,w))return[x,z]}return null};
  const c=find(-4540,-240,7);if(c){const[x,z]=c,Y='#e2ab16',H=34;at(x,z,.6,()=>{k.box(5.4,.8,5.4,'#9a9a94',0,.3,0);const w=.8;for(let i=0;i<17;i++){const a=.7+i*2,b=a+2;for(const[e,g]of[[-w,-w],[w,-w],[w,w],[-w,w]])k.box(.16,2,.16,Y,e,a+1,g);for(const s of[-w,w]){k.rod([-w,a,s],[w,b,s],.05,Y,4);k.rod([s,b,-w],[s,a,w],.05,Y,4)}}k.box(1.9,1.2,1.9,'#3d4144',0,H+1.1,0);k.box(1.5,1.9,1.5,'#f2f2ee',1.5,H+1,1.1);k.with(3,.6,()=>k.box(1.3,1,.1,'#27343a',1.5,H+1.3,1.88));
     const top=H+2;for(let i=0;i<17;i++){const a=i*2,b=a+2;for(const s of[-.6,.6]){k.box(.12,.12,2,Y,s,top,a+1);k.rod([s,top,a],[0,top+1.3,a+1],.045,Y,4);k.rod([0,top+1.3,a+1],[s,top,b],.045,Y,4)}k.box(.12,.12,2,Y,0,top+1.3,a+1)}for(let i=0;i<5;i++)for(const s of[-.6,.6])k.box(.12,.12,2,Y,s,top,-1-i*2);k.box(2,2.2,2.4,'#8d8d86',0,top-.7,-9);k.rod([0,top,0],[0,top+6.5,0],.16,Y,6);k.rod([0,top+6.4,0],[0,top+1.3,26],.03,'#777',4);k.rod([0,top+6.4,0],[0,top+.1,-9.6],.03,'#777',4);k.rod([0,top,21],[0,14,21],.03,'#333',3);k.box(.5,.8,.4,'#d8501a',0,13.8,21)});addPost(x,z,3.6,height(x,z),'thing')}
  const C=['#14407a','#a3271f','#2c6b4a','#8a8f92'];for(let i=0;i<7;i++){const p=find(-4560+i*17,-215-(i%3)*22,5.2);if(!p)continue;at(p[0],p[1],.1+i*.02,()=>{for(let j=0;j<=(i%3?0:1);j++){const c=C[(i+j)%4];k.box(6.05,2.55,2.4,c,0,1.35+j*2.6,0);for(let u=0;u<20;u++)for(const s of[-1.22,1.22])k.box(.12,2.3,.05,c,-2.85+u*.3,1.35+j*2.6,s);for(const s of[-1,1])k.box(.05,2.3,1.1,'#d9dcdc',3.04,1.35+j*2.6,s*.57)}});for(const u of[-2,0,2])addPost(...local(p[0],p[1],.1+i*.02,u,0),1.3,height(...p),'thing')}
  const q=side(-4310,-540,-4300,-700,1.4);if(q)at(q.x,q.z,q.h,()=>{for(const e of[-2.6,2.6])k.box(.16,2.6,.16,'#7b8084',e,1.3,0);k.box(6,1.05,.1,'#14407a',0,2.2,0);sign2(k,S.jby,5.8,0,2.2,.07);sign2(k,S.jby,5.8,0,2.2,-.07,Math.PI)})}
 const m=kitMesh(k,solid,900);m.matrixAutoUpdate=false;scene.add(m)}
const sign2=(k,s,w,x,y,z,ry=0)=>k.pic(w,w/s.a,s.uv,x,y,z,ry,.6);
