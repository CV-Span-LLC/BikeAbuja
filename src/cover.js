// The loading screen, and the first thing that runs. It starts the opening ride (ridein.js) in a worker, so it stays smooth while the
// page builds the city, and sends for the game itself (main.js). On the first visit it asks who is riding once the city is ready.
import{LIGHT}from'./light.js';
import{START}from'./starts.js';
import{marked}from'./marks.js';
import{art}from'./art.js';
const $=s=>document.querySelector(s),kept=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch{return null}};
const KEY='abuja-rider',RIDERS=['girl','boy'],first=kept(KEY);
let who=RIDERS.includes(first)?first:'girl',picked=RIDERS.includes(first),film=null,answer=null,done=0;const heard=[];
const box=$('#cover .film'),cover=$('#cover'),buttons=[...document.querySelectorAll('#who [data-who]')],tell=m=>film?.(m);
export const rider=()=>who,onRider=f=>heard.push(f);
// `putting` ends when the game has the rider on the bike, and fails if that rider could not be fetched
let putting=Promise.resolve();const put=w=>{who=w;tell({who:w});putting=Promise.all(heard.map(f=>f(w)));putting.catch(()=>{});return putting};
export async function setRider(w){if(!RIDERS.includes(w)||w==who)return;const was=who;try{await put(w);if(who==w)kept(KEY,w)}catch(e){if(who==w)put(was).catch(()=>{});throw e}}
// choosing: each press puts that rider on the bike in the picture; Continue keeps the choice
const show=()=>{for(const b of buttons){const on=b.dataset.who==who;b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1}};
const go=$('#whogo'),note=$('#whoh'),hint=note.textContent,say=(t=hint)=>{note.textContent=t};
for(const b of buttons){b.onclick=()=>{if(b.dataset.who!=who&&!go.disabled){put(b.dataset.who);show();say()}};b.onkeydown=e=>{if(!/^Arrow/.test(e.key))return;e.preventDefault();e.stopPropagation();const n=buttons[(buttons.indexOf(b)+1)%buttons.length];n.click();n.focus()}}
// the rider can be chosen while the city is still loading; the ride itself starts only once that rider is there (see ready)
go.onclick=async()=>{const early=!city;go.disabled=true;const late=setTimeout(()=>{go.textContent='Getting your rider ready'},250);
 try{if(!early)await putting.catch(()=>put(who));picked=true;kept(KEY,who);if(FROM||spot||again)close();else openSpots();answer?.()}catch(e){console.warn('rider',e.message);say(LOST)}
 clearTimeout(late);go.textContent='Continue';go.disabled=false};
const LOST='That rider could not load. Check your connection, then press Continue to try again.';let city=false,again=false;
// ---------- where to start ----------
const FROM=new URLSearchParams(location.search).get('from'),spots=$('#spots'),btn=$('#startbtn');let spot=null,look=null,placed=null;
export const startAt=()=>spot;
const name=k=>START.find(q=>q[0]==k)[1],mode=m=>{cover.classList.toggle('ask',!!m);cover.classList.toggle('w1',m=='who');cover.classList.toggle('w2',m=='where')};
function close(){mode();tell({ask:0});placed?.();placed=null;btn.hidden=!!FROM||city;btn.textContent=spot?'Starting at '+name(spot):'Choose where to start';btn.setAttribute('aria-label',spot?`Starting at ${name(spot)}. Change the place`:'Choose where to start')}
const mark=()=>{for(const b of spots.children){const on=b.dataset.k==look;b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1}};
function openSpots(){look=spot||look||START[0][0];if(!spots.children.length){spots.replaceChildren(...START.map(([k,n])=>{const b=document.createElement('button');b.type='button';b.dataset.k=k;b.setAttribute('role','radio');b.innerHTML=`<img alt="" width="360" height="225" loading="lazy" src="${marked(`/ui/p-${k}.webp`)}"><span></span>`;b.lastChild.textContent=n;b.onclick=()=>{look=k;mark()};return b}));
  spots.onkeydown=e=>{const d=/^Arrow(Right|Down)$/.test(e.key)?1:/^Arrow(Left|Up)$/.test(e.key)?-1:0;if(!d)return;e.preventDefault();e.stopPropagation();const l=[...spots.children],b=l[(l.findIndex(b=>b.dataset.k==look)+d+l.length)%l.length];b.click();b.focus({preventScroll:true});b.scrollIntoView({block:'nearest',inline:'center'})}}
 mark();tell({ask:0});mode('where');const b=spots.querySelector('[aria-checked=true]');spots.scrollLeft=b.offsetLeft-(spots.clientWidth-b.offsetWidth)/2;$('#startgo').focus({preventScroll:true})}
$('#startgo').onclick=()=>{spot=look;close()};$('#startlater').onclick=()=>{spot=null;close()};btn.onclick=openSpots;$('#startat').onkeydown=e=>{if(e.key=='Escape'){e.preventDefault();e.stopPropagation();$('#startlater').click()}};
// the first visit asks as soon as the picture stands; afterwards the button waits beside the loading bar
let asked=false;function ask(){if(asked||picked)return;asked=true;show();mode('who');tell({ask:1});buttons.find(b=>b.dataset.who==who).focus({preventScroll:true})}
const back=()=>{try{return sessionStorage.getItem('abuja-back')}catch{return null}};if(picked&&!FROM&&!back())close();
// how far the loading has come, 0 to 1
export const progress=f=>{done=f;tell({f})};
// the city is ready: the ride waits here for whoever is still choosing, and for the rider to arrive
export async function ready(fetchAll){const t=performance.now()/1000,was=+kept('abuja-load')||t;kept('abuja-load',((was+t)/2).toFixed(1));city=true;btn.hidden=true;if(!picked){fetchAll?.(RIDERS);ask()}
 for(;;){if(!picked)await new Promise(r=>answer=r);if(cover.classList.contains('w2'))await new Promise(r=>placed=r);try{await putting.catch(()=>put(who));break}catch(e){console.warn('rider',e.message);picked=false;asked=false;again=true;ask();say(LOST)}}
 setTimeout(end,1500)}
function end(){const f=film;film=null;f?.({stop:1});setTimeout(()=>box.replaceChildren(),120)}
function open(){if(LIGHT){box.classList.add('drawn');box.innerHTML=art();setTimeout(ask,1300);return}
 let bike='electric',paint;try{const b=JSON.parse(kept('abuja-bike'))||{};bike=b.type||bike;paint=b.paints?.[bike]}catch{}
 const cv=document.createElement('canvas'),fit=()=>({w:Math.max(1,innerWidth),h:Math.max(1,innerHeight)}),o={...fit(),dpr:devicePixelRatio,who,bike,paint,light:LIGHT,phone:matchMedia('(pointer:coarse)').matches,calm:matchMedia('(prefers-reduced-motion:reduce)').matches,est:+kept('abuja-load')||32};box.append(cv);
 setTimeout(ask,6500);const hear=m=>{if(m.live)setTimeout(ask,1100);if(m.failed){console.warn('opening ride',m.failed);cv.remove();film=null}};let later;addEventListener('resize',()=>{clearTimeout(later);later=setTimeout(()=>tell(fit()),120)});
 const page=()=>import('./ridein.js').then(async m=>{const f=await m.start(cv,{...o,tell:hear});film=q=>{f.msg(q);if(q.stop)film=null};film({f:done,who})}).catch(e=>hear({failed:String(e?.message||e)}));
 if(!cv.transferControlToOffscreen||typeof Worker=='undefined'||/^((?!chrom|android).)*safari/i.test(navigator.userAgent)&&+(navigator.userAgent.match(/Version\/(\d+)/)||[])[1]<17){page();return}
 try{const w=new Worker(new URL('./ridein.js',import.meta.url),{type:'module'}),c=cv.transferControlToOffscreen();w.onmessage=e=>hear(e.data);w.onerror=e=>hear({failed:e.message||'worker'});w.postMessage({...o,canvas:c,base:document.baseURI},[c]);
  film=m=>{w.postMessage(m);if(m.stop)setTimeout(()=>w.terminate(),400)}}catch(e){hear({failed:String(e)})}}
open();
import('./main.js').catch(e=>{console.error(e);document.body.classList.add('halt');$('#stage p').textContent='The game could not load. Check your connection, then reload the page.'});
