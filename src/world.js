// Loads the city data and answers "how high is the ground / which road is this / is there a wall here".
import{GATE,endAtStone}from'./gate.js';
import{shapePark}from'./park.js';
export const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
class Hash{constructor(c){this.c=c;this.m=new Map()}
 k(i,j){return i*4096+j}
 add(x0,z0,x1,z1,v){const c=this.c;for(let i=Math.floor(x0/c);i<=Math.floor(x1/c);i++)for(let j=Math.floor(z0/c);j<=Math.floor(z1/c);j++){const k=this.k(i,j);let a=this.m.get(k);a?a.push(v):this.m.set(k,[v])}}
 at(x,z){return this.m.get(this.k(Math.floor(x/this.c),Math.floor(z/this.c)))||[]}}
export const W={};
import{long,rest}from'./rest.js';
import{json,bytes,rng}from'./file.js';export{bytes,rng};
export async function load(onProgress){
 const files=['city.json','terrain.bin','roads.bin','buildings.bin','fences.bin','trees.bin'];let done=0;
 const get=async f=>{const d=f.endsWith('json')?await json('./data/'+f):await bytes('./data/'+f);onProgress(++done/files.length);return d};
 const [city,ter,roads,blds,fen,trees]=await Promise.all(files.map(get));
 Object.assign(W,city);const[CX,S]=W.pos;// how positions are packed: see tools/build_data.py
 const raw=new Uint16Array(ter),[nw,nh,ns]=W.near,[fw,fh]=W.far;
 W.H=new Float32Array(nw*nh);W.F=new Float32Array(fw*fh);
 for(let i=0;i<nw*nh;i++)W.H[i]=(raw[i]-5000)/50;
 for(let i=0;i<fw*fh;i++)W.F[i]=(raw[nw*nh+i]-5000)/50;
 // roads
 let d=new DataView(roads),o=4,n=d.getUint32(0,true);W.roads=[];W.rh=new Hash(40);
 for(let i=0;i<n;i++){if(long())await rest();const np=d.getUint16(o,true),c=d.getUint8(o+2),fl=d.getUint8(o+3),w=d.getUint16(o+4,true)/10,nm=d.getUint16(o+6,true);o+=8;
  const r={id:i,c,one:!!(fl&1),lift:!!(fl&2),w,name:W.names[nm],p:[],len:0};
  for(let k=0;k<np;k++){const x=d.getInt16(o,true)/S+CX,z=d.getInt16(o+2,true)/S,q=d.getUint16(o+4,true);o+=6;
   if(k)r.len+=Math.hypot(x-r.p[k-1].x,z-r.p[k-1].z);r.p.push({x,z,o:(q&32767)/100,j:q>>15,s:r.len})}
  if(c==1&&Math.hypot(r.p.at(-1).x-GATE.x,r.p.at(-1).z-GATE.z)<45){const q=endAtStone(r.p);if(q){r.len=0;q.forEach((e,k)=>{if(k)r.len+=Math.hypot(e.x-q[k-1].x,e.z-q[k-1].z);e.s=r.len});r.p=q;r.flush=true}}
  W.roads.push(r);
  for(let k=0;k+1<r.p.length;k++){const a=r.p[k],b=r.p[k+1],m=w/2+4;W.rh.add(Math.min(a.x,b.x)-m,Math.min(a.z,b.z)-m,Math.max(a.x,b.x)+m,Math.max(a.z,b.z)+m,{r,k,a,b})}}
 // buildings
 d=new DataView(blds);o=4;n=d.getUint32(0,true);W.blds=[];W.bh=new Hash(40);
 for(let i=0;i<n;i++){if(long())await rest();const np=d.getUint8(o),st=d.getUint8(o+1),h=d.getUint16(o+2,true)/10,nm=d.getUint16(o+4,true);o+=6;const p=[];let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;
  for(let k=0;k<np;k++){const x=d.getInt16(o,true)/S+CX,z=d.getInt16(o+2,true)/S;o+=4;p.push([x,z]);x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
  const b={id:i,st,h,name:W.names[nm],p,x0,x1,z0,z1,x:(x0+x1)/2,z:(z0+z1)/2};W.blds.push(b);W.bh.add(x0-1,z0-1,x1+1,z1+1,b)}
 d=new DataView(fen);n=d.getUint32(0,true);W.fences=[];W.fh=new Hash(40);
 for(let i=0;i<n;i++){if(long())await rest();const f=[0,2,4,6].map(k=>d.getInt16(4+i*8+k,true)/S+(k%4?0:CX));W.fences.push(f);W.fh.add(Math.min(f[0],f[2])-1,Math.min(f[1],f[3])-1,Math.max(f[0],f[2])+1,Math.max(f[1],f[3])+1,f)}
 d=new DataView(trees);n=d.getUint32(0,true);W.trees=[];
 for(let i=0;i<n;i++){const q=4+i*6;W.trees.push({x:d.getInt16(q,true)/S+CX,z:d.getInt16(q+2,true)/S,k:d.getUint8(q+4),s:d.getUint8(q+5)/100})}
 shapePark(W,height,inside,r=>{for(let k=0;k+1<r.p.length;k++){const a=r.p[k],b=r.p[k+1],m=r.w/2+4;W.rh.add(Math.min(a.x,b.x)-m,Math.min(a.z,b.z)-m,Math.max(a.x,b.x)+m,Math.max(a.z,b.z)+m,{r,k,a,b})}});
 await rest();erode();await rest();ponds();level();await rest()}
// Where two roads touch at nearly the same height they must be one surface: the smaller one takes the height of the bigger one for as long as
// they touch, then goes back to its own height at an easy slope. The map data only knows heights at a few points, which left steps and ridges
// where slip roads run into an expressway.
export function level(){const rank=W.roads.filter(r=>r.c>0).sort((a,b)=>b.c-a.c||b.w-a.w||b.len-a.len||a.id-b.id),no=new Map(rank.map((r,i)=>[r,i]));
 const surf=(a,b,t,px,pz,x,z)=>{const o=lerp(a.o,b.o,t),f=o>=.5?1:o*2;return(f<1?height(x,z)*(1-f):0)+(f>0?height(px,pz)*f:0)+o};
 // every bigger road that touches road r here: the height it has, and how deep the two overlap
 const meet=(r,R,x,z,y)=>{let sy=0,sw=0,deep=-9;const rh=r.w/2;for(const{r:q,k,a,b}of W.rh.at(x,z)){if(q===r||q.c<1||no.get(q)>R)continue;const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1e-6,t0=((x-a.x)*dx+(z-a.z)*dz)/L,t=clamp(t0,0,1),px=a.x+dx*t,pz=a.z+dz*t,d=Math.hypot(x-px,z-pz),end=t0<0&&k==0||t0>1&&k==q.p.length-2;if(d>(end?1.5:q.w/2+rh+.5))continue;const Y=surf(a,b,t,px,pz,x,z),e=Math.abs(Y-y);if(e>3.2)continue;const v=end?rh:q.w/2+rh-d,w=(v+.6)**2/(.2+e);sy+=Y*w;sw+=w;deep=Math.max(deep,v)}return sw?{y:sy/sw,deep}:null};
 for(let R=0;R<rank.length;R++){const r=rank[R],P=[];
  for(let k=0;k+1<r.p.length;k++){const a=r.p[k],b=r.p[k+1],l=b.s-a.s,n=Math.max(1,Math.ceil(l/6));P.push(a);a.old=1;for(let i=1;i<n;i++){const t=i/n;P.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),o:lerp(a.o,b.o,t),j:0,s:a.s+l*t})}}
  P.push(r.p.at(-1));r.p.at(-1).old=1;let any=false;
  // the last stretch before it runs into the bigger road
  const into=[P[0],P.at(-1)].map(p=>(meet(r,R,p.x,p.z,height(p.x,p.z)+p.o)?.deep??-9)>r.w/2?p.s:null),near=p=>into.some(s=>s!==null&&Math.abs(p.s-s)<40);
  for(const p of P){const h=height(p.x,p.z),y=h+p.o,m=meet(r,R,p.x,p.z,y);p.e=0;p.f=0;if(!m)continue;const d=y-m.y,t=m.deep>r.w/2||near(p)?2.7:.6+clamp(m.deep,0,2)*.35+clamp(m.deep-2,0,2)*.4,hi=Math.min(3.2,t*3),q=Math.abs(d);if(q>=hi)continue;const to=Math.sign(d)*Math.max(0,q-t)*hi/(hi-t);p.f=q>t?2:1;p.e=Math.max(-p.o,m.y+to-y);p.all=Math.max(-p.o,m.y-y);if(Math.abs(p.e)>.015)any=true}
  if(any){const N=P.length,F=new Float32Array(N),B=new Float32Array(N);let v=0;const run=(i,A,s)=>{const p=P[i],w=Math.sign(v)*Math.max(0,Math.abs(v)-.03*s);v=p.f==1?p.e:p.f==2?(w*p.all>0&&Math.abs(w)>Math.abs(p.e)?Math.sign(w)*Math.min(Math.abs(w),Math.abs(p.all)):p.e):w;A[i]=v};for(let i=0;i<N;i++)run(i,F,i?P[i].s-P[i-1].s:0);v=0;for(let i=N-1;i>=0;i--)run(i,B,i<N-1?P[i+1].s-P[i].s:0);
   for(let i=0;i<N;i++){const p=P[i],e=p.f==1?p.e:Math.abs(F[i])>Math.abs(B[i])?F[i]:B[i];p.ne=e}
   const keep=P.filter((p,i)=>p.old||Math.abs(p.ne)>.004||i&&Math.abs(P[i-1].ne)>.004||P[i+1]&&Math.abs(P[i+1].ne)>.004);for(const p of keep)p.o=Math.max(0,p.o+p.ne);r.p=keep}
  for(const p of r.p){delete p.old;delete p.e;delete p.f;delete p.all;delete p.ne}
  if(any){const m=r.w/2+4,old=W.rh;for(const A of touch(r))for(let i=A.length-1;i>=0;i--)if(A[i].r===r)A.splice(i,1);for(let k=0;k+1<r.p.length;k++){const a=r.p[k],b=r.p[k+1];old.add(Math.min(a.x,b.x)-m,Math.min(a.z,b.z)-m,Math.max(a.x,b.x)+m,Math.max(a.z,b.z)+m,{r,k,a,b})}}}
 // roads that carry on into each other keep one height at the joint
 const E=new Map;for(const r of rank)for(const p of[r.p[0],r.p.at(-1)]){const k=Math.round(p.x*5)+','+Math.round(p.z*5),q=E.get(k);if(q===undefined)E.set(k,p.o);else p.o=q}}
const touch=r=>{const S=new Set,m=r.w/2+4,c=W.rh.c;for(let k=0;k+1<r.p.length;k++){const a=r.p[k],b=r.p[k+1];for(let i=Math.floor((Math.min(a.x,b.x)-m)/c)-1;i<=Math.floor((Math.max(a.x,b.x)+m)/c)+1;i++)for(let j=Math.floor((Math.min(a.z,b.z)-m)/c)-1;j<=Math.floor((Math.max(a.z,b.z)+m)/c)+1;j++){const A=W.rh.m.get(W.rh.k(i,j));if(A)S.add(A)}}return S};
// Rain cuts gullies that run straight down a slope. The survey data is far too coarse to show them, so they are carved into the open
// hillsides here: ripples across the slope, their direction taken from the slope itself. Never near a road or a building.
const hs=(i,j)=>{const a=Math.sin(i*127.1+j*311.7)*43758.5453;return a-Math.floor(a)};
export function gully(x,z,dx,dz,size){const u=x/size,v=z/size,I=Math.floor(u),J=Math.floor(v);let a=0,w=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const p=u-I-i-.25-.5*hs(I+i,J+j),q=v-J-j-.25-.5*hs(J+j,I+i),k=Math.exp(-2.2*(p*p+q*q));a+=Math.cos((p*dx+q*dz)*6.283)*k;w+=k}return a/w}
// Ponds: the survey does not know they are there, so the ground is lowered under them and the water lies level in the hollow.
function ponds(){const[nw,nh,st]=W.near,[X0,,Z0]=W.box;for(const w of W.water){if(w.pool)continue;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,low=1e9;for(const[x,z]of w.p){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
  const G=[];for(let j=Math.floor((z0-Z0)/st);j<=Math.ceil((z1-Z0)/st);j++)for(let i=Math.floor((x0-X0)/st);i<=Math.ceil((x1-X0)/st);i++)if(i>=0&&j>=0&&i<nw&&j<nh&&inside(w.p,X0+i*st,Z0+j*st))G.push(j*nw+i);if(!G.length)continue;
  for(let k=0;k<w.p.length;k++){const a=w.p[k],b=w.p[(k+1)%w.p.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8)||1;for(let q=0;q<n;q++)low=Math.min(low,height(lerp(a[0],b[0],q/n),lerp(a[1],b[1],q/n)))}
  w.level=low-.12;for(const k of G){const x=X0+k%nw*st,z=Z0+Math.floor(k/nw)*st;if(!roadsAt(x,z,st).length)W.H[k]=Math.min(W.H[k],w.level-1.3)}
  // its bank cannot be ridden into
  for(let k=0;k<w.p.length;k++){const a=w.p[k],b=w.p[(k+1)%w.p.length];if(!roadsAt((a[0]+b[0])/2,(a[1]+b[1])/2,2).length&&!roadsAt(a[0],a[1],2).length)W.fh.add(Math.min(a[0],b[0])-1,Math.min(a[1],b[1])-1,Math.max(a[0],b[0])+1,Math.max(a[1],b[1])+1,[...a,...b])}
  W.trees=W.trees.filter(t=>t.x<x0||t.x>x1||t.z<z0||t.z>z1||!inside(w.p,t.x,t.z))}}
function erode(){const cut=(A,w,h,st,x0,z0,free,top)=>{const O=Float32Array.from(A);for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const k=j*w+i,gx=(O[k+1]-O[k-1])/(2*st),gz=(O[k+w]-O[k-w])/(2*st),s=Math.hypot(gx,gz),m=smooth(.10,.42,s);if(m<=0)continue;const x=x0+i*st,z=z0+j*st,f=free(x,z);if(!f)continue;const dx=-gz/s,dz=gx/s;let c=0;for(const[size,amp]of top)c+=(gully(x,z,dx,dz,size)-.35)*amp;A[k]=O[k]+c*m*f}};
 const[nw,nh,st]=W.near,[X0,X1,Z0,Z1]=W.box,clear=(x,z)=>{for(const a of[-40,0,40])for(const b of[-40,0,40])if(W.rh.at(x+a,z+b).length||W.bh.at(x+a,z+b).length)return 0;return Math.min(1,Math.min(x-X0,X1-x,z-Z0,Z1-z)/60)};cut(W.H,nw,nh,st,X0,Z0,clear,[[150,11],[70,5]]);
 const[fw,fh,fs,fx,fz]=W.far;cut(W.F,fw,fh,fs,fx,fz,(x,z)=>x>X0-fs&&x<X1+fs&&z>Z0-fs&&z<Z1+fs?0:1,[[fs*5,fs*.16],[fs*2.6,fs*.07]])}
export function height(x,z){
 const [nw,nh,st]=W.near,[X0,X1,Z0,Z1]=W.box;
 if(x<X0||x>X1||z<Z0||z>Z1){const [fw,fh,fs,fx,fz]=W.far;return cell(W.F,fw,clamp((x-fx)/fs,0,fw-1.001),clamp((z-fz)/fs,0,fh-1.001))}
 return cell(W.H,nw,clamp((x-X0)/st,0,nw-1.001),clamp((z-Z0)/st,0,nh-1.001))}
function cell(A,w,u,v){const i=u|0,j=v|0;u-=i;v-=j;const k=j*w+i,a=A[k],b=A[k+1],c=A[k+w],d=A[k+w+1];return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
// Height of the road as drawn. makeRoads() leaves the two edge heights of every drawn strip on the point it starts from (tp).
const topY=(a,b,r,t,l,x,z)=>{const p=a.tp,n=p.length/2-1,q=t*n,i=Math.min(n-1,q|0),f=q-i,w=r.w/2,u=clamp(l/w,-1,1)*.5+.5,L=lerp(p[i*2],p[i*2+2],f),R=lerp(p[i*2+1],p[i*2+3],f);let y=lerp(L,R,u)-(r.c>=2?.14:.08);
 if(Math.abs(l)>w){const o=lerp(a.o,b.o,t);if(o<.5){const e=(Math.abs(l)-w)*Math.sign(l),d=Math.hypot(b.x-a.x,b.z-a.z)||1;y+=(1-o*2)*(height(x,z)-height(x+(b.z-a.z)/d*e,z-(b.x-a.x)/d*e))}}return y};
// every road segment under or beside a point
// (`but`: a road whose neighbours are asked for; it and the footpaths are left out)
export function roadsAt(x,z,pad=0,but){const out=[];for(const s of W.rh.at(x,z)){const{a,b,r}=s;if(but&&(r===but||r.c<1))continue;const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1e-6,t0=((x-a.x)*dx+(z-a.z)*dz)/L,t=t0<0?0:t0>1?1:t0,px=a.x+dx*t,pz=a.z+dz*t,ex=x-px,ez=z-pz,m=r.w/2+pad;if(ex*ex+ez*ez>m*m*1.001+1e-6)continue;const q=Math.hypot(ex,ez);
  if(q<=r.w/2+pad){const l=Math.sqrt(L),off=lerp(a.o,b.o,t);out.push({r,a,k:s.k,t,d:q,px,pz,dx:dx/l,dz:dz/l,off,s:lerp(a.s,b.s,t),y:a.tp?topY(a,b,r,t,(x-px)*-dz/l+(z-pz)*dx/l,x,z):(off>.3?height(px,pz):height(x,z))+off})}}
 // on a slope the rounded end of one stretch sticks out over the next one: where the next one really passes, only that counts
 return out.length>1?out.filter(h=>h.t>0&&h.t<1||!out.some(o=>o.r===h.r&&o.t>0&&o.t<1&&(Math.abs(o.k-h.k)===1||Math.abs(o.s-h.s)<h.r.w+2))):out}
// how high above y the lowest bridge over this spot is (its road surface); Infinity under the open sky
export function headroom(x,z,y,pad,own){let c=Infinity;for(const h of roadsAt(x,z,pad))if(h.r!==own&&h.r.c>0&&h.off>.6&&h.y-y>2.5)c=Math.min(c,h.y-y);return c}
// is this spot in a lake, pond or river: most spots are far from all of them, which the box round each tells at once
export const wet=(x,z)=>W.water.some(w=>{let b=w.bb;if(!b){b=w.bb=[1e9,-1e9,1e9,-1e9];for(const[X,Z]of w.p){b[0]=Math.min(b[0],X);b[1]=Math.max(b[1],X);b[2]=Math.min(b[2],Z);b[3]=Math.max(b[3],Z)}}return x>=b[0]&&x<=b[1]&&z>=b[2]&&z<=b[3]&&inside(w.p,x,z)});
export const inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
// push a small disc out of buildings and compound walls
export function collide(x,z,R=.55){let hit=false;
 for(const b of W.bh.at(x,z)){const inn=inside(b.p,x,z);let best=1e9,bx=0,bz=0;for(let i=0;i<b.p.length;i++){const a=b.p[i],c=b.p[(i+1)%b.p.length],dx=c[0]-a[0],dz=c[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1e-6),0,1),px=a[0]+dx*t,pz=a[1]+dz*t,q=Math.hypot(x-px,z-pz);if(q<best){best=q;bx=px;bz=pz}}
  if(inn||best<R){const s=inn?-1:1,l=best||1e-4;const nx=(x-bx)/l*s,nz=(z-bz)/l*s;x=bx+nx*(R+.01);z=bz+nz*(R+.01);hit=true}}
 for(const f of W.fh.at(x,z)){const dx=f[2]-f[0],dz=f[3]-f[1],t=clamp(((x-f[0])*dx+(z-f[1])*dz)/(dx*dx+dz*dz||1e-6),0,1),px=f[0]+dx*t,pz=f[1]+dz*t,q=Math.hypot(x-px,z-pz);if(q<R){const l=q||1e-4;x=px+(x-px)/l*(R+.01);z=pz+(z-pz)/l*(R+.01);hit=true}}
 return{x,z,hit}}
export function shaded(x,y,z,s){for(let t=3;t<160;t+=5){const X=x+s.x*t,Y=y+s.y*t,Z=z+s.z*t;for(const b of W.bh.at(X,Z))if(Y<height(b.x,b.z)+b.h&&inside(b.p,X,Z))return 1}return 0}
export const XZ=(la,lo)=>[(lo-W.lon0)*W.kx,-(la-W.lat0)*W.kz];
