import * as T from 'three';
import{U}from'./ground.js';
import{AW,AH,scatter,sunlight,haze}from'./air.js';
import{makeClouds,DOME}from'./clouds.js';
// The sun has two shadow maps: a sharp one round the rider, and a wide one for the rest of the street that is redrawn only
// now and then. This makes every built-in material blend from the first to the second.
{const k='lights_fragment_begin',a='directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]',s=T.ShaderChunk[k],i=s.indexOf(a),j=s.indexOf('\n',i);if(i<0)console.warn('shadow chunk changed');else T.ShaderChunk[k]=s.slice(0,i)+`
 #if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
 if(directLight.visible&&receiveShadow){vec3 nc=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;vec2 e2=abs(nc.xy-.5)*2.;float wk=smoothstep(.86,.98,max(e2.x,e2.y)),sA=1.,sB=1.;
  if(wk<1.)sA=getShadow(directionalShadowMap[0],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,vDirectionalShadowCoord[0]);
  if(wk>0.){DirectionalLightShadow d2=directionalLightShadows[1];sB=getShadow(directionalShadowMap[1],d2.shadowMapSize,d2.shadowIntensity,d2.shadowBias,d2.shadowRadius,vDirectionalShadowCoord[1]);}
  directLight.color*=mix(sA,sB,wk);}
 #elif UNROLLED_LOOP_INDEX != 1
 `+s.slice(i,j)+`
 #endif`+s.slice(j)}
// sun elevation/azimuth in degrees (azimuth clockwise from north)
export const TIMES={
 Afternoon:{el:38,az:236,sun:[1,.92,.78],si:4.7,top:[.075,.235,.62],hor:[.52,.67,.82],glow:[1,.88,.68],env:.62,exp:.98,night:0,cl:.50,dust:2.6,gain:15,cs:2.7,ca:1.15,fog:.00006},
 Morning:{el:30,az:98,sun:[1,.89,.72],si:4.5,top:[.10,.27,.63],hor:[.55,.68,.80],glow:[1,.86,.62],env:.62,exp:.98,night:0,cl:.52,dust:2.8,gain:15,cs:2.7,ca:1.15,fog:.00007},
 'Golden hour':{el:8,az:262,sun:[1,.62,.32],si:3.7,top:[.17,.27,.50],hor:[.80,.58,.40],glow:[1,.52,.20],env:.8,exp:.98,night:.12,cl:.47,dust:3.6,gain:26,cs:11,ca:1.1,fog:.0001},
 Night:{el:42,az:120,sun:[.45,.58,.95],si:1.0,top:[.006,.012,.032],hor:[.055,.055,.075],glow:[.10,.11,.16],env:1.15,exp:1.65,night:1,cl:.55,dust:2,gain:1,cs:.10,ca:.9,fog:.00006}};
// Any hour of the day: the four looks above sit at their own hours, and what lies between two of them is a blend. Before a quarter to six
// and from seven in the evening it is night. `of` says which two looks the colours come from and how far along (film.js uses it).
export const HOURS={Morning:9,Afternoon:15.5,'Golden hour':18,Night:21};
const G_=TIMES['Golden hour'],DAY=[[5.75,{...G_,el:1.5,az:83,night:.34,si:2.2},'Golden hour'],[7,{...G_,el:11,az:87},'Golden hour'],[9,TIMES.Morning,'Morning'],[12.5,{...TIMES.Afternoon,el:62,az:180,cs:2.7},'Afternoon'],[15.5,TIMES.Afternoon,'Afternoon'],[18,G_,'Golden hour'],[19,{...G_,el:1.2,az:266,night:.40,si:2},'Golden hour']];
export const nameAt=h=>h<5.75||h>=19?'Night':h<11.75?'Morning':h<16.75?'Afternoon':'Golden hour';
export function skyAt(h){if(nameAt(h)=='Night')return{...TIMES.Night,of:['Night','Night',0]};let i=0;while(i<DAY.length-2&&h>=DAY[i+1][0])i++;const[a,A,an]=DAY[i],[b,B,bn]=DAY[i+1],k=(h-a)/(b-a),mix=(x,y)=>Array.isArray(x)?x.map((v,j)=>mix(v,y[j])):x+(y-x)*k,o={of:[an,bn,k]};for(const q in A)o[q]=mix(A[q],B[q]);return o}
export function makeSky(scene,renderer,low,film){
 const u={sun:{value:new T.Vector3},uNight:U.night,env:{value:0},glow:{value:new T.Color},uAir:{value:null},dA:{value:null},dB:{value:null},dK:{value:0},cSun:{value:new T.Color},cAmb:{value:new T.Color},cover:{value:.5}};
 const air=new T.DataTexture(new Uint16Array(AW*AH*4),AW,AH,T.RGBAFormat,T.HalfFloatType);air.minFilter=air.magFilter=T.LinearFilter;u.uAir.value=air;const clouds=makeClouds(renderer,low,u),fill=px=>{for(let i=0;i<px.length;i++)air.image.data[i]=T.DataUtils.toHalfFloat(Math.min(px[i],6e4));air.needsUpdate=true};
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:true,fog:false,uniforms:u,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;uniform vec3 sun,glow;uniform float uNight,env,dK;uniform sampler2D uAir,dA,dB;${DOME}
  float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  vec3 air(vec3 v){vec2 s=normalize(sun.xz+1e-5),h=normalize(v.xz+1e-5);return texture2D(uAir,vec2(acos(clamp(dot(s,h),-1.,1.))/3.14159*.9896+.0052,sqrt(max(v.y,0.))*.9792+.0104)).rgb;}
  vec4 soft(sampler2D t,vec2 q){vec2 e=.7/vec2(textureSize(t,0));return .25*(texture2D(t,q+e)+texture2D(t,q-e)+texture2D(t,q+vec2(e.x,-e.y))+texture2D(t,q+vec2(-e.x,e.y)));}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=air(v);
   if(env<.5){if(uNight>.5){vec3 q=floor(v*260.);float r=h(q);c+=step(.9965,r)*1.6*(1.-smoothstep(.10,.34,length(fract(v*260.)-.5)))*smoothstep(.05,.4,y)*vec3(.8,.85,1.)*(.4+.6*fract(r*991.));c+=vec3(.20,.12,.05)*exp(-y*9.);}
    c+=mix(glow,vec3(1.),.6)*smoothstep(uNight>.5?.99975:.99990,uNight>.5?.99982:.99997,dot(v,sun))*(uNight>.5?1.2:26.);}
   if(v.y>.001){vec2 q=domeUv(v);vec4 k=mix(soft(dA,q),soft(dB,q),dK);k.rgb/=1.+.16*max(k.r,max(k.g,k.b));c=c*k.a+k.rgb;}
   if(v.y<0.)c=mix(c,vec3(.24,.17,.11)*(1.-uNight*.93),smoothstep(0.,-.35,v.y)*env);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
 const sky=new T.Mesh(new T.SphereGeometry(1,32,20),m);sky.frustumCulled=false;sky.renderOrder=8;scene.add(sky);
 const es=new T.Scene,em=sky.clone();es.add(em);const pg=new T.PMREMGenerator(renderer);let rt=null;
 const sun=new T.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.setScalar(low?1536:3072);sun.shadow.bias=-.0004;sun.shadow.normalBias=.06;scene.add(sun,sun.target);
 const far=new T.DirectionalLight(0x000000,1);far.castShadow=true;far.shadow.mapSize.setScalar(low?1536:3072);far.shadow.bias=-.0006;far.shadow.normalBias=.45;far.shadow.radius=1.2;far.shadow.autoUpdate=false;{const c=far.shadow.camera,R=520;c.left=c.bottom=-R;c.right=c.top=R;c.near=1;c.far=2600}scene.add(far,far.target);let fx=1e9,fz=1e9,fd=0,first=true;
 scene.fog=new T.FogExp2(0xffffff,.000085);const dir=new T.Vector3;
 return{sun,far,dir,sky,clouds,
  // true when the wide map is redrawn in this frame; the sharp one then sits still so moving things do not blink
  wide(on,x,y,z){if(first){first=false;return false}if(!on||Math.hypot(x-fx,z-fz)<90&&!fd)return false;fx=x;fz=z;fd=0;const st=1040/(low?1536:3072)*4,k=v=>Math.round(v/st)*st;far.target.position.set(k(x),y,k(z));far.position.copy(far.target.position).addScaledVector(dir,1300);far.shadow.needsUpdate=true;sun.shadow.autoUpdate=false;return true},wideDone(){sun.shadow.autoUpdate=true},set(look){const t=typeof look=='string'?TIMES[look]:look,e=t.el*Math.PI/180,a=t.az*Math.PI/180;dir.set(Math.cos(e)*Math.sin(a),Math.sin(e),-Math.cos(e)*Math.cos(a));u.sun.value.copy(dir);U.sun.value.copy(dir);fd=1;u.glow.value.setRGB(...t.glow);u.cover.value=t.cl;U.night.value=t.night;let px;
   if(t.night>.5){px=new Float32Array(AW*AH*4);for(let j=0;j<AH;j++)for(let i=0;i<AW;i++){const y=(j/(AH-1))**2,k=1-Math.exp(-y*3.4),n=(j*AW+i)*4;for(let q=0;q<3;q++)px[n+q]=t.hor[q]+(t.top[q]-t.hor[q])*k+t.glow[q]*.22*Math.max(0,Math.cos(i/(AW-1)*Math.PI)*Math.sqrt(1-y*y)*Math.cos(e)+y*Math.sin(e))**6;px[n+3]=1}}else px=scatter(e,t.dust,t.gain);fill(px);
   // cloud light: the sun after its way through the air, and the average of the sky
   const at=(i,j)=>[0,1,2].map(q=>px[(j*AW+i)*4+q]),am=[0,0,0];for(let j=8;j<AH;j+=6)for(let i=4;i<AW;i+=12)at(i,j).forEach((v,q)=>am[q]+=v/56);const sl=t.night>.5?t.sun:sunlight(e,t.dust);u.cSun.value.setRGB(...sl).multiplyScalar(t.cs);u.cAmb.value.setRGB(...am).multiplyScalar(t.ca);
   const side=at(AW>>1,5),to=at(0,5);haze.fogDir.value.set(dir.toArray());haze.fogSun.value.set(to.map((v,q)=>Math.max(0,Math.min(v,3)-side[q])));clouds.fresh();
   sun.color.setRGB(...t.sun);sun.intensity=t.si;film?scene.fog.color.setRGB(...side):scene.fog.color.setRGB(...t.hor).multiplyScalar(.93);scene.fog.density=t.fog;scene.environmentIntensity=t.env;renderer.toneMappingExposure=t.exp;
   u.env.value=1;const old=rt;const tm=renderer.toneMapping;renderer.toneMapping=T.NoToneMapping;rt=pg.fromScene(es,0,.1,10);renderer.toneMapping=tm;u.env.value=0;scene.environment=rt.texture;old?.dispose();return t},
  follow(x,y,z,R){const st=R/ (low?768:1536)*4,k=v=>Math.round(v/st)*st;sun.target.position.set(k(x),y,k(z));const D=Math.max(400,R*2.2);sun.position.copy(sun.target.position).addScaledVector(dir,D);const c=sun.shadow.camera;if(c.right!==R){c.left=c.bottom=-R;c.right=c.top=R;c.near=1;c.far=D*2.2;sun.shadow.normalBias=R/1500;c.updateProjectionMatrix()}}}}
