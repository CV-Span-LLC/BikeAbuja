// The player's body: a jointed human posed every frame so hands hold the grips and feet follow the pedals.
import * as T from 'three';
import{bytes,picture}from'./file.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(v,a,b)=>v<a?a:v>b?b:v;
// who can ride: each has a body (.bin), a small picture (-s.webp) and a full one
export const WHO={girl:'Girl',boy:'Boy'};export const maps={};const made={};
export const loadRider=who=>made[who]||(made[who]=fetchRider(who).catch(e=>{delete made[who];throw e}));
async function fetchRider(who){const[buf,map]=await Promise.all([bytes(`./people/${who}.bin`),typeof document=='undefined'?picture(`./people/${who}-s.webp`):new T.TextureLoader().loadAsync(`./people/${who}-s.webp`)]);
 const L=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,L))),o=4+L,g=new T.BufferGeometry(),A=(K,k,N,nm)=>new T.BufferAttribute(new K(buf,o+h[k],h.n*N),N,nm),pos=new Float32Array(h.n*3),q=new Int16Array(buf,o+h.pos,h.n*4);for(let i=0;i<h.n;i++)for(let j=0;j<3;j++)pos[i*3+j]=q[i*4+j]/h.q;
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',A(Int8Array,'nor',4,true));g.setAttribute('uv',A(Uint16Array,'uv',2,true));g.setAttribute('skinIndex',A(Uint8Array,'bi',4));g.setAttribute('skinWeight',A(Uint8Array,'bw',4,true));g.setAttribute('aC',A(Uint8Array,'col',4,true));g.setIndex(new T.BufferAttribute(new Uint16Array(buf,o+h.idx,h.i),1));
 maps[who]=map;map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=8;
 const makeMat=()=>{const mat=new T.MeshPhysicalMaterial({map:maps[who],roughness:.78,side:T.DoubleSide,sheen:.15,sheenRoughness:.6});
 // pores and fine creases on skin, weave on cloth, driven by the skin map itself
 mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aC;varying vec4 vC4;').replace('#include <begin_vertex>','#include <begin_vertex>\nvC4=aC;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vC4;float skn,hard,dyed;float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}')
  .replace('#include <map_fragment>','#include <map_fragment>\n{float sk=clamp((1.-diffuseColor.a)*2.,0.,1.);bool dye=vC4.a>.3;hard=vC4.a>.72&&vC4.a<.85?1.:0.;dyed=dye?1.:0.;skn=dye?0.:sk;diffuseColor.rgb=dye?diffuseColor.g*2.*pow(vC4.rgb,vec3(2.2)):mix(diffuseColor.rgb,diffuseColor.rgb*2.*vec3(.150,.072,.042),skn);diffuseColor.a=1.;float p=vn(vMapUv*vec2(2600.,1300.))*.6+vn(vMapUv*vec2(900.,450.))*.4;diffuseColor.rgb*=mix(1.,.90+.20*p,dyed>.5?(hard>.5?0.:.14):.8);}')
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=hard>.5?.46:mix(dyed>.5?.78:.86,.50+.12*vn(vMapUv*vec2(1500.,750.)),skn);')
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(dyed>.5&&hard<.5){float h0=texture2D(map,vMapUv,2.).g;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);vec2 dH=vec2(texture2D(map,vMapUv+dFdx(vMapUv),2.).g-h0,texture2D(map,vMapUv+dFdy(vMapUv),2.).g-h0)*(vMapUv.y>.5&&vMapUv.x<.5?.006:.022);float dt=dot(sx,r1)*faceDirection;normal=normalize(abs(dt)*normal-sign(dt)*(dH.x*r1+dH.y*r2));}\n{vec2 q=vMapUv*vec2(2200.,1100.);float e=.6,a=vn(q),bx=vn(q+vec2(e,0.))-a,by=vn(q+vec2(0.,e))-a;vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);normal=normalize(normal+(normalize(sx)*bx+normalize(sy)*by)*(hard>.5?0.:dyed>.5?.035:mix(.22,.13,skn)));}')
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=skn*diffuseColor.rgb*vec3(.10,.035,.02)*(1.-abs(dot(normal,normalize(vViewPosition))));')};return mat};
 const arms=(()=>{const lead=g.attributes.skinIndex,I=g.index.array,ok=new Set(h.bones.map((b,i)=>/UpperArm|Forearm|Hand|Finger|Thigh|Calf|Foot|Toe/.test(b[0])?i:-1)),o=[];for(let i=0;i<I.length;i+=3)if([0,1,2].every(k=>ok.has(lead.getX(I[i+k]))))o.push(I[i],I[i+1],I[i+2]);const q=new T.BufferGeometry;for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(o);return q})();
 // looking down and to the side: everything but the head and neck, so the sleeves are joined to a body
 const trunk=(()=>{const lead=g.attributes.skinIndex,I=g.index.array,hd=new Set(h.bones.map((b,i)=>/Head|Neck/.test(b[0])?i:-1)),o=[];for(let i=0;i<I.length;i+=3)if([0,1,2].every(k=>!hd.has(lead.getX(I[i+k]))))o.push(I[i],I[i+1],I[i+2]);const q=new T.BufferGeometry;for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(o);return q})();
 return fp=>{const mat=makeMat();const B=h.bones,ix={},H=[],par=[],pos=[],rot=[];B.forEach((b,i)=>{ix[b[0]]=i;H.push(V(b[2],b[3],b[4]));par.push(b[1]);pos.push(V());rot.push(new T.Quaternion)});
 const bones=B.map(()=>{const b=new T.Bone;b.matrixAutoUpdate=b.matrixWorldAutoUpdate=false;return b}),inv=H.map(p=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z)),mesh=new T.SkinnedMesh(fp?arms:g,mat);mesh.bindMode='detached';mesh.bind(new T.Skeleton(bones,inv),new T.Matrix4());mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
 const len=(a,b)=>H[ix[a]].distanceTo(H[ix[b]]),arm=[len('L UpperArm','L Forearm'),len('L Forearm','L Hand')],leg=[len('L Thigh','L Calf'),len('L Calf','L Foot')];
 const t0=V(),t1=V(),t2=V(),t3=V(),q0=new T.Quaternion,q1=new T.Quaternion,m0=new T.Matrix4,ONE=V(1,1,1),X=V(1,0,0);
 const qx=a=>new T.Quaternion().setFromAxisAngle(X,a);
 const place=i=>{const p=par[i];if(p<0)return;pos[i].copy(H[i]).sub(H[p]).applyQuaternion(rot[p]).add(pos[p])},carry=i=>{place(i);rot[i].copy(rot[par[i]])};
 const aim=(i,k,dir)=>{t0.copy(H[k]).sub(H[i]).normalize().applyQuaternion(rot[i]);q0.setFromUnitVectors(t0,dir);rot[i].premultiply(q0)};
 // two-bone reach; pole says which way the elbow or knee points
 const E=V(),dir=V();const reach=(a,b,c,L,goal,pole)=>{const S=pos[a];dir.copy(goal).sub(S);let d=dir.length();dir.divideScalar(d);d=Math.min(d,(L[0]+L[1])*.997);const k=(d*d+L[0]*L[0]-L[1]*L[1])/(2*d),r=Math.sqrt(Math.max(0,L[0]*L[0]-k*k));t1.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize();E.copy(S).addScaledVector(dir,k).addScaledVector(t1,r);t2.copy(E).sub(S).normalize();aim(a,b,t2);carry(b);t2.copy(S).addScaledVector(dir,d).sub(E).normalize();aim(b,c,t2);place(c)};
 const basis=(f,n)=>{const F=f.clone().normalize(),N=n.clone().addScaledVector(F,-n.dot(F)).normalize();return new T.Matrix4().makeBasis(F,N,new T.Vector3().crossVectors(F,N))};
 const hand0={};for(const s of['L','R']){const w=H[ix[s+' Hand']],F=H[ix[s+' Finger2']].clone().sub(w),side=H[ix[s+' Finger1']].clone().sub(H[ix[s+' Finger4']]),N=V().crossVectors(F,side).normalize();if(s=='R')N.negate();
   // thumb root sits on the palm side: use it to be sure which way the palm faces
   const th=H[ix[s+' Finger02']].clone().sub(w);if(N.dot(th)<0)N.negate();hand0[s]={inv:basis(F,N).invert(),len:F.length()}}
 const P={lean:0};
 const headHide={v:false};
 function pose(c,o={}){const free=o.free||0,hd=c.hands,stand=c.torso=='stand',D=c.D,gL=c.grip(1,V()),gR=c.grip(-1,V()),gm=gL.clone().add(gR).multiplyScalar(.5);
  const pu=o.push||0,sp=stand?0:o.sprint||0,cd=o.cad||0,sw=Math.sin(cd),seat=D.sad[0]+.062,rise=Math.min(.115,D.bb-c.crankLen+.875-seat),pel=V(sw*(.016*pu+.040*sp),(stand?.90+.02*pu*Math.cos(cd*2):seat+.006*pu*Math.cos(cd*2))+sp*rise,(stand?-.17:D.sad[1]+.03)+sp*.17),roll=-sw*(.050*pu+.060*sp),yaw=Math.sin(cd+.5)*(.035*pu+.03*sp);const L=arm[0]+arm[1];
  // turning the bars: the shoulders come round with the hands, the back stays more upright than the bike, and the head stays level
  const bT=-clamp(o.bars||0,-.74,.74)*.42,bL=-(o.lean||0)*.5,TK={Spine:.3,Spine1:.65,Spine2:1,Neck:.95,Head:1.1},LK={Spine:.35,Spine1:.7,Spine2:1,Neck:1.25,Head:1.6};const tw=new T.Quaternion,ty=new T.Quaternion,Zx=V(0,0,1),Yx=V(0,1,0),spine=(phi,p)=>{const r=ix.Pelvis;pos[r].copy(p);rot[r].copy(tw.setFromAxisAngle(Zx,roll)).multiply(ty.setFromAxisAngle(Yx,yaw)).multiply(qx(phi*.62));for(const[n,k]of[['Spine',.74],['Spine1',.88],['Spine2',1],['Neck',.62],['Head',.06]]){const i=ix[n];place(i);{const e={Spine:.5,Spine1:-.15,Spine2:-.7,Neck:-.35,Head:-.1}[n];rot[i].copy(tw.setFromAxisAngle(Zx,roll*e+bL*LK[n])).multiply(ty.setFromAxisAngle(Yx,yaw*e+bT*TK[n])).multiply(qx(phi*k+(n=='Head'?.10-.10*sp:0)))}}for(const s of['L','R']){carry(ix[s+' Clavicle']);carry(ix[s+' UpperArm'])}},span=(s,g)=>{const p=pos[ix[s+' UpperArm']];return[Math.hypot(p.y-g.y-.02,p.z-g.z+.085,(p.x-g.x)*.6),Math.hypot(p.y-g.y-.02,p.z-g.z+.085,p.x-g.x)]};
  // lean the back until the arms are comfortably, not fully, stretched
  let phi=.1;const want=L*(c.spec.electric?.86:c.type=='bmx'?.90:.93);for(phi=.02;phi<1.35;phi+=.02){spine(phi,pel);const a=span('L',gL),b=span('R',gR);if((a[0]+b[0])/2<want&&Math.max(a[1],b[1])<L*.985)break}phi=phi+(Math.min(phi,.10)-phi)*free;spine(phi,pel);
  const dn=o.fp?o.down||0:0;if(o.fp)mesh.geometry=dn>.7&&Math.abs(o.look||0)>.35?trunk:arms;
  if(o.fp){for(const[n,k]of[['L',1],['R',-1]]){const u=ix[n+' UpperArm'],c2=ix[n+' Clavicle'];pos[u].set(k*.20,o.eye.y+o.sh[0],o.eye.z+o.sh[1]+k*Math.sin(o.bars||0)*.15);pos[c2].copy(H[c2]).sub(H[u]).applyQuaternion(rot[c2]).add(pos[u])}
   // the unseen chest follows the shoulders so sleeves never stretch
   t0.copy(pos[ix['L Clavicle']]).add(pos[ix['R Clavicle']]).multiplyScalar(.5);t0.y-=.07*dn;t0.z-=.09*dn;for(const n of['Neck','Spine2','Spine1','Spine']){const i=ix[n];pos[i].copy(H[i]).sub(t1.copy(H[ix['L Clavicle']]).add(H[ix['R Clavicle']]).multiplyScalar(.5)).applyQuaternion(rot[ix.Spine2]).add(t0)}}
  rot[ix.Neck].premultiply(q1.setFromAxisAngle(V(0,1,0),(o.look||0)*.4));place(ix.Head);rot[ix.Head].premultiply(q1.setFromAxisAngle(V(0,1,0),clamp(o.look||0,-1,1)));
  const st=c.gripQ();
  for(const[s,k]of[['L',1],['R',-1]]){const f=V(hd.f[0]*k,hd.f[1],hd.f[2]).applyQuaternion(st),n=V(hd.n[0]*k,hd.n[1],hd.n[2]).applyQuaternion(st),h=ix[s+' Hand'],g=k>0?gL:gR,hq=new T.Quaternion().setFromRotationMatrix(basis(f,n).multiply(hand0[s].inv));
   const palm=.012+hd.r,wrist=g.clone().addScaledVector(f.clone().normalize(),-hand0[s].len*.93).addScaledVector(n.clone().normalize(),-palm);
   // riding with no hands: the arms leave the bars and hang easily beside the thighs
   if(free>0){const u=pos[ix[s+' UpperArm']];t3.set(u.x+k*.13,u.y-L*.86,u.z+.16+.02*Math.sin(cd+k));wrist.lerp(t3,free);hq.slerp(q1.setFromRotationMatrix(basis(t0.set(k*.05,-1,.25),t1.set(-k,-.1,.1)).multiply(hand0[s].inv)),free)}
   reach(ix[s+' UpperArm'],ix[s+' Forearm'],h,arm,wrist,o.fp?V(k*(hd.thumb=='under'?.62:.4),-1,-.05):V(k*(stand?1:.55),-.8,-.15));
   // share the wrist twist with the forearm so the sleeve does not pinch
   const fa=ix[s+' Forearm'];t0.copy(H[h]).sub(H[fa]).normalize().applyQuaternion(rot[fa]);q0.copy(hq).multiply(q1.copy(rot[fa]).invert());const w=q0.x*t0.x+q0.y*t0.y+q0.z*t0.z;let tw=2*Math.atan2(w,q0.w);if(tw>Math.PI)tw-=6.2832;if(tw<-Math.PI)tw+=6.2832;rot[fa].premultiply(q0.setFromAxisAngle(t0,tw*.55));place(h);rot[h].copy(hq);
   const nn=n.clone().normalize(),ff=f.clone().normalize(),ax=V().crossVectors(ff,nn);
   for(let i=1;i<5;i++){let a=0;[`${s} Finger${i}`,`${s} Finger${i}1`,`${s} Finger${i}2`].forEach((nm,j)=>{const b=ix[nm];place(b);const cover=o.brake&&i<3&&j<2?-22:0;a+=(hd.curl[j]*(1-.72*free)+(j==0?(i-2.5)*3:0)+cover)*Math.PI/180;rot[b].setFromAxisAngle(ax,a).multiply(hq)})}
   const T3=[`${s} Finger0`,`${s} Finger01`,`${s} Finger02`].map(n=>ix[n]),idx=V().crossVectors(ff,nn).multiplyScalar(k); // toward the index side
   const sd=H[ix[s+' Finger1']].clone().sub(H[ix[s+' Finger4']]).normalize().applyQuaternion(hq);const TH={under:[[.52,.55,.66],[.58,.52,.62],[.45,.42,.78]],in:[[.70,.60,.42],[.86,.55,.05],[.80,.60,-.20]],side:[[.55,.75,.45],[.55,.85,-.05],[.45,.75,-.50]]}[hd.thumb];
   T3.forEach((b,j)=>{place(b);rot[b].copy(j?rot[T3[j-1]]:hq);const v=TH[j],d=V().addScaledVector(ff,v[0]).addScaledVector(nn,v[1]).addScaledVector(sd,v[2]).normalize();if(j<2)aim(b,T3[j+1],d);else{t0.copy(H[b]).sub(H[T3[1]]).normalize().applyQuaternion(rot[b]);rot[b].premultiply(q0.setFromUnitVectors(t0,d))}})}
  for(const[s,k]of[['L',1],['R',-1]]){const th=ix[s+' Thigh'],ca=ix[s+' Calf'],fo=ix[s+' Foot'],to=ix[s+' Toe0'];carry(th);const p=c.pedal(k,V()),a=c.groups.crank.rotation.x+(k>0?Math.PI:0);let tip=.04+.06*pu+(.05+.17*pu)*Math.sin(a+.6);const ankle=V(p.x,p.y+.092+Math.sin(tip)*.10,p.z-.118);
   // low on the stroke the leg runs out: the heel lifts and the toes stay on the pedal
   if(o.walk==null)for(let i=0,L=(leg[0]+leg[1])*.985;i<14&&ankle.distanceTo(pos[th])>L;i++){tip+=.05;ankle.set(p.x,p.y+.092*Math.cos(tip)+.118*Math.sin(tip),p.z-.118*Math.cos(tip)+.092*Math.sin(tip))}
   if(o.walk!=null){const w=o.walk+(k>0?0:Math.PI);ankle.set(k*.21,.10+Math.max(0,Math.sin(w))*.09,.06+Math.cos(w)*.20)}else if(o.foot&&k>0)ankle.set(.24,.10,-.02);
   reach(th,ca,fo,leg,ankle,V(k*(stand?.22:.06),.25,1));rot[fo].copy(qx(o.walk!=null||o.foot&&k>0?0:tip));carry(to)}
  bones.forEach((b,i)=>{const z=headHide.v&&(i==ix.Head)?1e-4:1;b.matrixWorld.compose(pos[i],rot[i],t0.set(z,z,z))});P.phi=phi;P.head=pos[ix.Head]}
 return{mesh,pose,mat,set hideHead(v){headHide.v=v},get head(){return pos[ix.Head]},state:P}}}
