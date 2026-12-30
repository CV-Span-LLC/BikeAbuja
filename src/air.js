// The air. Works out, for a sun position, what colour the sky is in every direction: sunlight scattered by air (blue) and by dust
// (white, strong round the sun), dimmed on its way through both. Done once per time of day into a small table the shaders read.
import * as T from 'three';
export const AW=96,AH=48;const Rg=6360,Rt=6430,BR=[5.8e-3,13.5e-3,33.1e-3],BO=[.65e-3,1.88e-3,.085e-3],HR=8,HM=1.1;
const out=(r,mu,R)=>{const b=r*mu,d=b*b-r*r+R*R;return d<0?-1:-b+Math.sqrt(d)};
function depth(r,mu,n=8){const L=out(r,mu,Rt),ds=L/n;let a=0,m=0,o=0;for(let i=0;i<n;i++){const t=(i+.5)*ds,h=Math.sqrt(r*r+t*t+2*r*t*mu)-Rg;if(h<0){const e=Math.exp(-h/2);a+=e*ds*4;m+=e*ds*4;continue}a+=Math.exp(-h/HR)*ds;m+=Math.exp(-h/HM)*ds;o+=Math.max(0,1-Math.abs(h-25)/15)*ds}return[a,m,o]}
const tr=(d,bm)=>BR.map((b,i)=>Math.exp(-(b*d[0]+bm*1.1*d[1]+BO[i]*d[2])));
// el: sun height in radians, dust: how hazy (1 clear, 5 harmattan)
export function sunlight(el,dust){return tr(depth(Rg+.5,Math.sin(el),24),dust*4e-3)}
export function scatter(el,dust,gain,px=new Float32Array(AW*AH*4)){const bm=dust*4e-3,g=.77,r0=Rg+.5,sx=Math.cos(el),sy=Math.sin(el);
 for(let j=0;j<AH;j++){const y=((j)/(AH-1))**2,c=Math.sqrt(Math.max(0,1-y*y));for(let i=0;i<AW;i++){const a=i/(AW-1)*Math.PI,vx=Math.cos(a)*c,mu=vx*sx+y*sy;// i: angle round from the sun, j: height above the horizon
   const L=Math.min(out(r0,y,Rt),420),n=18,R=[0,0,0],M=[0,0,0],S=[0,0,0];let oa=0,om=0,oo=0,t0=0;for(let k=0;k<n;k++){const t1=L*((k+1)/n)**2,ds=t1-t0,t=(t0+t1)/2;t0=t1;const r=Math.sqrt(r0*r0+t*t+2*r0*t*y),h=r-Rg,da=Math.exp(-h/HR)*ds,dm=Math.exp(-h/HM)*ds,dz=Math.max(0,1-Math.abs(h-25)/15)*ds;oa+=da/2;om+=dm/2;oo+=dz/2;
    const s=depth(r,(r0*sy+t*mu)/r,6),T_=tr([oa+s[0],om+s[1],oo+s[2]],bm),V=tr([oa,om,oo],bm),up=tr([s[0]*.5,s[1]*.5,s[2]*.5],bm);
    for(let q=0;q<3;q++){R[q]+=T_[q]*da;M[q]+=T_[q]*dm;S[q]+=V[q]*up[q]*(da*BR[q]+dm*bm)}oa+=da/2;om+=dm/2;oo+=dz/2}
   const pr=.0597*(1+mu*mu),pm=.1194*(1-g*g)*(1+mu*mu)/((2+g*g)*(1+g*g-2*g*mu)**1.5),k=(j*AW+i)*4;for(let q=0;q<3;q++)px[k+q]=gain*(R[q]*BR[q]*pr+M[q]*bm*pm+S[q]*.032*(.35+.65*Math.max(0,sy)**.5));px[k+3]=1}}
 return px}
// Haze between the eye and things: thicker low down, blue in shade, glowing towards the sun. Replaces the flat fog of every material.
const S=n=>new Float32Array(n);export const haze={fogSun:{value:S(3)},fogDir:{value:S(3)}};
for(const k of['basic','lambert','phong','standard','physical','points','toon','matcap'])if(T.ShaderLib[k])Object.assign(T.ShaderLib[k].uniforms,{fogSun:{value:haze.fogSun.value},fogDir:{value:haze.fogDir.value}});
const C=T.ShaderChunk;
C.fog_pars_vertex='#ifdef USE_FOG\n varying vec3 vFogW;\n#endif';
C.fog_vertex='#ifdef USE_FOG\n vFogW=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
C.fog_pars_fragment='#ifdef USE_FOG\n uniform vec3 fogColor,fogSun,fogDir;varying vec3 vFogW;uniform float fogDensity,fogNear,fogFar;\n#endif'.replace(',fogNear,fogFar','');
C.fog_fragment=`#ifdef USE_FOG
 {float fd=length(vFogW),a=max(cameraPosition.y,0.)/700.,b=max(cameraPosition.y+vFogW.y,0.)/700.,q=b-a;float dn=abs(q)<.002?exp(-a):(exp(-a)-exp(-b))/q;
 vec3 tr=exp(-fd*fogDensity*dn*vec3(.72,.92,1.25));vec3 fc=fogColor;
 #ifndef TONE_MAPPING
 float mu=max(dot(vFogW/max(fd,.01),fogDir),0.);fc+=fogSun*(mu*mu*mu*.45+pow(mu,14.)*.55);
 #endif
 gl_FragColor.rgb=gl_FragColor.rgb*tr+fc*(1.-tr);}
#endif`;
