// Smoke and dust: exhaust from the older engines, dust off bare ground, tyre smoke when the bike or a car brakes hard, and leaves
// that drift down. Soft pictures that grow, thin out and are carried by the wind; lit by the sun like everything else.
import * as T from 'three';
import{U}from'./ground.js';
const wind=[.55,.25];
export function makeDust(scene,phone){const N=phone?140:320,L=[],g=new T.InstancedBufferGeometry;let at=0;
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
 const A=new T.InstancedBufferAttribute(new Float32Array(N*4),4),B=new T.InstancedBufferAttribute(new Float32Array(N*4),4),C=new T.InstancedBufferAttribute(new Float32Array(N*4),4);for(const a of[A,B,C])a.setUsage(T.DynamicDrawUsage);
 g.setAttribute('aP',A);g.setAttribute('aQ',B);g.setAttribute('aC',C);g.instanceCount=0;
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uNoise:U.noise,sun:U.sun,uNight:U.night,li:{value:new T.Color},am:{value:new T.Color}},
  vertexShader:`attribute vec4 aP,aQ,aC;varying vec2 p;varying vec4 c;varying vec3 q,sv;uniform vec3 sun;void main(){p=position.xy;c=aC;q=vec3(aQ.x,aQ.y,aQ.z);float a=aQ.x,s=sin(a),k=cos(a);vec2 e=mat2(k,s,-s,k)*position.xy;vec4 v=viewMatrix*vec4(aP.xyz,1.);sv=(viewMatrix*vec4(sun,0.)).xyz;sv.xy=sv.xy*mat2(k,s,-s,k);v.xy+=e*aP.w;gl_Position=projectionMatrix*v;}`,
  // each puff is shaded like a lumpy ball: brighter towards the sun, darker below
  fragmentShader:`uniform sampler2D uNoise;uniform vec3 li,am;varying vec2 p;varying vec4 c;varying vec3 q,sv;void main(){float r=length(p);if(r>1.)discard;vec4 n=texture2D(uNoise,p*.16+q.yy*vec2(1.7,3.1)+q.z*.02),k=texture2D(uNoise,p*.42+q.yy*vec2(5.3,2.9)-q.z*.03);
   if(c.a<0.){vec2 w=p*vec2(1.,2.1);if(length(w)>.92-.1*sin(p.x*9.))discard;gl_FragColor=vec4(c.rgb*(am+li*.55),1.);}
   else{float d=smoothstep(1.,.15,r+(n.g-.5)*.75+(k.r-.5)*.35);vec3 N=normalize(vec3(p+(n.rg-.5)*1.1,.75));float l=.42+.58*max(dot(N,sv),0.)+.25*pow(max(-sv.z,0.),3.);gl_FragColor=vec4(c.rgb*(am+li*l),c.a*d*d);}
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=20;scene.add(mesh);
 // x,y,z, speed, size, growth, seconds, colour, thickness, lift
 const puff=(x,y,z,vx,vy,vz,s,gr,t,c,a,up=.3)=>{const o={x,y,z,vx,vy,vz,s,gr,t,T:t,c,a,up,r:Math.random()*6.28,w:(Math.random()-.5)*.9,k:Math.random()};if(L.length<N)L.push(o);else L[at++%N]=o};
 const col={road:[.36,.33,.30],soil:[.50,.29,.17],tyre:[.62,.62,.64],diesel:[.045,.045,.05],oil:[.40,.43,.50],leaf:[.42,.30,.07],petal:[.60,.09,.03],water:[.86,.93,1]};
 return{mesh,puff,col,get n(){return L.length},light(t){m.uniforms.li.value.setRGB(...t.sun).multiplyScalar(t.si/3.14*(t.el<15?.7:1));m.uniforms.am.value.setRGB(...t.hor).multiplyScalar(t.env*(t.night>.5?.8:.55))},
  clear(){L.length=0;g.instanceCount=0},
  tick(dt,cam,floor){let n=0;for(let i=L.length;i--;){const o=L[i];o.t-=dt;if(o.t<=0){L[i]=L.at(-1);L.pop();continue}const f=Math.exp(-dt*(o.a<0?.6:1.7));o.vx=wind[0]+(o.vx-wind[0])*f;o.vz=wind[1]+(o.vz-wind[1])*f;if(o.a<0){o.vy=-.75+Math.sin(o.t*3+o.k*9)*.35;o.vx+=Math.cos(o.t*2.3+o.k*7)*dt*2;o.w=2.2}else o.vy=o.up+(o.vy-o.up)*f;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.s+=o.gr*dt;o.r+=o.w*dt}
   // far ones first, so the near ones lie over them
   const e=cam.matrixWorld.elements,p=cam.position;for(const o of L)o.d=-(e[8]*(o.x-p.x)+e[9]*(o.y-p.y)+e[10]*(o.z-p.z));L.sort((a,b)=>b.d-a.d);
   for(const o of L){if(o.d<.25||o.d>140)continue;const k=o.t/o.T,near=Math.min(1,Math.max(0,(o.d-.5)/2.2));A.setXYZW(n,o.x,o.y,o.z,o.s);B.setXYZW(n,o.r,o.k,o.T-o.t,0);C.setXYZW(n,...o.c,o.a<0?-1:o.a*Math.min(1,(1-k)*7)*k*Math.min(1,k*2)*near);n++}
   g.instanceCount=n;mesh.visible=n>0;for(const a of[A,B,C]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true}}}}
