// What stands round the rider, caught as a small all-round picture and refreshed one side at a time as the bike moves.
// Paint and chrome mirror it (trees, house fronts, road), and its blurriest version is the light that bounces off the street.
import * as T from 'three';
const S=T.ShaderChunk,un={uNearT:{value:null},uNearK:{value:0}};
S.envmap_physical_pars_fragment+=`
#ifdef NEAR_ENV
uniform samplerCube uNearT;uniform float uNearK;float gNear=0.;
#endif
`;
S.lights_fragment_maps+=`
#if defined(NEAR_ENV)&&defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
gNear=uNearK*(1.-smoothstep(30.,75.,length(vViewPosition)));
if(gNear>0.){vec3 nw=inverseTransformDirection(geometryNormal,viewMatrix),vr=-geometryViewDir;
 irradiance=mix(irradiance,PI*envMapIntensity*(textureLod(uNearT,nw,5.).rgb*.6+textureLod(uNearT,nw,7.).rgb*.4),gNear*.7);
 radiance=mix(radiance,envMapIntensity*min(textureLod(uNearT,inverseTransformDirection(reflect(vr,geometryNormal),viewMatrix),1.+5.*sqrt(material.roughness)).rgb,vec3(6.)),gNear);
 #ifdef USE_CLEARCOAT
 clearcoatRadiance=mix(clearcoatRadiance,envMapIntensity*min(textureLod(uNearT,inverseTransformDirection(reflect(vr,geometryClearcoatNormal),viewMatrix),.4).rgb,vec3(6.)),gNear);
 #endif
}
#endif
`;
// One pixel that is not a number would spread through the blurred versions of that picture and turn every car near it black:
// no material may put one out. The bits are tested because some graphics drivers optimise isnan() away.
S.opaque_fragment+=`
{uvec3 nb=floatBitsToUint(gl_FragColor.rgb)&0x7f800000u;if(any(equal(nb,uvec3(0x7f800000u))))gl_FragColor.rgb=vec3(.05);}
`;
// let a material mirror the street
export function mirror(m){const f=m.onBeforeCompile,k=m.customProgramCacheKey;m.defines={...m.defines,NEAR_ENV:1};m.onBeforeCompile=(s,r)=>{f.call(m,s,r);Object.assign(s.uniforms,un)};m.customProgramCacheKey=()=>'near'+k.call(m);return m}
export function makeProbe(R,scene,phone){
 const rt=new T.WebGLCubeRenderTarget(phone?64:128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cc=new T.CubeCamera(.4,phone?500:1200,rt);
 let hide=null,i=0,n=0,full=false,on=true,px=1e9,pz=0,wait=0;cc.coordinateSystem=R.coordinateSystem;cc.updateCoordinateSystem();un.uNearT.value=rt.texture;
 const side=()=>{if(!hide||!i){hide=[];/* looked up afresh each round: cars get their real bodies, and with them a mirroring paint, well after the start */scene.traverse(o=>{if(o.material&&[].concat(o.material).some(m=>m.defines?.NEAR_ENV))hide.push(o)})}
  const was=hide.map(o=>o.visible),au=R.shadowMap.autoUpdate,t0=R.getRenderTarget();hide.forEach(o=>o.visible=false);R.shadowMap.autoUpdate=false;rt.texture.generateMipmaps=i==5;R.setRenderTarget(rt,i);R.clear();R.render(scene,cc.children[i]);R.setRenderTarget(t0);R.shadowMap.autoUpdate=au;hide.forEach((o,k)=>o.visible=was[k]);if(i==5)full=true;i=(i+1)%6};
 return{rt,fresh(){n=6;px=1e9},off(){on=false;un.uNearK.value=0},
  // also hides whatever the caller names (the rider's own bike)
  tick(x,y,z,go,me){if(!on||!go){un.uNearK.value=0;return}const d=Math.hypot(x-px,z-pz);if(d>40){n=6;full=false}if(i==0&&!n&&d>2.5)n=6;if(n){if(i==0){px=x;pz=z;cc.position.set(x,y+1.3,z);cc.updateMatrixWorld(true)}if(!full||--wait<=0){const v=me.visible;me.visible=false;do{side();n--}while(!full&&n>0);me.visible=v;wait=phone?6:3}}un.uNearK.value=full?1:0}}}
