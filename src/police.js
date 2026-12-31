// The police on the road: a patrol pick-up that comes by now and then, and a road check. At a road check one officer stands in
// the road and stops cars, a second stands further on and watches over him, and two more sit in the Hilux at the roadside.
// Checks are mostly in Wuse, Wuse II, Mabushi and Utako. The traffic itself is in life.js.
import{W,roadsAt,collide,clamp,height}from'./world.js';
import{eachPost}from'./posts.js';
import{area,reserved,stands}from'./places.js';
import{spots}from'./parked.js';
import{lots}from'./fuel.js';
import{check,cops,conv,POSE,walkTo,sayAs,footY,pos,laneOf,startPatrol,patrol,parkHilux,overlap,_street}from'./life.js';
const R=Math.random,HOT=/^(Wuse|Wuse II|Mabushi|Utako|Berger|Area 1)$/;
export const police={due:35+R()*30,next:70+R()*50,hot:false,seen:false};let look=0,t=0,clock=0;
const at=(u,l,o={})=>pos(check.r,clamp(check.s+check.dir*u,0,check.r.len),check.dir,l,o);
// ---------- where ----------
// straight, level and open for 45 metres, no junction, crossing, light or fuel station near, and room for the pick-up on the verge
function fits(r,s,dir){if(r.c<2||r.c>4||r.ring||r.dirt||r.w<6||s<32||s>r.len-32||lots.some(l=>l.road===r))return null;const near=(q,d)=>Math.abs(q-s)<d;
 if(r.p.some(p=>p.j&&near(p.s,26)||p.o>.25&&near(p.s,50))||(r.sig||[]).some(a=>near(a.s,48))||(r.xs||[]).some(c=>near(c.s,22)))return null;
 const lane=laneOf(r),a=pos(r,s-dir*22,dir,lane,{}),b=pos(r,s+dir*20,dir,lane,{});if(a.dx*b.dx+a.dz*b.dz<.992||Math.abs(a.y-b.y)>2.2)return null;
 // of the thousands of parked cars only those in this stretch matter
 const m=pos(r,s,dir,lane,{}),parked=spots.filter(c=>Math.abs(c.x-m.x)<34&&Math.abs(c.z-m.z)<34);
 const L=2.77,w=1.03,side=Math.max(r.w/2+.55,lane+2.5),o=pos(r,s+dir*13,dir,side,{}),h=Math.atan2(o.dx,o.dz);let lo=1e9,hi=-1e9;
 for(let u=-L-.3;u<=L+.31;u+=1.14)for(const l of[-w-.15,0,w+.25]){const x=o.x+o.dx*u-o.dz*l,z=o.z+o.dz*u+o.dx*l,y=height(x,z);lo=Math.min(lo,y);hi=Math.max(hi,y);if(collide(x,z,.4).hit||reserved(x,z)||roadsAt(x,z,.4).some(q=>q.r!==r&&q.r.c>0))return null;let t=false;eachPost(x,z,1.2,y,p=>{t=t||Math.hypot(p.x-x,p.z-z)<p.r+.5});if(t)return null}
 if(hi-lo>.7||stands.some(q=>Math.hypot(q.x-o.x,q.z-o.z)<4)||parked.some(c=>Math.hypot(c.x-o.x,c.z-o.z)<9))return null;
 for(let u=-16;u<=10;u+=2){const q=pos(r,s+dir*u,dir,lane+1.6,{});if(parked.some(c=>Math.hypot(c.x-q.x,c.z-q.z)<3))return null}
 if(_street.folk.some(f=>f.on&&Math.hypot(f.x-o.x,f.z-o.z)<4)||_street.cars.some(c=>!c.dead&&overlap(c.sx,c.sz,c.h,c.L+1,c.W+.3,o.x,o.z,h,L,w)))return null;return{r,s,dir,lane,side}}
// The search is spread out: a couple of places a frame, so that nobody feels it. The best of what it saw is used.
let best=null,tried=0;
function seek(P,n,near=95,far=185){const ps=Math.sin(P.h),pc=-Math.cos(P.h);
 for(let i=0;i<n;i++){tried++;const a=P.h+(R()-.5)*1.5,d=near+R()*(far-near),x=P.x+Math.sin(a)*d,z=P.z-Math.cos(a)*d;for(const h of roadsAt(x,z,9)){const al=h.dx*ps+h.dz*pc,dir=h.r.one||al>=0?1:-1,sc=al*dir+(P.on&&h.r.name&&h.r.name==P.on.r.name?1.4:0)+(HOT.test(area(x,z))?.8:0);
  if(sc<.2||best&&sc<=best.sc)continue;const g=fits(h.r,h.s,dir);if(g){best={...g,sc};break}}}}
export function startCheck(P,n=46){if(check.on||conv.on)return false;seek(P,n);if(tried<46)return false;tried=0;const got=best;best=null;if(!got)return false;{const o=pos(got.r,got.s,got.dir,got.lane,{});if(Math.hypot(o.x-P.x,o.z-P.z)<70)return false}
 Object.assign(check,got,{on:true,work:true,c:null,g:1e9,n:check.n+1});const o=at(13,check.side);if(!parkHilux(o)){check.on=false;return false}
 cops.forEach((a,i)=>{const q=i?at(6.5,check.lane+1.55):at(1.2,check.lane-1.6);Object.assign(a,{on:true,x:q.x,z:q.z,y:footY(q.x,q.z),hd:Math.atan2(-q.dx,-q.dz),pw:0,pose:POSE.stand,yaw:0,st:1,run:0,shove:0,fear:0,h:i?1.03:1,greet:0,wave:0,told:false,way:0});a.t=a.fit()});
 police.st='wait';police.seen=police.told=police.passed=false;t=0;return true}
export function endCheck(){check.on=check.work=false;check.c=null;for(const a of cops)a.on=false;const c=_street.cars.find(c=>c.stand);if(c)c.dead=true;police.due=85+R()*85}
// ---------- what they do ----------
const pose=(a,row,w,dt)=>{a.pose=row;a.pw=w>a.pw?Math.min(w,a.pw+dt*3.2):Math.max(w,a.pw-dt*3.2)},wave=(a,f)=>{a.pose=POSE.call+.5+.5*Math.sin(f)};
const go=(a,u,l,sp,dt,face)=>{const q=at(u,l),d=Math.hypot(q.x-a.x,q.z-a.z),k=Math.min(1,sp*dt/(d||1));walkTo(a,a.x+(q.x-a.x)*k,a.z+(q.z-a.z)*k,dt,d>.5?undefined:face);return d};
function run(dt,P){const K=check,[a,b]=cops,o=at(0,K.lane),back=Math.atan2(-o.dx,-o.dz),danger=conv.on&&Math.hypot(conv.x-o.x,conv.z-o.z)<130&&(conv.near<1e8);t+=dt;clock+=dt;K.work=!danger;
 const dx=P.x-o.x,dz=P.z-o.z,dist=Math.hypot(dx,dz),ahead=-(dx*o.dx+dz*o.dz),c=K.c;
 for(const f of cops)if(f.shove>0){f.shove-=dt;f.x+=(f.sx||0)*1.3*dt;f.z+=(f.sz||0)*1.3*dt;f.fear=.7;if(!f.told){f.told=true;sayAs(f,'cop_hit',1)}}else{f.told=false;f.fear=Math.max(0,f.fear-dt*2)}
 if(danger){// a convoy: both clear the road until it has gone
  pose(a,POSE.stand,0,dt);go(a,4.4,K.lane+1.55,1.9,dt,back);police.st='wait';t=0}
 else if(police.st=='wait'){go(a,1.2,K.lane-1.6,1.4,dt,back);
  if(a.wave>0||K.pass<17){pose(a,a.pose,.95,dt);wave(a,clock*6)}else pose(a,a.pose,0,dt);
  if(c&&K.g<34){if(K.g-c.L<c.v*c.v/6+4)c.go=1;else if(t>1.6){police.st='stop';t=0;police.said=false}}}
 else if(police.st=='stop'){// into the lane with an arm up until the car stands
  go(a,2.3,K.lane-.1,2,dt,back);pose(a,POSE.call+.35+.15*Math.sin(clock*2),1,dt);
  if(!c||c.dead||t>18){if(c)c.go=1;police.st='wait';t=0}else{if(!police.said&&K.g<20){police.said=true;sayAs(a,'cop_stop',.9)}if(c.v<.15&&K.g-c.L<1.6){police.st='ask';t=0;police.said=false;police.way=0;police.len=5.5+R()*4.5;police.car=c}}}
 else if(police.st=='ask'){// round the front corner to the driver's window
  const q=police.car,s=-(q.L*.62),d=police.way?go(a,s,K.lane-1.62,1.35,dt,Math.atan2(-o.dz,o.dx)):go(a,1.7,K.lane-1.62,1.35,dt);if(!police.way&&d<.2)police.way=1;
  if(police.way&&d<.3){if(!police.said){police.said=true;t=0;sayAs(a,'cop_ask',.95)}pose(a,POSE.spray,t<police.len-1?.9:0,dt);if(t>police.len){q.go=1;sayAs(a,'cop_ok',.9);a.wave=1.8;police.st='free';t=0}}else pose(a,a.pose,0,dt);
  if(q.dead||t>24){q.go=1;police.st='wait';t=0}}
 else{pose(a,a.pose,a.wave>0?.95:0,dt);if(a.wave>0){wave(a,clock*6.5);walkTo(a,a.x,a.z,dt,back)}if(t>3.4){police.st='wait';t=0}}
 a.wave-=dt;
 // the one who watches: hands folded, now and then a look up and down the road
 go(b,danger?7.2:6.5,K.lane+1.55,1.2,dt,back+.18*Math.sin(clock*.23));pose(b,POSE.stand,Math.sin(clock*.11)>-.75?1:0,dt);
 // both follow the rider with their eyes, and one of them has a word
 for(const f of cops){const ax=P.x-f.x,az=P.z-f.z,d=Math.hypot(ax,az);let y=f===b?.5*Math.sin(clock*.31):0;if(d<15){y=Math.atan2(ax,az)-f.hd;y=Math.atan2(Math.sin(y),Math.cos(y));y=Math.abs(y)>2.4?0:clamp(y,-1.1,1.1)}f.yaw+=(y-f.yaw)*(1-Math.exp(-dt*5))}
 if(ahead>-3&&ahead<13&&dist<14&&P.v>.6&&!police.told){const f=police.st=='wait'?a:b;if(sayAs(f,'cop_bike',1)){police.told=true;if(f===a)a.wave=1.5}}
 if(dist>40)police.told=false;
 const c0=_street.cars.find(c=>c.stand);if(!c0||c0.dead||dist>235||police.passed&&dist>130&&dx*Math.sin(P.h)-dz*Math.cos(P.h)>0)endCheck();
 police.passed=police.passed&&check.on||ahead<-10;K.c=null;K.g=K.pass=1e9}
// called once a frame while riding; gives back the name of something new to tell the rider
export function updatePolice(dt,P){let news=null;if((look-=dt)<0){look=1;police.hot=HOT.test(area(P.x,P.z))}
 if(check.on)run(dt,P);else{police.due-=dt*(police.hot?1:.22);if(police.due<0)startCheck(P,1)}
 if(check.on&&!police.seen){const o=at(0,check.lane),dx=o.x-P.x,dz=o.z-P.z;if(Math.hypot(dx,dz)<80&&dx*Math.sin(P.h)-dz*Math.cos(P.h)>0){police.seen=true;news='police'}}
 const u=patrol();if(!u){police.next-=dt*(police.hot?1.6:1);if(police.next<0)police.next=!check.on&&!conv.on&&startPatrol(P)?150+R()*120:5}
 else{const d=Math.hypot(u.sx-P.x,u.sz-P.z);if(d<22&&!u.met){u.met=true;news='patrol';if(R()<.6)sayAs({get x(){return u.sx},get z(){return u.sz},get y(){return u.sy},get on(){return!u.dead},h:.86,id:cops[1].id,t:cops[1].t},'cop_patrol',1)}}
 return news}
