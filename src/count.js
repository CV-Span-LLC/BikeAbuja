// Anonymous usage counts for the admin portal. It runs only when our own server put <meta name="ride-count"> in the page.
// Sent: a random number for this browser, areas and streets ridden, bike, the rider picked in the game, time spent, device type, load time. Never a name, an email or an exact place in the real world.
// It stays off if the player turned it off, or if the browser asks not to be tracked.
const to=document.querySelector('meta[name=ride-count]')?.content,NO='abuja-no-count',store=(s,k,v)=>{try{return v===undefined?s.getItem(k):s.setItem(k,v)}catch{return null}};
const asked=navigator.globalPrivacyControl===true||navigator.doNotTrack==='1',id=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('');
let on=!!to&&!asked&&store(localStorage,NO)!=='1'&&typeof crypto!='undefined',v,s,b,left=null,busy=false,used=Date.now(),moved=0,fails=0;
const empty=()=>({a:0,rs:0,rd:0,areas:{},streets:{},bikes:{},riders:{},cells:{},rides:[],events:{},errors:[]});b=empty();
const info=()=>{let q=new URLSearchParams(location.search),was=['',''];/* someone who read one of our pages first came from where that page was found */try{was=JSON.parse(store(sessionStorage,'abuja-from'))||was}catch{}if(!q.get('utm_source')&&was[1])q=new URLSearchParams(was[1]);const g=k=>q.get(k)?.slice(0,80)||undefined;let ref;try{const h=document.referrer&&new URL(document.referrer).hostname.replace(/^www\./,'');if(h&&h!=location.hostname.replace(/^www\./,''))ref=h}catch{}ref||=was[0].replace(/^www\./,'')||undefined;return{tz:Intl.DateTimeFormat().resolvedOptions().timeZone,lang:navigator.language,screen:screen.width+'x'+screen.height,touch:navigator.maxTouchPoints>1,ref,source:g('utm_source'),medium:g('utm_medium'),campaign:g('utm_campaign')}};
function visit(){v=store(localStorage,'abuja-who');if(!v)store(localStorage,'abuja-who',v=id());let o;try{o=JSON.parse(store(sessionStorage,'abuja-visit'))}catch{}s=o&&Date.now()-o.at<18e5?o.s:id();keep()}
const keep=()=>store(sessionStorage,'abuja-visit',JSON.stringify({s,at:Date.now()}));
const some=()=>b.a||b.ready||b.rides.length||b.errors.length||Object.keys(b.events).length;
const round=o=>{for(const k in o)o[k]=Array.isArray(o[k])?o[k].map(n=>+n.toFixed(1)):+o[k].toFixed(1);return o};
function pack(){const m={v,s,q:Date.now(),i:info(),...b,a:Math.round(b.a),rs:Math.round(b.rs),rd:Math.round(b.rd)};round(m.areas);round(m.streets);round(m.bikes);round(m.riders);round(m.cells);b={...empty(),area:b.area,bike:b.bike};return JSON.stringify(m)}
// one report at a time; one that did not get through is sent again before anything newer
async function send(){if(!on||busy)return;if(!left){if(!some())return;left=pack()}busy=true;try{const r=await fetch(to,{method:'POST',body:left,headers:{'Content-Type':'text/plain'},credentials:'omit'});if(r.ok||r.status<429){left=null;fails=0}else fails++}catch{fails++}busy=false;if(fails>8)on=false;keep()}
const leave=()=>{if(!on)return;for(const m of[left,some()&&pack()])if(m)navigator.sendBeacon(to,m);left=null;keep()};
export const count={get can(){return!!to},get on(){return on},asked,
 turn(x){if(!to||asked)return;store(localStorage,NO,x?'0':'1');if(!x){leave();on=false;try{localStorage.removeItem('abuja-who');sessionStorage.removeItem('abuja-visit')}catch{}}else if(!on){on=true;b=empty();b.ready=true;visit()}},
 ready(ms){if(on){b.ready=true;b.load=Math.round(ms);send()}},
 ride(place,bike){if(on)b.rides.push({place,bike})},
 event(n,x){if(on){const k=x?n+':'+x:n;b.events[k]=(b.events[k]||0)+1}},
 // about ten times a second while riding
 move(dt,o){if(!on)return;if(o.v>.3)moved=Date.now();else if(Date.now()-used>12e4)return;const add=(l,k)=>{if(!k)return;const a=l[k]||(l[k]=[0,0]);a[0]+=dt;a[1]+=o.d;return a};b.rs+=dt;b.rd+=o.d;b.area=o.area;b.at=[Math.round(o.x),Math.round(o.z)];b.bike=o.bike;b.fps=Math.round(o.fps);add(b.areas,o.area);add(b.streets,o.street);add(b.riders,o.rider);const k=add(b.bikes,o.bike);k[2]=Math.max(k[2]||0,o.v);const c=Math.floor(o.x/100)+','+Math.floor(o.z/100);b.cells[c]=(b.cells[c]||0)+dt}};
if(on){visit();for(const e of['pointerdown','keydown','pointermove','wheel'])addEventListener(e,()=>{used=Date.now()},{passive:true,capture:true});
 // time counts while the page is showing and someone is there
 setInterval(()=>{if(on&&!document.hidden&&(Date.now()-moved<3e3||Date.now()-used<12e4))b.a++},1000);setInterval(send,2e4);setTimeout(send,1500);b.a=1;
 document.addEventListener('visibilitychange',()=>{if(document.hidden){leave()}else if(on){let o;try{o=JSON.parse(store(sessionStorage,'abuja-visit'))}catch{}if(!o||Date.now()-o.at>18e5){visit();b.ready=true}}});addEventListener('pagehide',leave);
 const oops=(m,at)=>{if(on&&b.errors.length<5&&m)b.errors.push({m:String(m).replace(/https?:\/\/\S+/g,'').slice(0,200),at:String(at||'').split(/[/?#]/).filter(Boolean).pop()||''})};
 addEventListener('error',e=>oops(e.message,e.filename&&new URL(e.filename,location.href).pathname));addEventListener('unhandledrejection',e=>oops(e.reason?.message||e.reason))}
