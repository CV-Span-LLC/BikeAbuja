// Mabushi: the bus terminal opened in 2025, the row of federal ministries on Shehu Yar'Adua Way with solar roofs over their car parks,
// and the Directorate of Road Traffic Services (VIO). Shapes, colours and signs follow photographs; outlines follow OpenStreetMap, except
// the terminal, which the map only knows as a point. Which ministry sits in which block, and the exact VIO house, are estimates.
import * as T from 'three';
import{W,height,roadsAt}from'./world.js';
import{extrude,hip}from'./buildings.js';
import{addPost}from'./posts.js';
import{armsPicture}from'./gate.js';
import{Kit,clearPlot}from'./places.js';
import{parkAt}from'./parked.js';
import{enclose,post,addGate}from'./secure.js';
const L=h=>{const c=new T.Color(h);return[c.r*255,c.g*255,c.b*255]},FONT='Overpass,"Helvetica Neue",Arial,sans-serif';
// the terminal: centre of the hall, u runs along the front from left to right, v towards the street
const TM={x:-3694,z:-2947,cx:.57,cz:-.8216,nx:.8216,nz:.57},TP=(u,v)=>[TM.x+TM.cx*u+TM.nx*v,TM.z+TM.cz*u+TM.nz*v],U0=-48,U1=40,V0=-24,V1=54;
// two wings and a link: the H shape that the ministries share
const H=(a,b,c,d,z0,z1,l0,l1)=>[[a,z0],[b,z0],[b,l0],[c,l0],[c,z0],[d,z0],[d,z1],[c,z1],[c,l1],[b,l1],[b,z1],[a,z1]];
const SITES=[
 {k:'works',n:'Federal Ministry of Works Headquarters',at:[[-4048,-2200],[-4005,-2200]],p:H(-4055,-4040.3,-4012,-3999.2,-2223.5,-2176.6,-2195.5,-2185.3),h:16.4,face:[0,1]},
 {k:'fmh',n:'Federal Ministry of Housing & Urban Development',at:[[-3961,-2200],[-3911,-2200]],p:H(-3969,-3953.3,-3917.9,-3903.5,-2234.6,-2178.5,-2198.5,-2188.6),h:16.4,face:[0,1]},
 {k:'min3',n:'Federal Ministries, Mabushi',at:[[-3870,-2190],[-3828,-2190]],p:H(-3878,-3863.4,-3835.4,-3820.6,-2210.8,-2163,-2183.4,-2173.2),h:16.4,face:[0,1]},
 {k:'env',n:'Federal Ministry of Environment Headquarters',at:[[-4101,-2212]],p:[[-4118,-2230],[-4084.5,-2230],[-4084.5,-2200.4],[-4118,-2200.4]],h:15.6,face:[0,1]},
 {k:'vio',n:'Directorate of Road Traffic Services Headquarters (VIO)',at:[[-4949,-1998]],h:7,face:[.203,.979]}];
// the roofs over the car parks: middle, half length, half depth
const SOLAR=[[-4083,-2153,16,10],[-4051,-2159.8,16.4,3.2],[-4051,-2146.6,16.4,3.2],[-3985,-2149,35,8],[-3914,-2146.4,16,4],[-3878,-2146,19,4],[-3882.5,-2129.4,21,11.5]];
const box=(b,p)=>{const X=p.map(q=>q[0]),Z=p.map(q=>q[1]);b.p=p;b.x0=Math.min(...X);b.x1=Math.max(...X);b.z0=Math.min(...Z);b.z1=Math.max(...Z);b.x=(b.x0+b.x1)/2;b.z=(b.z0+b.z1)/2;W.bh.add(b.x0-1,b.z0-1,b.x1+1,b.z1+1,b)};
const hit=(b,x,z)=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1;
let term=null;
// before the city is built: put the real outlines in and take away what the map had there before
export function planMabushi(){const out=[],gone=b=>clearPlot({x:b.x,z:b.z,cx:1,cz:0,nx:0,nz:1,w:.1,d:.1,kill:[b]}),frame=(b,[nx,nz])=>{const cx=nz,cz=-nx,u=b.p.map(p=>p[0]*cx+p[1]*cz),v=b.p.map(p=>p[0]*nx+p[1]*nz),a=(Math.min(...u)+Math.max(...u))/2,c=(Math.min(...v)+Math.max(...v))/2;return{x:cx*a+nx*c,z:cz*a+nz*c,cx,cz,nx,nz,w:Math.max(...u)-Math.min(...u),d:Math.max(...v)-Math.min(...v),rd:14}};
 for(const s of SITES){const f=s.at.map(([x,z])=>W.blds.filter(b=>hit(b,x,z)).sort((a,b)=>(b.x1-b.x0)*(b.z1-b.z0)-(a.x1-a.x0)*(a.z1-a.z0))[0]);if(!f[0]){console.warn('no outline for',s.n);continue}
  const b=f[0];for(const o of f.slice(1))if(o&&o!==b)gone(o);if(s.p)box(b,s.p);b.own=true;b.bare=s.k=='vio';b.name=s.n;b.h=s.h;out.push({...s,p:s.at[0],b,...frame(b,s.face)})}
 for(const[x,z,w,d]of SOLAR)clearPlot({x,z,cx:1,cz:0,nx:0,nz:1,w:w+.3,d:d+.3,kill:W.blds.filter(b=>!b.own&&Math.abs(b.x-x)<w+22&&Math.abs(b.z-z)<d+9&&(b.x1-b.x0)*(b.z1-b.z0)>250&&b.z>-2160)});
 // the terminal: the stalls the map still shows were cleared for it
 const kill=W.blds.filter(b=>{const a=b.x-TM.x,c=b.z-TM.z,u=a*TM.cx+c*TM.cz,v=a*TM.nx+c*TM.nz;return u>-64&&u<58&&v>-36&&v<58});
 clearPlot({...TM,x:TP((U0+U1)/2,0)[0]+TM.nx*(V0+V1)/2,z:TP((U0+U1)/2,0)[1]+TM.nz*(V0+V1)/2,w:(U1-U0)/2,d:(V1-V0)/2,kill});
 const b={id:90001,st:3,h:13,own:true,name:'Mabushi Bus Terminal'};box(b,[TP(-27,-17),TP(28,-17),TP(28,14.6),TP(-27,14.6)]);W.blds.push(b);term=b;out.push({k:'term',n:b.name,p:[b.x,b.z],h:13,b,...frame(b,[TM.nx,TM.nz]),rd:1});return out}
// the low fence round the terminal, with one manned way in from the street
export function fenceTerminal(){if(!term)return;const e=1.1,P=[TP(U0-e,V0-e),TP(U1+e,V0-e),TP(U1+e,V1+e),TP(U0-e,V1+e)],G=[];
 for(const u of[-34,26]){const[x,z]=TP(u,V1+e);let d=1;while(d<30&&!roadsAt(x+TM.nx*d,z+TM.nz*d,.2).some(h=>h.r.c>1))d+=.5;const r=roadsAt(x+TM.nx*d,z+TM.nz*d,1).find(h=>h.r.c>1)?.r;if(!r)continue;G.push({x,z,cx:TM.cx,cz:TM.cz,nx:TM.nx,nz:TM.nz,w:9,d,r,big:1,col:1,iron:'#2f5fa0',s:0,m:4,b:term,name:term.name})}
 enclose(P,0,1,'#2f5fa0',term,(x,z)=>G.some(g=>Math.abs((x-g.x)*g.cx+(z-g.z)*g.cz)<g.w/2+.4&&Math.abs((x-g.x)*g.nx+(z-g.z)*g.nz)<1.5));for(const g of G){post(g,term);addGate(g)}}
// ---------- signs ----------
export function mabushiSigns(A,S,sign){
 sign('term','#efeeea','#cf2027','Mabushi',.86,'900',1);sign('term2','#b3202a','#ffffff','BUS TERMINAL',.7,'900',5);
 sign('works','#e8eae8','#1f5a3c','FEDERAL MINISTRY OF WORKS',.6,'800',3);sign('fmh','#e8eae8','#1f5a3c','FEDERAL MINISTRY OF HOUSING & URBAN DEVELOPMENT',.46,'800',1);sign('hq','#e8eae8','#1f5a3c','HEADQUARTERS',.6,'800',5);
 sign('env','#e8d9ae','#0b6b3a','FEDERAL MINISTRY OF ENVIRONMENT',.52,'800',1);sign('env2','#e8d9ae','#0b6b3a','HEADQUARTERS MABUSHI, ABUJA',.52,'800',1);
 S.vio={a:1.95,uv:A.cell(460,236,(c,w,h)=>{A.bg(c,w,h,'#f2c21a');c.strokeStyle='#15171a';c.lineWidth=11;for(let x=-h;x<w+h;x+=28){c.beginPath();c.moveTo(x,h+6);c.lineTo(x+h,-6);c.stroke()}c.fillStyle='#2b2f33';c.fillRect(17,17,w-34,h-34);c.textAlign='center';c.textBaseline='middle';const t=(s,y,f,p)=>{c.fillStyle=f;c.font=`900 ${p}px ${FONT}`;c.fillText(s,w/2+(y<150&&y>60?-6:0),y)};t('HEADQUARTERS',50,'#ffffff',38);t('DIRECTORATE OF ROAD',94,'#ef3b30',28);t('TRAFFIC SERVICES',134,'#f2c21a',34);t('MABUSHI   ABUJA',184,'#ffffff',24);['#e0301e','#f2c21a','#2fae4e'].forEach((f,i)=>{c.fillStyle=f;c.beginPath();c.arc(w-40,88+i*24,9,0,7);c.fill()})})};
 S.str=A.cell(256,110,(c,w,h)=>{A.bg(c,w,h,'#f2c21a');c.strokeStyle='#15171a';c.lineWidth=17;for(let x=-h;x<w+h;x+=44){c.beginPath();c.moveTo(x,h+6);c.lineTo(x+h,-6);c.stroke()}c.fillStyle='#15171a';c.fillRect(w/2-46,h/2-22,92,44);c.fillStyle='#fff';c.font=`900 36px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('VIO',w/2,h/2+2)});
 S.pv=A.cell(256,170,(c,w,h)=>{A.bg(c,w,h,'#b9c2cb');for(let i=0;i<4;i++)for(let j=0;j<2;j++){const x=3+i*63.5,y=3+j*84,g=c.createLinearGradient(x,y,x+60,y+80);g.addColorStop(0,'#1b2f57');g.addColorStop(1,'#13213f');c.fillStyle=g;c.fillRect(x,y,60,80);c.strokeStyle='rgba(150,175,215,.35)';c.lineWidth=1;for(let q=1;q<5;q++){c.beginPath();c.moveTo(x+q*12,y);c.lineTo(x+q*12,y+80);c.stroke()}for(let q=1;q<7;q++){c.beginPath();c.moveTo(x,y+q*11.5);c.lineTo(x+60,y+q*11.5);c.stroke()}}});
 S.seal=A.cell(200,200,(c,w,h)=>{A.bg(c,w,h,'#f4f3ee');c.fillStyle='#0b6b3a';c.beginPath();c.arc(100,100,97,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(100,100,82,0,7);c.fill();c.drawImage(armsPicture(),30,30,140,140)})}
// ---------- the models ----------
const FIN='#6b7076',WHITE='#eceeec';
// white tiles, strips of dark window between slim grey fins, four floors; two wings and a link with the way in
function ministry(name,arch){return({leg,k,F,S,wall,edge,sign,o,y,bush})=>{extrude(F,o.poly,y,16,L(WHITE),1,37,1,o.below);
 edge((l,g)=>{const n=Math.max(1,Math.round(l/3.7)),s=l/n;for(let i=0;i<n;i++){const x=-l/2+(i+.5)*s;k.with(3,.5,()=>k.box(s*.4,13.4,.12,'#26323a',x,8.2,.07));for(let j=0;j<4;j++)k.box(s*.5,.95,.24,'#dfe2e0',x,3.0+j*3.7+.75,.1);for(const e of[-1,1])k.box(.2,15.4+o.below,.55,FIN,x+e*s*.25,7.7-o.below/2+.3,.22)}k.box(l+.3,1.1,.8,'#f4f5f3',0,16.7,.2);k.box(l+.2,.9+o.below,.5,'#9ea3a4',0,.45-o.below/2,.2)});
 // the middle stands a floor higher and carries the name
 const f=o.v0,w=o.mw??13;wall(-w,f-9.6,w,f+.5,15,5.2,L(WHITE),1,39,.8);k.box(w*2+.5,.8,1,'#f4f5f3',0,21.3,f+.3);
 if(arch){const r=4.1,s=new T.Shape;s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,12.6);s.absarc(0,12.6,r,0,Math.PI,false);s.lineTo(-r,0);k.with(3,.85,()=>k.add(new T.ShapeGeometry(s,20),'#1d2a33',0,3.6,f+1.06));const q=new T.Shape;q.moveTo(-w,0);q.lineTo(w,0);q.lineTo(w,20.6);q.lineTo(-w,20.6);q.closePath();const c=new T.Path;c.moveTo(-r,3.6);c.lineTo(r,3.6);c.lineTo(r,16.2);c.absarc(0,16.2,r,0,Math.PI,false);c.lineTo(-r,3.6);q.holes.push(c);k.add(new T.ExtrudeGeometry(q,{depth:.75,curveSegments:20,bevelEnabled:false}),WHITE,0,0,f+.45);for(let j=0;j<6;j++)k.box(r*2,.14,.2,'#cdd2d3',0,5.6+j*2.2,f+1.1);for(const x of[-1.4,1.4])k.box(.14,15,.2,'#cdd2d3',x,11.4,f+1.1);for(const x of[-10.6,-7.8,7.8,10.6])k.box(.5,19.4,.6,FIN,x,10,f+1.3)}
 else{k.with(3,.7,()=>k.box(w*1.5,10.6,.14,'#26323a',0,10,f+.6));for(let i=0;i<=8;i++)k.box(.3,11.4,.7,FIN,-w*.75+i*w*1.5/8,10,f+.8);for(let j=0;j<3;j++)k.box(w*1.5,.9,.4,'#dfe2e0',0,6.9+j*3.7,f+.7)}
 for(const e of[-1,1])k.box(1.3,21,1.5,'#f4f5f3',e*(w-.5),10.5,f+.7);
 if(name){for(let i=-3;i<=3;i++)k.rod([i*3.6,21.6,f+.3],[i*3.6,24.4,f+.3],.06,'#777');const q=S[name],W2=Math.min(24,q.a*1.7);k.box(W2+.5,W2/q.a+.3,.16,'#e8eae8',0,23.6,f+.4);sign(name,W2,0,23.6,f+.5,.7);k.box(9.4,1.25,.16,'#e8eae8',0,21.95,f+.42);sign('hq',7.4,0,21.95,f+.52,.7)}
 // porch
 k.box(15,.7,7.4,'#f4f5f3',0,4.5,f+4);k.box(15.2,.24,7.6,'#1f5a3c',0,4.95,f+4);for(const x of[-6.6,-2.6,2.6,6.6])leg(x,f+7,4.2,.3,'#f0f1ef',1);steps(k,o,y,0,f+.5,9.6);k.with(3,.9,()=>k.box(9.4,3.2,.12,'#2c3a42',0,1.75,f+.62));for(let i=-2;i<=2;i++)k.box(.1,3.3,.2,'#e2e5e5',i*2.3,1.75,f+.66);
 bush(-w,-8.6,f+4);bush(8.6,w,f+4);flags(k,o,y,f+6.4,-10.6)}}
const flags=(k,o,y,v,u=-10)=>{for(const[i0,x]of[u-1.7,u,u+1.7].entries()){const h=height(...o.world(x,v))-y;k.cyl(.05,9,'#eef0ef',x,h+4.5,v);for(let i=0;i<3;i++)k.box(.42,.95,.03,i0!=1?(i==1?'#ffffff':'#0a7a3c'):['#1f4fa8','#ffffff','#1f4fa8'][i],x+.26+i*.42,h+8.3-(i0==1?0:.5),v);o.posts.push([x,v,.1])}};
// steps from the ground up to the floor
const steps=(k,o,y,u,v,w)=>{const g=height(...o.world(u,v+1.4))-y,n=Math.min(8,Math.ceil(-g/.17));for(let i=0;i<n;i++)k.box(w,.17,.32*(n-i),i&1?'#b9b7b0':'#c6c4bd',u,g+(i+.5)*.17,v+.16*(n-i))};
// black and yellow, the marking of the traffic directorate
const hazard=(k,a,b,z,h,d)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(l/1.15),r=Math.atan2(b[1]-a[1],b[0]-a[0]);for(let i=0;i<n;i++){const t=(i+.5)/n;k.box(l/n+.01,h,d,i&1?'#1b1d20':'#eebc1c',a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z,0,0,r)}};
export const MODELS={
 works:ministry('works'),fmh:ministry('fmh'),min3:ministry('',1),
 // cream walls, brown pillars and top band, a black glass arch in the middle, a white porch with green stripes and the arms
 env({leg,k,F,S,edge,sign,o,y,wall,bush}){const f=o.v0,C='#e6d3a4',B='#b39473';extrude(F,o.poly,y,15,L(C),7,33,1,o.below);
  edge((l,g)=>{const n=Math.max(2,Math.round(l/4.6)),s=l/n;for(let i=0;i<=n;i++)k.box(.7,15+o.below,.5,B,-l/2+i*s,7.5-o.below/2,.16);for(let i=0;i<n;i++)for(let j=0;j<4;j++){const x=-l/2+(i+.5)*s,q=2.1+j*3.5;for(const e of[-.72,.72]){k.with(3,.5,()=>k.box(1.25,1.25,.1,'#26313a',x+e,q,.07));k.box(1.4,.12,.26,'#f0e2bd',x+e,q-.72,.12);k.box(.06,1.25,.16,'#e8e4d8',x+e,q,.1)}if((i*5+j*3)%4==0){k.box(.85,.55,.4,'#e8e8e2',x-.7,q-1.15,.3);k.cyl(.2,.04,'#4b5054',x-.82,q-1.15,.52,Math.PI/2,0,.2,10)}}k.box(l+.6,1.7,.9,B,0,15.3,.3);k.box(l+.5,.8+o.below,.4,'#8d7355',0,.4-o.below/2,.2)});
  wall(-5.6,f-4,5.6,f+.9,0,18.6,L('#e8d9ae'),7,35,.3);k.box(11.6,.5,.5,B,0,18.9,f+.8);
  const s=new T.Shape,r=2.5;s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,8.2);s.absarc(0,8.2,r,0,Math.PI,false);s.lineTo(-r,0);k.with(3,.6,()=>k.add(new T.ShapeGeometry(s,20),'#14181b',0,4.6,f+.96));for(let j=0;j<5;j++)k.box(5,.1,.14,'#3a4045',0,6+j*1.9,f+1);for(const x of[-.85,.85])k.box(.1,10,.14,'#3a4045',x,9.6,f+1);
  for(const e of[-1,1]){k.with(3,.5,()=>{k.box(.75,8.4,.1,'#14181b',e*4.2,8.8,f+.98);k.cyl(.375,.1,'#14181b',e*4.2,13,f+.98,Math.PI/2,0,.375,14)});for(const q of[3.35,5.05])k.box(.24,13.4,.4,B,e*q,9.4,f+1)}
  sign('env',10.4,0,17.6,f+1.12,.6);sign('env2',8.4,0,16.5,f+1.12,.6);
  // the porch: a white board that rises in the middle
  const q=new T.Shape;q.moveTo(-7.4,0);q.lineTo(7.4,0);q.lineTo(7.4,1.5);q.quadraticCurveTo(4,1.6,2.6,2.8);q.quadraticCurveTo(0,3.7,-2.6,2.8);q.quadraticCurveTo(-4,1.6,-7.4,1.5);q.closePath();k.add(new T.ExtrudeGeometry(q,{depth:.5,curveSegments:12,bevelEnabled:false}),'#f4f3ee',0,3.6,f+4.6);k.box(14.8,.5,4.4,'#f4f3ee',0,3.85,f+2.7);for(const e of[-1,1])k.box(1.05,2.75,.06,'#0f8a4c',e*2.05,5,f+5.13);
  k.with(0,.6,()=>{k.add(new T.CircleGeometry(1.15,28),'#0f8a4c',0,5.25,f+5.15);k.add(new T.CircleGeometry(1.0,28),'#ffffff',0,5.25,f+5.17)});k.pic(1.35,1.35,S.seal,0,5.25,f+5.19,0,.6);for(const x of[-6.4,-3,3,6.4])leg(x,f+4.6,3.7,.55,B);steps(k,o,y,0,f+.9,8);k.with(3,.9,()=>k.box(8,2.9,.12,'#20282d',0,1.6,f+1));bush(-16,-8,f+1.6);bush(8,16,f+1.6);flags(k,o,y,f+3.6,-11.5)},
 // two floors in cream under a ribbed roof, a gable in the middle over an open porch, black and yellow on every edge
 vio({k,F,S,edge,sign,o,y,wall,bush,leg}){const f=o.v0,C='#dfd2bd',w=o.w,d=o.d;extrude(F,o.poly,y,6.6,L(C),7,32,.1,o.below);
  edge((l,g)=>{const n=Math.max(1,Math.round(l/4.1)),s=l/n;for(let i=0;i<n;i++)for(let j=0;j<2;j++){const x=-l/2+(i+.5)*s,q=1.75+j*3.2;if(g.face>.9&&Math.abs(g.v[0]+x*Math.sign(1))<7.2)continue;k.box(1.75,1.55,.12,'#6f5a4a',x,q,.05);k.with(3,.5,()=>k.box(1.55,1.35,.1,'#2a3338',x,q,.09));for(const e of[-.26,.26])k.box(.05,1.35,.08,'#c9c4b8',x+e*2,q,.14);k.box(1.9,.1,.25,'#efe6d4',x,q-.82,.12)}k.box(l,.5+o.below,.3,'#8f8574',0,.25-o.below/2,.12);hazard(k,[-l/2-.5,6.72],[l/2+.5,6.72],.75,.34,.12)});
  hip(F,{x:o.x,z:o.z,a:w/2,b:d/2,ux:o.cx,uz:o.cz},y+6.75,L('#c3a99a'),5,.42,.8);
  // the gable
  const D=5.4,z=f+D,hw=6.6;wall(-hw,f-2,hw,z,3.35,4.2,L(C),7,36,0);const s=new T.Shape;s.moveTo(-hw,0);s.lineTo(hw,0);s.lineTo(0,3.7);s.closePath();k.add(new T.ExtrudeGeometry(s,{depth:D+2,bevelEnabled:false}),C,0,7.5,f-2);
  for(const e of[-1,1]){const l=Math.hypot(hw+.9,4.2),r=Math.atan2(-4.2*e,hw+.9);k.with(4,0,()=>k.box(l,.14,D+7,'#c3a99a',e*(hw+.9)/2,9.4,f+D/2-2,0,0,r));hazard(k,[0,11.42],[e*(hw+.9),7.22],z+.62,.36,.14);k.box(.3,.02,.3,C,0,3.4,z);
   for(const q of[z-.45]){const b=height(...o.world(e*(hw-.5),q))-y-.3;for(let j=0;j<4;j++)k.box(.72,(3.4-b)/4,.72,j&1?'#23262a':'#eebc1c',e*(hw-.5),b+(j+.5)*(3.4-b)/4,q);o.posts.push([e*(hw-.5),q,.45])}
   k.box(1.9,1.7,.1,'#6f5a4a',e*4.6,5.3,z+.04);k.with(3,.5,()=>k.box(1.7,1.5,.1,'#2a3338',e*4.6,5.3,z+.08));k.box(.06,1.5,.08,'#c9c4b8',e*4.6,5.3,z+.13)}
  k.with(3,.6,()=>k.box(4.6,1.05,.1,'#33404a',0,8.15,z+.06));for(let i=-2;i<=2;i++)k.box(.08,1.05,.1,'#d9d4c6',i*1.1,8.15,z+.11);k.pic(4.9,4.9/S.vio.a,S.vio.uv,0,5.9,z+.12,0,.7);k.box(5.05,2.66,.1,'#2b2f33',0,5.9,z+.05);
  steps(k,o,y,0,f,6.6);k.with(3,.7,()=>k.box(4.2,2.7,.1,'#171c1f',0,1.45,f+.08));for(const e of[-1,1])k.box(1.2,2.7,.12,'#d8d8d2',e*2.7,1.45,f+.12);
  for(const a of[-1,1]){bush(a<0?-w/2+1:8.4,a<0?-8.4:w/2-1,f+1.1)}
  // the directorate's own vans and pick-ups, nose to the building
  const a=Math.atan2(-o.nx,-o.nz);[-20,-16.6,-13.2,11,14.4,17.8].forEach((u,i)=>{const[x,z2]=o.world(u,f+5);if(roadsAt(x+o.nx*2.7,z2+o.nz*2.7,.3).some(h=>h.r.c>0))return;const q=parkAt.put?.(x,z2,a,i%3==1?'van':'hilux',i%3==1?'#e9b91c':'#17191c');if(q)for(const e of[-1,1])k.pic(1.7,.62,S.str,u+e*(q.W+.035),q.y-y+.86,f+5+(i%3==1?.2:-.1),e*Math.PI/2,.2)})},
 // a long ribbed roof that curls over at the right end and flies out on tall columns at the left; the name on a white panel framed by a grey band
 term({k,S,sign,o,y,leg,uv}){const D=17.6,F0=14.6,RC=new T.CatmullRomCurve3([[26,4.5],[29.8,5],[31.6,6.9],[31.3,9.1],[29,10.5],[21,12],[7,13.5],[-7,14.4],[-23,14.8],[-38,14.7],[-45,14.5]].map(p=>new T.Vector3(p[0],p[1],0)),false,'centripetal').getPoints(64).map(p=>[p.x,p.y]);
  const top=u=>{for(let i=RC.length-1;i>0;i--){const a=RC[i],b=RC[i-1];if(a[1]>9.5&&u>=a[0]&&u<=b[0])return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]||1)}return 11};
  // the skin, in strips along the hall so that the ribs show
  {const p=[],n=66,W2=D+1.2,q=(a,b,v0,v1,e)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/l*e,ny=-(b[0]-a[0])/l*e,A=[a[0]+nx,a[1]+ny],B=[b[0]+nx,b[1]+ny];p.push(A[0],A[1],v0,B[0],B[1],v0,B[0],B[1],v1,A[0],A[1],v0,B[0],B[1],v1,A[0],A[1],v1)};for(let j=0;j<n;j++)for(let i=0;i+1<RC.length;i++)q(RC[i],RC[i+1],-W2+2*W2*j/n,-W2+2*W2*(j+1)/n,.42);const m=p.length/3;for(let i=0;i+1<RC.length;i++)q(RC[i+1],RC[i],-W2,W2,.12);const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.computeVertexNormals();const c1=new T.Color('#cfc6b2'),c2=new T.Color('#b3a994'),c3=new T.Color('#d8d2c2');k.with(4,0,()=>k.add(g,(x,yy,z,i)=>i>=m?c3:Math.floor(i/6/(RC.length-1))%2?c1:c2,0,0,0))}
  const band=(P,v,h=1,t=.6)=>{for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)continue;k.box(l+.12,h,t,'#969ba0',(a[0]+b[0])/2,(a[1]+b[1])/2,v,0,0,Math.atan2(b[1]-a[1],b[0]-a[0]))}};
  for(const e of[1,-1]){const v=e*(D+.9);band(RC,v);// the edge of the roof, then back along the foot of the panel and up in a curve: a rounded frame
   const foot=new T.CatmullRomCurve3([[26,4.5],[10,4.5],[-2.6,4.6],[-5.2,6.2],[-5.6,9.2],[-4.4,13.4]].map(p=>new T.Vector3(p[0],p[1],0)),false,'centripetal').getPoints(26).map(p=>[p.x,p.y]);band(foot,v,.8);
   const s=new T.Shape;foot.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));for(const p of RC.filter(p=>p[0]>-4.3).reverse())s.lineTo(...p);k.add(new T.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false}),'#efeeea',0,0,v-.15-(e>0?.12:-.12));
   for(let i=0;i<4;i++){k.box(1.5,1,.1,'#5d6266',-2.2+i*3,8.6,v+e*.1);k.with(3,.5,()=>k.box(1.3,.8,.12,'#18222b',-2.2+i*3,8.6,v+e*.12))}}
  const v=D+.9;sign('term',10.6,17.6,9.4,v+.12,.9);sign('term2',10.2,17.6,7,v+.12,.9);k.box(.5,1.1,.1,'#0f8a4c',23.6,8.9,v+.1);k.box(.5,.7,.1,'#0f8a4c',24.3,9.1,v+.1);
  // ends of the hall under the skin
  k.box(.3,7.4,D*2,'#efeeea',28,7.8,0);
  // ground floor: blue glass set back under the panel, white columns, doors
  k.with(3,.9,()=>k.box(54.6,4.5+o.below,31.2,'#1f5f86',.2,2.25-o.below/2,-1.1));k.box(55,1+o.below,31.4,'#cfd1cf',.2,-.1-o.below/2,-1.1);for(let i=0;i<=22;i++){k.box(.13,4.5,.16,'#e9ecec',-27+i*2.48,2.25,F0+.02);if(i%2==0)k.box(.13,4.5,.16,'#e9ecec',-27+i*2.48,2.25,-16.8)}k.box(55,.12,.18,'#e9ecec',.2,2.7,F0+.02);k.box(55,.4,D*2,'#e6e6e1',.4,4.6,0);
  for(let i=0;i<8;i++)leg(-25+i*7.4,D-.5,4.5,.62,'#f3f3f0');k.with(0,1,()=>{for(let i=0;i<9;i++)k.box(1.5,.05,.35,'#fff6df',-24+i*6,4.37,D-1.7)});
  for(const u of[2,17]){steps(k,o,y,u,F0,5.4);k.with(3,1,()=>k.box(4.6,2.9,.1,'#2d7ea8',u,1.5,F0+.1));k.box(5,.22,.9,'#cf2027',u,3.15,F0+.5);for(const e of[-2.35,0,2.35])k.box(.1,2.9,.16,'#f4f5f5',u+e,1.5,F0+.14)}
  // upstairs on the left: tall glass between white frames
  for(const e of[1,-1]){for(let i=0;i<5;i++){const u=-24.4+i*5.3,h=top(u)-5.4;k.with(3,.8,()=>k.box(5.1,h,.12,'#2c7c96',u,4.9+h/2,e*(D-.6)));for(let j=1;j<4;j++)k.box(5.2,.12,.22,'#eef0ef',u,4.9+j*h/4,e*(D-.55));for(const q of[-.9,.9])k.box(.12,h,.22,'#eef0ef',u+q,4.9+h/2,e*(D-.55));k.box(.6,h+.4,.7,'#f3f3f0',u-2.65,5+h/2,e*(D-.6))}}
  for(let i=0;i<7;i++){const z=-D+2.6+i*5;k.with(3,.8,()=>k.box(.12,9.2,4.7,'#2c7c96',-27.1,9.5,z));for(let j=1;j<4;j++)k.box(.22,.12,4.9,'#eef0ef',-27.15,4.9+j*2.1,z);k.box(.7,9.6,.5,'#f3f3f0',-27.1,9.6,z-2.5)}
  // the open end: a row of tall columns, steel under the roof
  for(let i=0;i<6;i++){const z=-D+1.4+i*6.45;leg(-41,z,14.5,.55,'#c9cbc9',1);leg(-34,z,4.6,.4,'#f3f3f0',1);for(let j=0;j<4;j++){const a=-41+j*3.5;k.rod([a,14.3,z],[a+1.75,13.3,z],.06,'#d9cfb6',5);k.rod([a+1.75,13.3,z],[a+3.5,14.3,z],.06,'#d9cfb6',5);if(i<5){k.rod([a+1.75,13.3,z],[a,14.3,z+6.45],.05,'#d9cfb6',5);k.rod([a+1.75,13.3,z],[a+1.75,13.3,z+6.45],.06,'#d9cfb6',5)}}}
  k.box(7.4,.35,D*2-1,'#e6e6e1',-30.6,4.65,0);for(let i=0;i<30;i++)k.box(.05,1,.05,'#9aa0a4',-34.2,5.3,-D+1+i*1.15);k.box(.08,.08,D*2-1.4,'#9aa0a4',-34.2,5.85,0);
  // the yard: bays, kerbs in black and white, lamps on solar posts, buses waiting
  const G=(u,q)=>height(...o.world(u,q))-y+.08,flat=(u0,u1,q0,q1,c)=>{const n=Math.max(1,Math.round(Math.max(u1-u0,q1-q0)/2));for(let i=0;i<n;i++){const s=u1-u0>q1-q0,a=s?u0+(u1-u0)*(i+.5)/n:(u0+u1)/2,b=s?(q0+q1)/2:q0+(q1-q0)*(i+.5)/n,w=s?(u1-u0)/n:u1-u0,d=s?q1-q0:(q1-q0)/n;const rx=Math.atan2(G(a,b-.6)-G(a,b+.6),1.2),rz=Math.atan2(G(a+.6,b)-G(a-.6,b),1.2);k.box(w+.02,.05,d+.02,c,a,G(a,b)+.0,b,0,rx,rz)}};
  const u0=o.t0,W0=U0-u0,W1=U1-u0,ve=V1-o.t1;for(let i=0;i<9;i++)flat(W0+5+i*4.4-.07,W0+5+i*4.4+.07,24,37,'#e9e9e4');flat(W0+5,W0+5+35.2,36.95,37.1,'#e9e9e4');
  // city buses in the bays, Coasters of the private lines beside them
  const out=Math.atan2(o.nx,o.nz);[['citybus','#b5161d'],['citybus','#e2c61f'],0,['citybus','#1c7a45'],0,['coaster','#f3f3ef'],['coaster','#ece6d4'],['coaster','#f3f3ef']].forEach((b,i)=>{if(!b)return;const[x,z]=o.world(W0+7.2+i*4.4,30.6);parkAt.put?.(x,z,out,...b)});
  for(let i=0;i<20;i++){const u=2+i*1.5;k.box(1.5,.24,.3,i&1?'#17181a':'#f2f2ee',u,G(u,30),30,0,0,Math.atan2(G(u+.7,30)-G(u-.7,30),1.4))}
  for(const[u,q]of[[W0+3,ve-3],[-2,ve-3],[W1-3,ve-3],[W1-3,8],[W0+3,4]]){const h=G(u,q);k.cyl(.09,7.4,'#2a2e31',u,h+3.7,q);k.box(1.5,.07,.8,'#1b2f57',u,h+7.5,q,0,.3);k.rod([u,h+6.7,q],[u,h+7,q+1.4],.05,'#2a2e31');k.with(0,1,()=>k.box(.3,.08,.6,'#fff2d0',u,h+7,q+1.6));o.posts.push([u,q,.14])}
  // taxis and private cars on the visitors' side
  const a=Math.atan2(o.nx,o.nz);for(let i=0;i<8;i++)if(i!=2&&i!=6){const[x,z]=o.world(5+i*3.1,33.6);i%3?parkAt.add?.(x,z,a+(i%2?Math.PI:0)):parkAt.put?.(x,z,a,'taxi')}}};
// solar roofs over the car parks, and the steel arch over the way in to Works
export function buildMabushi({scene,solid,uv,pad}){const S=uv.o,k=new Kit;k.g=null;if(!S.pv)return;
 for(const[x,z,w,d]of SOLAR){const rows=Math.max(1,Math.round(d*2/7.2)),rd=d*2/rows,n=Math.max(1,Math.round(w*2/5.4)),cw=w*2/n;pad({x,z,cx:1,cz:0,nx:0,nz:1,d:1e9},-w,w,-d,d,.05);
  for(let r=0;r<rows;r++){const Z=z-d+(r+.5)*rd,D=Math.min(5.8,rd-.5);for(let i=0;i<n;i++){const X=x-w+(i+.5)*cw,y=height(X,Z),t=.13;k.pic(cw-.12,D,S.pv,X,y+3.25,Z,0,0,4,-Math.PI/2+t);k.box(cw,.1,.1,'#c5cacd',X,y+3.2+D*.3*Math.sin(t),Z-D*.3);k.box(cw,.1,.1,'#c5cacd',X,y+3.2-D*.3*Math.sin(t),Z+D*.3)}
   for(let i=0;i<=n;i+=2){const X=x-w+i*cw,y=height(X,Z);k.box(.22,3.2,.22,'#b9bec1',X,y+1.5,Z);for(const e of[-1,1])k.rod([X,y+2,Z],[X,y+3.12-e*D*.36*.13,Z+e*D*.36],.06,'#b9bec1',5);addPost(X,Z,.16,y,'thing')}
   for(let q=-w+1.9;q<w-1.6;q+=2.75){const s=Math.abs(Math.sin(q*12.9+Z*7.3)*4375)%1,near=Math.abs((q+w)/(cw*2)-Math.round((q+w)/(cw*2)))*cw*2;if(s<.62&&near>1.25)parkAt.add?.(x+q,Z,s<.4?0:Math.PI)}}}
 {const h=roadsAt(-4031,-2139.5,6).find(h=>h.r.c==1),x=-4031.2,z=-2138.6,y=height(x,z),R=8.2,C='#7a5a3c';let a=null,b=null;for(let i=0;i<=14;i++){const t=i/14*Math.PI,p=[x-Math.cos(t)*R,y+4.4+Math.sin(t)*2.9,z],q=[x-Math.cos(t)*(R-.75),y+4+Math.sin(t)*2.55,z];for(const e of[-.6,.6])if(a){k.rod([a[0],a[1],z+e],[p[0],p[1],z+e],.075,C);k.rod([b[0],b[1],z+e],[q[0],q[1],z+e],.075,C);k.rod([b[0],b[1],z+e],[p[0],p[1],z+e],.045,C,5)}k.rod([p[0],p[1],z-.6],[p[0],p[1],z+.6],.045,C,5);a=p;b=q}
  for(const e of[-1,1]){k.box(1.1,4.6,1.7,'#e9e6dc',x+e*(R-.3),y+2.1,z);k.box(1.3,.3,1.9,'#7a5a3c',x+e*(R-.3),y+4.45,z);addPost(x+e*(R-.3),z,.75,y,'thing');addPost(x+e*(R-.3),z+.6,.6,y,'thing')}
  k.with(0,.5,()=>{for(const e of[1,-1]){k.add(new T.CircleGeometry(.95,26),'#1d5c8f',x,y+6.6,z+e*.72,0,e>0?0:Math.PI);k.pic(1.3,1.3,S.seal,x,y+6.6,z+e*.75,e>0?0:Math.PI,.5)}});if(!h)console.warn('no lane under the arch')}
 const g=k.geo();g.computeBoundingSphere();const m=new T.Mesh(g,solid);m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m)}
export const terminal=()=>term;
