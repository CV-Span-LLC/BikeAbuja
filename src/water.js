// Ponds. The surface is cut into small pieces so that it can rise and fall; wind ripples of several lengths lean the light, the sky is
// mirrored more the flatter you look, and the water is clear and sandy at the bank and dark green further out.
import * as T from 'three';
import{patch}from'./ground.js';
import{height}from'./world.js';
export const waterMat=()=>patch(new T.MeshStandardMaterial({color:0xffffff,roughness:.09,metalness:0,transparent:true,envMapIntensity:1.5}),{
 vh:'attribute float aE;varying float vE;',v:`vE=aE;{float k=smoothstep(0.,9.,aE)*.045;transformed.y+=k*(sin(position.x*.71+uTime*1.35)+sin(position.x*.33-position.z*.62+uTime*1.02)+.6*sin(position.z*1.23+position.x*.4+uTime*1.9));}`,
 fh:`varying float vE;
 vec2 wave(vec2 p,vec2 k,float s,float a){float f=dot(p,k)+uTime*s;return k*cos(f+.6*sin(f))*a;}`,
 col:`float wd=length(vW-cameraPosition),wf=1.-smoothstep(60.,420.,wd);vec2 wp=vW.xz,wg=wave(wp,vec2(.71,.10),1.35,.050)+wave(wp,vec2(.33,-.62),1.02,.050)+wave(wp,vec2(.4,1.23),1.9,.028)+wave(wp,vec2(-1.9,1.1),2.6,.013)+wave(wp,vec2(2.6,2.2),3.3,.008);
 vec2 wq=wp*.16;vec2 wn=(texture2D(uNoise,wq+uTime*vec2(.013,.007)).rg+texture2D(uNoise,wq*2.7-uTime*vec2(.021,.012)).gb-1.)*.9+(texture2D(uNoise,wq*7.1+uTime*.05).rb-.5)*.45*(1.-smoothstep(15.,90.,wd));float gust=.35+.9*smoothstep(.3,.75,texture2D(uNoise,wp*.006+uTime*.004).g);
 vec3 wN_=normalize(vec3(-(wg*1.3+wn*.17*gust)*mix(.35,1.,wf)*smoothstep(-.5,4.,vE),1.).xzy);
 float deep=1.-exp(-max(vE,0.)*.16);vec3 wc=mix(vec3(.23,.17,.09),vec3(.020,.060,.045),deep);float foam=smoothstep(1.1,.0,vE+(texture2D(uNoise,wp*.35+uTime*.02).r-.5)*2.4+sin(uTime*.8+wp.x*.2)*.25);wc=mix(wc,vec3(.42,.38,.30),foam*.35);
 diffuseColor=vec4(wc,smoothstep(-.1,1.6,vE)*mix(.72,1.,deep));`,
 rough:'roughnessFactor=mix(.09,.26,smoothstep(80.,900.,wd))+.05*gust;',norm:'normal=normalize((viewMatrix*vec4(wN_,0.)).xyz);'});
// The sheet reaches past the drawn outline and the ground cuts it off, so the shore is wherever the land comes up through it.
export function waterMesh(ring0,y,mat){let ar=0;ring0.forEach(([x,z],i)=>{const[a,b]=ring0[(i+1)%ring0.length];ar+=x*b-a*z});const n0=ring0.length,sg=ar>0?1:-1,ring=ring0.map(([x,z],i)=>{const[a,b]=ring0[(i+n0-1)%n0],[c,d]=ring0[(i+1)%n0],l=Math.hypot(c-a,d-b)||1;return[x+(d-b)/l*13*sg,z-(c-a)/l*13*sg]}),
  tris=T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),[]),pos=[],nor=[],e=[],ix=[],edge=(x,z)=>Math.max(-1.5,(y-height(x,z))*7),
  key=new Map,put=(x,z)=>{const k=x.toFixed(3)+','+z.toFixed(3);let i=key.get(k);if(i===undefined){i=e.length;key.set(k,i);pos.push(x,y,z);nor.push(0,1,0);e.push(edge(x,z))}return i};
 let xs=1e9,xe=-1e9,zs=1e9,ze=-1e9;for(const[x,z]of ring){xs=Math.min(xs,x);xe=Math.max(xe,x);zs=Math.min(zs,z);ze=Math.max(ze,z)}const lim=Math.max(4.5,Math.max(xe-xs,ze-zs)/36);
 const st=tris.map(t=>t.map(i=>ring[i]));while(st.length){const[a,b,c]=st.pop(),l=[[a,b,c],[b,c,a],[c,a,b]].map(q=>[Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]),q]).sort((p,q)=>q[0]-p[0])[0];
  if(l[0]>lim){const[p,q,r]=l[1],m=[(p[0]+q[0])/2,(p[1]+q[1])/2];st.push([p,m,r],[m,q,r]);continue}const cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),A=put(...a),B=put(...b),D=put(...c);cr>0?ix.push(A,D,B):ix.push(A,B,D)}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('aE',new T.Float32BufferAttribute(e,1));g.setIndex(ix);const m=new T.Mesh(g,mat);m.receiveShadow=true;m.renderOrder=2;return m}
