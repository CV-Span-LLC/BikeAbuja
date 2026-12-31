// Cuts the real map round the City Gate out of the city data for the opening ride (src/ridein.js) and writes public/data/opening.bin:
// the way in from the airport, past the gate and along Constitution Avenue, with its roads, ground, buildings, trees and lamps.
// Run it again after changing the map: node tools/make_opening.mjs
import{readFile,writeFile}from'node:fs/promises';
const root=new URL('../public/',import.meta.url);globalThis.fetch=async u=>new Response(await readFile(new URL(String(u).split('?')[0],root)));
const{load,W,height,roadsAt,headroom,inside}=await import('../src/world.js'),{GATE}=await import('../src/gate.js');await load(()=>{});
const R=W.roads,OX=-4000,OZ=2200,BOX=[-5600,-2200,800,3800],lerp=(a,b,t)=>a+(b-a)*t,sec=[],col={};
const put=(name,cols)=>{const n=cols[0].length;for(const c of cols){const a=new Int16Array(n);let p=0;for(let i=0;i<n;i++){const v=Math.round(c[i]);if(v<-32768||v>32767)throw Error(name+' does not fit: '+v);a[i]=v-p;p=v}sec.push(a)}col[name]=[cols.length,n]};
const X=v=>(v-OX)*8,Z=v=>(v-OZ)*8,Y=v=>v*50,within=(x,z,m=0)=>x>BOX[0]-m&&x<BOX[1]+m&&z>BOX[2]-m&&z<BOX[3]+m;
// ---- the way: big one-way roads joined end to end
const at=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)<1.6,way=[1693,1814,6255,2000,2092,1811].map(i=>R[i]);
for(let i=0;i<8;i++){const s=way[0].p[0],n=R.filter(r=>r.c>=3&&r.one&&!way.includes(r)&&at(r.p.at(-1),s)).sort((a,b)=>b.c-a.c||b.w-a.w)[0];if(!n)break;way.unshift(n)}
for(let i=0;i<20;i++){const e=way.at(-1).p.at(-1);if(e.x>-2600)break;const n=R.find(r=>r.one&&/Constitution/.test(r.name)&&!way.includes(r)&&at(r.p[0],e));if(!n)break;way.push(n)}
let P=[];for(const r of way)for(let k=0;k+1<r.p.length;k++){const a=r.p[k],b=r.p[k+1],L=b.s-a.s,m=Math.max(1,Math.round(L/2));for(let q=0;q<m;q++){const t=q/m;P.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),w:r.w,r})}}
P=P.filter(p=>within(p.x,p.z,-120));
// the rider keeps to the right hand lane; bends are eased the way a rider would take them
const ease=(k,n)=>{const w=[];for(let j=-n;j<=n;j++)w.push(Math.exp(-((j/n*2)**2)));return P.map((_,i)=>{let s=0,q=0;for(let j=-n;j<=n;j++){const p=P[Math.min(P.length-1,Math.max(0,i+j))];s+=p[k]*w[j+n];q+=w[j+n]}return s/q})};
{const x=ease('x',4),z=ease('z',4),w=ease('w',18);P.forEach((p,i)=>{const a=Math.max(0,i-2),b=Math.min(P.length-1,i+2),dx=x[b]-x[a],dz=z[b]-z[a],l=Math.hypot(dx,dz)||1,o=w[i]/2-1.9;p.X=x[i]-dz/l*o;p.Z=z[i]+dx/l*o});P.forEach(p=>{p.x=p.X;p.z=p.Z});const x2=ease('x',5),z2=ease('z',5);P.forEach((p,i)=>{p.x=x2[i];p.z=z2[i]})}
const ids=new Set(way.map(r=>r.id));P.forEach(p=>{let b=null;for(const h of roadsAt(p.x,p.z,2.5))if(ids.has(h.r.id)&&(!b||h.d<b.d))b=h;p.y=b?b.y+.17:height(p.x,p.z)+.17});{const y=ease('y',3);P.forEach((p,i)=>p.y=y[i])}
put('way',[P.map(p=>(p.x-OX)*16),P.map(p=>(p.z-OZ)*16),P.map(p=>Y(p.y))]);
const off=(x,z)=>{let m=1e9;for(let i=0;i<P.length;i+=6)m=Math.min(m,(P[i].x-x)**2+(P[i].z-z)**2);return Math.sqrt(m)};
// ---- ground: 20 m squares here, 200 m squares for the hills far off
const[nw,,st]=W.near,[BX,,BZ]=W.box,i0=(BOX[0]-BX)/st,j0=(BOX[2]-BZ)/st,gw=(BOX[1]-BOX[0])/st+1,gh=(BOX[3]-BOX[2])/st+1,g=[];for(let j=0;j<gh;j++)for(let i=0;i<gw;i++)g.push(Y(W.H[(j+j0)*nw+i+i0]));put('ground',[g]);
const[fw,fh,fs,fx,fz]=W.far,f=[];for(let j=0;j<fh;j++)for(let i=0;i<fw;i++){const x=fx+i*fs,z=fz+j*fs;f.push(Y(height(x,z)))}put('hills',[f]);
// ---- roads, heights as the city levels them. Far from the ride only the bigger ones
// `m`: 1, 2 an edge that lies open to another road on the left, right; 4 a bridge from here on; 8 room for a pillar
const pts=[[],[],[],[],[]],heads=[[],[],[],[]],side=(r,p,rx,rz,s)=>{const x=p.x+rx*r.w/2*s,z=p.z+rz*r.w/2*s;return roadsAt(x,z,1.1).some(h=>h.r!==r&&h.r.c>0&&Math.abs(h.off-p.o)<1.2)};
for(const r of R){if(r.c<1)continue;let run=[];const end=()=>{if(run.length>1){heads[0].push(run.length);heads[1].push(r.c);heads[2].push(r.w*10);heads[3].push((r.one?1:0)+(r.lift?2:0)+(r.dirt?4:0));for(const p of run){pts[0].push(X(p.x));pts[1].push(Z(p.z));pts[2].push(p.o*100);pts[3].push(p.s*4%32000);pts[4].push(p.m)}}run=[]};
 const Q=[];r.p.forEach((a,k)=>{const b=r.p[k+1];if(!b)return Q.push({...a});const l=b.s-a.s,near=off(a.x,a.z)<450,m=a.o>.4||b.o>.4||near&&r.c>=3?Math.max(1,Math.ceil(l/9)):1;for(let i=0;i<m;i++){const t=i/m;Q.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),o:lerp(a.o,b.o,t),s:a.s+l*t})}});
 Q.forEach((p,i)=>{const a=Q[Math.max(0,i-1)],b=Q[Math.min(Q.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,rx=-(b.z-a.z)/l,rz=(b.x-a.x)/l,n=Q[i+1];p.m=0;if(!within(p.x,p.z))return;if(side(r,p,rx,rz,-1))p.m|=1;if(side(r,p,rx,rz,1))p.m|=2;
  if(p.o>.45){let br=r.lift;if(!br&&n&&Math.max(p.o,n.o)>3.6)for(const t of[0,.5,1])for(const s of[-1,0,1]){const o=lerp(p.o,n.o,t);if(o>3.6&&roadsAt(lerp(p.x,n.x,t)+rx*r.w/2*s,lerp(p.z,n.z,t)+rz*r.w/2*s,.6).some(h=>h.r!==r&&h.r.c>=2&&o-h.off>3.4))br=true}if(br){p.m|=4;if(r.lift&&i%3==1&&!roadsAt(p.x,p.z,1.5).some(h=>h.r!==r&&h.off<2))p.m|=8}}});
 Q.forEach((p,i)=>{const near=within(p.x,p.z)&&(r.c>=3||off(p.x,p.z)<700);if(near){const q=run.at(-1),n=Q[i+1];
   // a point that lies on the straight between its neighbours is not needed
   if(q&&n&&p.o<.4&&n.o<.4&&q.o<.4&&Math.abs(q.o+n.o-2*p.o)<.02&&n.m==p.m&&q.m==p.m&&within(n.x,n.z)){const L=Math.hypot(n.x-q.x,n.z-q.z)||1,d=Math.abs((p.x-q.x)*(n.z-q.z)-(p.z-q.z)*(n.x-q.x))/L;if(d<.06&&L<60)return}run.push(p)}else end()});end()}
put('roads',heads);put('points',pts);
// ---- buildings as boxes: all of them near the ride, the tall ones all the way to the city
const B=[[],[],[],[],[],[],[]];for(const b of W.blds){const n=b.p.length;if(n<3)continue;const d=off(b.x,b.z);if(!(within(b.x,b.z)&&d<1500||b.h>=13&&b.x>BOX[0]&&b.x<90&&b.z>-900&&b.z<3800))continue;
 let best=null;for(let i=0;i<n;i++){const a=b.p[i],c=b.p[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<1)continue;const ux=(c[0]-a[0])/l,uz=(c[1]-a[1])/l;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const[x,z]of b.p){const u=x*ux+z*uz,v=-x*uz+z*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}const A=(u1-u0)*(v1-v0);if(!best||A<best.A)best={A,x:(u0+u1)/2*ux-(v0+v1)/2*uz,z:(u0+u1)/2*uz+(v0+v1)/2*ux,w:u1-u0,d:v1-v0,a:Math.atan2(-uz,ux)}}
 if(!best||best.A<30||W.stadium.some(s=>inside(s,b.x,b.z)))continue;const q=[X(best.x),Z(best.z),best.w*8,best.d*8,best.a*5000,b.h*50,Y(Math.min(height(best.x,best.z),...b.p.map(p=>height(...p))))];if(q.some(v=>Math.abs(v)>32767))continue;q.forEach((v,i)=>B[i].push(v))}
{const b=W.landmarks['Nigerian National Petroleum Cooperation Towers'][0],xs=b.map(p=>p[0]),zs=b.map(p=>p[1]),mx=(Math.min(...xs)+Math.max(...xs))/2,mz=(Math.min(...zs)+Math.max(...zs))/2;for(const u of[-34,34])for(const v of[-34,34])[X(mx+u),Z(mz+v),44*8,44*8,0,50*50,Y(height(mx,mz))].forEach((q,i)=>B[i].push(q))}
put('houses',B);
// ---- trees and lamps
const s=Math.sin(GATE.a),c=Math.cos(GATE.a),plaza=(x,z)=>{const dx=x-GATE.x,dz=z-GATE.z,u=dx*c-dz*s,v=dx*s+dz*c;return Math.hypot(u,v-6)<39||v>0&&v<80&&Math.abs(u)<17};
const t=W.trees.filter((t,i)=>{if(!within(t.x,t.z)||plaza(t.x,t.z))return false;const d=off(t.x,t.z);return d>2.4&&(d<420||(d<1100&&i%2==0))});put('trees',[t.map(t=>X(t.x)),t.map(t=>Z(t.z)),t.map(t=>t.k),t.map(t=>t.s*100)]);
const L=[[],[],[],[]];for(const r of R){if(r.c<3||r.len<24)continue;for(let d=12+r.id%7;d<r.len-6;d+=34){let k=0;while(k<r.p.length-2&&r.p[k+1].s<d)k++;const a=r.p[k],b=r.p[k+1],u=(d-a.s)/((b.s-a.s)||1),l=Math.hypot(b.x-a.x,b.z-a.z)||1,rx=-(b.z-a.z)/l,rz=(b.x-a.x)/l,o=lerp(a.o,b.o,u),e=r.w/2+(o>.5?.1:1.1),x=lerp(a.x,b.x,u)+rx*e,z=lerp(a.z,b.z,u)+rz*e;
 if(!within(x,z)||off(x,z)>900||off(x,z)<1.6||headroom(x,z,height(x,z)+o,1,r)<11||roadsAt(x,z,o>.5?-.2:.3).some(h=>h.r!==r&&h.r.c>0&&Math.abs(h.off-o)<3))continue;L[0].push(X(x));L[1].push(Z(z));L[2].push(Math.atan2(-rx,-rz)*5000);L[3].push(Y(height(x,z)+o))}}put('lamps',L);
// ---- landmarks the ride passes or heads for
const obb=p=>{let best=null;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1)continue;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const[x,z]of p){const u=x*ux+z*uz,v=-x*uz+z*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}const A=(u1-u0)*(v1-v0);if(!best||A<best.A)best={A,x:(u0+u1)/2*ux-(v0+v1)/2*uz,z:(u0+u1)/2*uz+(v0+v1)/2*ux,a:(u1-u0)/2,b:(v1-v0)/2,r:-Math.atan2(uz,ux)}}delete best.A;return{...best,y:height(best.x,best.z)}};
const S=obb(W.stadium.flat());S.a=Math.min(S.a,142);S.b=Math.min(S.b,134);const mark=Object.fromEntries(Object.entries(W.landmarks).map(([k,v])=>[k,obb(v[0])]));
const w=(u,v)=>[GATE.x+u*c+v*s,GATE.z-u*s+v*c],poles=[];for(let i=0;i<74;i++){const t=i/73*4.5-2.25,u=Math.sin(t)*37.5,v=6-Math.cos(t)*37.5,[x,z]=w(u,v);if(!roadsAt(x,z,1.4).length)poles.push([u,height(x,z)-height(GATE.x,GATE.z)-.06,v])}
let path=38;while(path<100&&!roadsAt(...w(0,path),-.2).some(h=>h.r.c>1))path++;
const head={v:1,poles,path,o:[OX,OZ],near:[gw,gh,st,BOX[0],BOX[2]],far:[fw,fh,fs,fx,fz],gate:{x:GATE.x,z:GATE.z,a:GATE.a,y:height(GATE.x,GATE.z)+.06},stadium:S,mark,col};
let j=JSON.stringify(head,(k,v)=>typeof v=='number'?+v.toFixed(3):v);while((j.length+4)%2)j+=' ';const h=Buffer.alloc(4);h.writeUInt32LE(j.length);const out=Buffer.concat([h,Buffer.from(j),...sec.map(a=>Buffer.from(a.buffer))]);await writeFile(new URL('data/opening.bin',root),out);
let len=0,gate=[1e9,0];P.forEach((p,i)=>{if(i)len+=Math.hypot(p.x-P[i-1].x,p.z-P[i-1].z);const d=Math.hypot(p.x-GATE.x,p.z-GATE.z);if(d<gate[0])gate=[d,len]});
const{gzipSync}=await import('node:zlib');console.log('opening.bin',out.length,'zipped',gzipSync(out).length,JSON.stringify(col),'way',Math.round(len),'m, gate',gate.map(Math.round).join(' m away at '),'\n',way.map(r=>r.id+' '+r.name).join(' > '),'\n',Object.keys(mark).join(', '));
