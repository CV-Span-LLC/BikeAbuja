// The opening ride: while the city loads, the chosen rider rides into town through the City Gate. The camera starts in the sky and
// comes down behind them. It runs in a worker (cover.js), so it stays smooth while the page builds the city. Where a browser cannot
// do that, it runs on the page. The roads, hills, buildings and trees are the real map round the gate (tools/make_opening.mjs, 120 KB).
import * as T from 'three';
import{mergeGeometries as merge}from'three/addons/utils/BufferGeometryUtils.js';
import{setBase,bytes,sheet,rng}from'./file.js';
import{loadRider}from'./rider.js';
import{loadCycle,makeCycle,CYCLES}from'./cycles.js';
import{leg,fin,mirror,armsPicture}from'./gateform.js';
import{leafTex,mk}from'./treeform.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// the low sun stands behind on the left, so the front of the gate catches it
const SUN=V(-.86,.34,-.42).normalize();
const NOISE=`float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;w*=.5;}return a;}`;
const AIR=`uniform vec3 uSun;vec3 air(vec3 d){float up=max(d.y,0.),s=max(dot(normalize(vec3(d.x,0.,d.z)+1e-4),normalize(vec3(uSun.x,0.,uSun.z))),0.),g=max(dot(d,uSun),0.);
vec3 hor=mix(vec3(.60,.50,.46),vec3(1.10,.62,.30),pow(s,3.)),mid=vec3(.36,.44,.56),top=vec3(.085,.17,.36);vec3 c=mix(hor,mid,smoothstep(0.,.20,up));c=mix(c,top,smoothstep(.12,.75,up));return c+vec3(1.,.55,.22)*(.30*pow(g,10.)+.55*pow(g,60.));}
`;
export async function start(cv,o){
 if(o.base)setBase(o.base);const mapFile=bytes('data/opening.bin');let W=o.w,H=o.h,dpr=Math.min(o.dpr||1,o.light?1:o.phone?1.35:1.6);
 const R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R.debug.checkShaderErrors=!!import.meta.env?.DEV;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.04;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
 const S=new T.Scene,cam=new T.PerspectiveCamera(40,1,.25,9000),time={value:0},sunU={value:SUN},go=new T.Object3D,rnd=rng(11);
 const fit=()=>{R.setPixelRatio(dpr);R.setSize(W,H,false)};fit();
 // haze takes its colour from the sky behind it, so far things melt into the light
 S.fog=new T.FogExp2(0xb09a88,.00115);
 const hazy=(m,f)=>{const was=m.onBeforeCompile,key=m.customProgramCacheKey;m.onBeforeCompile=(s,r)=>{was.call(m,s,r);s.uniforms.uSun=sunU;s.uniforms.uT=time;s.vertexShader='varying vec3 vWp;uniform float uT;\n'+s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWp=(modelMatrix*q).xyz;}');
   s.fragmentShader='varying vec3 vWp;uniform float uT;\n'+NOISE+AIR+s.fragmentShader.replace('#include <fog_fragment>','{vec3 d=vWp-cameraPosition;float l=length(d),high=smoothstep(4.,110.,cameraPosition.y);float k=.90*(1.-exp(-pow(l*mix(.00046,.00034,high),1.45)));d/=l;d.y=max(d.y,.015);gl_FragColor.rgb=mix(gl_FragColor.rgb,aces(air(d)),k);}').replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','').replace('#include <opaque_fragment>','#include <opaque_fragment>').replace('void main() {','vec3 aces(vec3 c){return c;}\nvoid main() {');
   s.fragmentShader=s.fragmentShader.replace(/}\s*$/,'\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}');f?.(s)};m.customProgramCacheKey=()=>'ridein'+(f||'')+key.call(m);m.fog=true;return m};
 const M=(c,p={},f)=>hazy(new T.MeshStandardMaterial({color:c,roughness:.8,...p}),f),put=(g,m,sh=true)=>{const k=new T.Mesh(g,m);k.castShadow=k.receiveShadow=sh;S.add(k);return k};
 // ---------- sky and light ----------
 const skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{uSun:sunU,uT:time},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:'varying vec3 d;uniform float uT;'+NOISE+AIR+`void main(){vec3 v=normalize(d);vec3 c=air(v);float g=max(dot(v,uSun),0.);c+=vec3(1.,.72,.42)*9.*smoothstep(.99925,.99965,g);
   if(v.y>.012){vec2 q=v.xz/(v.y+.11)*1.05+uT*.004;float n=fb(q*1.3+fb(q*2.1)*.55),k=smoothstep(.47,.80,n)*smoothstep(.012,.13,v.y);float lit=clamp((n-fb((q+uSun.xz*.16)*1.3+fb(q*2.1)*.55))*3.2+.55,0.,1.);vec3 cl=mix(vec3(.42,.38,.43),vec3(1.28,.92,.68),lit)+vec3(1.1,.5,.2)*pow(g,8.)*.6;c=mix(c,cl,k*.88);}
   gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
 const sky=new T.Mesh(new T.SphereGeometry(1,32,20),skyM);sky.frustumCulled=false;sky.renderOrder=-1;S.add(sky);
 {const e=new T.Scene,k=new T.Mesh(new T.SphereGeometry(40,32,20),skyM);const vs=skyM.vertexShader;e.add(k);const f=new T.Mesh(new T.CircleGeometry(39,32).rotateX(-Math.PI/2).translate(0,-1.6,0),new T.MeshBasicMaterial({color:0x6b5a45}));e.add(f);const P=new T.PMREMGenerator(R);S.environment=P.fromScene(e,.02,.1,100).texture;P.dispose()}
 S.environmentIntensity=.95;
 const sun=new T.DirectionalLight(0xffc489,5),ss=sun.shadow;sun.castShadow=true;ss.mapSize.setScalar(o.phone||o.light?1536:2048);ss.bias=-.0004;ss.normalBias=.03;ss.radius=2;S.add(sun,sun.target);
 // ---------- the real map, cut out by tools/make_opening.mjs. The gate stands at 0,0 ----------
 const file=await mapFile,dv=new DataView(file),hl=dv.getUint32(0,true),K=JSON.parse(new TextDecoder().decode(new Uint8Array(file,4,hl))),raw=new Int16Array(file.slice(4+hl)),D={};
 {let q=0;for(const[k,[c,n]]of Object.entries(K.col)){D[k]=[];for(let j=0;j<c;j++){const a=new Int16Array(n);let v=0;for(let i=0;i<n;i++)a[i]=v=v+raw[q++]<<16>>16;D[k].push(a)}}}
 const GX=K.gate.x,GZ=K.gate.z,GY=K.gate.y,ox=K.o[0]-GX,oz=K.o[1]-GZ,[gw,gh,gs]=K.near,gx0=K.near[3]-GX,gz0=K.near[4]-GZ,[fw,fh,fs]=K.far,fx0=K.far[3]-GX,fz0=K.far[4]-GZ,NR=D.ground[0],FR=D.hills[0];
 const cell=(A,w,h,u,v)=>{u=clamp(u,0,w-1.001);v=clamp(v,0,h-1.001);const i=u|0,j=v|0;u-=i;v-=j;const k=j*w+i,a=A[k],b=A[k+1],c=A[k+w],d=A[k+w+1];return(u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v))/50-GY};
 const inNear=(x,z)=>x>=gx0&&z>=gz0&&x<=gx0+(gw-1)*gs&&z<=gz0+(gh-1)*gs,gy=(x,z)=>inNear(x,z)?cell(NR,gw,gh,(x-gx0)/gs,(z-gz0)/gs):cell(FR,fw,fh,(x-fx0)/fs,(z-fz0)/fs);
 // the way: where the rider goes, metre by metre
 const WAY=[],[wx_,wz_,wy_]=D.way;for(let i=0;i<wx_.length;i++){const q={x:wx_[i]/16+ox,z:wz_[i]/16+oz,y:wy_[i]/50-GY,s:0};if(i)q.s=WAY[i-1].s+Math.hypot(q.x-WAY[i-1].x,q.z-WAY[i-1].z);WAY.push(q)}
 const LEN=WAY.at(-1).s,on=(s,o={})=>{s=clamp(s,0,LEN-.01);let a=0,b=WAY.length-1;while(b-a>1){const m=a+b>>1;WAY[m].s<=s?a=m:b=m}const p=WAY[a],q=WAY[b],t=(s-p.s)/((q.s-p.s)||1);o.x=lerp(p.x,q.x,t);o.z=lerp(p.z,q.z,t);o.y=lerp(p.y,q.y,t);return o},head=(s,m)=>{const a=on(s-m),b=on(s+m);return Math.atan2(b.x-a.x,b.z-a.z)};
 const near0=WAY.reduce((a,b)=>Math.hypot(b.x,b.z)<Math.hypot(a.x,a.z)?b:a).s,GOAL=near0-92,est=clamp(o.est||34,9,90),START=clamp(est*8.6,190,430);
 // where the camera is, seen from the rider: [p, metres away, side angle, height angle, metres ahead it looks at, height it looks at, lens]
 const SHOT=[[0,165,.80,.50,150,3,38],[.20,104,.62,.45,96,3,37],[.42,50,.36,.40,36,2.4,36],[.60,22,.20,.34,7,1.7,38],[.76,8.8,.42,.13,2.4,1.4,40],[.90,5.2,.22,.045,2.4,1.62,46],[1,4.3,.06,.030,3.4,1.86,50],[1.12,5.4,-.16,.07,3.2,1.6,46]];
 const shot=q=>{let i=0;while(i<SHOT.length-2&&q>SHOT[i+1][0])i++;const P=k=>SHOT[clamp(k,0,SHOT.length-1)],a=P(i),b=P(i+1),h=b[0]-a[0],u=clamp((q-a[0])/h,0,1),u2=u*u,u3=u2*u,m=(k,j)=>{const l=P(k-1),r=P(k+1);return r[0]==l[0]?0:(val(r,j)-val(l,j))/(r[0]-l[0])},val=(s,j)=>j==1?Math.log(s[1]):s[j];return a.map((_,j)=>{if(!j)return q;const y=val(a,j)*(2*u3-3*u2+1)+m(i,j)*h*(u3-2*u2+u)+val(b,j)*(3*u2-2*u3)+m(i+1,j)*h*(u3-u2);return j==1?Math.exp(y):y})};
 // no tree or lamp may stand where the camera comes down, nor between it and the rider
 const PATHC=[];for(let q=.30;q<=1.001;q+=.012){const[,d,a,u,ahead]=shot(q),c=on(GOAL-START*(1-q)),h=head(GOAL-START*(1-q)+ahead*.4,4+d*.35),B=Math.cos(a)*Math.cos(u)*d,A=Math.sin(a)*Math.cos(u)*d,ex=c.x-Math.sin(h)*B-Math.cos(h)*A,ez=c.z-Math.cos(h)*B+Math.sin(h)*A,ey=1+Math.sin(u)*d;for(const k of[0,.2,.4,.6,.8]){const y=lerp(ey,1,k);if(y<9.5)PATHC.push([lerp(ex,c.x,k),lerp(ez,c.z,k)])}}
 const inShot=(x,z,m)=>PATHC.some(q=>(q[0]-x)**2+(q[1]-z)**2<m*m);
 const wayOff=(x,z)=>{let m=1e9;for(let i=0;i<WAY.length;i+=8)m=Math.min(m,(WAY[i].x-x)**2+(WAY[i].z-z)**2);return Math.sqrt(m)};
 const mesh=(p,ix,m,extra={},cast=false)=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));for(const k in extra)g.setAttribute(k,new T.BufferAttribute(new Float32Array(extra[k][0]),extra[k][1]));g.setIndex(ix);g.computeVertexNormals();const k=put(g,m);k.castShadow=cast;return k};
 // ---------- ground ----------
 const BUMP=`{vec2 q=vWp.xz;float d=length(vWp-cameraPosition),k=1.-smoothstep(4.,26.,d);if(k>0.){float e=.012,a=vn(q*46.)+.5*vn(q*110.),bx=vn((q+vec2(e,0.))*46.)+.5*vn((q+vec2(e,0.))*110.)-a,bz=vn((q+vec2(0.,e))*46.)+.5*vn((q+vec2(0.,e))*110.)-a;normal=normalize(normal-(viewMatrix*vec4(bx,0.,bz,0.)).xyz*.42*k);}}`;
 const ground=M(0xffffff,{roughness:.95},s=>{s.vertexShader='varying vec3 vNw;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvNw=normal;');s.fragmentShader='varying vec3 vNw;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  vec2 w=vWp.xz;float px=max(fwidth(w.x),fwidth(w.y)),far=smoothstep(.02,.5,px);
  float big=fb(w*.012),mid=fb(w*.13),fine=mix(vn(w*38.)*.6+vn(w*91.)*.4,.5,far);
  vec3 grass=mix(vec3(.040,.078,.014),vec3(.105,.125,.030),big);grass*=.55+.9*mix(vn(w*vec2(15.,19.))*.55+vn(w.yx*47.)*.45,.5,far);vec3 dirt=mix(vec3(.27,.125,.060),vec3(.38,.205,.110),mid)*(.82+.36*fine);
  vec3 c=mix(grass,dirt,smoothstep(.55,.74,big*.58+mid*.48));c*=.86+.28*smoothstep(.3,.7,fb(w*.035+9.));
  // the great bare rocks: steep and high ground is stone, streaked by rain
  float st=smoothstep(.90,.72,normalize(vNw).y);float sk=fb(vec2((w.x+w.y)*.045,vWp.y*.006)),n=fb(w*.02);c=mix(c,mix(vec3(.17,.15,.135),vec3(.36,.32,.28),smoothstep(.32,.62,sk*.65+n*.35)),st);
  diffuseColor.rgb=c;`).replace('#include <normal_fragment_maps>',BUMP)});
 {const p=[],ix=[];for(let j=0;j<gh;j++)for(let i=0;i<gw;i++)p.push(gx0+i*gs,NR[j*gw+i]/50-GY,gz0+j*gs);for(let j=0;j<gh-1;j++)for(let i=0;i<gw-1;i++){const k=j*gw+i;ix.push(k,k+gw,k+1,k+1,k+gw,k+gw+1)}
  mesh(p,ix,ground);const q=[],iy=[],id=new Map,at=(i,j)=>{const k=j*fw+i;if(!id.has(k)){const x=fx0+i*fs,z=fz0+j*fs;id.set(k,q.length/3);q.push(x,FR[k]/50-GY-(inNear(x,z)?.25:0),z)}return id.get(k)},x1=gx0+(gw-1)*gs,z1=gz0+(gh-1)*gs;
  for(let j=0;j<fh-1;j++)for(let i=0;i<fw-1;i++){const x=fx0+i*fs,z=fz0+j*fs;if(x>=gx0-1&&x+fs<=x1+1&&z>=gz0-1&&z+fs<=z1+1)continue;const a=at(i,j),b=at(i+1,j),c=at(i,j+1),d=at(i+1,j+1);iy.push(a,c,b,b,c,d)}mesh(q,iy,ground).frustumCulled=false}
 // ---------- roads: tar with its lines on top of a strip with kerb and footway ----------
 const strip=(tar,k)=>M(0xffffff,{roughness:.9,defines:{STANDARD:'',TAR:tar},polygonOffset:true,polygonOffsetFactor:-k,polygonOffsetUnits:-k*6},s=>{s.vertexShader='attribute vec4 aR;attribute vec3 aC;varying vec4 vR;varying vec3 vC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=aR;vC=aC;');
  s.fragmentShader='varying vec4 vR;varying vec3 vC;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  vec2 w=vWp.xz;float px=max(fwidth(vR.x),1e-4),py=max(fwidth(vR.y),1e-4),pw=max(fwidth(w.x),fwidth(w.y)),far=smoothstep(.02,.5,pw),u=vR.x,hw=vR.z,au=abs(u),mid=fb(w*.21),fine=mix(vn(w*38.)*.6+vn(w*91.)*.4,.5,far);vec3 c;`+(tar?`
  float L=max(1.,floor(hw*2./3.4+.2)),lw=hw*2./L,q=abs(fract((u+hw)/lw)-.5)*lw,tr=exp(-pow((q-.78)/.34,2.)),ed=hw-au;
  c=vec3(.070,.067,.066)*(.80+.34*mid+.42*(fine-.5)+.16*tr);c=mix(c,c*1.35,smoothstep(.62,.70,vn(vec2(u*.35,vR.y*.05)+7.))*.5);c=mix(c,c*.6,smoothstep(.66,.70,vn(w*.33+3.))*smoothstep(.5,.6,mid)*.6);
  c=mix(c,vec3(.26,.15,.09),smoothstep(.9,0.,ed+(mid-.4)*1.2)*.5*(1.-vR.w));
  float wear=(.62+.38*smoothstep(.30,.55,fine+.35*mid)),dash=smoothstep(py*2.,-py*2.,abs(fract(vR.y/9.)-.5)*9.-1.55),mk=0.;
  #define LN(x0,h) (smoothstep(px,-px,abs(u-(x0))-h)*min(1.,h/px*1.2))
  if(vC.y>.5){for(float i=1.;i<4.;i++)if(i<L)mk=max(mk,LN(-hw+lw*i,.065)*dash);}else mk=LN(0.,.065)*(hw>5.?1.:dash);
  float yl=0.;if(vC.x>2.5){mk=max(mk,LN(hw-.45,.07)*(1.-vR.w));yl=LN(-hw+.45,.07)*(1.-vR.w);}
  if(vC.x>1.5){c=mix(c,vec3(.68,.66,.60),mk*wear*.9);c=mix(c,vC.y>.5?vec3(.70,.43,.05):vec3(.68,.66,.60),yl*wear*.9);}`:`
  // slabs, dust and earth beside the road, and a kerb painted black and white in turn
  vec2 t=abs(fract(w/.6)-.5);float jt=smoothstep(.5-.035-pw*1.6,.5-.012,max(t.x,t.y))*(1.-smoothstep(.08,.35,pw));vec3 slab=vec3(.36,.325,.285)*(.86+.28*h2(floor(w/.6)))*(.88+.24*fine)*(1.-.45*jt),dust=mix(vec3(.33,.18,.10),vec3(.42,.26,.16),mid)*(.84+.3*fine);
  float big=vC.x>2.5?1.:0.;c=mix(dust,slab,big*smoothstep(.62,.44,mid+.10*fine));float g=smoothstep(.45,.72,fb(w*.4+4.)+smoothstep(hw+1.6,hw+2.8,au)*.35);c=mix(c,vec3(.065,.092,.022)*(.6+.8*fine),g*.8);
  float kb=smoothstep(px,-px,au-hw-.30)*step(1.5,vC.x)*(1.-vR.w);vec3 kc=mix(vec3(.04),vec3(.66,.64,.59),mix(step(.5,fract(vR.y*.5)),.5,smoothstep(.2,.8,py)));c=mix(c,kc*(.75+.4*mid),kb);`)+`
  diffuseColor.rgb=c;`).replace('#include <normal_fragment_maps>',BUMP)});
 const slabM=M(0x8f8a80,{roughness:.92,side:T.DoubleSide},s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','{float a=(vWp.x+vWp.z)*.35;diffuseColor.rgb*=.62+.55*fb(vec2(a*1.6,vWp.y*.45));diffuseColor.rgb*=1.-.35*smoothstep(.45,.75,vn(vec2(a*5.,vWp.y*.25)));}')});
 {const A=[{p:[],r:[],c:[],i:[]},{p:[],r:[],c:[],i:[]}],W3={p:[],i:[]},pil=[],[rx_,rz_,ro_,rs_,rm_]=D.points;let at=0;
  const quad=(a,b,c,d)=>{const k=W3.p.length/3;W3.p.push(...a,...b,...c,...d);W3.i.push(k,k+1,k+2,k,k+2,k+3)};
  for(let R0=0;R0<D.roads[0].length;R0++){const n=D.roads[0][R0],cl=D.roads[1][R0],w=D.roads[2][R0]/10,fl=D.roads[3][R0],one=fl&1,hw=w/2,P=[];
   for(let i=0;i<n;i++){const k=at+i;P.push({x:rx_[k]/8+ox,z:rz_[k]/8+oz,o:ro_[k]/100,s:rs_[k]/4,m:rm_[k]})}at+=n;
   const Q=[];for(let i=0;i<n;i++){const a=P[i],b=P[i+1];if(!b){Q.push(a);break}const l=Math.hypot(b.x-a.x,b.z-a.z),m=Math.max(1,Math.ceil(l/10));for(let q=0;q<m;q++){const t=q/m;Q.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),o:lerp(a.o,b.o,t),s:a.s+l*t,m:q?a.m&~8:a.m})}}
   Q.forEach((p,i)=>{const a=Q[Math.max(0,i-1)],b=Q[Math.min(Q.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;p.rx=-(b.z-a.z)/l;p.rz=(b.x-a.x)/l;p.k=1;if(i&&i<Q.length-1){const ux=p.x-a.x,uz=p.z-a.z,ul=Math.hypot(ux,uz)||1;p.k=1/Math.max(.6,Math.abs((ux*-p.rz*-1+uz*-p.rx)/ul))}p.y=gy(p.x,p.z)});
   const rib=(B,ww,lift)=>{const b0=B.p.length/3,vert=(p,ex,ez,u,o)=>{const x=p.x+ex,z=p.z+ez;B.p.push(x,lerp(gy(x,z),p.y,clamp(p.o/.5,0,1))+p.o+lift,z);B.r.push(u,p.s,hw,o);B.c.push(cl,one?1:0,0)};
     for(const p of Q){for(const s of[-1,1]){const e=ww>hw&&p.o>.3?hw+.25:ww;vert(p,p.rx*e*s*p.k,p.rz*e*s*p.k,e*s,p.m&(s<0?1:2)?1:0)}}for(let i=0;i<Q.length-1;i++){const a=b0+i*2;B.i.push(a,a+1,a+2,a+2,a+1,a+3)}
     if(ww==hw)for(const e of[0,Q.length-1]){const p=Q[e];if(p.o>.3)continue;const c=B.p.length/3;vert(p,0,0,hw*.6,1);for(let i=0;i<=8;i++){const t=i/8*6.2832;vert(p,Math.cos(t)*hw,Math.sin(t)*hw,hw*.6,1)}for(let i=1;i<=8;i++)B.i.push(c,c+i+1,c+i)}};
   if(!(fl&2))rib(A[0],hw+(cl>=3?2.7:cl==2?1.9:.7),.05);rib(A[1],hw,.11+cl*.012);
   for(let i=0;i<Q.length-1;i++){const a=Q[i],b=Q[i+1];if(a.o<.45&&b.o<.45)continue;const br=a.m&4,ww=hw+.3,ya=a.y+a.o,yb=b.y+b.o;
    for(const s of[-1,1]){const E=(p,q)=>[p.x+p.rx*q*s*p.k,p.z+p.rz*q*s*p.k],[ax,az]=E(a,ww),[bx,bz]=E(b,ww),[cx,cz]=E(a,ww-.3),[dx,dz]=E(b,ww-.3),open=(a.m|b.m)&(s<0?1:2),h=open?.1:Math.min(a.o,b.o)<.45?.35:.95,la=br?ya-1.25:Math.min(a.y,gy(ax,az))-.8,lb=br?yb-1.25:Math.min(b.y,gy(bx,bz))-.8;
     quad([ax,la,az],[bx,lb,bz],[bx,yb+h,bz],[ax,ya+h,az]);if(h>.3){quad([ax,ya+h,az],[bx,yb+h,bz],[dx,yb+h,dz],[cx,ya+h,cz]);quad([cx,ya,cz],[dx,yb,dz],[dx,yb+h,dz],[cx,ya+h,cz])}}
    if(br)quad([a.x-a.rx*ww,ya-1.25,a.z-a.rz*ww],[a.x+a.rx*ww,ya-1.25,a.z+a.rz*ww],[b.x+b.rx*ww,yb-1.25,b.z+b.rz*ww],[b.x-b.rx*ww,yb-1.25,b.z-b.rz*ww]);
    if(a.m&8)pil.push([a.x,a.y-1,a.z,Math.atan2(a.rx,a.rz),1.3,a.o-.2,Math.min(hw*.9,4)])}}
  A.forEach((B,i)=>{const k=mesh(B.p,B.i,strip(i,i*2+1),{aR:[B.r,4],aC:[B.c,3]});k.renderOrder=i+1;k.frustumCulled=false});
  {const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(W3.p,3));g.setIndex(W3.i);g.computeVertexNormals();const k=put(g,slabM);k.frustumCulled=false}
  var pillars=pil}
 // ---------- many of one thing, in squares so that what is out of sight costs nothing ----------
 const many=(g,m,list,cast=true,size=420)=>{const C=new Map,c=new T.Color;for(const q of list){const k=Math.floor(q[0]/size)+','+Math.floor(q[2]/size);C.has(k)?C.get(k).push(q):C.set(k,[q])}
  for(const l of C.values()){const k=new T.InstancedMesh(g,m,l.length);l.forEach(([x,y,z,a=0,s=1,sy=s,sz=s,col],i)=>{go.position.set(x,y,z);go.rotation.set(0,a,0);go.scale.set(s,sy,sz);go.updateMatrix();k.setMatrixAt(i,go.matrix);if(col)k.setColorAt(i,c.setRGB(...col))});k.castShadow=cast;k.receiveShadow=true;k.computeBoundingSphere();S.add(k)}};
 const cube=new T.BoxGeometry(1,1,1).translate(0,.5,0),small=o.light||o.phone;many(cube,slabM,pillars);
 // ---------- trees where the map has them ----------
 {const tex=leafTex(),m=M(0xffffff,{map:tex,vertexColors:true,alphaTest:.42,side:T.DoubleSide,roughness:.8},s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat sw=sin(uT*1.3+position.y*.5+instanceMatrix[3].z*.3)+.5*sin(uT*3.1+position.x*2.+instanceMatrix[3].x);transformed.xz+=sw*.018*max(0.,position.y-1.);');
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(abs(vMapUv.x-.25)+abs(vMapUv.y-.5)<.002){float e=vWp.y*5.5+.4*vn(vWp.xz*9.),n=vn(vec2((vWp.x+vWp.z)*16.,vWp.y*3.));diffuseColor.rgb*=(.55+.55*n)*(.72+.42*smoothstep(.0,.5,fract(e)));}').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\n{float k=pow(max(dot(-normalize(vViewPosition),directionalLights[0].direction),0.),3.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.5,1.25,.5)*k*1.1;}\n#endif')});
  const full=mk(small?0:1,1),plain=small?full:mk(0,2),near=[[],[],[],[]],far=[[],[],[],[]],[tx_,tz_,tk_,ts_]=D.trees;
  for(let i=0;i<tx_.length;i++){const x=tx_[i]/8+ox,z=tz_[i]/8+oz,d=wayOff(x,z);if(inShot(x,z,tk_[i]==3?2.4:4.6)||d<2.2)continue;if(o.light&&d>160&&i%2)continue;const v=.8+rnd()*.5,s=ts_[i]/100;(d<(small?1:60)?near:far)[tk_[i]].push([x,gy(x,z)-.05,z,rnd()*6.3,s,s*(.92+rnd()*.2),s,[v,v,v]])}
  for(let k=0;k<4;k++){if(near[k].length)many(full[k],m,near[k],true,260);if(far[k].length)many(plain[k],m,far[k],!small)}}
 // ---------- street lamps ----------
 {const g=merge([new T.CylinderGeometry(.06,.11,9,8).translate(0,4.5,0),new T.CylinderGeometry(.035,.045,2.2,6).rotateX(Math.PI/2-.12).translate(0,9.08,1.05),new T.BoxGeometry(.26,.1,.72).translate(0,9.22,2.2)].map(q=>q.toNonIndexed())),[a,b,c,d]=D.lamps,l=[];for(let i=0;i<a.length;i++)if(!inShot(a[i]/8+ox,b[i]/8+oz,1.3))l.push([a[i]/8+ox,d[i]/50-GY,b[i]/8+oz,c[i]/5000]);many(g,M(0x8d9496,{roughness:.45,metalness:.6}),l)}
 // ---------- the gate ----------
 const G=new T.Group;S.add(G);G.rotation.y=K.gate.a;const add=(g,m,x=0,y=0,z=0,r=0)=>{const k=new T.Mesh(g,m);k.position.set(x,y,z);k.rotation.y=r;k.castShadow=k.receiveShadow=true;G.add(k);return k};
 const white=M(0xefece4,{roughness:.6},s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','{float h=vWp.y;diffuseColor.rgb*=.90+.14*fb(vec2(vWp.x+vWp.z,h*.25)*.55);diffuseColor.rgb*=mix(.80,1.,smoothstep(0.,1.3,h+.5*vn(vWp.xz*3.)));float j=abs(fract(h/3.1)-.5)*3.1;diffuseColor.rgb*=1.-.10*smoothstep(.03+fwidth(h),.0,abs(j-1.55));}')});
 add(leg(),white);add(mirror(leg()),white);add(new T.BoxGeometry(13.2,3.1,1.7),white,0,12.75);add(new T.BoxGeometry(13.24,.1,1.74),M(0xc9c6bb),0,11.35);for(const s of[1,-1])for(const e of[1,-1])add(fin(e),white,s*7.75);
 {const steel=M(0x9da3a5,{metalness:.7,roughness:.4});for(const s of[1,-1])for(const[p,q]of[[23.3,20.6],[15.6,18.7]]){const A=V(s*6.55,p,0),B=V(s*1.12,q,0),d=B.clone().sub(A),k=new T.Mesh(new T.CylinderGeometry(.045,.045,d.length(),6),steel);k.position.copy(A).add(B).multiplyScalar(.5);k.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());k.castShadow=true;G.add(k)}}
 const tx=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t},fc=sheet(96,48),fx=fc.getContext('2d');fx.fillStyle='#f4f4ee';fx.fillRect(0,0,96,48);fx.fillStyle='#0a7a3c';fx.fillRect(0,0,32,48);fx.fillRect(64,0,32,48);const ft=tx(fc);
 const cloth=k=>M(0xffffff,{map:ft,side:T.DoubleSide,roughness:.85},s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+k);s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.55,.42,.28);')});
 add(new T.PlaneGeometry(2.3,2.2,16,8),cloth('transformed.z+=sin(position.x*2.6+uT*2.2)*.14*(1.-pow(abs(position.x)/1.15,4.));'),0,19.65);
 {const am=M(0xffffff,{map:tx(armsPicture()),alphaTest:.5,roughness:.5});for(const s of[1,-1])add(new T.PlaneGeometry(2.9,2.9),am,0,12.78,s*.93,s>0?0:Math.PI)}
 // the plaza of stone, the way up to it, the fountain and the flags behind
 {const pave=M(0xffffff,{roughness:.88,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8},s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec2 w=vWp.xz;float px=max(fwidth(w.x),fwidth(w.y));vec2 g2=abs(fract(w/1.2)-.5);float j2=smoothstep(.5-.02-px,.5-.006,max(g2.x,g2.y))*(1.-smoothstep(.1,.6,px)),r=length(w);diffuseColor.rgb=mix(vec3(.45,.41,.35),vec3(.30,.24,.20),step(29.,r)*step(r,31.))*(.85+.26*h2(floor(w/1.2)))*(.9+.2*vn(w*20.))*(1.-.4*j2);`)});
  add(new T.CylinderGeometry(33,33.6,1,72),pave,0,-.42,6);const s=Math.sin(K.gate.a),c=Math.cos(K.gate.a),p=[],ix=[],m=K.path-36;for(let j=0;j<=m;j++)for(let i=0;i<=6;i++){const u=-5.5+i*11/6,v=36+j,x=u*c+v*s,z=-u*s+v*c;p.push(x,gy(x,z)+.07,z);if(i<6&&j<m){const k=j*7+i;ix.push(k,k+7,k+1,k+1,k+7,k+8)}}mesh(p,ix,pave).renderOrder=1;
  const stone=M(0xdedad0,{roughness:.5});add(new T.TorusGeometry(9.4,.34,10,72).rotateX(Math.PI/2),stone,0,.3,17);add(new T.CylinderGeometry(9.4,9.4,.24,64),M(0x2f6a75,{roughness:.12,metalness:.15}),0,.2,17);
  const J=[[0,0,8.2]];for(let i=0;i<12;i++){const t=i/12*6.283;J.push([Math.cos(t)*3.4,Math.sin(t)*3.4,i&1?4.2:5.4])}for(let i=0;i<24;i++){const t=i/24*6.283;J.push([Math.cos(t)*7.2,Math.sin(t)*7.2,i%3?2.2:3.2])}
  const ps=[],q=[],N=small?90:180;J.forEach(([u,v,h],j)=>{for(let i=0;i<N;i++){ps.push(u,.4,v);q.push(i/N+rnd()*.01,h,j,rnd())}});const pg=new T.BufferGeometry;pg.setAttribute('position',new T.Float32BufferAttribute(ps,3));pg.setAttribute('q',new T.Float32BufferAttribute(q,4));
  const jets=new T.Points(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:time,px:{value:900}},vertexShader:`attribute vec4 q;uniform float t,px;varying float c;void main(){float beat=.72+.28*sin(t*.55+q.z*.52)*sin(t*.31+1.3),h=q.y*beat,T1=2.*sqrt(2.*h/9.8),k=fract(q.x+t/T1),s=k*T1;vec3 p=position;p.y+=sqrt(19.6*h)*s-4.9*s*s;float a=q.w*6.283,r=(.03+.05*fract(q.w*7.))*s*sqrt(h)*.55;p.x+=cos(a)*r;p.z+=sin(a)*r;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float sz=(.055+.10*k)*px*projectionMatrix[1][1]*.5/-m.z;gl_PointSize=clamp(sz,1.6,22.);c=.55*(1.-.45*k)*clamp(sz,.25,1.);}`,fragmentShader:'varying float c;void main(){float a=smoothstep(.5,.1,length((gl_PointCoord-.5)*vec2(1.6,1.)));if(a*c<.02)discard;gl_FragColor=vec4(1.,.97,.90,a*c);\n#include <colorspace_fragment>\n}'}));jets.position.set(0,0,17);jets.frustumCulled=false;jets.renderOrder=9;jets.onBeforeRender=()=>{jets.material.uniforms.px.value=H*dpr};G.add(jets);
  const pi=new T.InstancedMesh(new T.CylinderGeometry(.04,.065,8,7).translate(0,4,0),M(0xe9ebea,{roughness:.4}),K.poles.length),fi=new T.InstancedMesh(new T.PlaneGeometry(1.35,.8,8,3).translate(.70,7.5,0),cloth('float ph=float(gl_InstanceID)*.9;transformed.z+=sin(position.x*5.-uT*5.+ph)*.10*position.x;transformed.y-=position.x*.10;'),K.poles.length);K.poles.forEach(([u,h,v],i)=>{go.scale.setScalar(1);go.position.set(u,h,v);go.rotation.set(0,0,0);go.updateMatrix();pi.setMatrixAt(i,go.matrix);go.rotation.y=-K.gate.a+.5;go.updateMatrix();fi.setMatrixAt(i,go.matrix)});for(const k of[pi,fi]){k.castShadow=true;k.computeBoundingSphere();G.add(k)}}
 // ---------- buildings from the map ----------
 const front=M(0xffffff,{roughness:.8},s=>{s.vertexShader='varying vec3 vL,vN0,vSz;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*vSz;vN0=normal;');
  s.fragmentShader='varying vec3 vL,vN0,vSz;float gls=0.;\n'+s.fragmentShader.replace('#include <map_fragment>',`{float u=abs(vN0.x)>.5?vL.z:vL.x,y=vL.y,id=floor(vSz.x*7.+vSz.z*13.);vec2 q=vec2(u/3.1,y/3.4),f=fract(q),px2=fwidth(q);float far=smoothstep(.25,1.1,max(px2.x,px2.y)),kind=fract(id*.37);
   if(abs(vN0.y)<.5&&y<vSz.y-1.1){vec2 a=kind>.62?vec2(.04,.20):vec2(.19,.27);float wn=smoothstep(a.x-px2.x,a.x+px2.x,f.x)*smoothstep(1.-a.x+px2.x,1.-a.x-px2.x,f.x)*smoothstep(a.y-px2.y,a.y+px2.y,f.y)*smoothstep(.86+px2.y,.86-px2.y,f.y);wn=mix(wn,.42,far);if(y<3.6)wn*=.8;
    float r=h2(floor(q)+id);vec3 gl=mix(vec3(.030,.040,.050),vec3(.10,.085,.065),r*r);diffuseColor.rgb=mix(diffuseColor.rgb,gl,wn);gls=wn;float pier=kind<.30?smoothstep(.10+px2.x,.10-px2.x,min(f.x,1.-f.x)):0.;diffuseColor.rgb*=1.+.22*pier*(1.-far);diffuseColor.rgb*=1.-.30*smoothstep(.10,.0,f.y)*(1.-far);diffuseColor.rgb*=1.+.25*(1.-far)*smoothstep(.055,.03,abs(f.y-a.y+.03))*step(a.x,f.x)*step(f.x,1.-a.x);if(y<3.4){float sh=step(.05,fract(u/6.2))*step(.35,y)*step(y,2.7);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.05,.055,.06),vec3(.30,.20,.10),step(.72,h2(vec2(floor(u/6.2),id)))),sh*(1.-far));vec3 sg=.5+.5*cos(6.283*(h2(vec2(floor(u/6.2),id+3.))+vec3(0.,.33,.67)));diffuseColor.rgb=mix(diffuseColor.rgb,sg*sg*.5,step(2.75,y)*step(.05,fract(u/6.2))*(1.-far)*.85);gls*=.5;}}
   else diffuseColor.rgb*=.86;diffuseColor.rgb*=.82+.26*fb(vec2(u,y)*.18+id)*smoothstep(-2.,9.,y)+.10;}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.86,.16,gls);').replace('#include <metalnessmap_fragment>','float metalnessFactor=gls*.35;')});
 const PAL=[[.62,.56,.46],[.70,.66,.58],[.60,.50,.38],[.66,.52,.38],[.56,.57,.54],[.74,.70,.62],[.62,.42,.30],[.66,.68,.66]],ROOF=[[.20,.07,.04],[.13,.075,.05],[.07,.10,.075],[.16,.17,.18],[.26,.11,.06]];
 {const[a,b,c,d,e,f,g]=D.houses,B=[],H1=[];for(let i=0;i<a.length;i++){const x=a[i]/8+ox,z=b[i]/8+oz,w=c[i]/8,dd=d[i]/8,r=e[i]/5000,h=f[i]/50,y=g[i]/50-GY;B.push([x,y-1,z,r,w,h+1,dd,PAL[rnd()*PAL.length|0]]);if(h<10&&Math.min(w,dd)<26)H1.push([x,y+h,z,r,w+1.2,Math.min(w,dd)*.26,dd+1.2,ROOF[rnd()*ROOF.length|0]])}
  many(cube,front,B,true,900);const hip=new T.CylinderGeometry(.18,.7072,1,4,1).rotateY(Math.PI/4).translate(0,.5,0).toNonIndexed();hip.computeVertexNormals();many(hip,M(0xffffff,{roughness:.7}),H1,true,900)}
 // ---------- landmarks ----------
 {const cream=M(0xd9d3c4),wh=M(0xe9e4d8,{side:T.DoubleSide}),roof=M(0x9aa3a8,{roughness:.45,metalness:.3,side:T.DoubleSide}),seat=M(0x3f6b52,{side:T.DoubleSide}),gold=M(0xd9a23a,{roughness:.28,metalness:.85}),grp=q=>{const g=new T.Group;g.position.set(q.x-GX,q.y-GY,q.z-GZ);g.rotation.y=q.r;S.add(g);return(b,m,x=0,y=0,z=0)=>{const k=new T.Mesh(b,m);k.position.set(x,y,z);k.castShadow=k.receiveShadow=true;g.add(k);return k}};
  const Q=K.stadium,st=grp(Q);st(new T.LatheGeometry([[.56,1],[.60,3],[.78,13],[.79,16],[.97,31],[1,31],[1,27],[.93,0]].map(p=>new T.Vector2(...p)),72).scale(Q.a,1,Q.b),seat);st(new T.CylinderGeometry(1.006,.94,29,72,1,true).translate(0,14.5,0).scale(Q.a,1,Q.b),wh);st(new T.RingGeometry(.60,1.05,72,1).rotateX(-Math.PI/2).scale(Q.a,1,Q.b),roof,0,40);st(new T.CylinderGeometry(1.05,1.05,1.2,72,1,true).scale(Q.a,1,Q.b),wh,0,39.6);
  const s=[];for(let i=0;i<60;i++){const t=i/60*6.2832,x=Math.cos(t)*Q.a,z=Math.sin(t)*Q.b,c=Math.cos(Q.r),n=Math.sin(Q.r);s.push([Q.x-GX+x*c+z*n,Q.y-GY,Q.z-GZ-x*n+z*c,-t+Math.PI/2+Q.r,1.4,i&1?39.6:33,5])}many(cube,cream,s);
  const v=K.mark['Abuja Velodrome'],ve=grp(v);ve(new T.CylinderGeometry(1,.94,13,56).translate(0,6.5,0).scale(v.a,1,v.b),wh);ve(new T.SphereGeometry(1.05,48,12,0,6.2832,0,Math.PI/2).scale(v.a,9,v.b),roof,0,13);
  const t=K.mark['Millennium Tower'],mt=grp({...t,r:0});mt(new T.CylinderGeometry(6,6.6,150,24).translate(0,75,0),cream);for(let i=0;i<3;i++){const a=i*2.094;mt(new T.TubeGeometry(new T.CatmullRomCurve3([[17,0],[11,30],[8.2,70],[8,120],[9,146]].map(([r,y])=>V(Math.cos(a)*r,y,Math.sin(a)*r))),24,2.4,8),wh)}mt(new T.CylinderGeometry(19,8,9,40),wh,0,108);mt(new T.CylinderGeometry(12,19,4,40),wh,0,119);mt(new T.CylinderGeometry(.6,3,22,12),cream,0,161);
  const q=K.mark['Abuja National Mosque'],mo=grp(q);mo(new T.BoxGeometry(80,22,80),wh,0,11);mo(new T.CylinderGeometry(24,25,10,40),wh,0,27);mo(new T.SphereGeometry(25,40,24,0,6.2832,0,1.72),gold,0,36);for(const a of[1,-1])for(const b of[1,-1]){mo(new T.CylinderGeometry(2.4,3.4,92,16),wh,a*48,46,b*48);mo(new T.ConeGeometry(3,13,16),gold,a*48,98,b*48)}}
 // ---------- thin cloud the camera comes down through ----------
 const clouds=[];{const c=sheet(256,256),g=c.getContext('2d'),r=rng(5);for(let i=0;i<70;i++){const a=r()*6.28,d=Math.sqrt(r())*74,x=128+Math.cos(a)*d*1.15,y=134+Math.sin(a)*d*.62,q=18+r()*34,k=g.createRadialGradient(x,y,0,x,y,q);k.addColorStop(0,'rgba(255,255,255,.17)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,256,256)}const t=new T.CanvasTexture(c);for(let i=0;i<9;i++){const k=new T.Sprite(new T.SpriteMaterial({map:t,color:new T.Color(1.15,.93,.80),transparent:true,depthWrite:false,fog:false,opacity:0,rotation:r()*6}));k.userData={x:(r()-.5)*150,y:-16-r()*46,z:26+r()*90,s:46+r()*60,o:.16+r()*.16};k.scale.set(k.userData.s*1.5,k.userData.s,1);S.add(k);clouds.push(k)}}
 // ---------- bike and rider ----------
 const me=new T.Group;S.add(me);let bike=null,man=null,want=o.who,shown=null,cad=0,ready=false;const men={};
 async function wear(who){want=who;const mk=await loadRider(who);if(want!=who)return;const m=men[who]||(men[who]=mk(false));m.mat.fog=true;if(!m.warm){m.warm=1;S.add(m.mesh);m.mesh.visible=false;await R.compileAsync(m.mesh,cam,S).catch(()=>{});S.remove(m.mesh);m.mesh.visible=true;if(want!=who)return}if(man)me.remove(man.mesh);man=m;me.add(m.mesh);shown=who;still&&draw(0)}
 (async()=>{const t=CYCLES[o.bike]?o.bike:'electric';await Promise.all([loadCycle(t),wear(o.who)]);bike=makeCycle(t);if(o.paint)bike.setColor(o.paint);bike.groups.stand.visible=false;await R.compileAsync(bike.root,cam,S).catch(()=>{});me.add(bike.root);ready=true;still&&draw(0);o.tell?.({ready:1})})().catch(e=>console.warn('opening ride',e.message));
 // ---------- the film ----------
 // `p` runs from 0 (in the sky) to 1 (under the gate) in step with the loading; after that the ride simply goes on
 let p=0,f=0,sA=o.calm?GOAL-40:GOAL-START,v=8,past=0,t=0,still=!!o.calm,hd=null,yaw=0,dark=1,ask=0,face=0;const pos={x:0,y:0,z:0},ahd={x:0,y:0,z:0};
 const aim=V(),eye=V(),UP=V(0,1,0);
 const wrap=a=>{while(a>Math.PI)a-=6.28318;while(a<-Math.PI)a+=6.28318;return a};
 function draw(dt){t+=dt;time.value=t;if(ask)v=Math.min(v,6);
  if(!o.hold&&live){const k=clamp(1+2.2*(f-p),.30,2.4);if(ready||t>9)p=Math.min(p+dt/est*k,f>=1?9:1);v=p<1?clamp((GOAL-sA)/Math.max(.6,(1-p)*est/k),4.2,13):lerp(v,7.2,1-Math.exp(-dt));sA+=v*dt;if(p>=1)past=Math.min(1,past+dt/9);
   // at the end of the way the picture dims and the ride begins again
   if(sA>LEN-70){dark=Math.max(0,dark-dt/1.2);if(!dark){sA=GOAL-60;past=0;hd=null}}else dark=Math.min(1,dark+dt/1.2)}
  R.toneMappingExposure=1.04*dark;on(sA,pos);
  const h0=head(sA,3),h1=head(sA+5,3),bend=wrap(h1-h0)/5,slope=(on(sA+1.5).y-on(sA-1.5).y)/3,x=pos.x,z=pos.z,y=pos.y,q=o.calm?.84:p+smooth(0,1,past)*.12,S0=shot(q);face=clamp(face+(ask?dt:-dt)/3.2,0,1);
  // while the player chooses, the camera swings round to the rider's face
  if(face>0){const k=smooth(0,1,face),to=[0,4.1,-2.62,.05,0,1.12,38];S0.forEach((v,i)=>{if(i)S0[i]=lerp(v,to[i],k)})}const[,d,side,up,ahead,hy,lens]=S0;
  // which way the camera takes to be ahead: the road's own direction, a longer stretch of it from high up
  const want=head(sA+ahead*.4,4+d*.35);hd=hd===null?want:hd+wrap(want-hd)*(1-Math.exp(-dt*1.6));const FX=Math.sin(hd),FZ=Math.cos(hd);// right of that is (-FZ, FX)
  if(bike&&man){const push=clamp((v-4)/9,.25,.8);cad+=v*dt/(bike.D.R*2.35);bike.roll(v*dt,cad);bike.steer(clamp(bend*1.1,-.3,.3)+Math.sin(t*1.7)*.014+Math.sin(cad)*.010);const sw=Math.sin(t*.31)*.12;me.position.set(x-FZ*sw,y,z+FX*sw);me.rotation.set(-Math.atan(slope),h0+Math.cos(t*.31)*.012,-clamp(bend*v*v/9.8*.8,-.3,.3)+Math.sin(cad)*.016*push,'YXZ');me.updateMatrixWorld(true);man.pose(bike,{cad,push,look:Math.sin(t*.23)*.12+face*.22})}
  me.visible=!!(bike&&man);
  const sway=o.calm?0:smooth(30,4,d),wx=(Math.sin(t*1.13)+.6*Math.sin(t*2.31+1))*.013*sway,wy=(Math.sin(t*1.37+2)+.5*Math.sin(t*2.9))*.011*sway;
  const tall=H>W*1.02,D=d*(tall?1.12:1),B=Math.cos(side)*Math.cos(up)*D,A=Math.sin(side)*Math.cos(up)*D+wx;eye.set(x-FX*B-FZ*A,y+1.05+Math.sin(up)*D+wy,z-FZ*B+FX*A);eye.y=Math.max(eye.y,gy(eye.x,eye.z)+.62,y+.62);
  aim.set(x+FX*ahead,lerp(y,on(sA+Math.min(ahead,24)).y,.6)+hy,z+FZ*ahead);
  // near the gate the camera turns a little towards it
  {const gd=Math.hypot(x,z),a0=Math.atan2(aim.x-eye.x,aim.z-eye.z),g=wrap(Math.atan2(-eye.x,-eye.z)-a0),k=smooth(330,150,gd)*smooth(1.7,.9,Math.abs(g))*smooth(120,30,d)*(1-face),to=clamp(g,-1,1)*(tall?.20:.17)*k;yaw=lerp(yaw,to,dt>.04?.2:1-Math.exp(-dt*1.4));const l=Math.hypot(aim.x-eye.x,aim.z-eye.z);aim.x=eye.x+Math.sin(a0+yaw)*l;aim.z=eye.z+Math.cos(a0+yaw)*l}
  // until the city is on the graphics chip the camera looks at the sky, then it tilts down
  if(!live)tilt=1;else tilt=Math.max(0,tilt-dt/2.2);if(tilt>0&&!o.hold&&!o.calm){const l=Math.hypot(aim.x-eye.x,aim.z-eye.z);aim.y=lerp(aim.y,eye.y+l*.42,smooth(0,1,tilt))}
  cam.position.copy(eye);cam.up.copy(UP);cam.lookAt(aim);cam.fov=tall?lens*1.22:lens;cam.aspect=W/H;
  // the words sit low on the left (or along the foot of a phone), so the rider is framed beside or above them
  const ox=tall?0:-W*(W/H>1.2?.185:.12)*lerp(.45,1,smooth(.05,.5,q)),oy=tall?H*.165:H*(H<520?.02:.035);cam.setViewOffset(W,H,ox,oy,W,H);cam.updateProjectionMatrix();
  const r=clamp(d*.95,small?26:46,190),m=d>40?Math.min(r*.55,ahead):r*.8;Object.assign(ss.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:900});ss.camera.updateProjectionMatrix();ss.normalBias=.012+r*.0011;const tex=2*r/ss.mapSize.x;sun.target.position.set(Math.round((x+FX*m)/tex)*tex,Math.round(y),Math.round((z+FZ*m)/tex)*tex);sun.position.copy(sun.target.position).addScaledVector(SUN,420);sun.target.updateMatrixWorld();
  sky.position.copy(cam.position);const cf=1-smooth(.02,.36,q);for(const k of clouds){const u=k.userData;k.visible=cf>.01;if(!k.visible)continue;k.position.copy(CLOUD0);k.position.x+=u.x+t*1.1;k.position.y+=u.y;k.position.z+=u.z-60;const near=smooth(6,34,k.position.distanceTo(cam.position));k.material.opacity=u.o*.8*cf*near}
  R.render(S,cam)}
 const CLOUD0=V();{const[,d,a,u]=shot(0),q=on(sA),h=head(sA+20,60),B=Math.cos(a)*Math.cos(u)*d*.85,A=Math.sin(a)*Math.cos(u)*d*.85;CLOUD0.set(q.x-Math.sin(h)*B-Math.cos(h)*A,q.y+Math.sin(u)*d,q.z-Math.cos(h)*B+Math.sin(h)*A)}
 // everything but the sky waits until its programs are ready, so there is a picture from the first moment
 let live=false,tilt=1;const world=S.children.filter(k=>k!==sky&&!k.isLight&&k!==sun.target&&k!==me&&!clouds.includes(k));for(const k of world)k.visible=false;const show=()=>{for(const k of world)k.visible=true;live=true;o.tell?.({live:1});still&&draw(0)};
 Promise.race([R.compileAsync(S,cam),new Promise(r=>setTimeout(r,12000))]).then(show,show);
 let stop=false,half=false,odd=false,last=0,slow=0,n=0;const next=typeof requestAnimationFrame=='function'?requestAnimationFrame.bind(globalThis):c=>setTimeout(()=>c(performance.now()),16);
 const loop=now=>{if(stop)return;if(half&&(odd=!odd)){next(loop);return}const dt=last?Math.min(.12,(now-last)/1000):0;last=now;draw(dt);if(++n==2)o.tell?.({drawn:1});
  // a slow graphics chip gets a softer picture before it gets a jerky one
  if(n>20&&dt>.03&&dt<.1){if(++slow>24&&dpr>.7){dpr=Math.max(.7,dpr*.82);fit();slow=0}else if(slow>40)half=true}else slow=Math.max(0,slow-.5);next(loop)};
 if(still){draw(0);o.tell?.({drawn:1})}else if(!o.lab)next(loop);
 return{msg(m){if(m.f!==undefined)f=m.f;if(m.who&&m.who!=want)wear(m.who).catch(()=>{});if(m.w){W=m.w;H=m.h;fit();still&&draw(0)}if(m.ask!==undefined){ask=m.ask;/* both riders are fetched now, so a press changes them at once */for(const w of['girl','boy'])loadRider(w).catch(()=>{});if(still){face=ask;draw(0)}}if(m.stop){stop=true;R.dispose();R.forceContextLoss?.()}},
  // for tests: show the film at one moment
  at(q,opt={}){o.hold=true;ask=face=opt.face||0;p=Math.min(q,1);past=q>1?1:0;sA=opt.z!==undefined?near0+opt.z:lerp(GOAL-START,GOAL,Math.min(1,q))+(q>1?(q-1)*200:0);hd=null;yaw=0;if(opt.w){W=opt.w;H=opt.h;fit()}for(let i=0;i<8;i++)draw(.05);const r=R.info.render;return{ready,shown,s:sA-near0,len:LEN-near0,calls:r.calls,tri:r.triangles}}}}
// in a worker the page speaks to us by message
if(typeof document=='undefined'){let film=null,wait=[];self.onmessage=async e=>{const m=e.data;if(m.canvas){try{film=await start(m.canvas,{...m,tell:q=>postMessage(q)});for(const q of wait)film.msg(q)}catch(err){postMessage({failed:String(err?.message||err)})}}else film?film.msg(m):wait.push(m)}}
