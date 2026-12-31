// Choosing where to start: a camera that glides round one landmark at a time over the living city.
import * as T from 'three';
import{W,height,clamp,lerp}from'./world.js';
import{PLACES}from'./landmarks.js';
// d: how far away, e: how high (radians), a: from which side (radians, -1.57 looks east), k: aim at this part of its height
export const TOUR={
 gate:{d:84,e:.045,a:-1.32,k:.50,o:9,say:'The white gateway to the capital, with its flag on cables and a fountain of 37 jets.'},
 mosque:{d:300,e:.13,a:-1.15,k:.42,say:'A gold dome and four minarets in the middle of the city.'},church:{d:215,e:.14,a:-2.1,k:.45,say:'Steep white gables and a needle spire, minutes from the mosque.'},
 assembly:{d:330,e:.15,a:-.92,k:.5,say:'The green dome at the end of the grandest road in Abuja.'},fountain:{d:62,e:.20,a:-1.3,k:.9,say:'Water, trees and an easy first ride in the Three Arms Zone.'},
 hilton:{d:260,e:.20,a:.42,k:.5,say:'Leafy Maitama streets around the city’s best-known hotel.'},wtc:{d:430,e:.13,a:-2.2,k:.42,say:'Wide roads by the new towers on the way to the airport.'},
 tower:{d:400,e:.10,a:.02,k:.58,say:'Ride beneath the tallest tower in the capital.'},nnpc:{d:230,e:.24,a:-1.0,k:.45,say:'Four glass towers beside fast, open Constitution Avenue.'},
 ship:{d:180,e:.26,a:-1.2,k:.4,say:'A building shaped like a ship, in the older streets of Garki.'},stadium:{d:400,e:.20,a:-1.9,k:.2,say:'Room for sixty thousand, with long clear roads outside.'},
 wuse:{d:170,e:.32,a:-1.5,k:.6,say:'Traders, traffic and tight turns around the main market.'},banex:{d:150,e:.30,a:-.9,k:.6,say:'Phone shops, plazas and the busiest lights in Wuse II.'},
 utako:{d:185,e:.30,a:-.75,k:.6,say:'Market streets, motor parks and conductors calling for passengers.'},mabushi:{d:190,e:.28,a:-1.0,k:.6,say:'Buses, red-earth side streets and the big roads out of town.'},
 a1:{d:175,e:.27,a:.75,k:.5,say:'Four floors of small shops, taxis outside and the old secretariat up the road.'},berger:{d:215,e:.25,a:.9,k:.5,say:'The roundabout under the flyover, where the buses to everywhere fill up.'},
 jabi:{d:290,e:.30,a:-.92,k:.4,say:'The mall with its back to the water, terraces and a jetty on the bank.'},
 wonder:{d:74,e:.17,a:-.78,k:.62,say:'The stone castle gate, the security check and all the rides behind it.'},
 villa:{d:330,e:.09,a:-.62,k:1,say:'Quiet hill roads with the great rock standing over them.'},silver:{d:140,e:.17,a:1.95,k:.6,say:'Cinema, shops and wide pavements in the centre.'}};
const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
export function makeTour(items,{arrive,calm}){let i=0,t=1,from=null,s={x:0,y:0,z:0,a:0,d:300,e:.2},turn=0,tilt=0,zoom=1,clock=0,landed=true,fresh=true;const rest=n=>{const q=items[n],c=TOUR[q.k]||TOUR.nnpc;let[x,z,h]=PLACES[q.k];if(q.k=='villa'){return{x:x*.3+q.s.x*.7,z:z*.3+q.s.z*.7,y:height(q.s.x,q.s.z)+75,a:c.a,d:c.d,e:c.e}}const o=c.o||0;return{x:x-Math.cos(c.a)*o,z:z+Math.sin(c.a)*o,y:height(x,z)+h*c.k,a:c.a,d:c.d,e:c.e}};
 const tip=new T.Vector3;
 return{items,get i(){return i},get at(){return items[i]},get moving(){return t<1},s,
  go(n,again){n=(n+items.length)%items.length;if(again)fresh=true;if(n==i&&!fresh)return;from=fresh?null:{...s,a:s.a%6.2832};fresh=false;i=n;t=from&&!calm?0:1;landed=false;turn=tilt=0;zoom=1;if(t==1){landed=true;arrive(items[i])}},
  drag(dx,dy){turn-=dx*.005;tilt=clamp(tilt+dy*.003,-.12,.7)},wheel(k){zoom=clamp(zoom*k,.55,2.2)},
  frame(dt,cam,tall){clock+=dt;const r=rest(i),sway=calm?0:Math.sin(clock*.055)*.42,b={...r,a:r.a+turn+sway,d:r.d*zoom*(tall?1.35:1),e:clamp(r.e+tilt,.05,1.1)};
   if(t<1){const far=Math.hypot(b.x-from.x,b.z-from.z);t=Math.min(1,t+dt/clamp(1.5+far/2600,1.6,3.2));const e=ease(t),up=Math.sin(e*Math.PI);let da=b.a-from.a;da=Math.atan2(Math.sin(da),Math.cos(da));for(const k of['x','y','z'])s[k]=lerp(from[k],b[k],e);s.a=from.a+da*e;s.d=lerp(from.d,b.d,e)+far*.22*up;s.e=lerp(from.e,b.e,e)+.34*up*Math.min(1,far/1500);if(!landed&&t>.45){landed=true;arrive(items[i])}}else Object.assign(s,b);
   const c=Math.cos(s.e),x=s.x+Math.sin(s.a)*c*s.d,z=s.z+Math.cos(s.a)*c*s.d;let y=s.y+Math.sin(s.e)*s.d,g=height(x,z)+9;for(let u=-24;u<=24;u+=24)for(let v=-24;v<=24;v+=24)for(const q of W.bh.at(x+u,z+v))if(x>q.x0-14&&x<q.x1+14&&z>q.z0-14&&z<q.z1+14)g=Math.max(g,height(q.x,q.z)+q.h+7);
   s.cy=s.cy===undefined?Math.max(y,g):Math.max(y,lerp(s.cy,g,1-Math.exp(-dt*3)));if(s.cy<g-6)s.cy=g-6;cam.position.set(x,Math.max(y,Math.min(s.cy,Math.max(y,g))),z);cam.lookAt(tip.set(s.x,s.y,s.z));cam.fov=tall?52:40;if(!tall){const w=Math.tan(.349)*cam.aspect;cam.rotateOnWorldAxis(UP,Math.atan(w*clamp((cam.aspect-1.1)*.35,0,.2)))}cam.rotateX(tall?-.055:.015)}}}
const UP=new T.Vector3(0,1,0);
