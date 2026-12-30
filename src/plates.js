// Abuja number plates: flag, slogan, map outline, skyline and embossed letters, 32 numbers on one sheet.
import * as T from 'three';
export const PLATE={value:null},NP=32;// 0-23 private (blue), 24-27 commercial (red), 28-31 official (green)
// outline of Nigeria, simplified, 0..1 from the west coast to Lake Chad
const NG=[[.02,.72],[.03,.55],[.08,.47],[.07,.33],[.13,.22],[.12,.10],[.20,.03],[.30,.07],[.38,.13],[.47,.08],[.58,.13],[.68,.10],[.78,.13],[.86,.05],[.95,.08],[.99,.22],[.93,.34],[.88,.48],[.82,.60],[.76,.72],[.66,.70],[.58,.80],[.54,.92],[.44,.95],[.33,.98],[.26,.88],[.20,.76],[.10,.76]];
const LGA=['ABC','ABJ','BWR','GWA','KUJ','KWL','RBC','YAB'];
export function makePlates(small){const W=small?256:512,H=W/2,c=document.createElement('canvas');c.width=W*4;c.height=H*8;const g=c.getContext('2d'),A='ABCDEFGHJKLMNPQRSTUVWXYZ';let s=7;const R=n=>{s=(s*16807)%2147483647;return s%n};
 for(let i=0;i<NP;i++){g.save();g.translate(i%4*W,(i/4|0)*H);g.scale(W/512,W/512);g.beginPath();g.rect(0,0,512,256);g.clip();
  const ink=i<24?'#2a22a8':i<28?'#b3151b':'#0d6b3a',edge=i<24?'#14106a':i<28?'#6d0b0f':'#06391f';
  g.fillStyle='#f1f0ea';g.fillRect(0,0,512,256);g.strokeStyle='#cfcec6';g.lineWidth=7;g.beginPath();g.roundRect(5,5,502,246,20);g.stroke();
  g.beginPath();NG.forEach(([x,y],k)=>{const X=172+x*236,Y=42+y*184;k?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath();g.fillStyle='#c9ead3';g.fill();g.strokeStyle='#58b981';g.lineWidth=2;g.stroke();
  g.fillStyle='#17935a';g.beginPath();g.moveTo(10,246);g.lineTo(10,216);g.bezierCurveTo(50,196,80,192,108,206);g.bezierCurveTo(126,216,150,228,176,232);g.lineTo(330,234);g.lineTo(344,234);g.lineTo(346,212);g.lineTo(328,204);g.lineTo(376,204);g.lineTo(360,212);g.lineTo(362,234);g.lineTo(418,232);g.lineTo(450,214);g.lineTo(484,232);g.lineTo(502,232);g.lineTo(502,246);g.closePath();g.fill();
  g.fillStyle='#0f9a57';g.fillRect(28,16,52,32);g.fillStyle='#fff';g.fillRect(45,16,18,32);
  g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle='#111';g.font='900 34px Rockwell,"Roboto Slab","Bookman Old Style",Georgia,serif';g.save();g.translate(256,42);g.scale(1.28,.92);g.fillText('ABUJA',0,0);g.restore();g.font='400 17px "Century Gothic",Futura,"Avenir Next",Arial,sans-serif';g.fillText('CENTRE OF UNITY',256,62);g.font='400 14px Georgia,serif';g.fillText('FEDERAL REPUBLIC OF NIGERIA',256,242);
  const n=String(100+R(900)),t=i<28?LGA[(i*3+R(3))%8]+'-'+n+A[R(24)]+A[R(24)]:'FG-'+n+'A'+(1+R(8));
  g.font='700 142px "DIN Condensed","Bebas Neue","Arial Narrow",Impact,sans-serif';const w=g.measureText(t).width;g.save();g.translate(256,206);g.scale(456/w,1.0);for(const[x,y,q]of[[3,4,'rgba(0,0,0,.32)'],[-2,-2,'rgba(255,255,255,.95)'],[0,0,ink]]){g.fillStyle=q;g.fillText(t,x,y)}g.strokeStyle=edge;g.globalAlpha=.35;g.lineWidth=1.5;g.strokeText(t,0,0);g.restore();
  for(const[x,y]of[[104,30],[408,30],[104,232],[408,232]]){g.fillStyle='#8d8f90';g.beginPath();g.arc(x,y,7,0,7);g.fill();g.fillStyle='#3a3b3c';g.beginPath();g.arc(x+1,y+1,3,0,7);g.fill()}
  for(let k=0;k<26;k++){g.fillStyle=`rgba(130,82,48,${.02+R(8)/160})`;g.beginPath();g.ellipse(R(512),180+R(80),10+R(60),4+R(14),0,0,7);g.fill()}g.restore()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;PLATE.value=t}
// GLSL: colour of plate number id at local position u (0..1, y up)
export const PLATE_GLSL='uniform sampler2D uPlate;vec3 plateAt(float id,vec2 u){float c=mod(id,4.),r=floor(id/4.);return texture2D(uPlate,vec2((c+clamp(u.x,.004,.996))/4.,1.-(r+1.-clamp(u.y,.008,.992))/8.)).rgb;}';
