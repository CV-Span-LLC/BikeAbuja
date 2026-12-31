// The pause screen: the ride stays in view, darker towards a list on the left, with the chosen panel beside it. On a phone the panel takes the list's place.
// Credits is a panel too, also opened from the first screen. About, Privacy, Terms and Copyright are pages of their own (server/seo.js); the line at the foot links to them in a new tab, so the ride stays open.
// `g` is what main.js lends: ways to read and change the game. Everything here is only the screen.
import{KEYS,TOUCH}from'./keys.js';
import{legal}from'./legal.js';
const $=s=>document.querySelector(s),el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids);return e};
const facts=()=>{try{return JSON.parse($('meta[name=ride-facts]')?.content||'{}')}catch{return{}}};
const icon=n=>{const e=el('span','cap');e.innerHTML=n=='fast'?'<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path d="m6 18 6-6 6 6M6 11l6-6 6 6"/></svg>':/^[a-z]/.test(n)?`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`:n;return e};
export const clockText=h=>{const m=Math.round(h*60)%1440,H=m/60|0;return`${H%12||12}:${String(m%60).padStart(2,'0')} ${H<12?'am':'pm'}`};
export function makePause(g){
 const box=$('#pausebox'),pane=$('#ppane'),body=$('#pbody'),reader=$('#reader'),rows=[],narrow=()=>matchMedia('(max-width:820px) and (min-height:501px)').matches;let open=null,solo=false,from=null;
 const line=(name,control,o)=>{const lab=el('span','lab',name),help=el('span','help'),row=el('div','row',el('div','',lab,help),control);lab.id='s-'+name.toLowerCase().replace(/\W+/g,'-');control.setAttribute('aria-labelledby',lab.id);return[row,now=>{row.hidden=!!o.when&&!o.when();help.textContent=o.help?.(now)||'';help.hidden=!help.textContent}]};
 // a setting with a few choices
 const choice=(name,opts,get,set,o={})=>{const b=opts.map(([v,t])=>{const x=el('button','',t);x.type='button';x.onclick=()=>{if(get()!==v)set(v);sync()};return[v,x]}),grp=el('div','seg',...b.map(x=>x[1])),[row,say]=line(name,grp,o);grp.setAttribute('role','group');
  rows.push(()=>{const now=get();say(now);for(const[v,x]of b)x.setAttribute('aria-pressed',v===now)});return row};
 const onOff=(name,get,set,o={})=>{const b=el('button','sw'),[row,say]=line(name,b,o);b.type='button';b.setAttribute('role','switch');b.onclick=()=>{set(!get());sync()};rows.push(()=>{const now=!!get();say(now);b.setAttribute('aria-checked',now)});return row};
 const time=()=>{const i=el('input');i.type='range';i.min=0;i.max=23.75;i.step=.25;i.id='clock';const now=el('span','now num'),lab=el('label','lab','Time of day');lab.htmlFor='clock';let due=0,t;
  const tell=h=>{const x=clockText(h)+', '+g.time().toLowerCase();now.textContent=x;i.setAttribute('aria-valuetext',x);i.style.setProperty('--p',h/23.75*100+'%')};
  // moving the sun means working out the whole sky again, so while the finger moves it is done about ten times a second
  i.oninput=()=>{const h=+i.value;tell(h);clearTimeout(t);const go=()=>{due=performance.now()+100;g.setTime(h);tell(h)};performance.now()>due?go():t=setTimeout(go,100)};i.onchange=()=>g.counted('time',g.time());
  rows.push(()=>{i.value=g.clock();tell(g.clock())});return el('div','row',lab,now,i)};
 const runs=el('span','help');rows.push(()=>{runs.textContent=g.runs()});
 const group=(name,...r)=>el('section','grp',el('h3','',name),...r);
 $('#psettings').append(
  group('Ride',choice('Rider',g.riders,g.rider,g.setRider),onOff('Sound',g.sound,g.setSound),onOff('Follow the road',g.auto,g.setAuto,{help:()=>'Keeps to the road while you look round.'}),choice('Motor assist',g.assists.map((t,i)=>[i,t]),g.assist,g.setAssist,{when:g.electric})),
  group('View',choice('Camera',[[false,'Handlebars'],[true,'From behind']],g.third,g.setThird),onOff('Small map',g.map,g.setMap),onOff('Full screen',()=>!!document.fullscreenElement,v=>{const r=v?document.documentElement.requestFullscreen():document.exitFullscreen();r?.catch(()=>{})},{when:()=>document.fullscreenEnabled})),
  group('City',time(),choice('Day',g.days.map(d=>[d,d]),g.day,g.setDay,{help:d=>({Friday:'The Friday prayer crowd is out in the afternoon.',Sunday:'The church crowd is out in the morning.'}[d])})),
  group('This device',choice('Graphics',[[false,'Full'],[true,'Light']],g.light,g.setLight,{help:v=>v?'Simpler scenery, still sharp. Changing it restarts the game.':'Choose Light if the ride feels slow. The game restarts.'}),onOff('Share visit counts',g.sharing,g.setSharing,{when:g.canShare,help:()=>'Streets, bikes and riders used, never who you are.'}),el('div','row',el('div','',el('span','lab','Runs on'),runs))));
 $('#pcontrols').append(...(g.finger?TOUCH.map(([k,t])=>[[k],t]):KEYS).map(([k,t])=>el('div','key',el('dt','',...k.map(x=>g.finger?icon(x):el('kbd','',x))),el('dd','',t))));
 const sync=()=>{for(const r of rows)r();if(open)more()};document.addEventListener('fullscreenchange',()=>open&&sync());
 const buttons=[...document.querySelectorAll('#pmenu [data-pane]')],titles={settings:'Settings',controls:'Controls',credits:'Credits'};
 // `name` is a panel, or null for the list alone
 function show(name,focus=true){open=name;pane.hidden=!name;box.classList.toggle('open',!!name);for(const b of buttons)b.setAttribute('aria-expanded',b.dataset.pane==name);if(!name)return;
  $('#psettings').hidden=name!='settings';$('#pcontrols').hidden=name!='controls';reader.hidden=name!='credits';$('#ptitle').textContent=titles[name];
  if(name=='settings')sync();if(name=='credits'){const x=legal(name,facts());$('#rlead').textContent=x.intro;$('#rbody').innerHTML=x.sections.map(([h,t])=>`<section><h3>${h}</h3><div>${t}</div></section>`).join('');for(const a of reader.querySelectorAll('a')){a.target='_blank';a.rel='noopener'}}
  body.scrollTop=0;more();if(focus&&narrow())$('#pback').focus()}
 // the foot of a panel fades while there is more below it
 const more=()=>body.classList.toggle('more',body.scrollHeight-body.scrollTop-body.clientHeight>6);body.addEventListener('scroll',more,{passive:true});addEventListener('resize',more);
 const back=()=>{const k=open;show(null);buttons.find(b=>b.dataset.pane==k)?.focus()};
 for(const b of buttons)b.onclick=()=>open==b.dataset.pane?back():show(b.dataset.pane);
 // from the first screen Credits opens on its own, without the list
 function read(key){solo=true;from=document.activeElement;box.classList.add('solo');show(key,false);$('#pback').focus({preventScroll:true})}
 const close=()=>{solo=false;box.classList.remove('solo');show(null,false);from?.isConnected&&from.focus()};
 $('#pback').onclick=()=>solo?close():back();
 document.addEventListener('click',e=>{const a=e.target.closest?.('[data-page]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();read(a.dataset.page)});
 $('#pmenu').addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();const l=[...$('#pmenu').querySelectorAll('button,a.nav')].filter(b=>b.offsetParent),i=l.indexOf(document.activeElement);l[(i+d+l.length)%l.length].focus()});
 // Tab stays inside the window while it is open
 box.addEventListener('keydown',e=>{if(e.key!='Tab')return;const l=[...box.querySelectorAll('button,a[href],input')].filter(b=>b.offsetParent),a=l[0],z=l.at(-1);if(e.shiftKey&&document.activeElement==a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement==z){e.preventDefault();a.focus()}});
 return{show,sync,get reading(){return solo},get open(){return open},
  // Esc goes back one step at a time; true when there was something to close
  esc(){if(solo){close();return true}if(open&&narrow()){back();return true}return false},
  begin(name){$('#pride').textContent=g.ride();show(name||null,false);$('#resume').focus()},end(){if(!solo)show(null,false)}}}
