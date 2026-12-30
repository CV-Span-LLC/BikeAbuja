import * as T from 'three';
import{mergeGeometries as merge}from'three/addons/utils/BufferGeometryUtils.js';
import{W,height,rng,roadsAt}from'./world.js';
import{addPost}from'./posts.js';
import{D as FAR}from'./light.js';
import{patch,U,weld}from'./ground.js';
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
function leafTex(){const[c,g]=cv(1024,512),r=rng(3);
 // left: broadleaf spray, right: palm frond
 for(let i=0;i<210;i++){const a=r()*6.28,d=Math.sqrt(r())*205,x=256+Math.cos(a)*d,y=256+Math.sin(a)*d,l=170+r()*85|0;g.save();g.translate(x,y);g.rotate(a+(r()-.5)*2);g.fillStyle=`rgb(${l},${l},${l})`;g.beginPath();g.moveTo(-30,0);g.quadraticCurveTo(0,-19,32,0);g.quadraticCurveTo(0,19,-30,0);g.fill();g.strokeStyle='rgba(60,60,60,.35)';g.lineWidth=2;g.beginPath();g.moveTo(-26,0);g.lineTo(28,0);g.stroke();g.restore()}
 g.lineCap='round';for(let i=0;i<56;i++)for(const s of[-1,1]){const x=520+i*8.8,l=(90+140*Math.sin(Math.min(1,i/56*1.15+.12)*Math.PI*.9)),v=160+r()*90|0;g.strokeStyle=`rgb(${v},${v},${v})`;g.lineWidth=5.5;g.beginPath();g.moveTo(x,256);g.quadraticCurveTo(x+l*.3,256+s*l*.6,x+l*.42,256+s*l);g.stroke()}g.strokeStyle='#ddd';g.lineWidth=7;g.beginPath();g.moveTo(514,256);g.lineTo(1015,256);g.stroke();
 const t=new T.CanvasTexture(c);t.anisotropy=4;t.colorSpace=T.SRGBColorSpace;return t}
const tint=(g,f)=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){const c=f(g.attributes.position,i);a.set(c,i*3)}g.setAttribute('color',new T.BufferAttribute(a,3));return g};
const solidUV=g=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.25,.5);return g};
const bark=[.17,.12,.085];
function trunk(pts,r0,r1,seg=6,sides=6){const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),seg,1,sides),p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){const k=Math.floor(i/(sides+1))/seg,r=r0+(r1-r0)*k;p.setXYZ(i,p.getX(i)+n.getX(i)*(r-1),p.getY(i)+n.getY(i)*(r-1),p.getZ(i)+n.getZ(i)*(r-1))}return solidUV(tint(g,()=>bark))}
function crown(R,n,size,blobs,cy,cols){const out=[],o=new T.Object3D(),c0=new T.Vector3(0,cy,0);
 for(let i=0;i<n;i++){const b=blobs[i%blobs.length],a=R()*6.283,u=R()*1.7-.7,q=Math.sqrt(1-Math.min(1,u*u)),d=.62+.38*R();const x=b[0]+Math.cos(a)*q*b[3]*d,y=b[1]+u*b[4]*d,z=b[2]+Math.sin(a)*q*b[3]*d,s=size*(.75+R()*.5);
  const g=new T.PlaneGeometry(s,s);const uv=g.attributes.uv;for(let k=0;k<4;k++)uv.setX(k,uv.getX(k)*.5);o.position.set(x,y,z);o.rotation.set(R()*6.28,R()*6.28,R()*6.28);o.updateMatrix();g.applyMatrix4(o.matrix);
  const nn=g.attributes.normal,pp=g.attributes.position,v=new T.Vector3;for(let k=0;k<4;k++){v.fromBufferAttribute(pp,k).sub(c0);v.y=v.y*1.2+b[4]*.5;v.normalize();nn.setXYZ(k,v.x,v.y,v.z)}
  const col=cols[R()*cols.length|0],sh=.55+.45*Math.min(1,Math.max(0,(y-(cy-b[4]))/(b[4]*1.8)));out.push(tint(g,()=>col.map(c=>c*sh)))}
 return merge(out)}
// what has dropped: leaves or red petals lying under the tree
function litter(R,n,rad,cols){const out=[],o=new T.Object3D;for(let i=0;i<n;i++){const a=R()*6.283,d=.5+rad*Math.sqrt(R()),s=.07+R()*.10,g=new T.PlaneGeometry(s,s),u=g.attributes.uv,p=.10+R()*.24,q=.25+R()*.4;for(let k=0;k<4;k++)u.setXY(k,p+u.getX(k)*.05,q+u.getY(k)*.1);o.position.set(Math.cos(a)*d,.112+R()*.012,Math.sin(a)*d);o.rotation.set(-1.5708+(R()-.5)*.25,0,R()*6.28,'YXZ');o.updateMatrix();g.applyMatrix4(o.matrix);const m=g.attributes.normal;for(let k=0;k<4;k++)m.setXYZ(k,0,1,0);const c=cols[R()*cols.length|0];out.push(tint(g,()=>c))}return merge(out)}
export function leafSpot(x,z,out){const a=hash.get(Math.floor(x/HC)*4096+Math.floor(z/HC));if(!a)return null;const t=a[Math.random()*a.length|0];if(t.k&1)return null;const b=Math.random()*6.28,r=Math.random()*2.6*t.s;return Object.assign(out,{x:t.x+Math.cos(b)*r,y:t.y+(3.4+Math.random()*1.6)*t.s,z:t.z+Math.sin(b)*r,red:t.k==2})}
function palm(R,nf,det){const h=8.2,out=[trunk([[0,0,0],[.15,3,.05],[.35,6,.1],[.3,h,.1]],.24,.15,det?8:4,det?7:5)];
 for(let i=0;i<nf;i++){const a=i/nf*6.283*2.62,el=.9-1.35*(i/nf),L=3.3+R()*.5,seg=det?6:3,g=new T.PlaneGeometry(L,1.25,seg,1),p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;for(let k=0;k<p.count;k++){const t=uv.getX(k),v=p.getY(k),r=L*(Math.sin(Math.min(1.5,t*1.3))/1.3*Math.cos(el*.7)+.02)+t*.4,y=h+Math.sin(el)*L*t*.75-t*t*1.75,w=v*(1-.35*t);p.setXYZ(k,.3+Math.cos(a)*r-Math.sin(a)*w,y-Math.abs(v)*.3,.1+Math.sin(a)*r+Math.cos(a)*w);n.setXYZ(k,Math.cos(a)*.35,.9,Math.sin(a)*.35);uv.setX(k,.505+t*.49)}out.push(tint(g,()=>i/nf>.85?[.30,.22,.09]:[.13+.04*R(),.22+.05*R(),.055]))}
 return merge(out.map(g=>g.index?g:g))}
let near=[],mid=[],far=[],hash=new Map,last=null,HC=60;
export function makeTrees(scene,lowPower){
 const tex=leafTex(),vh='uniform float uN,uFr;',wind='float sw=sin(uTime*1.3+position.y*.5+instanceMatrix[3].x*.3)+.5*sin(uTime*3.1+position.x*2.+instanceMatrix[3].z);transformed.xz+=sw*.018*max(0.,position.y-1.);';
 const mat=patch(new T.MeshStandardMaterial({map:tex,vertexColors:true,alphaTest:.42,side:T.DoubleSide,roughness:.75}),{ph:1.1,v:wind,col:'if(abs(vMapUv.x-.25)+abs(vMapUv.y-.5)<.002){vec3 n=wN();float a=smoothstep(.35,.65,abs(n.x));vec2 q=vec2(1.,-.55);float L=9.;vec3 b=mix(phA(L,vW.xy*q,0.),phA(L,vW.zy*q,0.),a);diffuseColor.rgb*=b*1.25;vec3 m=mix(phN(L,vW.xy*q,0.),phN(L,vW.zy*q,0.),a);gN=mix(vec3(m.x,m.y,0.),vec3(0.,m.y,m.x),a);}',norm:'normal=normalize(vNormal+(viewMatrix*vec4(gN,0.)).xyz*1.1);',rough:'metalnessFactor=0.;',matte:true,emis:'totalEmissiveRadiance+=diffuseColor.rgb*.10*(1.-uNight);'});
 const G=[[.145,.215,.05],[.10,.17,.04],[.19,.26,.06],[.125,.20,.045]],FL=[[.62,.10,.02],[.70,.16,.02],[.14,.20,.05],[.55,.07,.02]];
 const bl=[[0,5.2,0,2.6,1.9],[1.9,4.6,.6,1.9,1.4],[-1.7,4.7,-.8,1.9,1.4],[.2,4.5,-1.9,1.8,1.3],[-.3,4.8,1.9,1.8,1.4]],fb=[[0,5,0,3.6,1.1],[2.2,4.7,1,2.2,.8],[-2,4.7,-1.2,2.3,.8]],bu=[[0,.75,0,1.15,.85],[.7,.5,.4,.8,.55]];
 const tr=(d)=>[trunk([[0,-.4,0],[.1,1.4,0],[0,2.8,.1],[.1,4.6,0]],.24,.1,d?6:3,d?7:4),...(d?[trunk([[.05,2.2,0],[.9,3.4,.3],[1.9,4.5,.6]],.12,.05,4,5),trunk([[.05,2.4,0],[-.8,3.5,-.4],[-1.7,4.6,-.8]],.12,.05,4,5)]:[])];
 const mk=(d,seed)=>{const R=rng(seed);return[merge([...tr(d),crown(R,d?150:34,d?1.35:2.5,bl,4.8,G),...(d?[litter(R,90,3.6,[[.52,.38,.12],[.38,.25,.11],[.34,.36,.12],[.60,.48,.16]])]:[])]),palm(R,d?18:12,d),merge([...tr(d),crown(R,d?130:30,d?1.3:2.5,fb,4.8,FL),...(d?[litter(R,150,4,[[.80,.12,.03],[.85,.22,.05],[.62,.08,.03],[.40,.26,.10]])]:[])]),crown(R,d?44:12,d?.8:1.25,bu,.7,[[.17,.21,.06],[.13,.18,.05],[.24,.23,.08]])]};
 const cap=[[420,120,90,900],lowPower?[1800,300,250,2200]:[5200,700,600,6500]];
 [mk(1,1),mk(0,2)].forEach((gs,l)=>gs.forEach((g,k)=>{const m=new T.InstancedMesh(g,mat,cap[l][k]);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap[l][k]*3).fill(1),3);m.frustumCulled=false;m.castShadow=k<3||!l;m.receiveShadow=true;m.count=0;scene.add(m);(l?mid:near).push(m)}));
 // distance: one soft blob per tree, hidden by the vertex shader where the detailed ones stand
 const blob=(sy,cy)=>{let g=new T.IcosahedronGeometry(1,0);g.deleteAttribute('uv');const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){n.setXYZ(i,p.getX(i),p.getY(i)+.35,p.getZ(i));p.setXYZ(i,p.getX(i)*1.0,cy+p.getY(i)*sy,p.getZ(i))}return weld(g)};
 const fm=patch(new T.MeshStandardMaterial({roughness:1}),{matte:true,v:'{vec2 q=instanceMatrix[3].xz-uCam.xz;transformed*=step(uCam.z*0.+(uCam.y),length(q));}',col:'{vec4 n=texture2D(uNoise,vW.xz*.09+vW.y*.05);diffuseColor.rgb*=.6+.8*n.r;}'});
 const by=new Map;W.trees.forEach((t,i)=>{t.y=height(t.x,t.z);if(t.k<3&&!roadsAt(t.x,t.z,-.4).length)addPost(t.x,t.z,Math.max(.12,(t.k==1?.17:.21)*t.s),t.y,'tree');t.a=(i*2.399)%6.283;t.c=.78+((i*7919)%100)/100*.45;const k=Math.floor(t.x/HC)*4096+Math.floor(t.z/HC);let a=hash.get(k);a?a.push(t):hash.set(k,[t]);if(t.k==3&&(lowPower||i%2))return;const f=Math.floor(t.x/800)+','+Math.floor(t.z/800);a=by.get(f);a?a.push(t):by.set(f,[t])});
 const bg=blob(.78,1.45),o=new T.Object3D,c=new T.Color,FC=[[.095,.145,.036],[.12,.17,.045],[.36,.09,.02],[.15,.165,.055]];
 for(const a of by.values()){const mix=t=>{const v=Math.sin(t.x*12.99+t.z*78.23)*437.5;return v-Math.floor(v)};a.sort((p,q)=>mix(p)-mix(q));const m=new T.InstancedMesh(bg,fm,a.length);m.userData.all=a.length;a.forEach((t,i)=>{const s=t.s*[2.9,2.3,3.4,1.05][t.k],up=[2.0,5.2,1.5,-.5][t.k]*t.s;o.position.set(t.x,t.y+up-.2,t.z);o.rotation.y=t.a;o.scale.set(s,s*(t.k==2?.6:1),s);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setRGB(...FC[t.k].map(v=>v*t.c)))});m.computeBoundingSphere();m.receiveShadow=true;scene.add(m);far.push(m)}
}
const D0=FAR.tree;export const treeRange={mid:FAR.trees};
export function updateTrees(x,z,altitude,reach=treeRange.mid){const show=altitude<260,D1=show?reach:0;U.cam.value.set(x,D1,z);if(last&&Math.hypot(last[0]-x,last[1]-z)<9&&last[2]==show)return;last=[x,z,show];
 const n=[0,0,0,0],m=[0,0,0,0],o=new T.Object3D,c=new T.Color;
 if(show){const R=Math.ceil(D1/HC),ci=Math.floor(x/HC),cj=Math.floor(z/HC);for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++)for(const t of hash.get((ci+i)*4096+cj+j)||[]){const d=Math.hypot(t.x-x,t.z-z);if(d>D1||(t.k==3&&d>190))continue;let L=near,q=n;if(d>D0||n[t.k]>=near[t.k].instanceMatrix.count){L=mid;q=m}const k=L[t.k];if(q[t.k]>=k.instanceMatrix.count)continue;o.position.set(t.x,t.y-.1,t.z);o.rotation.y=t.a;const s=t.s*(t.k==0?1.15:t.k==2?1.1:1);o.scale.set(s,s*(.9+t.c*.15),s);o.updateMatrix();k.setMatrixAt(q[t.k],o.matrix);k.setColorAt(q[t.k]++,c.setScalar(t.c*1.1))}}
 // far away, one tree in the picture stands for several: fewer are drawn with distance
 for(const f of far){const s=f.boundingSphere,d=show?Math.max(0,Math.hypot(s.center.x-x,s.center.z-z)-s.radius):0;f.count=Math.ceil(f.userData.all*Math.min(1,Math.max(.16,1.3-d/1500)))}
 for(let k=0;k<4;k++){near[k].count=n[k];mid[k].count=m[k];for(const q of[near[k],mid[k]]){q.instanceMatrix.needsUpdate=true;q.instanceColor.needsUpdate=true}}}
