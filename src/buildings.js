import{long,rest}from'./rest.js';
import{List,index}from'./list.js';
import * as T from 'three';
import{W,height,rng,inside}from'./world.js';
import{patch,U}from'./ground.js';
import{LIGHT}from'./light.js';
export class Mesher{constructor(){this.p=new List(Float32Array);this.n=new List(Int8Array);this.c=new List(Uint8Array);this.u=new List(Float32Array);this.s=new List(Uint8Array);this.i=new List(Uint32Array)}
 quad(a,b,c,d,n,uv,col,st){const k=this.p.length/3;for(const v of[a,b,c,d]){this.p.push(v[0],v[1],v[2]);this.n.push(n[0]*127,n[1]*127,n[2]*127);this.c.push(col[0],col[1],col[2]);this.s.push(st[0],st[1],st[2],st[3]||0)}for(const v of uv)this.u.push(v[0],v[1]);this.i.push(k,k+1,k+2,k,k+2,k+3)}
 tri(a,b,c,n,uv,col,st){const k=this.p.length/3;for(const v of[a,b,c]){this.p.push(v[0],v[1],v[2]);this.n.push(n[0]*127,n[1]*127,n[2]*127);this.c.push(col[0],col[1],col[2]);this.s.push(st[0],st[1],st[2],st[3]||0)}for(const v of uv)this.u.push(v[0],v[1]);this.i.push(k,k+1,k+2)}
 mesh(mat){const g=new T.BufferGeometry(),n=this.p.length/3,A=(l,s,k)=>new T.BufferAttribute(l.done(),s,k);g.setAttribute('position',A(this.p,3,false));g.setAttribute('normal',A(this.n,3,true));g.setAttribute('color',A(this.c,3,true));g.setAttribute('aU',A(this.u,2,false));g.setAttribute('aS',A(this.s,4,false));g.setIndex(new T.BufferAttribute(index(this.i,n),1));this.p=this.n=this.c=this.u=this.s=this.i=null;const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}}
// linear 0-255 colours
const L=h=>{const c=new T.Color(h);return[c.r*255,c.g*255,c.b*255]};
const WALL=['#e9dfc8','#efe9dc','#d9c6a0','#e6d2ae','#f3f0e8','#d8cdbb','#cdb891','#e8c9a5','#d7dcd6','#c9b7a0','#e2b98f','#dfe3df'].map(L);
const OFF=['#e6e1d6','#d3ccbe','#cbb99b','#f0ede6','#b9aa92','#d9d6d0','#c7a98a','#a9a69f','#e8dcc4'].map(L);
const ROOF=['#7a2f22','#8a3a26','#6a2a24','#2f4f3b','#24506b','#5b5f63','#8b8d8c','#77463a','#3b3f46','#94543a','#355c4a','#a39d92'].map(L);
export let facade;
export function makeFacade(){facade=patch(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide}),{ph:.75,extra:{uSun:U.sun},
 vh:'attribute vec2 aU;attribute vec4 aS;varying vec2 vU;varying vec4 vS;',v:'vU=aU;vS=aS;',
 fh:`uniform vec3 uSun;varying vec2 vU;varying vec4 vS;float win=0.,glow=0.,metalR=0.,blind=0.;vec3 rm=vec3(.05,.045,.04);float rk=0.;vec3 gc=vec3(1.);
 float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);} float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 // the room behind a window: follow the look into a box and paint the side it meets. p: where on the pane, d: direction (across, up, inwards), S: size of the room, all in metres
 vec3 room(vec2 p,vec3 d,vec3 S,float r,float shop,float k){vec3 o=vec3(p,0.);float tx=(d.x>0.?S.x-o.x:-o.x)/(d.x>0.?max(d.x,1e-4):min(d.x,-1e-4)),ty=(d.y>0.?S.y-o.y:-o.y)/(d.y>0.?max(d.y,1e-4):min(d.y,-1e-4)),tz=S.z/max(d.z,.02),t=min(tx,min(ty,tz));vec3 q=o+d*t;float deep=(1.-.62*q.z/S.z)*(.75+.35*q.y/S.y);vec3 wl=r<.3?vec3(.62,.56,.44):r<.55?vec3(.52,.58,.56):r<.8?vec3(.66,.63,.58):vec3(.55,.42,.36);vec3 c;
  if(t==ty){if(d.y>0.){float l=step(abs(fract(q.z/2.)-.5),.10)*step(abs(q.x/S.x-.5),.28);c=mix(vec3(.62),vec3(2.4,2.3,2.1),l*step(.35,r+shop));}else c=vec3(.30,.26,.22)*(.8+.2*step(.5,fract(q.x/.6))*step(.5,fract(q.z/.6)));}
  else{float a=t==tz?q.x:q.z,h=q.y/S.y;c=wl*(t==tz?1.:.8);
   if(shop>.5){float sh=floor(h*6.),id=floor(a*5.+sh*3.7),j=h21(vec2(id,sh+k*17.)),tall=.35+.5*h21(vec2(id+3.,sh));float on=step(fract(h*6.),tall)*step(.5,sh)*step(sh,4.5);vec3 g=.5+.5*cos(6.28*(j+vec3(0.,.33,.67)));c=mix(vec3(.20,.15,.11),mix(vec3(dot(g*g,vec3(.33))),g*g,.55)*vec3(.95,.72,.55)+.03,on*step(.1,fract(a*5.+sh*3.7)));c*=1.-.6*step(.93,fract(h*6.));}
   else{c=mix(c,wl*.45,step(h,.32)*step(.15,fract(a*.45+r))*.8);float e=step(abs(fract(a*.5+r*3.)-.5),.17)*step(abs(h-.60),.10);c=mix(c,vec3(.10,.13,.18)+.25*h11(floor(a*.5+r*3.)+k),e);}}
  return c*deep;}
 float bx(vec2 p,vec2 a,vec2 b,vec2 w){vec2 s=smoothstep(a-w,a+w,p)*(1.-smoothstep(b-w,b+w,p));return s.x*s.y;}`,
 col:`float st=floor(vS.x+.5),sd=vS.y;vec3 wc=diffuseColor.rgb;vec3 wn=wN(),wt=wallT(wn);bool fl=abs(wn.y)>.6;vec2 wu=fl?vW.xz/3.4:vec2(dot(vW,wt),-vW.y)/3.4;float k1=pk(wu),wl=st>4.5&&st<5.5?8.:7.;${LIGHT?'':`bool rf=st>3.5&&st<4.5;float hk=h11(sd*1.93+2.);bool tile=rf&&wc.r>wc.b*1.75&&hk<.72,iron=rf&&!tile&&hk<.45;if(tile||iron){wu=vec2(vU.x,-vU.y)/(tile?2.6:2.1);wl=tile?12.:11.;k1=0.;}else if((st<.5||st>2.5&&st<3.5||st>7.5&&st<8.5)&&hk<.42)wl=13.;`}vec3 pa=phA(wl,wu,k1);${LIGHT?'':'if(wl>12.5)pa=mix(phA(7.,wu,k1),pa,.32);'}vec3 pn=phN(wl,wu,k1);if(!(st>3.5&&st<4.5)){wc*=mix(vec3(dot(pa,vec3(.333))),pa,.5);gN=fl?vec3(pn.x,0.,-pn.y):wt*pn.x+vec3(0.,pn.y,0.);gR=mix(pn.z,.9,.5);}else gR=.62;float dC=length(vW-cameraPosition);
 vec4 nA=texture2D(uNoise,vec2(vW.x+vW.z,vW.y)*.031),nB=texture2D(uNoise,vec2(vW.x-vW.z,vW.y*1.4)*.27);
 if(st<4.){float hB=vS.z*.5,fh=st==2.?3.5:3.4;vec2 c=vec2(vU.x,max(vU.y,0.)/fh);vec2 id=floor(c),f=c-id,w=clamp(fwidth(c)*.75,.004,1.);float fl=max(1.,floor((hB-.2)/fh+.2));
  float ok=step(-.01,vU.x)*step(id.y,fl-.5)*step(0.,vU.y);float k=smoothstep(.22,.9,max(w.x,w.y));float r=h21(id+sd*7.3),r2=h21(id*1.7+sd*3.1);
  vec2 a,b;if(st<.5){a=vec2(.23,.32);b=vec2(.77,.80);}else if(st<1.5){float q=mod(sd,3.);a=q<1.?vec2(.08,.30):q<2.?vec2(.22,.18):vec2(-.1,.34);b=q<1.?vec2(.92,.82):q<2.?vec2(.78,.86):vec2(1.1,.80);}else if(st<2.5){a=vec2(.035,.02);b=vec2(.965,.98);}else{a=vec2(.12,.28);b=vec2(.88,.82);}
  bool shop=st>2.5&&id.y<.5;if(shop){a=vec2(.05,0.);b=vec2(.95,.70);}
  float cov=(b.x-a.x)*(b.y-a.y);win=mix(bx(f,a,b,w),min(cov,.8),k)*ok;
  // the glass sits back in the wall: shift it with the eye, show the reveal, and let the sun cast the lintel's shadow on it
  float rev=0.,rsh=0.,rl=0.;vec2 fg=f;if(dC<130.&&k<.9){float tt=dot(vW,wt);vec2 dt2=vec2(dFdx(tt),dFdy(tt)),du2=vec2(dFdx(vU.x),dFdy(vU.x));float su=(dot(du2,dt2)<0.?-1.:1.)/(st<.5?3.1:st<1.5?2.7:st<2.5?1.6:4.2);float dp=(st>1.5&&st<2.5?.07:shop?.42:.20)*(1.-k);vec3 Vd=normalize(vW-cameraPosition);float vn=max(-dot(Vd,wn),.12);fg=f+vec2(dot(Vd,wt)/vn*su,Vd.y/vn/fh)*dp;
   rev=win*(1.-bx(fg,a,b,w));if((st<1.5||st>2.5)&&dC<95.){float bw=1./abs(su);rm=room(vec2(clamp(f.x,0.,1.)*bw,f.y*fh),vec3(dot(Vd,wt)*sign(su),Vd.y,vn),vec3(bw,fh,shop?5.5:4.2),r,shop?1.:0.,sd+id.x);rk=smoothstep(95.,70.,dC)*(1.-k);}rl=fg.y>b.y?.42:fg.y<a.y?1.05:.68;float sn=dot(uSun,wn);if(sn>.02){vec2 fs=fg+vec2(dot(uSun,wt)/sn*su,uSun.y/sn/fh)*dp;rsh=win*(1.-bx(fs,a,b,max(w,vec2(.012))))*(1.-uNight);}else rsh=0.;}
  float fr=bx(f,a-vec2(.045,.03),b+vec2(.045,.03),w)*ok*(1.-k);
  if(st<1.5||st>2.5){wc=mix(wc,wc*1.25+.03,fr*(1.-win)*.6);wc*=1.-.35*bx(f,vec2(a.x,a.y-.09),vec2(b.x,a.y-.03),w)*(1.-k)*ok*.6;}
  if(st>.5&&st<1.5){float fin=smoothstep(.06+w.x,.06-w.x,min(f.x,1.-f.x));wc*=1.-.18*fin*(1.-k)*ok;wc*=mix(1.,.86,smoothstep(.9,.94,f.y)*(1.-k));}
  vec3 gl=mix(vec3(.018,.024,.03),vec3(.05,.06,.065),r);
  if(st>1.5&&st<2.5){float t=mod(sd,4.);vec3 ti=t<1.?vec3(.035,.10,.17):t<2.?vec3(.03,.12,.11):t<3.?vec3(.10,.075,.04):vec3(.05,.07,.09);gl=ti*(.75+.5*r);gl*=1.-.45*smoothstep(.30,.27,f.y)*(1.-k);wc=mix(vec3(.30),wc,.3);}
  gl=mix(gl,rm*mix(.21,.9,uNight),rk*step(st,1.5)+rk*step(2.5,st));
  blind=step(.62,r2)*(st>1.5&&st<2.5?.25:.8);gl=mix(gl,vec3(.42,.38,.32),blind*(1.-k)*smoothstep(.45-r*.4,.47-r*.4,f.y)*.55);
  if(st<2.5||!shop){float mx=smoothstep(.02+w.x,.02,abs(f.x-.5));gl=mix(gl,wc*.7,mx*(1.-k)*(st>1.5&&st<2.5?0.:.8));gl*=1.-.6*smoothstep(b.y-.10,b.y,f.y)*(1.-k);}
  if(st<.5&&dC<60.){float bar=smoothstep(.035,.01,abs(fract(f.x*9.)-.5)*.11*9.*.12);gl=mix(gl,vec3(.5),bar*.0);}
  if(shop){float q=h21(vec2(id.x,sd));vec3 sh=q<.25?vec3(.03,.09,.22):q<.5?vec3(.04,.20,.10):q<.7?vec3(.42,.10,.04):vec3(.42,.40,.36);float open=step(.45,h11(id.x*3.1+sd));gl=mix(sh*(.7+.5*abs(fract(vU.y*9.)-.5)),rm*mix(.42,.85,uNight),open);
   float sg=bx(f,vec2(.03,.75),vec2(.97,.97),w);vec3 sc=.5+.5*cos(6.28*(h11(id.x+sd*2.)+vec3(0.,.33,.67)));wc=mix(wc,sc*sc*.55+.03,sg*(1.-k)*ok*.9);}
  if(st<.5&&id.y<.5&&r>.86){gl=vec3(.10,.04,.02);}
  gl*=1.-.55*rsh;glow=(shop?step(.45,h11(id.x*3.1+sd))*step(.12,r):step(st<.5?.55:.68,r))*win*(1.-rev);gc=mix(vec3(1.),clamp(rm*1.45,.03,1.2),rk);vec3 w0=wc;wc=mix(wc,gl,win);wc=mix(wc,w0*rl,rev);win*=1.-rev;
  // split air-conditioner units under some windows, with the shadow and drip stain below
  if(!shop&&st!=2.&&mod(id.x*7.+id.y*3.+sd,10.)<2.5&&k<.8&&ok>.5&&dC>90.){vec2 c0=vec2(st<.5?.36:.30,a.y-.17),hs=vec2(.13,.075);float u0=bx(f,c0-hs,c0+hs,w),s0=bx(f,c0-hs+vec2(.0,-.05),c0+hs+vec2(.02,-.03),w+.012);wc*=1.-.5*s0*(1.-u0);vec2 fc=(f-c0-vec2(-.035,0.))/vec2(.055,.055);float fan=smoothstep(1.05,.95,length(fc));vec3 un=vec3(.62,.61,.57)*(.85+.25*nB.r);un=mix(un,vec3(.09)*(1.+.8*step(.5,fract(length(fc)*4.))),fan);un*=.82+.3*smoothstep(c0.y-hs.y,c0.y+hs.y,f.y);wc=mix(wc,un,u0*(1.-k));win*=1.-u0;wc=mix(wc,wc*.62,(1.-u0)*(1.-k)*smoothstep(.05,.0,abs(f.x-c0.x-.06))*step(f.y,c0.y-hs.y)*smoothstep(c0.y-.35,c0.y-.05,f.y)*.6);}if(shop)win*=.35;
  wc*=mix(1.,.80+.28*nA.r,.9);{float pe=smoothstep(.70,.78,nB.r*.38+nA.b*.62)*(1.-win)*step(st,1.5)*(1.-rev);wc=mix(wc,vec3(.40,.37,.33)*pa*(.8+.3*nB.g),pe*.32);float ao=.70+.30*smoothstep(0.,1.6,vU.y);wc*=ao;}
  float gr=smoothstep(1.3,0.,vU.y+nB.g*.9-.3)*(1.-win);wc=mix(wc,vec3(.36,.19,.10),gr*.45);
  wc*=1.-.30*smoothstep(.62,.80,texture2D(uNoise,vec2(vU.x*.19+sd,vU.y*.012)).b)*smoothstep(hB-6.,hB,vU.y);
 }${LIGHT?'':`else if(tile||iron){ // clay tiles, or old corrugated iron with rust along the laps
  vec3 sl=cross(wn,wt);if(sl.y<0.)sl=-sl;gN=(wt*pn.x+sl*pn.y)*(tile?1.35:1.6);gR=pn.z;float lp=dot(pa,vec3(.333));wc*=tile?mix(vec3(lp),pa,.45)*1.25:mix(vec3(lp),pa,.35)*1.35;wc*=.74+.46*nA.r;if(iron){wc=mix(wc,vec3(.24,.10,.045)*(.7+.5*lp),smoothstep(.55,.80,nB.g*.6+nA.b*.5)*.75);metalR=.05;}else wc=mix(wc,vec3(.07,.075,.05),smoothstep(.60,.85,nB.g*.6+nA.b*.5)*.45);
 }`}else if(st<5.){ // long-span aluminium roof sheet
  float w=fwidth(vU.x*3.);float rb=abs(fract(vU.x*3.)-.5)*2.;wc*=mix(mix(.72,1.12,smoothstep(.0,.5,rb)),1.,smoothstep(.25,.9,w));float rx=(fract(vU.x*3.)-.5)*2.;gN+=wt*sin(rx*3.14159)*.8*(1.-smoothstep(.2,.8,w));wc=wc*1.55+.015;wc*=.72+.5*nA.r;wc=mix(wc,vec3(.25,.12,.06),smoothstep(.62,.85,nB.g)*.25);metalR=.08;
 }else if(st<6.){ // flat concrete roof
  wc=mix(vec3(.50,.47,.43),vec3(.32,.30,.28),nA.g)*(.8+.35*nB.r)*pa;
 }else if(st<9.){ // compound wall
  wc*=.78+.35*nA.r;float gr=smoothstep(1.,0.,vU.y+nB.g*.9-.25);wc=mix(wc,vec3(.36,.19,.10),gr*.6);wc*=1.-.25*smoothstep(1.95,2.05,vU.y);
  wc*=1.-.18*smoothstep(.06,.03,abs(fract(vU.x/3.2)-.5)*3.2)*(1.-smoothstep(30.,70.,dC));
 }
 diffuseColor.rgb=wc;`,
 rough:'gN*=1.-win;gR=mix(gR-metalR,.07,win*(1.-blind*.4));metalnessFactor=mix(metalR*.5,(st>1.5&&st<2.5)?.82:.35,win);if(st>1.5&&st<2.5)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*3.2+.06,win);',
 emis:'totalEmissiveRadiance+=gc*glow*uNight*mix(vec3(1.,.62,.28),vec3(.75,.88,1.),step(.6,h11(sd*1.3+floor(vU.y/3.4))))*.85;'});return facade}
export function obb(p){let best=null;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1)continue;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of p){const u=q[0]*ux+q[1]*uz,v=-q[0]*uz+q[1]*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}const A=(u1-u0)*(v1-v0);if(!best||A<best.A)best={A,ux,uz,u0,u1,v0,v1}}
 const o=best,cu=(o.u0+o.u1)/2,cv=(o.v0+o.v1)/2;let a=(o.u1-o.u0)/2,b=(o.v1-o.v0)/2,ux=o.ux,uz=o.uz;const x=cu*ux-cv*uz,z=cu*uz+cv*ux;if(b>a){[a,b]=[b,a];[ux,uz]=[-uz,ux]}return{x,z,a,b,ux,uz,A:o.A}}
export const parea=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(s/2)};
// extrude a footprint; y0 = ground, st = facade style
export function extrude(M,p,y0,h,col,st,seed,parapet=.9,below=2){const H=Math.min(255,h*2),S=[st,seed,H];
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)continue;const n=[-(b[1]-a[1])/l,0,(b[0]-a[0])/l],cw=[3.1,2.7,1.6,4.2][st]||3,k=l<1.7?-1:Math.max(1,Math.round(l/cw)),t=h+parapet,u0=k<0?-1:0,u1=k<0?-1:k;
  M.quad([a[0],y0-below,a[1]],[b[0],y0-below,b[1]],[b[0],y0+t,b[1]],[a[0],y0+t,a[1]],n,[[u0,-below],[u1,-below],[u1,t],[u0,t]],col,S)}
 flat(M,p,y0+h,[5,seed,H])}
export function flat(M,p,y,S,col=[90,85,78]){const v=p.map(q=>new T.Vector2(q[0],q[1]));for(const[a,b,c]of T.ShapeUtils.triangulateShape(v,[]))M.tri([v[a].x,y,v[a].y],[v[b].x,y,v[b].y],[v[c].x,y,v[c].y],[0,1,0],[[0,0],[0,0],[0,0]],col,S)}
export function hip(M,o,y,col,seed,pitch=.52,over=.65){const a=o.a+over,b=o.b+over,r=b*pitch,vx=-o.uz,vz=o.ux,P=(u,v,h)=>[o.x+o.ux*u+vx*v,y+h,o.z+o.uz*u+vz*v],R=Math.max(0,a-b),S=[4,seed,0],l=Math.hypot(r,b),nh=r/l,nv=b/l,c=[P(-a,-b,0),P(a,-b,0),P(a,b,0),P(-a,b,0)],e=P(-R,0,r),f=P(R,0,r);
 M.quad(c[0],c[1],f,e,[-vx*nh,nv,-vz*nh],[[-a,0],[a,0],[R,l],[-R,l]],col,S);M.quad(c[2],c[3],e,f,[vx*nh,nv,vz*nh],[[a,0],[-a,0],[-R,l],[R,l]],col,S);
 M.tri(c[1],c[2],f,[o.ux*nh,nv,o.uz*nh],[[-b,0],[b,0],[0,l]],col,S);M.tri(c[3],c[0],e,[-o.ux*nh,nv,-o.uz*nh],[[b,0],[-b,0],[0,l]],col,S);
 const fa=[70,64,56];for(let i=0;i<4;i++){const p=c[i],q=c[(i+1)%4],d=.28,lq=Math.hypot(q[0]-p[0],q[2]-p[2]);M.quad([p[0],y-d,p[2]],[q[0],y-d,q[2]],[q[0],y+.03,q[2]],[p[0],y+.03,p[2]],[(q[2]-p[2])/-lq,0,(q[0]-p[0])/lq],[[0,0],[0,0],[0,0],[0,0]],fa,[7,seed,0])}
 M.quad(c[0],c[1],c[2],c[3],[0,-1,0],[[0,0],[0,0],[0,0],[0,0]],fa,[7,seed,0])}
export const farBlocks=[];
export async function makeBuildings(scene){
 const CH=500,ch=new Map(),fc=new Map(),get=(m,x,z)=>{const k=Math.floor(x/CH)+','+Math.floor(z/CH);let c=m.get(k);if(!c)m.set(k,c=new Mesher);return c},tanks=[],R=rng(11);
 for(const b of W.blds){if(long())await rest();const M=get(ch,b.x,b.z),seed=(b.id*37)%251;(M.mark||=[]).push([M.i.length,b.h]);let lo=1e9,av=0;for(const q of b.p){const y=height(q[0],q[1]);lo=Math.min(lo,y);av+=y/b.p.length}const y0=av,A=parea(b.p),o=obb(b.p);b.y=y0;b.o=o;if(b.own)continue;
  const w=b.st==0||b.st==3?WALL[seed%WALL.length]:OFF[seed%OFF.length],rc=ROOF[(seed*7+((b.x/260|0)*3+(b.z/260|0)*5&7))%ROOF.length],hipd=A/o.A>.6&&o.b<11&&b.h<11.5&&(b.st!=3||A<100)&&A<900;
  if(hipd){b.hip=true;extrude(M,b.p,y0,b.h,w,b.st,seed,0,y0-lo+1);hip(M,o,y0+b.h,rc,seed,.42+R()*.25)}
  else{extrude(M,b.p,y0,b.h,w,b.st,seed,b.h>5?.9:.35,y0-lo+1);
   if(b.h>9&&o.b>7){const s=.28+R()*.2,q=[[-s,-s],[s,-s],[s,s],[-s,s]].map(([u,v])=>[o.x+o.ux*u*o.a-o.uz*v*o.b,o.z+o.uz*u*o.a+o.ux*v*o.b]).reverse();if(inside(b.p,o.x,o.z)&&q.every(k=>inside(b.p,...k)))extrude(M,q,y0+b.h,3.2,w,7,seed,.1,0)}
   if(b.h>5)tanks.push([o.x+o.ux*o.a*.3,y0+b.h,o.z+o.uz*o.a*.3,1.4])}
  if(b.st==0&&A>120&&R()<.3){const s=R()<.5?-1:1,e=o.b+1.9,x=o.x+o.ux*o.a*.7-o.uz*e*s,z=o.z+o.uz*o.a*.7+o.ux*e*s;if(!W.bh.at(x,z).some(q=>inside(q.p,x,z)))tanks.push([x,height(x,z),z,5+R()*2])}}
 for(const f of W.fences){const M=get(fc,f[0],f[1]),[x0,z0,x1,z1]=f,l=Math.hypot(x1-x0,z1-z0),nx=-(z1-z0)/l,nz=(x1-x0)/l,s=((x0*7+z0*13)%251+251)%251|0,c=f.c||WALL[s%WALL.length],a=height(x0,z0),b=height(x1,z1),h=f.h||2.35,t=.12,q=(k,y,e)=>k?[x1+nx*t*e,b+y,z1+nz*t*e]:[x0+nx*t*e,a+y,z0+nz*t*e],S=[8,s,0];
  for(const e of[1,-1])M.quad(q(0,-1,e),q(1,-1,e),q(1,h,e),q(0,h,e),[nx*e,0,nz*e],[[0,-1],[l,-1],[l,h],[0,h]],c,S);M.quad(q(0,h,1),q(1,h,1),q(1,h,-1),q(0,h,-1),[0,1,0],[[0,h],[l,h],[l,h],[0,h]],c,S)}
 // tall buildings first in every block, so that a block far away can be drawn without its low houses
 for(const m of ch.values()){const a=m.mark.map(([s,h],i)=>[s,m.mark[i+1]?.[0]??m.i.length,h]),t=a.filter(q=>q[2]>=9),all=m.i.done(),ix=new Uint32Array(all.length);let at=0;for(const[s,e]of[...t,...a.filter(q=>q[2]<9)]){ix.set(all.subarray(s,e),at);at+=e-s}const n=t.reduce((u,q)=>u+q[1]-q[0],0);m.i=ix;const k=m.mesh(facade);k.geometry.computeBoundingSphere();k.tall=n;scene.add(k);farBlocks.push(k)}const fences=[];for(const m of fc.values()){const k=m.mesh(facade);k.geometry.computeBoundingSphere();scene.add(k);fences.push(k)}
 // black overhead water tanks
 const tg=new T.CylinderGeometry(.62,.66,1.25,10).translate(0,.62,0),lg=new T.BoxGeometry(1.1,1,1.1).translate(0,.5,0),o=new T.Object3D(),tm=new T.InstancedMesh(tg,new T.MeshStandardMaterial({color:0x14161a,roughness:.55}),tanks.length),lm=new T.InstancedMesh(lg,new T.MeshStandardMaterial({color:0x6d675f,roughness:.9}),tanks.length);
 tanks.forEach((t,i)=>{o.position.set(t[0],t[1],t[2]);o.scale.set(.8,t[3],.8);o.updateMatrix();lm.setMatrixAt(i,o.matrix);o.position.y+=t[3];o.scale.set(1.2,1.2,1.2);o.updateMatrix();tm.setMatrixAt(i,o.matrix)});for(const m of[tm,lm]){m.frustumCulled=false;m.castShadow=true;scene.add(m)}
 return fences}
