// The joystick for touch screens, the one control of the ride: up pedals, all the way up and past the ring sprints, down brakes and then rolls
// back, sideways steers as far as it is pushed. It waits at the bottom of the screen and comes to wherever the thumb lands.
const REACH=46;
export function makeStick(pad,touch,begin){const base=pad.querySelector('b'),knob=pad.querySelector('i');let id=null,x0=0,y0=0;
 const draw=(x,y)=>{knob.style.transform=x||y?`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`:'';base.classList.toggle('fast',!!touch.sprint);base.classList.toggle('stop',!!touch.brake)};
 const free=()=>{id=null;Object.assign(touch,{on:false,held:false,brake:false,sprint:false,st:0});base.classList.remove('on');base.style.transform='';draw(0,0)};
 pad.onpointerdown=e=>{if(id!==null)return;e.preventDefault();begin();id=e.pointerId;pad.setPointerCapture(id);touch.held=true;
  // the ring moves under the thumb, but never over the edge of the screen
  const r=base.getBoundingClientRect(),w=r.width/2+6;x0=Math.min(innerWidth-w,Math.max(w,e.clientX));y0=Math.min(innerHeight-w,e.clientY);base.style.transform=`translate(${x0-r.left-r.width/2}px,${y0-r.top-r.height/2}px)`;base.classList.add('on');move(e)};
 const move=e=>{if(e.pointerId!==id)return;const dx=e.clientX-x0,dy=e.clientY-y0,d=Math.hypot(dx,dy),k=d>REACH?REACH/d:1,x=dx/REACH,up=-dy/REACH,s=Math.min(1,Math.max(0,Math.abs(x)-.14)/.86);
  // once pedalling or braking has begun it holds on a little longer, so a thumb resting on the line does not stutter
  touch.on=up>(touch.on?.14:.26);touch.sprint=touch.on&&up>(touch.sprint?1.05:1.3);touch.brake=-up>(touch.brake?.3:.45);touch.st=Math.sign(x)*Math.pow(s,1.35);draw(dx*k,dy*k)};
 pad.onpointermove=move;pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===id)free()};pad.oncontextmenu=e=>e.preventDefault();return free}
