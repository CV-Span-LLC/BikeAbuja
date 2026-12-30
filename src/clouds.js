// Clouds with real thickness. A ray is walked through a slab of 3D noise and lit by the sun through the cloud itself. That is far too slow
// to do for the whole screen, so the result is painted onto a dome picture a few tiles at a time, and the sky fades from one picture to the next.
import * as T from 'three';
import{rng}from'./world.js';
function noise3(N,cells,seed){const d=new Uint8Array(N*N*N*2),f=new Float32Array(N*N*N),w=new Float32Array(N*N*N);
 let amp=1;for(const g of[cells,cells*2,cells*4]){const R=rng(seed+g),v=Float32Array.from({length:g*g*g},R),q=(i,j,k)=>v[((k%g)*g+j%g)*g+i%g],ax=[...Array(N)].map((_,x)=>{const u=x/N*g,i=u|0,t=u-i;return[i,t*t*(3-2*t)]});
  let o=0;for(let z=0;z<N;z++){const[k,c]=ax[z];for(let y=0;y<N;y++){const[j,b]=ax[y];for(let x=0;x<N;x++){const[i,a]=ax[x],m=(k)=>{const p=q(i,j,k),r=q(i,j+1,k);return p+(q(i+1,j,k)-p)*a+((r+(q(i+1,j+1,k)-r)*a)-(p+(q(i+1,j,k)-p)*a))*b},A=m(k);f[o++]+=amp*(A+(m(k+1)-A)*c)}}}
  const P=Float32Array.from({length:g*g*g*3},R);o=0;for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*g,s=y/N*g,t=z/N*g,i=u|0,j=s|0,k=t|0;let best=9;for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const n=(((k+c+g)%g*g+(j+b+g)%g)*g+(i+a+g)%g)*3,X=i+a+P[n]-u,Y=j+b+P[n+1]-s,Z=k+c+P[n+2]-t,e=X*X+Y*Y+Z*Z;if(e<best)best=e}w[o++]+=amp*(1-Math.min(1,Math.sqrt(best)))}amp*=.5}
 for(let i=0;i<N*N*N;i++){d[i*2]=f[i]/1.75*255;d[i*2+1]=w[i]/1.75*255}
 const t=new T.Data3DTexture(d,N,N,N);t.format=T.RGFormat;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t}
// direction <-> place on the picture: horizon at the rim, straight up in the middle, most of the room near the horizon
export const DOME='vec2 domeUv(vec3 v){float r=1.-sqrt(clamp(v.y,0.,1.));return .5+.497*r*v.xz/max(length(v.xz),1e-4);}';
export function makeClouds(renderer,low,u){const Z=low?640:1024,GR=low?6:8,mk=()=>new T.WebGLRenderTarget(Z,Z,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false}),rt=[mk(),mk(),mk()],n3=noise3(48,4,3);
 const m=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{...u,n3:{value:n3},t:{value:0}},defines:{STEPS:low?22:44,LIT:low?3:5},vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp sampler3D;varying vec2 q;uniform sampler3D n3;uniform sampler2D uAir;uniform vec3 sun,cSun,cAmb;uniform float cover,t;
  vec3 air(vec3 v){vec2 s=normalize(sun.xz+1e-5),h=normalize(v.xz+1e-5);return texture2D(uAir,vec2(acos(clamp(dot(s,h),-1.,1.))/3.14159*.9896+.0052,sqrt(max(v.y,0.))*.9792+.0104)).rgb;}
  const float B=1100.,H=1500.;
  float dens(vec3 p,bool fine){float h=(p.y-B)/H;if(h<0.||h>1.)return 0.;vec3 w=vec3(p.x+t*9.,p.y,p.z+t*4.);vec2 big=texture(n3,vec3(w.xz/21000.,.37)).rg;vec2 a=texture(n3,w/5200.).rg;
   float c=clamp(cover+(big.r-.5)*1.1,0.,1.);float base=a.r*.45+a.g*.75;float shape=smoothstep(0.,.08,h)*(1.-smoothstep(.25+.6*big.g,1.,h));float d=base*shape-(1.-c);if(d<=0.)return 0.;
   if(fine){vec2 e=texture(n3,w/1150.).rg,e2=texture(n3,w/390.).rg;d-=((1.-e.g)*.22+(1.-e2.g)*.13)*(1.-.35*h);}return clamp(d*5.5,0.,1.);}
  float hg(float m,float g){return (1.-g*g)/pow(1.+g*g-2.*g*m,1.5)*.0796;}
  void main(){float r=length(q)/.994;if(r>1.02){gl_FragColor=vec4(0.,0.,0.,1.);return;}float y=pow(max(1.-r,0.),2.);y=max(y,.0035);vec3 v=vec3(normalize(q+1e-6)*sqrt(1.-y*y),y).xzy;
   float R=6.36e6,b=R*y,t0=-b+sqrt(b*b+2.*R*B),t1=-b+sqrt(b*b+2.*R*(B+H));t1=min(t1,t0+15000.);if(t0>70000.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
   float st=(t1-t0)/float(STEPS),j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));float T=1.,mu=dot(v,sun),dist=0.,wd=0.;vec3 L=vec3(0.);float ph=mix(hg(mu,.72),hg(mu,-.12),.45);
   for(int i=0;i<STEPS;i++){float s=t0+(float(i)+j)*st;vec3 p=v*s;p.y+=dot(p.xz,p.xz)/(2.*R);float d=dens(p,true);if(d>.002){float o=0.,ls=70.;vec3 l=p;for(int k=0;k<LIT;k++){l+=sun*ls;o+=dens(l,k<2)*ls;ls*=1.75;}
     float h=(p.y-B)/H;float be=exp(-o*.0085)+.32*exp(-o*.0021)+.10*exp(-o*.0006);float pw=1.-.55*exp(-d*7.);vec3 c=cSun*be*ph*pw*6.2+cAmb*(.42+.75*h);float e=exp(-d*st*.0105);L+=T*(1.-e)*c;dist+=T*(1.-e)*s;wd+=T*(1.-e);T*=e;if(T<.015)break;}}
   float a=1.-T;if(wd>0.){float far=1.-exp(-max(dist/wd-1500.,0.)/21000.);vec3 hz=air(vec3(v.x,max(y,.01),v.z));L=mix(L,hz*a,far);}
   T=mix(1.,T,smoothstep(70000.,42000.,t0));L*=smoothstep(70000.,42000.,t0);gl_FragColor=vec4(L,T);}`});
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const tri=new T.Mesh(g,m);tri.frustumCulled=false;const s=new T.Scene;s.add(tri);const cam=new T.Camera;let a=0,tile=0,time=0,wait=0;
 const paint=(k,from,to)=>{const o=renderer.getRenderTarget(),ac=renderer.autoClear;renderer.autoClear=false;const S=Math.ceil(Z/GR);for(let i=from;i<to;i++){rt[k].scissorTest=true;rt[k].scissor.set(i%GR*S,Math.floor(i/GR)*S,S,S);renderer.setRenderTarget(rt[k]);renderer.render(s,cam)}renderer.setRenderTarget(o);renderer.autoClear=ac};
 const show=k=>{u.dA.value=rt[a].texture;u.dB.value=rt[(a+1)%3].texture;u.dK.value=k};const EVERY=.16,N=GR*GR,SPAN=N*EVERY;
 return{fresh(){m.uniforms.t.value=time;paint(a,0,N);m.uniforms.t.value=time+SPAN;paint((a+1)%3,0,N);tile=0;wait=0;m.uniforms.t.value=time+SPAN*2;show(0)},
  tick(dt){time+=dt;wait+=dt;while(wait>EVERY&&tile<N){wait-=EVERY;paint((a+2)%3,tile,++tile);if(wait>1)wait=0}show(Math.min(1,(tile+Math.min(1,wait/EVERY))/N));if(tile>=N){a=(a+1)%3;tile=0;m.uniforms.t.value=time+SPAN*2;show(0)}}}}
