import * as T from 'three';
import{W,height,roadsAt}from'./world.js';
import{leafTex,mk}from'./treeform.js';
import{addPost}from'./posts.js';
import{D as FAR}from'./light.js';
import{patch,U,weld}from'./ground.js';
export function leafSpot(x,z,out){const a=hash.get(Math.floor(x/HC)*4096+Math.floor(z/HC));if(!a)return null;const t=a[Math.random()*a.length|0];if(t.k&1)return null;const b=Math.random()*6.28,r=Math.random()*2.6*t.s;return Object.assign(out,{x:t.x+Math.cos(b)*r,y:t.y+(3.4+Math.random()*1.6)*t.s,z:t.z+Math.sin(b)*r,red:t.k==2})}
let near=[],mid=[],far=[],hash=new Map,last=null,HC=60;
export function makeTrees(scene,lowPower){
 const tex=leafTex(),vh='uniform float uN,uFr;',wind='float sw=sin(uTime*1.3+position.y*.5+instanceMatrix[3].x*.3)+.5*sin(uTime*3.1+position.x*2.+instanceMatrix[3].z);transformed.xz+=sw*.018*max(0.,position.y-1.);';
 const mat=patch(new T.MeshStandardMaterial({map:tex,vertexColors:true,alphaTest:.42,side:T.DoubleSide,roughness:.75}),{ph:1.1,v:wind,col:'if(abs(vMapUv.x-.25)+abs(vMapUv.y-.5)<.002){vec3 n=wN();float a=smoothstep(.35,.65,abs(n.x));vec2 q=vec2(1.,-.55);float L=9.;vec3 b=mix(phA(L,vW.xy*q,0.),phA(L,vW.zy*q,0.),a);diffuseColor.rgb*=b*1.25;vec3 m=mix(phN(L,vW.xy*q,0.),phN(L,vW.zy*q,0.),a);gN=mix(vec3(m.x,m.y,0.),vec3(0.,m.y,m.x),a);}',norm:'normal=normalize(vNormal+(viewMatrix*vec4(gN,0.)).xyz*1.1);',rough:'metalnessFactor=0.;',matte:true,emis:'totalEmissiveRadiance+=diffuseColor.rgb*.10*(1.-uNight);'});
 const cap=[[420,120,90,900],lowPower?[1800,300,250,2200]:[5200,700,600,6500]];
 [mk(1,1),mk(0,2)].forEach((gs,l)=>gs.forEach((g,k)=>{const m=new T.InstancedMesh(g,mat,cap[l][k]);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap[l][k]*3).fill(1),3);m.frustumCulled=false;m.castShadow=k<3||!l;m.receiveShadow=true;m.count=0;scene.add(m);(l?mid:near).push(m)}));
 // distance: one soft blob per tree, hidden by the vertex shader where the detailed ones stand
 const blob=(sy,cy)=>{let g=new T.IcosahedronGeometry(1,0);g.deleteAttribute('uv');const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){n.setXYZ(i,p.getX(i),p.getY(i)+.35,p.getZ(i));p.setXYZ(i,p.getX(i)*1.0,cy+p.getY(i)*sy,p.getZ(i))}return weld(g)};
 const fm=patch(new T.MeshStandardMaterial({roughness:1}),{matte:true,v:'{vec2 q=instanceMatrix[3].xz-uCam.xz;transformed*=step(uCam.z*0.+(uCam.y),length(q));}',col:'{vec4 n=texture2D(uNoise,vW.xz*.09+vW.y*.05);diffuseColor.rgb*=.6+.8*n.r;}'});
 const by=new Map;W.trees.forEach((t,i)=>{t.y=height(t.x,t.z);const on=t.k<3?roadsAt(t.x,t.z,-.4):[];if(on.some(h=>h.r.c>0&&h.off<.6))return;if(t.k<3&&!on.length)addPost(t.x,t.z,Math.max(.12,(t.k==1?.17:.21)*t.s),t.y,'tree');t.a=(i*2.399)%6.283;t.c=.78+((i*7919)%100)/100*.45;const k=Math.floor(t.x/HC)*4096+Math.floor(t.z/HC);let a=hash.get(k);a?a.push(t):hash.set(k,[t]);if(t.k==3&&(lowPower||i%2))return;const f=Math.floor(t.x/800)+','+Math.floor(t.z/800);a=by.get(f);a?a.push(t):by.set(f,[t])});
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
