// Synthesised soundscape: air, tyres, chain, gears, brakes, traffic, bell.
import{at as file,listed}from'./file.js';
let c,g={},muted=false;
export function startSound(){if(c){c.resume();if(!vox)reactions();return}try{c=new AudioContext}catch{return}const m=g.m=c.createGain();m.gain.value=muted?0:.8;m.connect(c.destination);const sr=c.sampleRate,R=Math.random;
 const b=c.createBuffer(1,sr*3,sr),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.97+(R()*2-1)*.03;d[i]=l*6}
 const loop=(buf,out=m)=>{const s=c.createBufferSource(),v=c.createGain();s.buffer=buf;s.loop=true;s.start(0,R()*buf.duration);v.gain.value=0;s.connect(v).connect(out);return{s,v}},n=(type,f,q)=>{const s=c.createBufferSource(),k=c.createBiquadFilter(),v=c.createGain();s.buffer=b;s.loop=true;s.start(0,R()*2);k.type=type;k.frequency.value=f;k.Q.value=q;v.gain.value=0;s.connect(k).connect(v).connect(m);return{k,v}};
 // a loop of len seconds from fill(x), its end laid over its start so that the seam is not heard, at a set loudness
 const make=(len,rms,fill)=>{const N=sr*len|0,X=sr*.4|0,t=new Float32Array(N+X);fill(t);const B=c.createBuffer(1,N,sr),x=B.getChannelData(0);let e=0;for(let i=0;i<N;i++){let v=t[i];if(i<X){const q=i/X;v=t[i]*Math.sqrt(q)+t[N+i]*Math.sqrt(1-q)}x[i]=v;e+=v*v}const k=rms/Math.sqrt(e/N);for(let i=0;i<N;i++)x[i]*=k;return B};
 // tyre on tar: a soft even hush with a little grain in it. Tyre on earth: a darker bed with small stones popping under it
 g.tar=loop(make(5,.1,x=>{let a=0,b=0,q=0,w=1,to=1;for(let i=0;i<x.length;i++){const n=R()*2-1;a+=.05*(n-a);b+=.24*(n-b);if(i%(sr*.045|0)==0)to=.7+R()*.6;w+=(to-w)/(sr*.03);if(R()<260/sr)q=(R()*2-1)*.5;q*=.86;x[i]=(a*2.2+(b-a)*.75)*w+q*.35}}));
 g.dirt=loop(make(6,.1,x=>{let a=0,q=0,f=0,k=0;for(let i=0;i<x.length;i++){const n=R()*2-1;a+=.035*(n-a);if(R()<75/sr){q=.3+R()**3*1.6;k=.1+R()*.35}q*=.9955;f+=k*(n-f);x[i]=a*3+f*q*q}}));
 // air at the two ears, each with its own slow gusts
 g.ears=[-.9,.9].map(q=>{const f=c.createBiquadFilter(),p=c.createStereoPanner(),L=loop(make(9,.09,x=>{let a=0,b=0,w=.6,to=.6;for(let i=0;i<x.length;i++){const n=R()*2-1;a+=.005*(n-a);b+=.05*(n-b);if(i%(sr*.09|0)==0)to=R()**2*1.2+.35;w+=(to-w)/(sr*.12);x[i]=(a*3+b*1.4)*w}}),f);f.type='lowpass';f.frequency.value=300;f.Q.value=.3;p.pan.value=q;f.connect(p).connect(m);return{f,v:L.v,q}});
 if(!vox)reactions();g.noise=b;g.car=n('lowpass',210,.7);g.city=n('lowpass',340,.2);g.pads=n('bandpass',2100,5);g.pads2=n('bandpass',640,1.2);
 {const a=c.createOscillator(),o=c.createOscillator(),f=c.createBiquadFilter(),v=c.createGain();a.type='triangle';o.type='sawtooth';o.detune.value=8;f.type='bandpass';f.Q.value=2;v.gain.value=0;a.connect(f);o.connect(f);f.connect(v).connect(m);a.start();o.start();g.motor={a,o,f,v}}
 // one pawl falling into the hub, made here for the small mechanical sounds below
 g.pawl=[0,1,2,3].map(q=>{const N=sr*.022|0,B=c.createBuffer(1,N,sr),x=B.getChannelData(0);for(let i=0;i<N;i++){const t=i/sr;let y=(R()*2-1)*Math.exp(-t*1500)*.9;for(const[f,a,k]of[[2900+q*170,.8,420],[4700-q*230,.55,560],[7600+q*90,.3,900],[1250,.45,300]])y+=a*Math.sin(6.2832*f*t)*Math.exp(-t*k);x[i]=y*.5}return B});
 // The freewheel and the chain, from twelve single clicks of a real hub (tools/cut_freewheel.py). At riding speed the clicks run into one another,
 // so they are laid into loops at four paces beforehand, never evenly, and the two nearest to the wheel's pace are mixed.
 const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5200;lp.Q.value=.2;lp.connect(m);g.hub={lp,at:[]};
 fetch(file(import.meta.env.BASE_URL+'sounds/freewheel.wav')).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(a=>c.decodeAudioData(a)).then(B=>{const x=B.getChannelData(0),K=12,N=Math.floor(x.length/K),lay=(pace,len,rms,soft)=>{const T=Math.round(pace*len),L=Math.round(sr*T/pace),o=c.createBuffer(1,L,sr),y=o.getChannelData(0);for(let t=0;t<T;t++){const at=Math.round((t+(R()-.5)*.12)/pace*sr),q=(R()*K|0)*N,k=.7+R()*.4;let f=0;for(let i=0;i<N;i++){f+=soft*(x[q+i]-f);y[(at+i+L)%L]+=f*k}}let e=0;for(const v of y)e+=v*v;const k=rms/Math.sqrt(e/L);for(let i=0;i<L;i++)y[i]=Math.max(-.95,Math.min(.95,y[i]*k));return o};
  g.hub.at=[9,21,50,115].map(p=>({p,...loop(lay(p,2.4,.06,1),lp)}));const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=1500;f.connect(m);g.chain=loop(lay(64,3,.06,.22),f)}).catch(()=>{})}
const db=x=>10**(x/20),ease=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
// v speed, near = distance to the closest car, motor = speed while the motor helps, pedal 0-1 how hard the rider pushes, rev = crank turns a second,
// free = coasting, wheel = wheel turns a second, earth 0-1 = on bare ground, gone = in the air, brake 0-1.
// Everything a bike makes is quiet. A fast tyre on tar hisses like wind, so it stays low and dark, with hardly any air under it
// (louder was tiring, twice). The chain is barely there, the hub is a light whirr.
export function sound(dt,{v=0,near=1e9,night=0,motor=0,pedal=0,rev=0,free=false,wheel=0,earth=0,gone=false,brake=0,skid=0}={}){if(!c||!g.car)return;const t=c.currentTime,s=(p,x,k=.12)=>p.setTargetAtTime(x,t,k),u=Math.min(1,v/11),on=v>.25&&!gone?ease(v,0,2):0;
 const w=u**.7;s(g.tar.v.gain,db(-28+6*w)*on*(1-earth),.07);s(g.dirt.v.gain,db(-25+8*w)*on*earth*1.35,.07);s(g.tar.s.playbackRate,.55+.25*u,.1);s(g.dirt.s.playbackRate,.6+.5*u,.1);
 g.gust=(g.gust||0)+dt*(.5+.06*v);const G=1+.08*Math.sin(g.gust*1.7)+.06*Math.sin(g.gust*3.1+1.3),air=v>3?db(Math.min(-36,-57+20*Math.log10(1+v*.9)))*ease(v,3,6)*G:0;for(const e of g.ears){const w=1+.12*Math.sin(g.gust*.9+e.q*2);s(e.v.gain,air*w,.18);s(e.f.frequency,200+20*v*G,.18)}
 s(g.car.v.gain,Math.max(0,1-near/45)**2*.07);s(g.city.v.gain,.012);/* the town itself is in street.js */
 {const f=62+34*motor,q=g.motor;if(motor){s(q.a.frequency,f,.05);s(q.o.frequency,f*2,.05);s(q.f.frequency,f*2.2,.05)}s(q.v.gain,motor>.6?.011+.008*u:0,motor?.25:.12)}
 if(g.chain){s(g.chain.v.gain,db(-26+6*Math.min(1,rev/1.5))*pedal*ease(rev,.15,.7),.10);s(g.chain.s.playbackRate,Math.max(.4,Math.min(1.5,.45+rev*.5)),.1)}
 {const pace=free&&v>.35?wheel*21:0,A=g.hub.at,a=db(-19+6*(1-u));s(g.hub.lp.frequency,3600+1800*u,.2);A.forEach((q,i)=>{const o=pace?Math.log(pace/q.p)/Math.log(2.33):9,w=i==0&&o<0||i==3&&o>0?1:Math.max(0,1-Math.abs(o));s(q.v.gain,pace?a*Math.sqrt(w):0,pace?.07:.035);if(pace)s(q.s.playbackRate,Math.max(.35,Math.min(1.9,pace/q.p)),.05)})}
 s(g.pads.v.gain,brake*Math.min(1,v/5)*.05,.06);s(g.pads.k.frequency,1500+v*90,.1);s(g.pads2.v.gain,Math.max(brake*Math.min(1,v/4)*.16,skid*Math.min(1,v/4)*.24),.05);s(g.pads2.k.frequency,640+skid*260,.08);}
function pawl(at,a,rate=1){const s=c.createBufferSource(),k=c.createGain();s.buffer=g.pawl[Math.random()*4|0];s.playbackRate.value=rate;k.gain.value=a;s.connect(k).connect(g.m);s.start(Math.max(at,c.currentTime))}
function hiss(at,len,f,a,q=1){const s=c.createBufferSource(),k=c.createGain(),b=c.createBiquadFilter(),t=c.currentTime+at;s.buffer=g.noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;k.gain.setValueAtTime(.0001,t);k.gain.linearRampToValueAtTime(a,t+len*.25);k.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(b).connect(k).connect(g.m);s.start(t,Math.random()*2,len+.05)}
// short mechanical sounds, one for each thing the rider does
const CLICK={
 up(){hiss(0,.20,1500,.05,.8);blip(190,.10,.035,'sine',.05)},
 down(){hiss(0,.22,1200,.05,.8);blip(155,.11,.04,'sine',.05)},
 brake(){pawl(c.currentTime,.20,.7);blip(520,.03,.05,'triangle');hiss(.01,.09,1500,.08,2)},
 steer(){pawl(c.currentTime,.055,.6);hiss(0,.07,1100,.03,3)},
 foot(){blip(84,.08,.16);hiss(0,.12,700,.16)},
 stand(){pawl(c.currentTime,.12,.5);blip(170,.06,.10,'triangle');hiss(.01,.12,1300,.05)},
 hop(){pawl(c.currentTime,.25,.7);blip(150,.12,.18);hiss(.02,.2,800,.12)},
 tap(){blip(1650,.035,.05,'triangle');blip(2600,.02,.025,'sine')}};
export function click(k){if(c&&g.pawl&&c.state=='running')CLICK[k]?.()}
function blip(f,len,a,type='sine',at=0){const t=c.currentTime+at,o=c.createOscillator(),k=c.createGain();o.type=type;o.frequency.value=f;k.gain.setValueAtTime(a,t);k.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(k).connect(g.m);o.start(t);o.stop(t+len)}
// something found: three rising notes; and a faint glimmer when one is near
export function found(){if(!c||!g.m)return;[659,880,1319].forEach((f,i)=>{blip(f,.9,.13,'sine',i*.13);blip(f*2,.5,.05,'sine',i*.13);blip(f*3.01,.3,.02,'sine',i*.13)})}
export function glimmer(a){if(!c||!g.m)return;blip(2637,.5,.012+.03*a*a);blip(3520,.4,.008+.02*a*a,'sine',.07)}
export function bell(){if(!c||!g.m)return;for(const at of[0,.13])for(const[f,a,l]of[[2210,.16,1.1],[4480,.07,.6],[6750,.03,.35],[2236,.08,1.2]])blip(f,l,a,'sine',at)}
// Sirens and air horns, from real recordings (tools/make_sirens.py), fetched when the first one is on its way. Each kind has its own loop.
//  vip: a police wail and a yelp with the air horn cutting in. bullion: piercer, yelp and short angry blasts. ambulance: two-tone, then a yelp.
//  fire: a deep rising howl with the engine's own horn over it. An escort also leans on the air horn when it comes up to the rider or is held up.
let clip=null,clipS=0,S=null;
async function loadSirens(){clipS=1;try{const u=import.meta.env.BASE_URL+'sounds/sirens',[J,a]=await Promise.all([fetch(file(u+'.json')).then(r=>r.ok?r.json():Promise.reject(r.status)),fetch(file(u+'.mp3')).then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status))]),b=await c.decodeAudioData(a),x=b.getChannelData(0),o={};for(const[n,[at,len]]of Object.entries(J)){const N=Math.round(len*b.sampleRate),y=c.createBuffer(1,N,b.sampleRate),q=Math.round(at*b.sampleRate);y.getChannelData(0).set(x.subarray(q,q+N));o[n]=y}clip=o;clipS=2}catch(e){clipS=3;console.warn('no sirens',e)}}
const ESCORT=k=>k=='vip'||k=='bullion';
export function siren(kind,d,pan=0,close=0){if(!c||!g.m)return;const t=c.currentTime,on=d<300;if(!on){if(S){S.v.gain.setTargetAtTime(0,t,.15);S.s.stop(t+1);S=null}return}if(!clipS)loadSirens();if(!clip)return;
 if(S&&S.kind!=kind){S.v.gain.setTargetAtTime(0,t,.1);S.s.stop(t+.8);S=null}
 if(!S){const s=c.createBufferSource(),k=c.createGain(),h=c.createBiquadFilter(),f=c.createBiquadFilter(),v=c.createGain(),p=c.createStereoPanner();s.buffer=clip[kind]||clip.vip;s.loop=true;h.type='highpass';h.frequency.value=170;f.type='lowpass';f.Q.value=.3;v.gain.value=0;s.connect(k).connect(h).connect(f).connect(v).connect(p).connect(g.m);s.start();s.onended=()=>setTimeout(()=>p.disconnect(),2500);S={kind,s,k,h,f,v,p,air:t+4}}
 const D=343/(343-Math.max(-40,Math.min(40,close))),low=kind=='fire';S.D=D;S.s.playbackRate.setTargetAtTime(D,t,.05);S.f.frequency.setTargetAtTime(Math.max(900,7500/(1+d/55)),t,.1);S.p.pan.setTargetAtTime(Math.max(-.9,Math.min(.9,pan)),t,.1);S.v.gain.setTargetAtTime((low?.85:.75)/(1+(d/(low?28:22))**1.5),t,.15);
 if(ESCORT(kind)&&d<45&&close>2&&t>S.air)blast(Math.random()<.6?'air_2':'air_1',4+Math.random()*4)}
// one pull of the air horn from the vehicle with the siren: the siren gives way to it, as it does in the real box
function blast(n,rest=1.6){if(!S||!clip?.[n])return false;const t=c.currentTime;if(t<(S.busy||0))return true;const s=c.createBufferSource(),l=clip[n].duration;s.buffer=clip[n];s.playbackRate.value=S.D||1;s.connect(S.h);s.start(t);S.k.gain.setTargetAtTime(.1,t,.012);S.k.gain.setTargetAtTime(1,t+l*.72,.05);S.busy=t+l+.3;S.air=t+l+rest;return true}
// the engine of the nearest sports car: a flat growl that climbs through the gears
export function engine(d,pan=0,v=0,close=0){if(!c||!g.m)return;if(!g.eng){if(d>70)return;const f=c.createBiquadFilter(),k=c.createGain(),p=c.createStereoPanner(),os=[1,.5,1.503].map((r,i)=>{const o=c.createOscillator(),q=c.createGain();o.type=i==1?'square':'sawtooth';q.gain.value=[.5,.34,.16][i];o.connect(q).connect(f);o.start();return[o,r]});f.type='lowpass';f.Q.value=1.4;k.gain.value=0;f.connect(k).connect(p).connect(g.m);g.eng={os,f,k,p}}
 const e=g.eng,t=c.currentTime,G=[0,6,11,17,26],i=v<6?0:v<11?1:v<17?2:3,x=(v-G[i])/(G[i+1]-G[i]),F=(i?115+x*105:62+x*140)*343/(343-Math.max(-40,Math.min(40,close)));for(const[o,r]of e.os)o.frequency.setTargetAtTime(F*r,t,.05);e.f.frequency.setTargetAtTime((380+F*5)/(1+d/60),t,.08);e.p.pan.setTargetAtTime(Math.max(-.9,Math.min(.9,pan)),t,.1);e.k.gain.setTargetAtTime(d>70?0:(.07+.006*v)/(1+(d/8)**1.7),t,.1)}
export function mute(v){muted=v;if(g.m)g.m.gain.setTargetAtTime(v?0:.8,c.currentTime,.05)}
export function pauseSound(p){if(g.m)g.m.gain.setTargetAtTime(p||muted?0:.8,c.currentTime,.1)}
// vehicle horns: two reeds slightly out of tune, softened by distance; motorbikes and kekes beep higher.
// 6 fire engine: low three-note air horn, 7 ambulance: three quick pips, 8 bullion van: a harsh truck horn, 9 sports car: a bright chord,
// 10 a police escort: its air horn. That one and the fire engine's are recordings, played from where the siren is
export function horn(kind,d,pan=0,long){if(!c||!g.m||d>90)return;if(kind==10&&blast(long?'air_2':'air_1')||kind==6&&blast('truck'))return;const t=c.currentTime,m=c.createGain(),f=c.createBiquadFilter(),p=c.createStereoPanner(),v=.17/(1+(d/9)**1.5);f.type='lowpass';f.frequency.value=3600/(1+d/35);p.pan.value=Math.max(-1,Math.min(1,pan));m.connect(f).connect(p).connect(g.m);m.gain.value=0;const pat=kind==6?[[0,.30],[.38,long?.95:.5]]:kind==7?[[0,.10],[.16,.10],[.32,.10]]:kind==8||kind==10?[[0,.55],[.62,long?.5:.2]]:long?[[0,.62]]:[[0,.13],[.21,.17]];for(const[a,l]of pat){m.gain.setValueAtTime(0,t+a);m.gain.linearRampToValueAtTime(v,t+a+.012);m.gain.setValueAtTime(v,t+a+l);m.gain.linearRampToValueAtTime(0,t+a+l+.05)}
 const F=[[415,523],[392,494],[349,440],[330,415],[587,0],[660,0],[155,196,262],[523,784],[247,262,370],[494,622,740],[247,262,370]][kind]||[415,523],k=1+(Math.random()-.5)*.04;for(const q of F)if(q){const o=c.createOscillator(),s=c.createGain();o.type='sawtooth';o.frequency.value=q*k;s.gain.value=kind==6?.62:.5;o.connect(s).connect(m);o.start(t);o.stop(t+1.6)}}
// a post rings when it is hit; air rushes past in a near miss; wings clatter when birds take off
export function clang(a){if(!c||!g.m)return;for(const[f,k,l]of[[412,.16,.5],[927,.10,.34],[1630,.06,.22],[2480,.03,.14]])blip(f,l,k*a,'sine')}
export function whoosh(){if(c&&g.m&&g.noise){hiss(0,.34,760,.30,.8);hiss(.05,.22,1900,.10,.9)}}
export function wings(n){if(c&&g.m&&g.noise)for(let i=0;i<Math.min(16,6+n*2);i++)hiss(i*.052+Math.random()*.04,.07,1300+Math.random()*900,.07*Math.exp(-i*.10),1.4)}
export function thud(a){if(!c||!g.m)return;blip(92,.16,.5*a);blip(58,.24,.5*a);blip(1900,.03,.05*a,'triangle')}
// Music heard from a place: a dance groove at the night spots, clapping and an organ outside a church. Written here, note by note, and
// played a little ahead of time. Far away it is only the low notes. Returns the beat, so that people move in time.
const NOTE=n=>440*2**((n-69)/12),TUNE={joint:{bpm:108,vol:1},church:{bpm:92,vol:.9},fair:{bpm:138,vol:.34}};
export function tunes(kind,d,pan=0){if(!c||!g.m||c.state!='running')return;const M=g.mus||=(()=>{const v=c.createGain(),f=c.createBiquadFilter(),p=c.createStereoPanner();v.gain.value=0;f.type='lowpass';f.Q.value=.4;f.frequency.value=500;f.connect(v).connect(p).connect(g.m);return{v,f,p,kind:null,next:0,step:0,t0:0}})(),t=c.currentTime;
 if(!kind||d>150){M.v.gain.setTargetAtTime(0,t,.4);if(M.kind&&(M.off||=t)<t-2)M.kind=null;if(!kind)return M.kind?(t-M.t0)/60*TUNE[M.kind].bpm:undefined}else M.off=0;
 if(kind&&M.kind!=kind){M.kind=kind;M.step=0;M.t0=M.next=t+.08}const T=TUNE[M.kind],st=60/T.bpm/4;if(kind){M.v.gain.setTargetAtTime(T.vol/(1+(d/13)**1.6),t,.25);M.f.frequency.setTargetAtTime(6500/(1+(d/16)**1.5)+190,t,.25);M.p.pan.setTargetAtTime(Math.max(-1,Math.min(1,pan))*Math.min(1,d/12)*.8,t,.15)}
 if(M.next<t-.3){const k=Math.ceil((t-M.next)/st);M.step+=k;M.next+=k*st}
 const O=(at,f,len,a,type,f2,cut)=>{const o=c.createOscillator(),k=c.createGain();o.type=type;o.frequency.setValueAtTime(f,at);if(f2)o.frequency.exponentialRampToValueAtTime(f2,at+len*.5);k.gain.setValueAtTime(.0001,at);k.gain.linearRampToValueAtTime(a,at+.006);k.gain.exponentialRampToValueAtTime(.0001,at+len);let e=o;if(cut){const q=c.createBiquadFilter();q.type='lowpass';q.frequency.value=cut;o.connect(q);e=q}e.connect(k).connect(M.f);o.start(at);o.stop(at+len+.02)},
  N=(at,len,f,a,q=1,type='bandpass')=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),k=c.createGain();s.buffer=g.noise;b.type=type;b.frequency.value=f;b.Q.value=q;k.gain.setValueAtTime(a,at);k.gain.exponentialRampToValueAtTime(.0001,at+len);s.connect(b).connect(k).connect(M.f);s.start(at,Math.random()*2.5,len+.03)};
 while(M.next<t+.22){const i=M.step%16,bar=Math.floor(M.step/16),at=M.next+(i&1?st*.10:0);
  if(M.kind=='joint'){const root=[45,41,48,43][bar%4],ch=[[57,60,64],[57,60,65],[55,60,64],[55,59,62]][bar%4];
   if(i==0||i==7||i==10&&bar%2)O(at,120,.22,.95,'sine',46);if(i==3||i==6||i==12)N(at,.10,1700,i==12?.8:.5,1.4);if(i==12)O(at,196,.09,.3,'triangle',130);
   N(at,.035,8200,[.30,.14,.22,.14][i&3],.8,'highpass');if(i==5||i==13||i==15)O(at,[330,0,0,0][0]+(i==13?90:0),.10,.26,'sine',260);
   if([0,3,6,10,13].includes(i))O(at,NOTE(root-(i==10?-7:i==13?-12:0)-12),.24,.62,'triangle',0,520);
   if(i==4||i==7||i==14)for(const n of ch)O(at,NOTE(n),.16,.085,'sawtooth',0,1900);
   const L=[[0,76],[3,79],[6,76],[8,74],[11,72],[14,69]],K=[[2,72],[5,74],[8,76],[10,79],[13,81]];for(const[k,n]of bar%8<4?(bar%2?K:L):bar%4==3?K:[])if(k==i)O(at,NOTE(n),.30,.16,'sine',0),O(at,NOTE(n+12),.10,.05,'sine')}
  else if(M.kind=='fair'){const w=M.step%12,br=Math.floor(M.step/12),r=[48,43,48,41,48,43,43,48][br%8],c3=[[64,67,72],[62,67,71],[64,67,72],[65,69,72],[64,67,72],[62,67,71],[65,67,71],[64,67,72]][br%8];if(w==0)O(at,NOTE(r),.26,.34,'triangle',0,420);if(w==4||w==8)for(const n of c3)O(at,NOTE(n),.13,.05,'triangle',0,1800);const T3=[[[0,79],[4,76],[8,79]],[[0,83],[6,81],[8,79]],[[0,76],[4,79],[8,84]],[[0,81],[8,77]],[[0,79],[4,84],[8,88]],[[0,86],[4,83],[8,79]],[[0,77],[4,79],[8,83]],[[0,84]]][br%8];for(const[k,n]of T3)if(k==w){O(at,NOTE(n),.30,.10,'sine');O(at,NOTE(n+12),.16,.03,'sine')}}
  else{const ch=[[60,64,67,72],[60,65,69,72],[59,62,67,71],[60,64,67,72]][bar%4],b=[36,41,43,36][bar%4];if(i==0)for(const n of ch)for(const[m,a]of[[1,.085],[2,.045],[3,.018]])O(at,NOTE(n)*m,st*15.5,a,'sine');if(i==0||i==8)O(at,NOTE(b),st*7,.36,'triangle',0,380);
   if(i==4||i==12)for(let k=0;k<4;k++)N(at+k*.009,.06,1250+k*260,.42,1.1);if(!(i&1))N(at,.05,7400,i%4==2?.22:.10,2);if(i==0||i==6&&bar%2)O(at,105,.2,.55,'sine',50);
   const L=[[0,76],[4,79],[6,76],[8,72],[12,74]],K=[[0,77],[4,81],[8,79],[12,76]],Q=[[0,74],[4,79],[8,77],[10,76],[12,74]];for(const[k,n]of[L,K,Q,[[0,72],[8,76]]][bar%4])if(k==i)O(at,NOTE(n),st*3.6,.11,'triangle',0,2400)}
  M.next+=st;M.step++}
 return(t-M.t0)/60*T.bpm}
const far_=(p,P)=>{const dx=p.x-P.x,dz=p.z-P.z,d=Math.hypot(dx,dz)||1;return d};
export function ballKick(p,P){if(!c||!g.m)return;const a=1/(1+(far_(p,P)/9)**1.7);if(a>.02){blip(150,.11,.5*a);blip(88,.16,.45*a);hiss(0,.05,900,.25*a,.8)}}
export function cheer(p,P){if(!c||!g.m)return;const a=1/(1+(far_(p,P)/14)**1.6);if(a>.02)for(let i=0;i<7;i++)hiss(i*.05+Math.random()*.1,1.1+Math.random()*.7,620+Math.random()*900,.13*a,4)}
// Spoken lines, made with ElevenLabs by tools/make_voices.mjs into one file. Without that file, or for a line it lacks, people only show text.
// A person keeps one voice, a little higher or lower than the next person who has the same one.
let vox=null,now=null,rea=null,cop=null;const heard_=new Map;
// until those voices are there: the lines for near misses, knocks and rows, spoken by tools/make_reactions.py
async function reactions(){if(rea||!c)return;rea={};try{const u=import.meta.env.BASE_URL+'sounds/react.',[at,b]=await Promise.all([fetch(file(u+'json')).then(r=>r.json()),fetch(file(u+'mp3')).then(r=>r.arrayBuffer()).then(b=>c.decodeAudioData(b))]);rea={at,b}}catch{}}
function react(text,woman,id){const R=cop?.at?.[text]?cop:rea,L=R?.at?.[text];if(!L)return 0;const[at,len]=L[Math.min(L.length-1,text=='*gasp'?Math.random()*L.length|0:+woman)],s=c.createBufferSource(),v=c.createGain(),p=c.createStereoPanner(),r=.94+(id*7%13)/100,me=now={v,p,s,off:false};s.buffer=R.b;s.playbackRate.value=r;v.gain.value=0;s.connect(v).connect(p).connect(g.m);s.start(0,at,len);s.onended=()=>{p.disconnect();if(now==me)now=null};return len/r}
// what the officers say, fetched when the first of them is on the way
export async function policeVoices(){if(cop||!c)return;cop={};try{const u=import.meta.env.BASE_URL+'sounds/police.',[at,b]=await Promise.all([fetch(file(u+'json')).then(r=>r.json()),fetch(file(u+'mp3')).then(r=>r.arrayBuffer()).then(b=>c.decodeAudioData(b))]);cop={at,b}}catch{}}
// a short breath in, from someone who is startled
export function gasp(d,side){if(!c||!g.m||muted||c.state!='running'||now||!rea?.at)return;react('*gasp',false,0);voiceAt(d,side)}
export async function loadVoices(){if(!listed('voices/voices.bin'))return;try{const r=await fetch(file(import.meta.env.BASE_URL+'voices/voices.bin'));if(!r.ok)return;const b=await r.arrayBuffer(),v=new DataView(b);if(b.byteLength<8||v.getUint32(0)!=0x564f5831)return;const n=v.getUint32(4,true);vox={...JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,n))),b,o:8+n}}catch{}}
export function hushVoice(){if(!now||!c)return;const n=now;now=null;n.v.gain.setTargetAtTime(0,c.currentTime,.04);try{n.s?.stop(c.currentTime+.25)}catch{}n.off=true}
export function utter(text,woman,id){hushVoice();if(!c||!g.m||muted||c.state!='running')return 0;if(!vox||cop?.at?.[text])return react(text,woman,id);const L=vox.voices.map((q,i)=>i).filter(i=>vox.voices[i].woman==woman&&vox.clips[i+'|'+text]);if(!L.length)return 0;
 const key=L[id%L.length]+'|'+text,[at,len,secs]=vox.clips[key],rate=.95+(id*7%11)/100,v=c.createGain(),p=c.createStereoPanner(),me=now={v,p,s:null,off:false};v.gain.value=0;v.connect(p).connect(g.m);
 const go=q=>{if(me.off)return;const s=me.s=c.createBufferSource(),k=c.createGain();s.buffer=q.b;s.playbackRate.value=rate;k.gain.value=q.k;s.connect(k).connect(v);s.start(0,q.a);s.onended=()=>{p.disconnect();if(now==me)now=null}};
 const q=heard_.get(key);if(q)go(q);else c.decodeAudioData(vox.b.slice(vox.o+at,vox.o+at+len)).then(b=>{const x=b.getChannelData(0);let e=0,n=0,a=0,pk=0;while(a<x.length&&Math.abs(x[a])<.02)a++;for(let i=a;i<x.length;i++){const w=Math.abs(x[i]);pk=Math.max(pk,w);if(w>.02){e+=w*w;n++}}const q={b,a:Math.max(0,a/b.sampleRate-.02),k:Math.min(.16/Math.sqrt(e/Math.max(1,n)),.95/Math.max(.05,pk),5)};if(heard_.size>40)heard_.delete(heard_.keys().next().value);heard_.set(key,q);go(q)}).catch(()=>{});
 return secs/rate}
export function voiceAt(d,side){if(!now||!c)return;now.v.gain.setTargetAtTime(1.5/(1+(d/7)**1.7),c.currentTime,.05);now.p.pan.setTargetAtTime(Math.max(-1,Math.min(1,side))*Math.min(.8,d/6),c.currentTime,.06)}
// for street.js
export const desk=()=>c&&g.m&&!muted&&c.state=='running'?{c,m:g.m,noise:g.noise}:null;
