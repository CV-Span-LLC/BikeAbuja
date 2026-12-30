// The two buses, drawn here from photographs: a low-floor city bus with three double doors, and a Toyota Coaster with rack, ladder and snorkel.
// A body is a sheet wrapped round the bus: columns round the outline, rows up the height, with a line of the sheet on every edge of a window,
// door or lamp, so each patch can be paint, glass or black. Part kinds are those of cars.js: 1 tyre, 2 rim, 3 matt black, 4 paint, 7 chrome, 9 plate, 12 glass, 13 lamp, 14 load.
import * as T from 'three';
import{mergeGeometries}from'three/addons/utils/BufferGeometryUtils.js';
const lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>v<a?a:v>b?b:v,ss=t=>{t=cl(t,0,1);return t*t*(3-2*t)},B=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
const lin=K=>y=>{if(y<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(y<=K[i][0]){const t=(y-K[i-1][0])/(K[i][0]-K[i-1][0]);return lerp(K[i-1][1],K[i][1],t)}return K.at(-1)[1]};
const BLACK='#0e1012',GLASS=[12,'#ffffff'],PAINT=[4,'#ffffff'],TRIM=[3,BLACK],RUBBER=[3,'#17191b'];
const SPEC={
 citybus:{L:10.9,W:2.52,H:3.02,r:.48,wf:2.75,wr:-3.05,cx:1.10,belt:1.18,sill:.30,rc:.42,rb:.22,bow:.16,kz:4.2,arch:.60,
  rows:[.30,.40,.52,.70,.90,1.05,1.18,1.26,1.55,1.95,2.18,2.24,2.42,2.52,2.66],roof:[[2.80,.05],[2.90,.12],[2.97,.24],[3.00,.42]],
  tum:lin([[.3,.03],[.6,0],[1.2,0],[2.66,.045]]),rake:lin([[.3,.04],[.6,0],[1.2,.03],[2.6,.22],[3.02,.38]]),lean:lin([[.3,.05],[1,0],[3,.10]]),
  // right-hand side: doors; left-hand side: windows all along. [from, to]
  door:[[3.62,4.92],[-.75,.60],[-4.92,-3.98]],win:[[[1.98,3.42],[.72,1.90],[-2.05,-.87],[-3.86,-2.15]],[[3.62,4.95],[2.12,3.5],[.62,2.0],[-.88,.5],[-2.38,-1.0],[-3.88,-2.5],[-4.98,-4.0]]],y0:1.26,y1:2.52,vent:2.21,
  cab:{rows:[3.55,1.6,-.4,-2.4],dash:4.6,back:-4.8,bl:1.62},
  side(s,z,y,S){const D=s<0?S.door.find(d=>z>d[0]&&z<d[1]):null;if(D){if(y<.38)return RUBBER;const m=(D[0]+D[1])/2,q=Math.min(Math.abs(z-D[0]),Math.abs(z-D[1])),c=Math.abs(z-m);return y>.44&&y<2.5&&q>.055&&c>.05?GLASS:TRIM}
   if(y<S.belt)return y<.36?RUBBER:PAINT;if(y>2.60)return[4,'#ffffff'];const w=S.win[s<0?0:1].find(w=>z>w[0]&&z<w[1]);return w&&y>S.y0&&y<S.y1&&Math.abs(y-S.vent)>.03?GLASS:TRIM},
  front(x,y,a){if(y<.36)return RUBBER;if(y<1.18)return PAINT;if(y>2.60)return a>1.2?PAINT:TRIM;return y>1.26&&y<2.42&&a<1.02?GLASS:TRIM},
  back(x,y,a){if(y<.36)return RUBBER;return y>1.55&&y<2.42&&Math.abs(x)<1.0&&!a?GLASS:y>1.18&&y<2.60&&!a&&Math.abs(x)<1.06?TRIM:PAINT}},
 coaster:{L:6.99,W:2.04,H:2.50,r:.385,wf:2.08,wr:-1.86,cx:.84,belt:1.30,sill:.36,rc:.30,rb:.20,bow:.10,kz:1.5,arch:.50,
  rows:[.36,.44,.60,.78,.95,1.12,1.30,1.36,1.60,1.90,2.02,2.08],roof:[[2.20,.05],[2.32,.11],[2.40,.20],[2.44,.34]],
  tum:lin([[.36,.03],[.7,0],[1.3,.01],[2.08,.075]]),rake:lin([[.36,.05],[.55,0],[1.0,.05],[1.3,.13],[2.05,.62],[2.5,.80]]),lean:lin([[.4,.05],[.9,0],[2.5,.10]]),
  door:[[.48,1.22]],win:[[[1.42,2.62],[-.62,.36],[-1.72,-.70],[-3.06,-1.80]],[[1.42,2.62],[.42,1.34],[-.62,.34],[-1.72,-.70],[-3.06,-1.80]]],y0:1.36,y1:2.02,
  cab:{rows:[1.55,.45,-.65,-1.8],dash:2.55,back:-3.1,bl:1.42},
  side(s,z,y,S){const D=s<0?S.door.find(d=>z>d[0]&&z<d[1]):null;if(D&&y<2.05){const m=(D[0]+D[1])/2,c=Math.abs(z-m),q=Math.min(Math.abs(z-D[0]),Math.abs(z-D[1]));return q<.03||c<.018?RUBBER:y>1.12&&y<2.02&&c>.07&&q>.08?GLASS:PAINT}
   if(y<.42)return RUBBER;const w=S.win[s<0?0:1].find(w=>z>w[0]&&z<w[1]);if(w&&y>S.y0&&y<S.y1)return GLASS;return y>S.belt&&y<2.08&&z<2.7&&z>-3.1&&!(D||z<1.42&&z>1.30)?TRIM:PAINT},
  front(x,y,a){if(y<.42)return RUBBER;return y>1.30&&y<2.02&&a<1.05?GLASS:y>1.24&&y<2.08&&a<1.2?TRIM:PAINT},
  back(x,y,a){if(y<.42)return RUBBER;return y>1.36&&y<1.90&&Math.abs(x)<.78&&!a?GLASS:y>1.30&&y<2.02&&Math.abs(x)<.86&&!a?TRIM:PAINT}}};
// the sheet: columns go once round, seen from above anticlockwise from the middle of the front
function sheet(S,li){const hw=S.W/2,hl=S.L/2,near=(a,m=.02)=>a.sort((p,q)=>p-q).filter((v,i)=>!i||v-a[i-1]>m),nc=li>1?2:li?3:7,col=[];
 const zcuts=s=>{const a=[-hl+S.rb,hl-S.rc],f=li>1?.0:.055;for(const w of S.win[s<0?0:1])a.push(...w);if(s<0)for(const d of S.door){const m=(d[0]+d[1])/2;a.push(...d);if(li<2)a.push(d[0]+(S.L>8?.055:.03),d[1]-(S.L>8?.055:.03),m-(S.L>8?.05:.018),m+(S.L>8?.05:.018));if(S.L<8&&li<2)a.push(d[0]+.08,d[1]-.08,m-.07,m+.07)}
  for(const z of[S.wf,S.wr])for(let i=0,n=li>1?4:li?6:14;i<=n;i++)a.push(z-Math.cos(i/n*Math.PI)*S.arch);if(!li)for(let z=-hl+.5;z<hl-.4;z+=.55)a.push(z);return near(a.filter(z=>z>=-hl+S.rb-.001&&z<=hl-S.rc+.001),.012)};
 const xs=li>1?[-.98,0,.98]:[-1,-.94,-.8,-.55,-.28,0,.28,.55,.8,.94,1];
 // front, left side backwards, back, right side forwards
 const fx=S.W/2-S.rc,bx=S.W/2-S.rb;for(const q of xs)col.push({k:'F',x:q*fx,a:0});for(let i=1;i<nc;i++)col.push({k:'F',s:1,a:i/nc*Math.PI/2});for(const z of zcuts(1).reverse())col.push({k:'S',s:1,z});for(let i=1;i<nc;i++)col.push({k:'B',s:1,a:(1-i/nc)*Math.PI/2});for(const q of[...xs].reverse())col.push({k:'B',x:q*bx,a:0});for(let i=1;i<nc;i++)col.push({k:'B',s:-1,a:i/nc*Math.PI/2});for(const z of zcuts(-1))col.push({k:'S',s:-1,z});for(let i=1;i<nc;i++)col.push({k:'F',s:-1,a:(1-i/nc)*Math.PI/2});
 const top=S.rows.at(-1),rows=[...S.rows.map(y=>({y,i:S.tum(y),c:1})),...S.roof.map(([y,i])=>({y,i:S.tum(top)+i,c:1})),{y:S.H-.005,i:S.tum(top)+S.roof.at(-1)[1],c:.55},{y:S.H,i:S.tum(top)+S.roof.at(-1)[1],c:0}];
 const at=(c,r)=>{let y=r.y;const h=hw-r.i,up=y>top?r.i-S.tum(top):0,zf=hl-S.rake(Math.min(y,top))-up*1.1-(y>top?S.rake(y)-S.rake(top):0),zb=-hl+S.lean(y)+up;let x,z;
  if(c.k=='S'){x=c.s*h;const a=hl-S.rc;z=c.z>S.kz?S.kz+(c.z-S.kz)*(zf-S.rc-S.kz)/(a-S.kz):c.z<-hl+1?lerp(zb+S.rb,-hl+1,(c.z+hl-S.rb)/(1-S.rb)):c.z;if(y<S.belt){let b=S.sill;for(const w of[S.wf,S.wr]){const d=Math.abs(c.z-w);if(d<S.arch-1e-4)b=Math.max(b,S.r+Math.sqrt(S.arch*S.arch-d*d))}b=Math.min(b,S.belt-.06);y=b+(y-S.sill)*(S.belt-b)/(S.belt-S.sill)}}
  else{const f=c.k=='F',R=f?S.rc:S.rb,b=f?S.bow:.03,e=f?zf:zb,d=f?1:-1;if(!c.a){x=cl(c.x,-(h-R),h-R)*1;x=c.x/(hw-R)*(h-R);z=e-d*b*(x/h)**2*(f?1:1)}else{x=c.s*(h-R+R*Math.sin(c.a));z=e-d*(R*(1-Math.cos(c.a))*(1-b*.0)+b*lerp(((h-R)/h)**2,0,ss(c.a/1.571)))}}
  if(r.c<1){x*=r.c;z*=r.c<.1?r.c+.0:lerp(1,r.c,.35)}return[x,y,z]};
 return{col,rows,at}}
export function makeBus(k,skin,alloy,LOAD){const S=SPEC[k],tex=signs(k),geos=[0,1,2].map(li=>body(k,S,li,alloy,LOAD)),D={L:S.L,W:S.W,H:S.H,r:S.r,wf:S.wf,wr:S.wr,inset:S.W/2-S.cx,shoulder:.98,sill:.3,belt:[[-6,S.belt],[6,S.belt]],cab:S.cab,dust:k=='coaster'?.7:.45,drl:.9},px=(r,g,b)=>{const t=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return t};
 return{mat:skin(D,tex,px(0,0,0),px(160,160,160)),geo:geos[0],far:geos[1],tiny:geos[2],S:D}}
function signs(k){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d'),city=k=='citybus',t=(s,x,y,p,f,w=900)=>{g.fillStyle=f;g.font=`800 ${p}px "Arial Narrow",Arial,sans-serif`;g.fillText(s,x,y,w)};g.fillStyle='#0a0b0c';g.fillRect(0,0,1024,512);g.textAlign='center';g.textBaseline='middle';
 if(city){t('07  MABUSHI – CBD',512,68,104,'#ffab2e');g.globalCompositeOperation='destination-over';g.globalCompositeOperation='source-over';g.fillStyle='rgba(10,11,12,.55)';for(let i=0;i<1024;i+=7)g.fillRect(i,0,1.6,128);for(let i=0;i<128;i+=7)g.fillRect(0,i,1024,1.6);g.fillStyle='#ffffff';g.fillRect(0,132,1024,124);t('ABUJA CITY BUS',512,196,96,'#14171a')}
 else{g.fillStyle='#f4f1e6';g.fillRect(0,0,1024,128);t('NYANYA – BERGER – MABUSHI',512,66,82,'#b3151b');g.fillStyle='#f2f1ec';g.fillRect(0,132,1024,124);t('SAFE JOURNEY',512,196,92,'#1c5a9a')}
 // the maker's mark on the nose, light on dark
 g.fillStyle='#d9dde0';g.fillRect(0,260,256,252);const q=new T.CanvasTexture(c);q.colorSpace=T.SRGBColorSpace;q.anisotropy=8;return q}
function body(k,S,li,alloy,LOAD){const{col,rows,at}=sheet(S,li),NC=col.length,NR=rows.length,P=[];for(const c of col)P.push(rows.map(r=>at(c,r)));
 // smooth normals from the whole sheet, so that patches of glass and paint share one surface
 const nrm=(i,j)=>{const a=P[(i+1)%NC][j],b=P[(i+NC-1)%NC][j],c=P[i][Math.min(NR-1,j+1)],d=P[i][Math.max(0,j-1)],u=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],v=[c[0]-d[0],c[1]-d[1],c[2]-d[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);if(j==NR-1||l<1e-6)return[0,1,0];const s=n[0]*P[i][j][0]+n[2]*P[i][j][2]+n[1]*.3<0?-1:1;return n.map(q=>q/l*s)};
 const N=P.map((_,i)=>rows.map((_,j)=>nrm(i,j))),pos=[],nor=[],uv=[],co=[],ix=[],C=new T.Color;
 for(let i=0;i<NC;i++){const i2=(i+1)%NC,a=col[i],b=col[i2];for(let j=0;j<NR-1;j++){const y=(rows[j].y+rows[j+1].y)/2;let K;if(rows[j+1].y>S.rows.at(-1))K=[4,k=='citybus'?'#ffffff':'#ffffff'];
   else if(a.k=='S'&&b.k=='S')K=S.side(a.s,(a.z+b.z)/2,y,S);else{const q=a.k=='S'?b:b.k=='S'?a:a.a>=b.a?a:b,o=q===a?b:a,an=a.k=='S'||b.k=='S'?(q.a+Math.PI/2)/2:(a.a+b.a)/2;K=(q.k=='F'?S.front:S.back)(a.a||b.a||a.k=='S'||b.k=='S'?S.W/2*(q.s||1):(a.x+b.x)/2,y,an)}
   if(k=='citybus'&&y>2.6&&K[0]==4)K=[3,'#d9dcdc'];C.set(K[1]);const n=pos.length/3;for(const[p,q]of[[i,j],[i2,j],[i,j+1],[i2,j+1]]){pos.push(...P[p][q]);nor.push(...N[p][q]);uv.push(-1-K[0],0);co.push(C.r,C.g,C.b)}const A=P[i][j],E=P[i2][j],F=P[i][j+1],u=[E[0]-A[0],E[1]-A[1],E[2]-A[2]],v=[F[0]-A[0],F[1]-A[1],F[2]-A[2]],w=N[i][j],cr=(u[1]*v[2]-u[2]*v[1])*w[0]+(u[2]*v[0]-u[0]*v[2])*w[1]+(u[0]*v[1]-u[1]*v[0])*w[2];cr>=0?ix.push(n,n+1,n+2,n+1,n+3,n+2):ix.push(n,n+2,n+1,n+1,n+2,n+3)}}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(co,3));g.setAttribute('aW',new T.BufferAttribute(new Float32Array(pos.length/3*4),4));g.setIndex(ix);
 const ex=[g],add=(e,c,kd,ux,wh)=>{const m=e.attributes.position.count,q=new T.Color(c),a=new Float32Array(m*3),u=e.attributes.uv;for(let i=0;i<m;i++){a.set([q.r,q.g,q.b],i*3);if(ux==2);else if(ux)u.setX(i,-10-u.getX(i));else u.setXY(i,-1-kd,0)}e.setAttribute('color',new T.BufferAttribute(a,3));const w=new Float32Array(m*4);if(wh)for(let i=0;i<m;i++)w.set(wh,i*4);e.setAttribute('aW',new T.BufferAttribute(w,4));if(!e.index)e.setIndex([...Array(m).keys()]);for(const n in e.attributes)if(!/^(position|normal|uv|color|aW)$/.test(n))e.deleteAttribute(n);ex.push(e)};
 // where the skin of the front, back and sides lies
 const F=(x,y)=>at({k:'F',x:cl(x,-S.W/2+S.rc,S.W/2-S.rc),a:0},{y,i:S.tum(y),c:1})[2],R=(x,y)=>-S.L/2+S.lean(y)+.03*(x/S.W*2)**2,X=y=>S.W/2-S.tum(y),n=li>1?6:li?10:22,cyl=(r,h,x,y,z,ax='x',r2=r,m=n)=>{const q=new T.CylinderGeometry(r2,r,h,m);ax=='x'?q.rotateZ(-Math.PI/2):ax=='z'?q.rotateX(Math.PI/2):0;return q.translate(x,y,z)},rod=(a,b,r,c,kd=3)=>{const A=new T.Vector3(...a),D=new T.Vector3(...b),d=D.clone().sub(A),q=new T.CylinderGeometry(r,r,d.length(),li?5:9);q.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);add(q,c,kd)};
 const pic=(p,r)=>{const q=new T.BufferGeometry;q.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));q.setAttribute('uv',new T.Float32BufferAttribute([r[0],r[1],r[2],r[1],r[2],r[3],r[0],r[3]],2));q.setIndex([0,1,2,0,2,3]);q.computeVertexNormals();add(q,'#ffffff',0,2)};
 const city=k=='citybus',hw=S.W/2;
 // under the floor, the wheel houses, the wheels
 add(B(S.W-.3,.45,S.L-.5,0,.55,0),'#08090a',3);{const y=S.sill+.05,a=S.arch,e=S.L/2-.10;for(const[p,q]of[[-e,S.wr-a],[S.wr+a,S.wf-a],[S.wf+a,e-.12]])add(B(S.W-.07,.03,q-p,0,y,(p+q)/2),'#08090a',3)}for(const[z,f]of[[S.wf,1],[S.wr,0]])for(const s of[-1,1]){const wh=[S.r,z,f,1],r=S.r,put=q=>q.rotateZ(-Math.PI/2*s).translate(s*S.cx,r,z),V=(a,b)=>new T.Vector2(a,b),sg=li>1?10:li?16:34,rr=r*.60;
  if(li<2){add(new T.CylinderGeometry(S.arch+.01,S.arch+.01,.62,li?12:24,1,true).rotateZ(Math.PI/2).scale(-1,1,1).translate(s*(hw-.33),r,z),'#070808',3);add(new T.CircleGeometry(S.arch,li?12:24).rotateY(s*Math.PI/2).translate(s*(hw-.62),r,z),'#070808',3);add(new T.TorusGeometry(S.arch+.012,.022,li?4:6,li?12:26,Math.PI).rotateY(Math.PI/2).translate(s*(hw-.004),r,z),'#121416',3)}
  add(put(new T.LatheGeometry([V(rr,-.15),V(r*.95,-.15),V(r,-.11),V(r,.10),V(r*.985,.13),V(r*.90,.145),V(rr*1.03,.135),V(rr,.11)],sg)),'#101011',1,0,wh);
  add(put(new T.LatheGeometry([V(rr,.12),V(rr*.97,.128),V(rr*.92,.09),V(rr*.88,.0),V(rr*.45,f?.05:-.05),V(rr*.40,f?.11:.0),V(rr*.30,f?.13:.02),V(.001,f?.14:.03)],sg)),city?'#8b9094':'#c9ccce',2,0,wh);
  if(li<2)for(let i=0,m=city?10:6;i<m;i++){const a=i/m*6.2832,q=rr*.60;add(put(new T.CylinderGeometry(.016,.016,.05,6).translate(Math.cos(a)*q*.62,f?.12:.0,Math.sin(a)*q*.62)),'#5b6064',2,0,wh);if(!li)add(put(new T.CircleGeometry(rr*.085,10).rotateX(-Math.PI/2).translate(Math.cos(a+.3)*rr*.72,f?.045:.0,Math.sin(a+.3)*rr*.72)),'#0c0d0e',3,0,wh)}}
 // lamps
 const disc=(x,y,r,c,kd,z=F(x,y)+.016,d=1)=>add(new T.CircleGeometry(r,li?8:20).rotateY(d<0?Math.PI:0).translate(x,y,z),c,kd),slab=(x0,x1,y0,y1,e,c,kd,d=1)=>{const f=d>0?F:R,p=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>[x,y,f(x,y)+d*e]);if(d<0)p.reverse();const q=new T.BufferGeometry;q.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));q.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));q.setIndex([0,1,2,0,2,3]);q.computeVertexNormals();add(q,c,kd)};
 const plate=(y,d)=>{const z=d>0?F(0,y)+.03:R(0,y)-.03;add(B(.40,.20,.02,0,y,z-.008*d),'#141414',3);const e=new T.PlaneGeometry(.37,.18);if(d<0)e.rotateY(Math.PI);add(e.translate(0,y,z+.006*d),'#ffffff',9,1)};
 if(city){// a grey cluster with a stack of round lamps in each corner of the nose
  for(const s of[-1,1]){const p=[[.62,.50],[.80,.46],[.845,.80],[.80,1.02],[.70,1.05],[.66,.80]].map(([x,y])=>[s*x,y]);if(s<0)p.reverse();const q=new T.ShapeGeometry(new T.Shape(p.map(a=>new T.Vector2(...a)))),A=q.attributes.position;for(let i=0;i<A.count;i++)A.setZ(i,F(A.getX(i),A.getY(i))+.012);q.computeVertexNormals();add(q,'#8d9398',3);if(li<2){[[.735,.96,.052,'#d9641a'],[.745,.84,.066,'#f6f9fa'],[.745,.69,.066,'#f6f9fa'],[.72,.56,.045,'#f2f2ea']].forEach(([x,y,r,c])=>{disc(s*x,y,r*1.22,'#2a2f33',3,F(s*x,y)+.018);disc(s*x,y,r,c,13,F(s*x,y)+.026)});disc(s*.52,.47,.05,'#f2f2ea',13);disc(s*.40,.47,.045,'#8e0b0b',3)}else disc(s*.745,.78,.1,'#f6f9fa',13,F(s*.745,.78)+.03);
   slab(s>0?.80:-1.04,s>0?1.04:-.80,.72,1.12,.02,'#8e0b0b',13,-1);if(li<2){slab(s>0?.80:-1.04,s>0?1.04:-.80,1.13,1.24,.021,'#d9641a',13,-1);slab(s>0?.80:-1.04,s>0?1.04:-.80,.62,.71,.021,'#c9cdd0',13,-1)}}
  // folds in the nose panel, the star, the seam of the bumper
  if(li<2){for(const y of[.60,1.10])for(let i=0;i<8;i++){const a=-.60+i*.15;slab(a,a+.151,y,y+.012,.006,'#1a1c1e',3)}const Y=.90,z=F(0,Y)+.03;add(new T.TorusGeometry(.115,.012,8,30).translate(0,Y,z),'#dfe3e5',7);for(let i=0;i<3;i++){const a=Math.PI/2+i*2.0944;rod([0,Y,z],[Math.cos(a)*.112,Y+Math.sin(a)*.112,z],.010,'#dfe3e5',7)}}
  plate(.50,1);plate(.92,-1);
  // engine grille and seams at the back
  if(li<2){for(let i=0;i<6;i++)slab(-.55,.55,.60+i*.036,.618+i*.036,.012,'#101214',3,-1);slab(-.72,.72,1.13,1.142,.008,'#1a1c1e',3,-1)}
  // destination boards: front, right side, back
  {const f=(x,y)=>F(x,y)+.014;pic([[-.84,2.445,f(-.84,2.445)],[.84,2.445,f(.84,2.445)],[.84,2.645,f(.84,2.645)],[-.84,2.645,f(-.84,2.645)]],[0,.75,1,1]);const x=-X(2.4)-.012;pic([[x,2.24,2.05],[x,2.24,3.35],[x,2.40,3.35],[x,2.40,2.05]],[0,.75,1,1]);pic([[.5,2.44,R(.5,2.5)-.02],[-.5,2.44,R(.5,2.5)-.02],[-.5,2.58,R(.5,2.5)-.02],[.5,2.58,R(.5,2.5)-.02]],[0,.75,1,1])}
  // the name along the roof edge
  for(const s of[-1,1]){const x=s*(X(2.7)+.012),a=s>0?1.6:-1.9,b=s>0?-1.0:.7;pic([[x,2.655,a],[x,2.655,b],[s*(X(2.66)-.03),2.795,b],[s*(X(2.66)-.03),2.795,a]],[.02,.515,.98,.735])}
  if(li<2){// the pod with the air conditioning, hatches
   for(const[z,l,h]of[[1.7,2.5,.24],[-2.6,1.5,.13]]){const w=1.6,p=[[0,0],[.12,h*.72],[.26,h]],q=new T.ExtrudeGeometry(new T.Shape([[-w/2,0],[w/2,0],[w/2-.08,h*.7],[w/2-.24,h],[-w/2+.24,h],[-w/2+.08,h*.7]].map(a=>new T.Vector2(...a))),{depth:l-.3,bevelEnabled:true,bevelSize:.0,bevelThickness:.15,bevelSegments:1}).translate(0,S.H-.04,z-l/2+.15);add(q,'#cfd3d4',3);if(!li)for(let i=0;i<4;i++)add(cyl(.17,.02,(i%2?1:-1)*.36,S.H-.04+h+.01,z+(i<2?.45:-.45)*(l>2?1.3:.8),'y'),'#23272a',3)}
   // doors: rails and handles seen through the glass, the gap between the leaves
   for(const d of S.door)for(const e of[-.10,.10])add(B(.03,.9,.022,-(hw-.05),1.25,(d[0]+d[1])/2+e),'#c9a21b',3);
   // seams of the skirt panels, fuel flap, indicator repeaters
   for(const s of[-1,1])for(const z of[4.95,1.85,.68,-.85,-2.2,-3.95]){if(s<0&&S.door.some(d=>z>d[0]-.05&&z<d[1]+.05))continue;add(B(.006,.72,.010,s*(hw+.001),.77,z),'#1a1c1e',3)}for(const s of[-1,1]){add(B(.012,.05,.14,s*(hw+.004),.95,s<0?3.5:3.6),'#d9641a',13);add(B(.012,.02,S.L-2,s*(hw+.001),1.175,-.1),'#1a1c1e',3)}}
  // wipers, mirrors on long arms
  if(li<2)for(const s of[-1,1]){const x=s*.25,z=F(x,1.22)+.03;rod([x,1.22,z],[s*.72-.1,1.62,F(.7,1.62)+.03],.012,'#0b0c0d');rod([s*.72-.42,1.50,F(.5,1.5)+.035],[s*.72+.18,1.74,F(.8,1.74)+.03],.010,'#0b0c0d')}
  for(const s of[-1,1]){const z=S.L/2-.38;if(li<2){rod([s*(hw-.12),2.60,z-.1],[s*(hw+.13),2.56,z+.24],.022,'#141618');rod([s*(hw+.13),2.56,z+.24],[s*(hw+.14),2.40,z+.26],.022,'#141618')}add(B(.20,.44,.10,s*(hw+.13),2.18,z+.26),'#141618',3);if(!li)add(B(.16,.38,.01,s*(hw+.13),2.18,z+.205),'#aeb6bb',7)}}
 else{// black grille between pairs of round lamps, amber corners
  const y0=.86,y1=1.08;for(let i=0;i<8;i++){const a=-.44+i*.11;slab(a,a+.111,y0,y1,.014,'#101214',3)}if(li<2){for(let i=0;i<5;i++)for(let j=0;j<4;j++)slab(-.43+j*.215,-.43+(j+1)*.215,y0+.022+i*.042,y0+.034+i*.042,.024,'#3b4044',3);const z=F(0,1.17)+.02;for(const[a,b]of[[.085,.058],[.030,.055],[.062,.022]])add(new T.TorusGeometry(1,.13,6,26).scale(a,b,.06).translate(0,1.17+(a==.062?.028:0),z),'#dfe3e5',7)}
  for(const s of[-1,1]){slab(s>0?.45:-.735,s>0?.735:-.45,.84,1.10,.016,'#23282c',3);for(const x of[.53,.66]){if(!li)add(new T.TorusGeometry(.066,.008,6,22).translate(s*x,.97,F(s*x,.97)+.03),'#cfd3d6',7);disc(s*x,.97,.060,'#f6f9fa',13,F(s*x,.97)+.028)}
   {const a=[];for(let i=0;i<=4;i++){const c=at({k:'F',s,a:.35+i*.29},{y:.97,i:S.tum(.97),c:1});a.push(c)}for(let i=0;i<4;i++){const p=a[i],q=a[i+1],e=o=>[o[0]+s*.008,0,o[2]+.008],m=[e(p),e(q)];const G=new T.BufferGeometry,v=s>0?[[m[0][0],.84,m[0][2]],[m[1][0],.84,m[1][2]],[m[1][0],1.10,m[1][2]],[m[0][0],1.10,m[0][2]]]:[[m[1][0],.84,m[1][2]],[m[0][0],.84,m[0][2]],[m[0][0],1.10,m[0][2]],[m[1][0],1.10,m[1][2]]];G.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));G.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));G.setIndex([0,1,2,0,2,3]);G.computeVertexNormals();add(G,'#d9641a',13)}}
   // slots of the bumper, tail lamps
   if(li<2){slab(s>0?.30:-.62,s>0?.62:-.30,.60,.67,.012,'#0d0f10',3);disc(s*.70,.62,.042,'#e9ecec',13)}slab(s>0?.74:-.90,s>0?.90:-.74,.78,1.02,.02,'#8e0b0b',13,-1);slab(s>0?.74:-.90,s>0?.90:-.74,1.03,1.13,.021,'#d9641a',13,-1)}
  if(li<2){for(let i=0;i<10;i++){const a=-.75+i*.15;slab(a,a+.151,.735,.747,.006,'#1a1c1e',3)}slab(-.12,.12,.80,.812,.006,'#1a1c1e',3)}
  // the air intake over the windscreen
  {const y=2.21,G=new T.BoxGeometry(1.25,.13,.06,li?2:8,1,1),A=G.attributes.position;for(let i=0;i<A.count;i++){const x=A.getX(i),v=y+A.getY(i)*(1-.5*(Math.abs(x)/.63)**4);A.setXYZ(i,x,v,S.L/2-S.rake(2.08)-.07-(v-2.08)*1.0-.10*x*x+A.getZ(i)+.01)}G.computeVertexNormals();add(G,'#101214',3)}
  plate(.655,1);plate(.90,-1);
  pic([[-.50,1.325,F(.5,1.325)+.012],[.12,1.325,F(.3,1.325)+.016],[.12,1.415,F(.3,1.415)+.016],[-.50,1.415,F(.5,1.415)+.012]],[0,.75,1,1]);
  {const y=1.99;pic([[.62,2.03,R(.6,2.03)-.02],[-.62,2.03,R(.6,2.03)-.02],[-.62,2.17,R(.6,2.10)-.02],[.62,2.17,R(.6,2.10)-.02]],[.02,.52,.98,.73])}
  // a coloured band along the flank, seams, door handle, back door
  if(li<2){for(const s of[-1,1]){for(const[a,b]of[[-3.2,-2.42],[-1.30,.44],[1.26,1.52],...(s>0?[[.44,1.26]]:[])]){add(B(.008,.05,b-a,s*(X(1.0)+.002),1.02,(a+b)/2),'#1c5a9a',3);add(B(.008,.022,b-a,s*(X(1.0)+.002),.965,(a+b)/2),'#c4202a',3)}add(B(.006,.010,4.6,s*(X(1.2)+.001),1.20,-.7),'#5c6266',3)}
   if(!li){for(const e of[-.48,.48])slab(e-.006,e+.006,.62,1.98,.006,'#1a1c1e',3,-1);slab(.30,.42,1.18,1.21,.03,'#17191b',3,-1)}add(B(.03,.03,.10,-(X(1.1)+.015),1.06,.72),'#17191b',3);
   for(const s of[-1,1]){rod([s*.32,1.29,F(.3,1.29)+.03],[s*.32+.34,1.43,F(.6,1.43)+.03],.009,'#0b0c0d');rod([s*.32+.10,1.37,F(.4,1.37)+.03],[s*.32+.44,1.55,F(.7,1.55)+.03],.008,'#0b0c0d')}}
  // big mirrors on the front pillars
  for(const s of[-1,1]){const z=S.L/2-.42;if(li<2){rod([s*(X(1.7)-.05),1.86,z-.18],[s*(hw+.14),1.80,z+.02],.016,'#17191b');rod([s*(X(1.4)-.03),1.42,z-.02],[s*(hw+.14),1.50,z+.02],.016,'#17191b')}add(B(.17,.32,.09,s*(hw+.15),1.65,z+.03),'#17191b',3);if(!li)add(B(.14,.27,.01,s*(hw+.15),1.65,z-.02),'#aeb6bb',7)}
  // the snorkel up the right-hand corner
  if(li<2){const x=-(hw+.05),z=S.L/2-.52,Q=[[x+.02,.62,z+.28],[x-.02,.66,z+.12],[x-.02,.95,z+.10],[x-.01,1.35,z+.06],[x+.02,1.72,z-.08]];add(new T.TubeGeometry(new T.CatmullRomCurve3(Q.map(p=>new T.Vector3(...p))),li?8:20,.042,li?5:9),'#1b1d1f',3);add(cyl(.066,.15,x+.02,1.78,z-.09,'y',.075),'#1b1d1f',3)}
  // rack along the back two thirds of the roof, with a ladder
  {const y=S.H+.12,a=-3.0,b=.7,w=.80;for(const s of[-1,1]){rod([s*w,y+.12,a],[s*w,y+.12,b],.018,'#c3c7ca',7);if(li<2){rod([s*w,y,a],[s*w,y,b],.016,'#c3c7ca',7);for(let i=0;i<=5;i++)rod([s*w,S.H-.10,a+i*(b-a)/5],[s*w,y+.12,a+i*(b-a)/5],.014,'#c3c7ca',7)}}rod([-w,y+.12,b],[w,y+.12,b],.018,'#c3c7ca',7);rod([-w,y+.12,a],[w,y+.12,a],.018,'#c3c7ca',7);if(li<2)for(let i=0;i<12;i++)add(B(w*2,.02,.06,0,y,a+.12+i*(b-a-.24)/11),'#6b4a2e',3);
   if(li<2){const z=-S.L/2-.10;for(const x of[.42,.72]){rod([x,.80,z],[x,S.H+.1,z+.08],.015,'#c3c7ca',7);rod([x,S.H+.1,z+.08],[x,S.H+.24,a],.015,'#c3c7ca',7)}for(let i=0;i<7;i++)rod([.42,.92+i*.24,z+.01*i],[.72,.92+i*.24,z+.01*i],.012,'#c3c7ca',7)}
   LOAD?.((e,c,kd)=>{e.translate(0,0,-.55);add(e,c,kd)},li,S,()=>y-.05)}}
 for(const e of ex)if(!e.attributes.normal)e.computeVertexNormals();const all=mergeGeometries(ex);all.userData.lean=1;return all}
