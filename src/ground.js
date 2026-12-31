import{long,rest as breathe}from'./rest.js';
import{List,index}from'./list.js';
import{LIGHT}from'./light.js';
import * as T from 'three';
import{W,height,lerp,rng,clamp,roadsAt,headroom,smooth}from'./world.js';
import{waterMat,waterMesh}from'./water.js';
import{addPost}from'./posts.js';
export const U={time:{value:0},noise:{value:null},night:{value:0},cam:{value:new T.Vector3()},pa:{value:null},pn:{value:null},sun:{value:new T.Vector3(0,1,0)},crack:{value:null},crew:{value:null},cover:{value:null}};
// photographed surfaces, held as two texture arrays: colour relative to its own average, and normal.xy + roughness
// layers 11 to 13 (corrugated iron, clay tiles, worn plaster) come with the full pictures; until then concrete and plaster stand in
export const LAYERS=LIGHT?11:14;const FIRST_=[8,8,7];
export async function loadSurfaces(size){const mk=async(k,cs)=>{const d=new Uint8Array(size*size*4*LAYERS),im=await Promise.all(Array.from({length:LAYERS},(_,i)=>new T.ImageLoader().loadAsync(`./tex/${size<1024?'s/':''}${k}${size<1024&&i>10?FIRST_[i-11]:i}.webp`)));
  const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d',{willReadFrequently:true});im.forEach((q,i)=>{g.drawImage(q,0,0,size,size);d.set(g.getImageData(0,0,size,size).data,i*size*size*4)});
  const t=new T.DataArrayTexture(d,size,size,LAYERS);t.colorSpace=cs;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;t.onUpdate=()=>{t.image.data=null};return t};
 [U.pa.value,U.pn.value]=await Promise.all([mk('c',T.SRGBColorSpace),mk('n',T.NoColorSpace)])}
// The ride opens with the small pictures; the full ones replace them a layer at a time, so no frame has to wait long.
const rest=(ms=60)=>new Promise(r=>setTimeout(r,ms)),picture=u=>new T.ImageBitmapLoader().setOptions({premultiplyAlpha:'none',colorSpaceConversion:'none'}).loadAsync(u);
export async function sharpenSurfaces(R,size=1024){for(const[k,u]of[['c',U.pa],['n',U.pn]]){const old=u.value,im=await Promise.all(Array.from({length:LAYERS},(_,i)=>picture(`./tex/${k}${i}.webp`))),n=size*size*4,d=new Uint8Array(n*LAYERS),c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d',{willReadFrequently:true});
  const t=new T.DataArrayTexture(d,size,size,LAYERS);t.colorSpace=old.colorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.source.dataReady=false;t.needsUpdate=true;R.initTexture(t);t.source.dataReady=true;
  for(let i=0;i<LAYERS;i++){await rest();g.drawImage(im[i],0,0,size,size);im[i].close();d.set(g.getImageData(0,0,size,size).data,i*n);await rest();t.addLayerUpdate(i);t.needsUpdate=true;R.initTexture(t)}
  t.image.data=null;u.value=t;old.dispose()}}
// a full-size copy of picture t, handed to the graphics chip in thin strips; put(copy) then takes it into use.
// Only Chromium browsers get strips: Firefox hands over the top strip every time (white hands, wrong clothes), so others get the whole picture at once.
export async function sharpen(R,t,url,put,H=256){const im=await picture(url),W_=im.width,L=im.height,n=t.clone();if(!navigator.userAgentData){n.source=new T.TextureSource(im);n.needsUpdate=true;await rest();R.initTexture(n);await rest();put(n);t.dispose();return}n.source=new T.TextureSource({width:W_,height:L});n.source.dataReady=false;n.needsUpdate=true;await rest();R.initTexture(n);const at=new T.Vector2,s=t.clone();s.generateMipmaps=n.generateMipmaps=false;
 for(let y=0;y<L;y+=H){const h=Math.min(H,L-y),b=await createImageBitmap(im,0,y,W_,h,{premultiplyAlpha:'none',colorSpaceConversion:'none'});await rest(30);s.source=new T.TextureSource(b);if(y+h>=L)n.generateMipmaps=true;R.copyTextureToTexture(s,n,null,at.set(0,y));b.close()}
 im.close();s.dispose();await rest();put(n);t.dispose()}
const PH=`uniform highp sampler2DArray uPA,uPN;vec3 gN=vec3(0.);float gR=.9;
 float pk(vec2 u){return smoothstep(.36,.62,texture2D(uNoise,u*.037).g);}
${LIGHT?`
 vec3 phA(float L,vec2 u,float k){return texture(uPA,vec3(u,L)).rgb*4.;}
 vec3 phN(float L,vec2 u,float k){return vec3(0.,0.,.85);}`:`
 vec3 phA(float L,vec2 u,float k){return mix(texture(uPA,vec3(u,L)).rgb,texture(uPA,vec3(u*.81+vec2(.37,.61),L)).rgb,k)*4.;}
 vec3 phN(float L,vec2 u,float k){vec3 q=mix(texture(uPN,vec3(u,L)).rgb,texture(uPN,vec3(u*.81+vec2(.37,.61),L)).rgb,k);return vec3(q.xy*2.-1.,q.z);}`}

#define wN() normalize((vec4(vNormal,0.)*viewMatrix).xyz)
 vec3 wallT(vec3 n){return normalize(vec3(n.z,0.,-n.x)+vec3(1e-5,0.,0.));}
`;
export function makeNoise(){ // tileable, 4 unrelated channels
 const N=256,d=new Uint8Array(N*N*4),r=rng(5);
 for(let ch=0;ch<4;ch++){const f=new Float32Array(N*N);let amp=1,tot=0;
  for(let g=ch==3?32:8;g<=128;g*=2){const v=Float32Array.from({length:g*g},r);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*g,w=y/N*g,i=u|0,j=w|0;let a=u-i,b=w-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const q=(p,s)=>v[(s%g)*g+p%g];f[y*N+x]+=amp*lerp(lerp(q(i,j),q(i+1,j),a),lerp(q(i,j+1),q(i+1,j+1),a),b)}tot+=amp;amp*=.55}
  let lo=9,hi=-9;for(const v of f){lo=Math.min(lo,v);hi=Math.max(hi,v)}for(let i=0;i<N*N;i++)d[i*4+ch]=(f[i]-lo)/(hi-lo)*255}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;U.noise.value=t}
// tileable crack map: r = fine crazing, g = long wandering cracks, b = straight-edged repair patches
export function makeCracks(){const N=512,d=new Uint8Array(N*N*4),nz=U.noise.value.image.data,R=rng(31),cell=(n)=>{const P=Float32Array.from({length:n*n*2},R);return(u,v)=>{const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y);let a=9,b=9;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const k=((j+q+n)%n*n+(i+p+n)%n)*2,dx=i+p+P[k]-x,dy=j+q+P[k+1]-y,e=dx*dx+dy*dy;if(e<a){b=a;a=e}else if(e<b)b=e}return Math.sqrt(b)-Math.sqrt(a)}},A=cell(18),B=cell(4),S=[];for(let i=0;i<5;i++)S.push([R(),R(),.05+R()*.10,.04+R()*.07]);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=y*N+x,h=((y>>1)*256+(x>>1))*4,wx=(nz[h]-128)/255,wy=(nz[h+1]-128)/255,w3=(nz[h+3]-128)/255,u=x/N,v=y/N;d[k*4]=Math.min(255,A(u+wx*.03+1,v+wy*.03+1)*255);d[k*4+1]=Math.min(255,B(u+wx*.13+w3*.012+1,v+wy*.13+1)*420);let m=0;for(const[a,b,c,e]of S){const q=Math.abs(((u-a+1.5)%1)-.5),p=Math.abs(((v-b+1.5)%1)-.5);if(q<c&&p<e)m=Math.max(m,Math.min(1,(c-q)*140,(e-p)*140))}d[k*4+2]=m*255;d[k*4+3]=255}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;U.crack.value=t}
// add uniforms + a world position to a standard material and splice GLSL into it
export function patch(m,{vh='',v='',fh='',col='',rough='',emis='',norm='',matte=false,extra={},ph=0,vn=''}){
 if(ph){fh=PH+fh;rough+=';roughnessFactor=clamp(gR,.04,1.);';norm=`normal=normalize(normal+(viewMatrix*vec4(gN,0.)).xyz*${ph.toFixed(2)});`+norm}
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTime:U.time,uNoise:U.noise,uNight:U.night,uCam:U.cam,uPA:U.pa,uPN:U.pn,uCrack:U.crack},extra);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float uTime;uniform vec3 uCam;'+vh).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+vn).replace('#include <begin_vertex>','#include <begin_vertex>\n'+v+`
  {vec4 wp=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  wp=instanceMatrix*wp;
  #endif
  vW=(modelMatrix*wp).xyz;}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float uTime,uNight;uniform sampler2D uNoise,uCrack;uniform vec3 uCam;'+fh)
   .replace('#include <color_fragment>','#include <color_fragment>\n'+col).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+rough)
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+norm).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+emis);
  if(matte)s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor=material.specularColorBlended=vec3(0.);material.specularF90=0.;')};
 m.customProgramCacheKey=()=>vh+v+fh+col+rough+emis+norm+matte+ph+vn;return m}

export function makeGround(scene,cover){
 const [nw,nh,st]=W.near,[X0,X1,Z0,Z1]=W.box;
 U.cover.value=cover;cover.flipY=false;cover.anisotropy=8;cover.wrapS=cover.wrapT=T.ClampToEdgeWrapping;
 const mat=patch(new T.MeshStandardMaterial({roughness:.97,metalness:0}),{ph:.9,extra:{uCover:U.cover},vh:'varying float vSl;',v:'vSl=normal.y;',fh:`varying float vSl;uniform sampler2D uCover;
 // gullies cut by rain: ripples that run down the slope. x: height, yz: which way it leans
 vec3 rill(vec2 p,vec2 dir){vec2 I=floor(p),F=fract(p);vec3 a=vec3(0.);float w=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),c=I+o,h=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453),q=F-o-.25-.5*h;float k=exp(-2.2*dot(q,q)),m=dot(q,dir)*6.283;a+=vec3(cos(m),-sin(m)*dir)*k;w+=k;}return a/w;}`,col:`
  vec2 p=vW.xz;float d=length(vW-cameraPosition);vec4 n1=texture2D(uNoise,p*.00037),n2=mix(texture2D(uNoise,p*.011),texture2D(uNoise,mat2(.8,.6,-.6,.8)*p*.0031),smoothstep(500.,2200.,d)),n3=texture2D(uNoise,p*.13),n4=texture2D(uNoise,p*.9);
  vec2 cu=(p-vec2(${X0}.,${Z0}.))/vec2(${X1-X0}.,${Z1-Z0}.);vec2 e=smoothstep(vec2(0.),vec2(.03),cu)*(1.-smoothstep(vec2(.97),vec2(1.),cu));
  vec3 cv=mix(vec3(.62,.05,0.),texture2D(uCover,cu).rgb,e.x*e.y);
  float fine=1.-smoothstep(25.,140.,d);
  float g=clamp(cv.r*1.15+(n1.r-.5)*.5+(n2.g-.5)*.5+(n3.r-.5)*.3,0.,1.);
  {vec2 q=(p-vec2(-4158.,1838.))/vec2(84.,170.);g=clamp(g+.55*(1.-smoothstep(.82,1.06,length(q))),0.,1.);}// the park is watered
  float k1=pk(p/3.),gv=smoothstep(.45,.6,n2.a*.5+n3.g*.5);vec3 soil=mix(vec3(.36,.155,.07),vec3(.52,.30,.17),n2.r)*(.88+.24*n3.g)*mix(phA(2.,p/3.1,k1),phA(3.,p/2.3,k1),gv);vec3 sN=mix(phN(2.,p/3.1,k1),phN(3.,p/2.3,k1),gv);
  vec3 grass=mix(vec3(.17,.19,.06),vec3(.075,.135,.03),smoothstep(.3,.8,g+n1.g*.3-.15));grass=mix(grass,vec3(.33,.28,.11),smoothstep(.5,.8,n2.b)*.55);
  grass*=(.80+.40*n3.b)*mix(vec3(1.),phA(4.,p/2.2,k1),.85);vec3 rN=phN(4.,p/2.2,k1);
  float gm=smoothstep(.34,.56,g+(n4.g-.5)*.4*fine);vec3 c=mix(soil,grass,gm);vec3 tn=mix(sN,rN,gm);
  vec3 pave=mix(vec3(.34,.30,.255),vec3(.25,.225,.2),n2.g)*(.9+.2*n3.r)*phA(8.,p/4.,k1);float pm=smoothstep(.42,.72,cv.g+(n3.g-.5)*.25)*.86;c=mix(c,pave,pm);tn=mix(tn,phN(8.,p/4.,k1)*vec3(.7,.7,1.),pm);gN=vec3(tn.x,0.,-tn.y);gR=mix(tn.z,1.,.35);
  float steep=smoothstep(.95,.86,vSl+(n2.r-.5)*.05);float rk=max(steep,smoothstep(.35,.7,cv.b)*smoothstep(.995,.95,vSl));
  vec4 r1=texture2D(uNoise,vec2(p.x+p.y,vW.y*.25)*.013),r2=texture2D(uNoise,vec2(p.x-p.y*.7,vW.y*.12)*.045);
  vec3 rock=mix(vec3(.20,.185,.17),vec3(.40,.37,.335),r2.r*.6+n2.g*.4);rock=mix(rock,vec3(.09,.085,.08),smoothstep(.52,.78,r1.g)*.75);rock=mix(rock,vec3(.10,.13,.05),smoothstep(.62,.72,n2.b+n1.r*.2)*smoothstep(.75,.93,vSl)*.8);
  if(rk>.01){vec3 wn=wN(),aw=pow(abs(wn),vec3(4.));aw/=aw.x+aw.y+aw.z;float rs=1./11.;vec3 ra=phA(5.,vec2(vW.z,-vW.y)*rs,k1)*aw.x+phA(5.,p*rs,k1)*aw.y+phA(5.,vec2(vW.x,-vW.y)*rs,k1)*aw.z,na=phN(5.,vec2(vW.z,-vW.y)*rs,k1),nb=phN(5.,p*rs,k1),nc=phN(5.,vec2(vW.x,-vW.y)*rs,k1);rock*=mix(vec3(dot(ra,vec3(.333))),ra,.35);gN=mix(gN,vec3(0.,na.y,na.x)*aw.x+vec3(nb.x,0.,-nb.y)*aw.y+vec3(nc.x,nc.y,0.)*aw.z,rk);gR=mix(gR,.92,rk);}c=mix(c,rock*.8,rk);
  {vec3 hn=wN();float sl=length(hn.xz),ga=smoothstep(.07,.30,sl)*(1.-smoothstep(5000.,9000.,d));if(ga>.01){vec2 dr=vec2(-hn.z,hn.x)/sl,wb=(n2.rg-.5)*14.;vec3 e1=rill((p+wb)/44.,dr),e2=${LIGHT?'vec3(0.)':'rill((p+wb*.6)/17.,normalize(dr+e1.yz*.35))'},e3=vec3(0.);float f2=1.-smoothstep(1500.,3500.,d),f3=${LIGHT?'0.':'1.-smoothstep(250.,700.,d)'};if(f3>.01)e3=rill((p+wb*.25)/6.3,normalize(dr+e2.yz*.35));
   vec2 lean=e1.yz*.62+e2.yz*.42*f2+e3.yz*.26*f3;gN.xz-=lean*ga;float deep=e1.x*.5+e2.x*.32*f2+e3.x*.18*f3;c*=mix(1.,.84+.30*deep,ga);c=mix(c,c*vec3(.55,.52,.50),ga*rk*smoothstep(-.15,-.62,deep));}}diffuseColor.rgb=c;`});
 const nor=(x,z,e,h)=>{const a=h(x-e,z)-h(x+e,z),b=h(x,z-e)-h(x,z+e),l=Math.hypot(a,2*e,b);return[a/l,2*e/l,b/l]};
 const C=50;
 for(let cj=0;cj<nh-1;cj+=C)for(let ci=0;ci<nw-1;ci+=C){const w=Math.min(C,nw-1-ci),h=Math.min(C,nh-1-cj),pos=[],nr=[],ix=[];
  const at=(i,j)=>j*(w+1)+i;
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const x=X0+(ci+i)*st,z=Z0+(cj+j)*st;pos.push(x,W.H[(cj+j)*nw+ci+i],z);nr.push(...nor(clamp(x,X0+20,X1-20),clamp(z,Z0+20,Z1-20),20,height))}
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=at(i,j),b=a+1,c=at(i,j+1),d=c+1;ix.push(a,c,b,b,c,d)}
  const skirt=(k0,k1,flip)=>{const b=pos.length/3;for(const k of[k0,k1]){pos.push(pos[k*3],pos[k*3+1]-60,pos[k*3+2]);nr.push(nr[k*3],nr[k*3+1],nr[k*3+2])}ix.push(k0,b,k1,k1,b,b+1,k0,k1,b,k1,b+1,b)};
  if(ci==0)for(let j=0;j<h;j++)skirt(at(0,j),at(0,j+1));if(ci+w==nw-1)for(let j=0;j<h;j++)skirt(at(w,j),at(w,j+1));
  if(cj==0)for(let i=0;i<w;i++)skirt(at(i,0),at(i+1,0));if(cj+h==nh-1)for(let i=0;i<w;i++)skirt(at(i,h),at(i+1,h));
  // light graphics: a second, coarser set of triangles for when this piece is far away
  const all=ix.length;if(LIGHT&&w==C&&h==C)for(let j=0;j<h;j+=2)for(let i=0;i<w;i+=2){const a=at(i,j),b=at(i+2,j),c=at(i,j+2),d=at(i+2,j+2);ix.push(a,c,b,b,c,d)}
  const m=new T.Mesh(geo(pos,nr,ix),mat);m.receiveShadow=true;scene.add(m);if(ix.length>all){m.geometry.computeBoundingSphere();m.geometry.setDrawRange(0,all);m.all=all;lands.push(m)}}
 {const [fw,fh,fs,fx,fz]=W.far,pos=[],nr=[],ix=[],raw=(x,z)=>W.F[clamp(Math.round((z-fz)/fs),0,fh-1)*fw+clamp(Math.round((x-fx)/fs),0,fw-1)];
  for(let j=0;j<fh;j++)for(let i=0;i<fw;i++){const x=fx+i*fs,z=fz+j*fs,inn=x>X0+10&&x<X1-10&&z>Z0+10&&z<Z1-10;let y=W.F[j*fw+i];const ed=Math.max(Math.abs(i/(fw-1)-.5),Math.abs(j/(fh-1)-.5))*2;if(ed>.985)y-=500;pos.push(x,inn?y-70:y,z);nr.push(...nor(x,z,fs,raw))}
  for(let j=0;j<fh-1;j++)for(let i=0;i<fw-1;i++){const a=j*fw+i;ix.push(a,a+fw,a+1,a+1,a+fw,a+fw+1)}
  scene.add(new T.Mesh(geo(pos,nr,ix),mat))}
 // ponds and pools
 const wm=waterMat();
 const pm=new T.MeshStandardMaterial({color:0x2e9fc0,roughness:.1});
 for(const w of W.water){const s=w.p.map(([x,z])=>new T.Vector2(x,z)),t=T.ShapeUtils.triangulateShape(s,[]),pos=[],nr=[],ix=[];const y=w.y+(w.pool?.25:.35);if(!w.pool&&w.level===undefined)continue;if(!w.pool){scene.add(waterMesh(w.p,w.level,wm));continue}
  s.forEach(v=>{pos.push(v.x,w.pool?Math.max(y,height(v.x,v.y)+.12):y,v.y);nr.push(0,1,0)});t.forEach(([a,b,c])=>{const A=s[a],B=s[b],D=s[c];((B.x-A.x)*(D.y-A.y)-(B.y-A.y)*(D.x-A.x))>0?ix.push(a,c,b):ix.push(a,b,c)});
  const m=new T.Mesh(geo(pos,nr,ix),w.pool?pm:wm);m.receiveShadow=true;scene.add(m)}
}
// join corners that are exactly alike, so the graphics chip works each one out once instead of up to six times
export function weld(g){const A=Object.entries(g.attributes).filter(([,a])=>!a.isInstancedBufferAttribute),n=g.attributes.position.count,ix=g.index;const cols=A.map(([,a])=>{const f=Float32Array.from(a.array);return[new Uint32Array(f.buffer),a.itemSize]});
 let cap=1;while(cap<n*2)cap*=2;const tab=new Int32Array(cap).fill(-1),map=new Uint32Array(n),keep=[];
 for(let i=0;i<n;i++){let h=2166136261;for(const[u,s]of cols)for(let k=0;k<s;k++){h=Math.imul(h^u[i*s+k],16777619);h^=h>>>15}let q=(h>>>0)&(cap-1);for(;;){const j=tab[q];if(j<0){tab[q]=i;map[i]=keep.length;keep.push(i);break}let same=true;for(const[u,s]of cols){for(let k=0;k<s;k++)if(u[i*s+k]!==u[j*s+k]){same=false;break}if(!same)break}if(same){map[i]=map[j];break}q=(q+1)&(cap-1)}}
 if(keep.length>n*.9)return g;for(const[k,a]of A){const s=a.itemSize,o=new a.array.constructor(keep.length*s);keep.forEach((i,j)=>{for(let q=0;q<s;q++)o[j*s+q]=a.array[i*s+q]});g.setAttribute(k,new T.BufferAttribute(o,s,a.normalized))}
 const m=ix?ix.count:n,I=keep.length>65535?new Uint32Array(m):new Uint16Array(m);for(let i=0;i<m;i++)I[i]=map[ix?ix.getX(i):i];g.setIndex(new T.BufferAttribute(I,1));return g}
// pavements and kerbs per city block, for hiding the far ones
export const walks=[],tar=[],lands=[];
export function geo(p,n,i,more={}){const g=new T.BufferGeometry();g.setAttribute('position',p instanceof Float32Array?new T.BufferAttribute(p,3):new T.Float32BufferAttribute(p,3));if(n instanceof Int8Array){const a=new Int8Array(n.length/3*4);for(let q=0,j=0;q<n.length;q+=3,j+=4){a[j]=n[q];a[j+1]=n[q+1];a[j+2]=n[q+2]}g.setAttribute('normal',new T.BufferAttribute(a,4,true))}else if(n){const a=new Int8Array(n.length/3*4);for(let q=0,j=0;q<n.length;q+=3,j+=4){a[j]=Math.round(n[q]*127);a[j+1]=Math.round(n[q+1]*127);a[j+2]=Math.round(n[q+2]*127)}g.setAttribute('normal',new T.BufferAttribute(a,4,true))}for(const k in more)g.setAttribute(k,more[k][0]instanceof Float32Array?new T.BufferAttribute(...more[k]):new T.Float32BufferAttribute(more[k][0],more[k][1]));if(i)g.setIndex(i);return g}

// ---------- roads ----------
export async function makeRoads(scene){
 const CH=1000,chunks=new Map(),chunk=(x,z)=>{const k=Math.floor(x/CH)+','+Math.floor(z/CH);let c=chunks.get(k);if(!c)chunks.set(k,c=[0,1,2,3].map(()=>({p:new List(Float32Array),n:new List(Int8Array,127),a:new List(Float32Array),b:new List(Float32Array),i:new List(Uint32Array)})));return c};
 const jn=new Map(),key=p=>Math.round(p.x*5)+','+Math.round(p.z*5);
 for(const r of W.roads)for(const p of r.p)if(p.j){const k=key(p);let a=jn.get(k);a||jn.set(k,a=[]);if(!a.includes(r))a.push(r)}
 const ends=new Map;for(const r of W.roads)for(const p of[r.p[0],r.p.at(-1)])if(p.o>.3){const k=key(p);let a=ends.get(k);a||ends.set(k,a=[]);if(!a.includes(r))a.push(r)}
 const lamps=[],pillars=[],opens=(r,x,z,y)=>roadsAt(x,z,1.2,r).some(h=>h.r!==r&&h.r.c>0&&!(h.r.dirt||r.dirt)&&Math.abs(h.y-y)<(h.a.tp?.25:.6))?1:0;
 // biggest roads first: a smaller one then banks its edges to meet the drawn surface of the ones already there
 for(const r of [...W.roads].sort((a,b)=>b.c-a.c||b.w-a.w||b.len-a.len||a.id-b.id)){if(long())await breathe();
  const gaps=[];for(const p of r.p)if(p.j){let g=0;for(const q of jn.get(key(p)))if(q!==r&&q.c>=2&&q.c>=r.c)g=Math.max(g,q.w/2+2);gaps.push([p.s,g,1])}
  const P=[];for(let k=0;k+1<r.p.length;k++){const a=r.p[k],b=r.p[k+1],L=b.s-a.s,m=Math.max(1,Math.ceil(L/9));for(let q=0;q<m;q++){const t=q/m;P.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),o:lerp(a.o,b.o,t),s:a.s+L*t})}}P.push(r.p.at(-1));
  const N=P.length,cont=new Set;for(let i=0;i<N;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(N-1,i+1)],p=P[i];let dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;p.rx=-dz/l;p.rz=dx/l;let m=1;if(i&&i<N-1){const c=P[i-1],ux=p.x-c.x,uz=p.z-c.z,ul=Math.hypot(ux,uz)||1,co=Math.abs((ux*dx+uz*dz)/(ul*l));m=1/Math.max(.6,co)}p.m=m;p.y=height(p.x,p.z);
   // two raised roads that carry on into each other share one joint, so no gap opens between their walls
   if((i==0||i==N-1)&&p.o>.3){const at=i?r.p.at(-1):r.p[0],q=(ends.get(key(at))||[]).filter(q=>q!==r&&q.c>0&&Math.abs(q.w-r.w)<3).map(q=>{const e=[q.p[0],q.p.at(-1)],k=key(e[0])==key(at)?0:key(e[1])==key(at)?1:-1;if(k<0||Math.abs(e[k].o-p.o)>.5)return null;const n=k?q.p.at(-2):q.p[1];let x=n.x-e[k].x,z=n.z-e[k].z;const u=Math.hypot(x,z)||1,sg=i?1:-1;x*=sg/u;z*=sg/u;return{r:q,x,z,d:x*(dx/l)+z*(dz/l)}}).filter(Boolean).sort((a,b)=>b.d-a.d)[0];if(q&&q.d>.8){cont.add(q.r);p.cont=1;const x=dx/l+q.x,z=dz/l+q.z,u=Math.hypot(x,z);p.rx=-z/u;p.rz=x/u;p.m=1/Math.max(.6,Math.abs((x*dx+z*dz)/(u*l)))}}
   let g=99;for(const[q,w,]of gaps)if(w)g=Math.min(g,Math.abs(p.s-q)-w);p.g=clamp(g,-9,20);p.jd=gaps.reduce((m,q)=>Math.min(m,Math.abs(q[0]-p.s)),99);p.tl=p.tr=p.jl=p.jr=0}
  const edge=(p,s)=>{const x=p.x+p.rx*r.w/2*p.m*s,z=p.z+p.rz*r.w/2*p.m*s;return[x,z,lerp(height(x,z),p.y,clamp(p.o/.5,0,1))+p.o]};
  if(r.c>0){
   // banking: how far each edge must move to lie on the road it touches; it eases back to nothing beyond the joint
   const on=(x,z,y,pad)=>{let b=null;for(const h of roadsAt(x,z,pad,r))if(h.r!==r&&h.r.c>0&&h.a.tp&&Math.abs(h.y-y)<.7&&(!b||h.d-h.r.w/2<b.d-b.r.w/2))b=h;return b?b.y-y:null};
   const T=P.map(p=>{const L=on(...edge(p,-1),1.2),R=on(...edge(p,1),1.2);if(L===null&&R===null)return null;const c=on(p.x,p.z,p.y+p.o,0);
    // the middle lies on the other road too: the free edge goes the other way, so the middle stays where it is
    return[L??(c===null?null:clamp(2*c-R,-.5,.5)),R??(c===null?null:clamp(2*c-L,-.5,.5))]});
   if(T.some(Boolean))for(const[k,n]of[[0,'tl'],[1,'tr']]){const F=[],B=[];for(const[A,i0,i1,d]of[[F,0,N,1],[B,N-1,-1,-1]]){let v=0;for(let i=i0;i!=i1;i+=d){const e=T[i]?.[k];v=e??Math.sign(v)*Math.max(0,Math.abs(v)-.03*(P[i-d]?Math.abs(P[i].s-P[i-d].s):0));A[i]=v}}P.forEach((p,i)=>p[n]=Math.abs(F[i])>Math.abs(B[i])?F[i]:B[i])}
   // sides where another carriageway lies level with this one: open tar, no kerb, no dirt, no edge line
   for(const p of P){let[x,z,y]=edge(p,-1);p.jl=opens(r,x,z,y+p.tl);[x,z,y]=edge(p,1);p.jr=opens(r,x,z,y+p.tr)}}
  // remember the drawn surface, so wheels and feet can stand exactly on it
  {const e=p=>s=>{return edge(p,s)[2]+(s<0?p.tl:p.tr)+(r.c?.11+r.c*.012:.05)};let i=0;for(let k=0;k+1<r.p.length;k++){const m=Math.max(1,Math.ceil((r.p[k+1].s-r.p[k].s)/9)),t=r.p[k].tp=new Float32Array(m*2+2);for(let q=0;q<=m;q++){const y=e(P[i+q]);t[q*2]=y(-1);t[q*2+1]=y(1)}i+=m}}
  const mid=P[N>>1],C=chunk(mid.x,mid.z);
  const ribbon=(L,hw,lift)=>{const B=C[L];let base=B.p.length/3;
   const vert=(p,u,ex,ez)=>{const x=p.x+ex,z=p.z+ez,f=clamp(p.o/.5,0,1),y=lerp(height(x,z),p.y,f)+p.o+lift+(p.tl||p.tr?lerp(p.tl,p.tr,clamp((ex*p.rx+ez*p.rz)/r.w+.5,0,1)):0);B.p.push(x,y,z);B.n.push(0,1,0);B.a.push(u,p.s,hw,p.g);B.b.push(r.dirt?1:r.c,r.one?1:0,(r.bad||0)+(r.dirt?10:0),u<0?p.jl:u>0?p.jr:0)};
   // along an opening the tar reaches over the joint, and kerb and pavement stay under it
   for(const p of P)for(const s of[-1,1]){const w=((s<0?p.jl:p.jr)?L==2?hw+.65:Math.min(hw,r.w/2-.2):hw)*p.m*s;vert(p,hw*s,p.rx*w,p.rz*w)}
   for(let i=0;i<N-1;i++){const a=base+i*2;B.i.push(a,a+1,a+2,a+2,a+1,a+3)}
   if(L<3)for(const e of[0,N-1]){const p=P[e];if(e&&r.flush)continue;if(p.o>.3&&(L<2||p.cont))continue;base=B.p.length/3;const q={...p,g:-9};vert(q,0,0,0);const n=hw>3?12:8;for(let i=0;i<=n;i++){const t=i/n*6.2832;const ex=Math.cos(t)*hw,ez=Math.sin(t)*hw;q.s=p.s+(L==0?ex*p.rz-ez*p.rx:0);vert(q,L==0?(ex*p.rx+ez*p.rz)*.98:hw*.8,ex,ez)}for(let i=1;i<=n;i++)B.i.push(base,base+i+1,base+i)}};
  const hw=r.w/2;
  if(r.c==0){ribbon(0,hw,.05);continue}
  if(!r.lift)ribbon(0,hw+(r.c>=3?2.7:r.c==2?1.9:.6),.05);
  if(r.c>=2&&!r.dirt)ribbon(1,hw+.3,.085);
  ribbon(2,hw,.11+r.c*.012-(r.dirt?.012:0));
  // flyover sides
  const B=C[3],q=(a,b,c,d,nx,ny,nz)=>{const k=B.p.length/3;for(const v of[a,b,c,d]){B.p.push(...v);B.n.push(nx,ny,nz)}B.i.push(k,k+1,k+2,k,k+2,k+3)};
  // a ramp is solid earth, except where another road runs underneath: there it is a bridge
  const open=i=>{if(r.lift)return true;const a=P[i],b=P[i+1];if(!a||!b||Math.max(a.o,b.o)<3.6)return false;for(const t of[0,.25,.5,.75,1])for(const s of[-1,0,1]){const x=lerp(a.x,b.x,t)+a.rx*hw*s,z=lerp(a.z,b.z,t)+a.rz*hw*s,o=lerp(a.o,b.o,t);if(o>3.6&&roadsAt(x,z,.6,r).some(h=>h.r!==r&&h.r.c>=2&&o-h.off>3.4))return true}return false};
  // a solid ramp that stops high up, where a bridge or another road carries on, is closed with a wall across its end
  if(!r.lift)for(const e of[0,N-1]){const p=P[e],w=(hw+.3)*p.m;if(p.o<.45||open(e?N-2:0))continue;const g=height(p.x,p.z)-.6,y=p.y+p.o-.05,f=e?1:-1,u=[p.x-p.rx*w,p.z-p.rz*w],v=[p.x+p.rx*w,p.z+p.rz*w];q([u[0],Math.min(g,height(...u)-.6),u[1]],[v[0],Math.min(g,height(...v)-.6),v[1]],[v[0],y+p.tr,v[1]],[u[0],y+p.tl,u[1]],p.rz*f,0,-p.rx*f);if(import.meta.env?.DEV)(globalThis.__ends||(globalThis.__ends=[])).push([r.id,e?1:0,p.x,p.z,p.o,p.rz*f,-p.rx*f,r.w,r.c])}
  let was=null;for(let i=0;i<N-1;i++){const a=P[i],b=P[i+1];if(a.o<.45&&b.o<.45){was=null;continue}const w=hw+.3,op=open(i);
   if(!r.lift){if(was!==null&&was!==op){const g=height(a.x,a.z)-.6,y=a.y+a.o-.05,u=[a.x-a.rx*w,a.z-a.rz*w],v=[a.x+a.rx*w,a.z+a.rz*w],f=op?1:-1,nx=a.rz*f,nz=-a.rx*f;q([u[0],g,u[1]],[v[0],g,v[1]],[v[0],y,v[1]],[u[0],y,u[1]],nx,0,nz)}was=op}
   for(const s of[-1,1]){const A=[a.x+a.rx*w*s*a.m,a.z+a.rz*w*s*a.m],D=[b.x+b.rx*w*s*b.m,b.z+b.rz*w*s*b.m],meets=(p,o)=>roadsAt(p[0],p[1],.6,r).some(h=>h.r!==r&&!cont.has(h.r)&&h.r.c>0&&Math.abs(h.off-o)<1.6),lane=t=>roadsAt(lerp(A[0],D[0],t),lerp(A[1],D[1],t),-.8,r).some(h=>h.r!==r&&!cont.has(h.r)&&h.r.c>0&&Math.abs(h.off-lerp(a.o,b.o,t))<.6),flat=s<0?a.jl&&b.jl:a.jr&&b.jr,pr=flat?.0:[.05,.25,.5,.75,.95].some(lane)||(a.jd<26||b.jd<26)&&(meets(A,a.o)||meets(D,b.o)||meets([(A[0]+D[0])/2,(A[1]+D[1])/2],(a.o+b.o)/2))?.1:Math.min(a.o,b.o)<.45?.35:.95,ya=a.y+a.o+(s<0?a.tl:a.tr),yb=b.y+b.o+(s<0?b.tl:b.tr),la=op?ya-1.25:Math.min(a.y,height(...A))-.6,lb=op?yb-1.25:Math.min(b.y,height(...D))-.6;
    q([A[0],la,A[1]],[D[0],lb,D[1]],[D[0],yb+pr,D[1]],[A[0],ya+pr,A[1]],a.rx*s,0,a.rz*s);
    if(pr>.5){const I=[a.x+a.rx*(w-.3)*s,a.z+a.rz*(w-.3)*s],J=[b.x+b.rx*(w-.3)*s,b.z+b.rz*(w-.3)*s];q([A[0],ya+pr,A[1]],[D[0],yb+pr,D[1]],[J[0],yb+pr,J[1]],[I[0],ya+pr,I[1]],0,1,0);q([I[0],ya,I[1]],[J[0],yb,J[1]],[J[0],yb+pr,J[1]],[I[0],ya+pr,I[1]],-a.rx*s,0,-a.rz*s)}}
   if(op){const y0=a.y+a.o-1.25,y1=b.y+b.o-1.25;q([a.x-a.rx*w,y0,a.z-a.rz*w],[a.x+a.rx*w,y0,a.z+a.rz*w],[b.x+b.rx*w,y1,b.z+b.rz*w],[b.x-b.rx*w,y1,b.z-b.rz*w],0,-1,0);
    if(r.lift&&i%3==1&&!roadsAt(a.x,a.z,1.5).some(h=>h.off<2&&h.r!==r))pillars.push([a.x,a.y-1,a.z,a.o-.1,Math.atan2(a.rx,a.rz),Math.min(hw*.9,4)])}}
  if(r.c>=3&&r.len>24)for(let s=12+(r.id%7);s<r.len-6;s+=34){let i=0;while(i<N-2&&P[i+1].s<s)i++;const p=P[i],e=hw+(p.o>.5?.1:1.1),x=p.x+p.rx*e,z=p.z+p.rz*e,y=lerp(height(x,z),p.y,clamp(p.o/.5,0,1))+p.o;if(p.jd<9||headroom(x,z,y,1,r)<11||roadsAt(x,z,p.o>.5?-.2:.3).some(h=>h.r!==r&&h.r.c>0&&Math.abs(h.off-p.o)<3))continue;lamps.push({x,y,z,a:Math.atan2(-p.rx,-p.rz)})}
 }
 const at={vh:'attribute vec4 aR;attribute vec4 aC;varying vec4 vR;varying vec4 vC;',v:'vR=aR;vC=aC;',fh:'varying vec4 vR;varying vec4 vC;'};
 const po=k=>({polygonOffset:true,polygonOffsetFactor:-k,polygonOffsetUnits:-k*6});
 const walk=patch(new T.MeshStandardMaterial({roughness:.95,...po(1)}),{...at,ph:.9,col:`
  vec4 n=texture2D(uNoise,vW.xz*.05),n2=texture2D(uNoise,vW.xz*.6);float d=length(vW-cameraPosition);float f=1.-smoothstep(12.,45.,d);
  vec2 bu=vR.xy/2.4;float k1=pk(vW.xz/3.);vec3 bt=texture(uPA,vec3(bu,6.)).rgb*4.,bn=texture(uPN,vec3(bu,6.)).rgb;bn.xy=bn.xy*2.-1.;vec3 pav=mix(vec3(.36,.29,.25),vec3(.30,.275,.25),n.r)*(.88+.2*n2.r)*bt;vec3 dust=mix(vec3(.40,.215,.12),vec3(.46,.29,.18),n.g)*(.88+.24*n2.g)*phA(2.,vW.xz/3.1,k1);
  float du=vC.x<1.5?smoothstep(.2,.5,n.b+(vC.x<.5?-.25:.4)):smoothstep(.48,.72,n.b+(.5-dot(bt,vec3(.333)))*.25);diffuseColor.rgb=mix(pav,dust,du);vec3 dn=phN(2.,vW.xz/3.1,k1);
  {vec3 px=dFdx(vW),py=dFdy(vW);vec2 gx=vec2(dFdx(vR.x),dFdy(vR.x)),gy=vec2(dFdx(vR.y),dFdy(vR.y));float dt=gx.x*gy.y-gx.y*gy.x;vec3 Tu=(px*gy.y-py*gy.x)/(abs(dt)<1e-12?1e-12:dt),Tv=(py*gx.x-px*gx.y)/(abs(dt)<1e-12?1e-12:dt);Tu=dot(Tu,Tu)>1e-6?normalize(Tu):vec3(0.);Tv=dot(Tv,Tv)>1e-6?normalize(Tv):vec3(0.);gN=mix(Tu*bn.x-Tv*bn.y,vec3(dn.x,0.,-dn.y),du);}gR=mix(bn.z,1.,.3);`});
 const kerb=patch(new T.MeshStandardMaterial({roughness:.8,...po(2)}),{...at,ph:.6,col:`
  float d=length(vW-cameraPosition);float s=smoothstep(.45,.55,abs(fract(vR.y*.5)-.5)*2.);float far=smoothstep(60.,160.,d);vec4 n=texture2D(uNoise,vW.xz*.4);
  vec3 k=mix(vec3(.035),vec3(.72,.70,.66),s)*(.7+.5*n.r);diffuseColor.rgb=mix(mix(k,vec3(.33,.31,.29),far),vec3(.40,.24,.15),smoothstep(.6,.9,n.b)*.5);vec3 kn=phN(8.,vW.xz/1.7,0.);diffuseColor.rgb*=phA(8.,vW.xz/1.7,0.);gN=vec3(kn.x,0.,-kn.y);gR=.82;`});
 const asph=patch(new T.MeshStandardMaterial({roughness:.9,...po(3)}),{...at,ph:.85,col:`
  vec4 n=texture2D(uNoise,vW.xz*.021),n2=texture2D(uNoise,vW.xz*.37),n3=texture2D(uNoise,vW.xz*4.3);float d=length(vW-cameraPosition);float f=1.-smoothstep(10.,60.,d);
  vec3 c=vec3(.088,.086,.086)*(.75+.5*n.r)*(.88+.24*n2.r);float k1=pk(vW.xz/3.4),old=smoothstep(.50,.62,n.g*.6+n2.a*.4);vec3 aa=mix(phA(0.,vW.xz/2.2,k1),phA(1.,vW.xz/3.6,k1),old),an=mix(phN(0.,vW.xz/2.2,k1),phN(1.,vW.xz/3.6,k1),old);c*=mix(vec3(dot(aa,vec3(.333))),aa,.4);float wt=exp(-pow((abs(abs(vR.x)-vR.z*.5)-.78)/.38,2.))*step(1.5,vC.x);c*=1.-.13*wt;gN=vec3(an.x,0.,-an.y)*(1.-.35*wt);gR=clamp(mix(an.z,.88,.5)-.10*wt,.4,1.);
  float ed=vR.z-abs(vR.x),opn=smoothstep(.15,.5,vC.w);c=mix(c,vec3(.33,.19,.11),smoothstep(1.1,0.,ed+(n2.g-.4)*1.3)*.55*(1.-opn));
  c=mix(c,c*.55,smoothstep(.70,.74,n.g)*smoothstep(.45,.5,n2.b)*.7);
  float earth=step(5.,vC.z),bad=vC.z-10.*earth;vec4 ck=texture2D(uCrack,vW.xz/3.1),ck2=texture2D(uCrack,vW.zx/19.);float cf=1.-smoothstep(25.,75.,d);
  float pt=ck2.b*smoothstep(.40,.46,n.b+bad*.25);c=mix(c,vec3(.052,.051,.052)*(.8+.4*n2.r)*mix(vec3(1.),aa,.6),pt*.8);
  float zone=smoothstep(.66-bad*.17,.78-bad*.15,n.a*.55+n2.g*.45);float fine=(1.-smoothstep(.03,.13,ck.r))*zone,lng=(1.-smoothstep(.006,.030,ck2.g))*smoothstep(.46-bad*.16,.60-bad*.16,n.r);float crk=max(fine*(.45+.5*bad),lng*.8)*(1.-pt*.7)*cf;c*=1.-.74*crk;gN*=1.-.4*crk;
  c=mix(c,vec3(.30,.18,.11)*(.8+.4*n2.g)*mix(vec3(1.),phA(3.,vW.xz/2.3,k1),.7),bad*.34*smoothstep(.60,.84,n2.a*.5+n.b*.5+.06*bad));
  {vec2 os=vec2(vR.x,vR.y)/vec2(1.3,2.7);vec4 o4=texture2D(uNoise,floor(vec2(vR.y/5.,vR.x/1.6))*.137);float sp=smoothstep(.55,.0,length(vec2(fract(vR.x/1.6)-.5,(fract(vR.y/5.)-.5)*2.2)+ (n2.rg-.5)*.45))*step(.80,o4.r);c*=1.-.42*sp*(1.-smoothstep(30.,80.,d));gR=mix(gR,.55,sp*.6);}
  
  float on=smoothstep(-.2,.2,vR.w)*step(1.5,vC.x);float w=max(fwidth(vR.x)*.7,.012);
  #define LN(x0,h) (smoothstep(h+w,h-w,abs(vR.x-(x0)))*min(1.,h/w*1.2))
  float dash=smoothstep(.02,.06,abs(fract(vR.y/9.)-.5)-.16);dash=1.-dash;float mk=0.;float hw=vR.z;
  if(vC.y<.5){mk=LN(0.,.07)*(hw>5.?1.:dash);if(hw>5.)mk=max(mk,max(LN(hw*.5,.06),LN(-hw*.5,.06))*dash);}
  else{float L=floor(hw*2./3.4+.2);for(float i=1.;i<4.;i++)if(i<L)mk=max(mk,LN(-hw+hw*2.*i/L,.065)*dash);}
  if(vC.x>2.5)mk=max(mk,LN(hw-.45,.07)*(1.-opn));float yl=vC.x>2.5?LN(-hw+.45,.07)*(1.-opn):0.;
  float wear=(1.-.75*bad)*(1.-crk*.8)*smoothstep(.30,.62,n2.g*.7+n3.g*.2+dot(aa,vec3(.333))*.22)*.85;c=mix(c,vec3(.62,.61,.58),mk*on*wear);c=mix(c,vC.y>.5?vec3(.66,.42,.06):vec3(.62,.61,.58),yl*on*wear);
  float zb=step(vR.w,2.6)*step(-.2,vR.w)*step(2.5,vC.x)*smoothstep(.2,.26,abs(fract(vR.x*.8)-.5));c=mix(c,vec3(.6),zb*wear*.9);
  // an untarred street: packed red earth, paler and smoother where the wheels run, loose and stony between
  if(earth>.5){float x=abs(vR.x),tr=exp(-pow((abs(x-vR.z*.42)-.72+(n.g-.5)*.5)/.36,2.));vec3 s1=phA(2.,vW.xz/2.7,k1),s2=phA(3.,vW.xz/1.6,k1),e1=phN(2.,vW.xz/2.7,k1),e2=phN(3.,vW.xz/1.6,k1);float lo=smoothstep(.35,.65,n2.g*.6+n.b*.4)*(1.-tr*.7);
   vec3 e=mix(vec3(.37,.195,.105),vec3(.45,.27,.165),clamp(n.r*.7+tr*.45,0.,1.))*(.84+.3*n2.r)*mix(s1,s2,lo);e*=1.-.35*smoothstep(.60,.72,n.a*.6+n2.b*.4)*(1.-tr);c=e;vec3 q=mix(e1,e2,lo);gN=vec3(q.x,0.,-q.y)*1.25;gR=1.;}
  diffuseColor.rgb=c;`});
 const conc=patch(new T.MeshStandardMaterial({roughness:.92,side:T.DoubleSide}),{ph:.7,col:`vec3 wn=wN(),wt=wallT(wn);vec2 cu=abs(wn.y)>.7?vW.xz/4.:vec2(dot(vW,wt),-vW.y)/4.;vec3 cn=phN(8.,cu,0.);gN=abs(wn.y)>.7?vec3(cn.x,0.,-cn.y):wt*cn.x+vec3(0.,cn.y,0.);gR=.9;vec4 n=texture2D(uNoise,vec2(vW.x+vW.z,vW.y*.4)*.09);diffuseColor.rgb=mix(vec3(.42,.40,.37),vec3(.56,.53,.49),n.r)*(.8+.24*n.g)*phA(8.,cu,0.);`});
 [...chunks.values()].forEach(c=>c.forEach((b,i)=>{if(!b.i.length)return;b.top=b.p.length/3;const m=new T.Mesh(geo(b.p.done(),b.n.done(),new T.BufferAttribute(index(b.i,b.top),1),i<3?{aR:[b.a.done(),4],aC:[b.b.done(),4]}:{}),[walk,kerb,asph,conc][i]);m.receiveShadow=true;m.castShadow=i==3;m.renderOrder=i==3?0:i+1;if(i<2){m.geometry.computeBoundingSphere();walks.push(m)}else if(i==2){m.geometry.computeBoundingSphere();tar.push(m)}scene.add(m);b.p=b.n=b.a=b.b=b.i=null}));chunks.clear();
 const box=new T.BoxGeometry(1,1,1).translate(0,.5,0),pm=new T.InstancedMesh(box,conc,pillars.length),o=new T.Object3D();pillars.forEach((p,i)=>{for(let k=-1;k<=1;k++){const l=k*Math.max(0,p[5]/2-.65);addPost(p[0]+Math.sin(p[4])*l,p[2]+Math.cos(p[4])*l,.7,p[1]+1,'pier')}o.position.set(p[0],p[1],p[2]);o.rotation.set(0,p[4],0);o.scale.set(1.3,p[3],p[5]);o.updateMatrix();pm.setMatrixAt(i,o.matrix)});pm.castShadow=pm.receiveShadow=true;pm.frustumCulled=false;scene.add(pm);
 return lamps}
