// The loading screen, and the first thing that runs. It starts the opening ride (ridein.js) in a worker, so it stays smooth while the
// page builds the city, and sends for the game itself (main.js). On the first visit it asks who is riding once the city is ready.
import{LIGHT}from'./light.js';
const $=s=>document.querySelector(s),kept=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch{return null}};
const KEY='abuja-rider',RIDERS=['girl','boy'],first=kept(KEY);
let who=RIDERS.includes(first)?first:'girl',picked=RIDERS.includes(first),film=null,answer=null,done=0;const heard=[];
const box=$('#cover .film'),cover=$('#cover'),buttons=[...document.querySelectorAll('#who [data-who]')],tell=m=>film?.(m);
export const rider=()=>who,onRider=f=>heard.push(f);
const wear=w=>{if(!RIDERS.includes(w)||w==who)return;who=w;tell({who:w});for(const f of heard)f(w)};
export function setRider(w){wear(w);picked=true;kept(KEY,who)}
// choosing: each press puts that rider on the bike in the picture; Continue keeps the choice
const show=()=>{for(const b of buttons){const on=b.dataset.who==who;b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1}};
for(const b of buttons){b.onclick=()=>{wear(b.dataset.who);show()};b.onkeydown=e=>{if(!/^Arrow/.test(e.key))return;e.preventDefault();e.stopPropagation();const n=buttons[(buttons.indexOf(b)+1)%buttons.length];n.click();n.focus()}}
$('#whogo').onclick=()=>{setRider(who);answer?.()};
// how far the loading has come, 0 to 1
export const progress=f=>{done=f;tell({f})};
// the city is ready: on the first visit the ride waits here for an answer
export async function ready(){const t=performance.now()/1000,was=+kept('abuja-load')||t;kept('abuja-load',((was+t)/2).toFixed(1));if(!picked){show();cover.classList.add('ask');tell({ask:1});buttons.find(b=>b.dataset.who==who).focus({preventScroll:true});await new Promise(r=>answer=r)}setTimeout(end,1500)}
function end(){const f=film;film=null;f?.({stop:1});setTimeout(()=>box.replaceChildren(),120)}
function open(){let bike='electric',paint;try{const b=JSON.parse(kept('abuja-bike'))||{};bike=b.type||bike;paint=b.paints?.[bike]}catch{}
 const cv=document.createElement('canvas'),fit=()=>({w:Math.max(1,innerWidth),h:Math.max(1,innerHeight)}),o={...fit(),dpr:devicePixelRatio,who,bike,paint,light:LIGHT,phone:matchMedia('(pointer:coarse)').matches,calm:matchMedia('(prefers-reduced-motion:reduce)').matches,est:+kept('abuja-load')||32};box.append(cv);
 const hear=m=>{if(m.failed){console.warn('opening ride',m.failed);cv.remove();film=null}};let later;addEventListener('resize',()=>{clearTimeout(later);later=setTimeout(()=>tell(fit()),120)});
 const page=()=>import('./ridein.js').then(async m=>{const f=await m.start(cv,{...o,tell:hear});film=q=>{f.msg(q);if(q.stop)film=null};film({f:done,who})}).catch(e=>hear({failed:String(e?.message||e)}));
 if(!cv.transferControlToOffscreen||typeof Worker=='undefined'||/^((?!chrom|android).)*safari/i.test(navigator.userAgent)&&+(navigator.userAgent.match(/Version\/(\d+)/)||[])[1]<17){page();return}
 try{const w=new Worker(new URL('./ridein.js',import.meta.url),{type:'module'}),c=cv.transferControlToOffscreen();w.onmessage=e=>hear(e.data);w.onerror=e=>hear({failed:e.message||'worker'});w.postMessage({...o,canvas:c,base:document.baseURI},[c]);
  film=m=>{w.postMessage(m);if(m.stop)setTimeout(()=>w.terminate(),400)}}catch(e){hear({failed:String(e)})}}
open();
import('./main.js').catch(e=>{console.error(e);document.body.classList.add('halt');$('#stage p').textContent='The game could not load. Check your connection, then reload the page.'});
