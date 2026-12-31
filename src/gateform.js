// The shape of the City Gate on its own, shared by the city (gate.js) and the loading scene (ridein.js).
import * as T from 'three';
import{sheet}from'./file.js';
export const mirror=g=>{const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){p.setX(i,-p.getX(i));n.setX(i,-n.getX(i))}for(let i=0;i<p.count;i+=3)for(const a of[p,n]){const v=[a.getX(i+1),a.getY(i+1),a.getZ(i+1)];a.setXYZ(i+1,a.getX(i+2),a.getY(i+2),a.getZ(i+2));a.setXYZ(i+2,...v)}return g};
export function armsPicture(){const c=sheet(512,512);const g=c.getContext('2d'),P=(f,q,s)=>{g.beginPath();q(g);g.closePath();g.fillStyle=f;g.fill();if(s){g.strokeStyle=s;g.lineWidth=5;g.stroke()}};
 // eagle over the wreath
 P('#b3161b',g=>{g.moveTo(256,18);g.bezierCurveTo(272,22,280,36,272,52);g.bezierCurveTo(300,40,338,40,372,66);g.bezierCurveTo(352,74,344,84,350,96);g.bezierCurveTo(330,92,322,102,322,116);g.bezierCurveTo(304,108,292,116,286,130);g.lineTo(226,130);g.bezierCurveTo(220,116,208,108,190,116);g.bezierCurveTo(190,102,182,92,162,96);g.bezierCurveTo(168,84,160,74,140,66);g.bezierCurveTo(174,40,212,40,240,52);g.bezierCurveTo(232,38,240,22,256,18)});
 for(let i=0;i<6;i++){g.fillStyle=i&1?'#f5f5ee':'#0b7a3e';g.fillRect(190+i*22,128,22,15)}
 // horses, one each side
 for(const s of[1,-1]){g.save();g.translate(256,0);g.scale(s,1);P('#cfccc2',g=>{g.moveTo(96,214);g.bezierCurveTo(100,178,122,146,152,140);g.lineTo(156,126);g.lineTo(166,142);g.bezierCurveTo(178,152,176,166,168,174);g.bezierCurveTo(188,206,196,250,190,292);g.bezierCurveTo(206,318,204,360,192,398);g.lineTo(172,398);g.bezierCurveTo(176,362,170,338,152,322);g.lineTo(140,398);g.lineTo(120,398);g.bezierCurveTo(124,356,120,316,122,286);g.lineTo(98,262);g.lineTo(84,238);g.lineTo(92,226);g.lineTo(120,246);g.bezierCurveTo(126,220,124,206,118,200);g.lineTo(104,222)},'#3f3d38');P('#3f3d38',g=>{g.moveTo(166,150);g.bezierCurveTo(192,176,202,214,196,250);g.bezierCurveTo(186,220,178,196,160,172)});g.restore()}
 // black shield, white Y for the Niger and the Benue
 P('#101211',g=>{g.moveTo(176,150);g.lineTo(336,150);g.lineTo(336,262);g.bezierCurveTo(336,322,296,356,256,378);g.bezierCurveTo(216,356,176,322,176,262)},'#e9e6da');
 g.strokeStyle='#fbfbf7';g.lineWidth=20;g.lineJoin='round';for(const s of[1,-1]){g.beginPath();g.moveTo(256+s*74,166);g.bezierCurveTo(256+s*50,184,256+s*56,206,256+s*30,222);g.bezierCurveTo(256+s*10,236,256+s*8,246,256,262);g.lineTo(256,362);g.stroke()}
 P('#2c8a44',g=>{g.ellipse(256,404,170,28,0,0,6.3)});for(let i=0;i<14;i++){g.fillStyle=['#c8202a','#f3c23a'][i&1];g.beginPath();g.arc(104+i*23.4,400+(i%3)*7,5,0,7);g.fill()}
 P('#eebf3c',g=>{g.moveTo(66,420);g.bezierCurveTo(180,462,332,462,446,420);g.lineTo(452,462);g.bezierCurveTo(336,506,176,506,60,462)},'#8a6714');
 g.fillStyle='#1a1a14';g.font='800 21px Arial,sans-serif';g.textAlign='center';const t='UNITY AND FAITH, PEACE AND PROGRESS';[...t].forEach((q,i)=>{const u=(i-(t.length-1)/2)/t.length,x=256+u*362;g.save();g.translate(x,475-u*u*88);g.rotate(-u*.42);g.scale(.62,1);g.fillText(q,0,0);g.restore()});
 return c}
// a leg: straight inside, sweeping out to a broad foot
export function leg(){const L=new T.Shape;L.moveTo(5.85,-.6);L.lineTo(16,-.6);L.lineTo(16,2.9);L.quadraticCurveTo(9.35,8.7,8.03,15.4);L.lineTo(8.03,25);L.lineTo(6.55,25);L.lineTo(6.55,14.3);L.lineTo(5.85,14.3);L.closePath();return new T.ExtrudeGeometry(L,{depth:2.1,curveSegments:28,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2}).translate(0,0,-1.05);}
// a fin that props a leg, front or back
export function fin(e){const f=new T.Shape;f.moveTo(1,-.6);f.lineTo(4.3,-.6);f.lineTo(4.3,.6);f.quadraticCurveTo(2.0,4.8,1.75,10.2);f.lineTo(1,10.2);f.closePath();return new T.ExtrudeGeometry(f,{depth:1.5,curveSegments:14,bevelEnabled:false}).translate(0,0,-.75).rotateY(-Math.PI/2*e)}
