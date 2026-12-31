// The street to listen to, mixed the quiet way: one soft bed of town carries it, and all the rest sits well below. A faint murmur where
// people are, one conversation at most, the two nearest engines, a horn far down the road, and only now and then something else.
// Levels are in dB at the listener (or at ten metres), so that they can be compared. The clips are made by tools/make_street.py.
import{desk}from'./sound.js';
let clips=null,state=0,G=null,calm=0,scan=0,ev=9,hk=6,hush=0,last='',broken=false;
const R=Math.random,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),pick=a=>a[R()*a.length|0],db=x=>10**(x/20),ease=(x,a,b)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const L={town:-34,people:-39,food:-43,talk:-36,idle:-45,pull:-38,honk:-22,far:-19};
async function load(c){state=1;try{const u=import.meta.env.BASE_URL+'sounds/street',[J,a]=await Promise.all([fetch(u+'.json?2').then(r=>r.ok?r.json():Promise.reject(r.status)),fetch(u+'.mp3?2').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status))]),b=await c.decodeAudioData(a),x=b.getChannelData(0),sr=b.sampleRate,o={};
  for(const[n,[at,len,kind]]of Object.entries(J)){const s=Math.round(at*sr),N=Math.round(len*sr),X=kind?Math.round(.4*sr):0,B=c.createBuffer(1,N-X,sr),y=B.getChannelData(0);y.set(x.subarray(s,s+N-X));
   // a loop's tail is laid over its start, so that no seam is heard (evenly for engines, whose tail is the same as the start)
   for(let i=0;i<X;i++){const q=i/X;y[i]=kind==2?x[s+i]*q+x[s+N-X+i]*(1-q):x[s+i]*Math.sqrt(q)+x[s+N-X+i]*Math.sqrt(1-q)}let e=0;for(const v of y)e+=v*v;B.k=1/Math.sqrt(e/y.length);o[n]=B}
  clips=o;state=2}catch(e){state=3;console.warn('no street sounds',e)}}
function build({c,m}){const all=c.createGain();all.gain.value=0;all.connect(m);
 const src=(n,pan=0,cut=9000)=>{const s=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain(),p=c.createStereoPanner();s.buffer=clips[n];s.loop=true;f.type='lowpass';f.frequency.value=cut;f.Q.value=.3;v.gain.value=0;p.pan.value=pan;s.connect(f).connect(v).connect(p).connect(all);s.start(0,R()*clips[n].duration);return{s,f,v,p,k:clips[n].k}};
 // the late sound of a street, for what is far away
 const N=c.sampleRate*.9|0,ir=c.createBuffer(2,N,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let l=0;for(let i=0;i<N;i++){const t=i/c.sampleRate;l+=.16*((R()*2-1)-l);d[i]=t<.02?0:l*Math.exp(-t*6.5)*.35}}const rev=c.createConvolver();rev.buffer=ir;const send=c.createGain();send.gain.value=.6;send.connect(rev).connect(all);
 G={c,all,send,src,town:[src('city',-.8,2200),src('city',.8,2200)],people:[src('cafe',-.6,1700),src('cafe',.6,1700)],talk:['mixed','men','women'].map(n=>src(n,0,2600)),who:null,on:0,rest:0,motors:[0,1].map(()=>({who:null,n:null,s:null})),at:null}}
const to=(p,x,k)=>isFinite(x)&&p.setTargetAtTime(x,G.c.currentTime,k),side=(P,x,z)=>{const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz)||1;return[d,cl((dx*Math.cos(P.h)+dz*Math.sin(P.h))/d*Math.min(1,d/4)*.8,-1,1)]};
// one sound from a place, at `a` dB when ten metres away: further off it is softer, duller and more echo than sound
function shot(P,n,x,z,a,{rate=1,at=0}={}){const b=clips[n];if(!b)return;const c=G.c,[d,q]=side(P,x,z),s=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain(),p=c.createStereoPanner(),e=c.createGain();s.buffer=b;s.playbackRate.value=rate;f.type='lowpass';f.frequency.value=cl(8000/(1+d/22),700,6000);f.Q.value=.3;v.gain.value=db(a)*b.k*10/Math.max(5,d);p.pan.value=q;e.gain.value=cl(d/70,.05,.9);s.connect(f).connect(v).connect(p).connect(G.all);v.connect(e).connect(G.send);s.start(c.currentTime+at);s.onended=()=>{p.disconnect();e.disconnect()};last=n}
const HONK=['honk_1','honk_2','honk_3','honk_4'];
// a car close by uses its horn (kinds 0-3 and 9 of sound.js); false when there is no recording to play, or somebody has only just done so
export function carHorn(P,q){if(state!=2||!G||!desk())return false;if(hush>0)return true;hush=2.2;const r=.88+(Math.abs(q.x*7+q.z*3)%1)*.26,n=pick(HONK);shot(P,n,q.x,q.z,L.honk,{rate:r});if(!q.long&&R()<.4)shot(P,n,q.x,q.z,L.honk-1,{rate:r,at:.36});return true}
const DIESEL=/van|hilux|escort|police|ambulance|bullion|fire|cruiser|prado/,BIKE=/keke|okada|courier|outrider/;
// o: {on, P, night, time, folk, cars, kinds, stalls, blds, womanly}
export function street(dt,o){if(!broken)try{life(dt,o)}catch(e){broken=true;G?.all.gain.setTargetAtTime(0,G.c.currentTime,.1);console.warn('street sounds stopped',e)}}// never worth stopping the ride for
function life(dt,o){const D=desk();if(!D)return;if(!state)load(D.c);if(state!=2)return;if(!G)build(D);const{P,night}=o,still=o.on&&Math.abs(P.v)<.7,tk=.15;hush-=dt;
 calm+=((still?1:0)-calm)*(1-Math.exp(-dt/1.5));if((scan-=dt)>0)return;scan=tk;
 to(G.all.gain,o.on?db(-3+3*calm):0,.4);if(!o.on)return;
 if(!G.at||Math.hypot(P.x-G.at[0],P.z-G.at[1])>9){G.at=[P.x,P.z];let b=0;for(const h of o.blds)if(Math.abs(h.x-P.x)<75&&Math.abs(h.z-P.z)<75)b++;G.stalls=o.stalls.filter(s=>/buka|tea|suya/.test(s.k)&&Math.hypot(s.x-P.x,s.z-P.z)<40);G.built=cl(b/22,0,1)}
 let n=0,near=null,nd=11;for(const f of o.folk){if(!f.on)continue;const d=Math.hypot(f.x-P.x,f.z-P.z);if(d<50)n+=1/(1+(d/12)**2);if(d<nd&&f!==G.old&&o.folk.some(k=>k!==f&&k.on&&Math.hypot(k.x-f.x,k.z-f.z)<3.2)){nd=d;near=f}}
 G.busy=G.busy===undefined?n:G.busy+(n-G.busy)*.06;
 for(const q of G.town)to(q.v.gain,db(L.town-4*night-3+4*(G.built-.6))*q.k,.8);
 const food=G.stalls.reduce((a,s)=>Math.min(a,Math.hypot(s.x-P.x,s.z-P.z)),1e9),hum=cl(.32*Math.sqrt(G.busy)+.18*G.built,0,1)*(1-.5*night);for(const q of G.people)to(q.v.gain,(db(L.people-3)*hum+db(L.food)*(1-ease(food,6,26)))*q.k,.8);
 // one conversation at a time, overheard only when standing by; then quiet for a while
 if(G.who&&(!G.who.on||Math.hypot(G.who.x-P.x,G.who.z-P.z)>14||(G.on-=tk)<0)){G.old=G.who;G.who=null;G.rest=6+R()*9;to(G.voice.v.gain,0,.6)}
 if(!G.who&&(G.rest-=tk)<0&&still&&near){G.who=near;G.on=7+R()*9;G.voice=G.talk[R()<.34?0:o.womanly(near)?2:1];G.voice.s.playbackRate.value=.95+R()*.08}
 if(G.who){const[d,s]=side(P,G.who.x,G.who.z);to(G.voice.v.gain,db(L.talk)*G.voice.k*5/Math.max(4,d)*(.35+.65*calm),.5);to(G.voice.p.pan,s,.2);to(G.voice.f.frequency,cl(3400/(1+d/12),1100,2800),.3)}
 // the two nearest engines, felt more than heard: they tick over at a stand and lift a little as they pull away
 const cars=o.cars.filter(k=>!k.dead).map(k=>[Math.hypot(k.sx-P.x,k.sz-P.z),k]).filter(k=>k[0]<26).sort((a,b)=>a[0]-b[0]).slice(0,2).map(k=>k[1]);
 for(const q of G.motors)if(q.who&&!cars.includes(q.who)){q.who=null;to(q.v.gain,0,.2)}
 for(const k of cars){let q=G.motors.find(q=>q.who===k);if(!q){q=G.motors.find(q=>!q.who&&(!q.v||q.v.gain.value<.004));if(!q)continue;const t=o.kinds[k.t][0],n=BIKE.test(t)?'keke':DIESEL.test(t)?'diesel':'petrol';if(q.n!=n){if(q.s){q.s.stop();q.p.disconnect()}Object.assign(q,G.src(n),{n})}q.who=k;q.own=.94+R()*.14}
  const[d,s]=side(P,k.sx,k.sz),v=Math.abs(k.v||0),g=v<.4?0:v<4.5?.2+v/4.5*.6:v<9?.4+(v-4.5)/4.5*.5:.55+cl((v-9)/9,0,1)*.5;to(q.s.playbackRate,(1+g*(q.n=='keke'?1.6:.9))*q.own,.2);to(q.v.gain,db((v>.4?L.pull:L.idle)+(q.n=='petrol'?0:3))*q.k*10/Math.max(4,d)*(1-ease(d,16,26)),.25);to(q.p.pan,s,.15);to(q.f.frequency,cl(900+900*g,500,1800)/(1+d/50),.2)}
 // a horn somewhere down the road
 if((hk-=tk)<0){hk=(9+R()*14)*(1+.6*night);const a=R()*6.283,far=o.cars.filter(k=>!k.dead&&Math.hypot(k.sx-P.x,k.sz-P.z)>55),k=far.length?pick(far):null,x=k?k.sx:P.x+Math.cos(a)*110,z=k?k.sz:P.z+Math.sin(a)*110,r=.85+R()*.3,w=pick(HONK);shot(P,w,x,z,L.far,{rate:r});if(R()<.35)shot(P,w,x,z,L.far-2,{rate:r,at:.4})}
 // and now and then something else
 if((ev-=tk)<0){ev=still?13+R()*15:28+R()*26;const a=R()*6.283,D=18+R()*25,x=P.x+Math.cos(a)*D,z=P.z+Math.sin(a)*D,by=(w,n,f)=>w>0&&n!=last?[w,f]:null,man=near,S=[
   by(man?2:0,'laugh_1',()=>shot(P,'laugh_1',man.x,man.z,-33)),by(man?1:0,'laugh1_1',()=>shot(P,'laugh1_1',man.x,man.z,-35)),by(man?.7:0,'cough_1',()=>shot(P,'cough_1',man.x,man.z,-37)),by(1.6,'door_1',()=>shot(P,pick(['door_1','door_2']),x,z,-27)),by(1.2,'moto_1',()=>shot(P,'moto_1',P.x+Math.cos(a)*60,P.z+Math.sin(a)*60,-22,{rate:.85+R()*.15})),
   by(night<.5?1.2:0,'broom',()=>{shot(P,'broom',x,z,-33);shot(P,'broom',x,z,-34,{at:2.3})}),by(night>.5?2:.4,'dog',()=>{for(let i=0;i<2+R()*2;i++)shot(P,'dog',P.x+Math.cos(a)*80,P.z+Math.sin(a)*80,-20,{at:i*(1+R()*.4)})}),by(o.time=='Morning'?1.5:0,'rooster',()=>shot(P,'rooster',P.x+Math.cos(a)*90,P.z+Math.sin(a)*90,-18))].filter(Boolean);
  let w=R()*S.reduce((a,b)=>a+b[0],0);for(const[k,f]of S)if((w-=k)<=0){f();break}}
 if(import.meta.env?.DEV)street.at={built:+G.built.toFixed(2),calm:+calm.toFixed(2),people:+G.busy.toFixed(1),talking:!!G.who,motors:G.motors.filter(q=>q.who).map(q=>q.n),last,out:G.all}}
if(import.meta.env?.DEV)street.desk=desk;
