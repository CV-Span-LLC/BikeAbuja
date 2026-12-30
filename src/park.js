// Magicland, the old Wonderland, at the foot of Kukwaba hill: the ground it stands on. The outline is OpenStreetMap's; the forecourt, the gate,
// the paths and the place of the water ride, the coaster, the halls, the round plaza, the pendulum and the arcade follow a satellite picture.
// Rides that cannot be told apart from above stand where there is room for them: their places are estimates.
export const GATE2={x:-4257,z:2001,a:Math.atan2(-.645,.765)};// a: which way the front looks, over the forecourt
// the part behind the castle that is levelled into gentle ground, as the terraces do there
export const PAID=[[-4275,1985],[-4266,1971],[-4243,1925],[-4240,1849],[-4236,1797],[-4240,1745],[-4232,1690],[-4196,1677],[-4152,1681],[-4086,1690],[-4078,1760],[-4076,1860],[-4078,1935],[-4098,1954],[-4146,1967],[-4190,1990],[-4240.2,2015.2]];
export const PATHS=[
 [5,[-4290,2040],[-4275,2023],[-4257,2001],[-4243,1984],[-4222,1966],[-4196,1946],[-4180,1933]],
 [4.6,[-4180,1933],[-4170,1931.5],[-4159,1929],[-4153.6,1919],[-4155,1908],[-4164,1902.4],[-4175,1903.6],[-4182,1912],[-4183,1924],[-4180,1933]],
 [5,[-4155,1908],[-4154.5,1890],[-4154,1868],[-4152,1835],[-4150,1812],[-4150,1776],[-4150.5,1745],[-4150.5,1702]],
 [4.2,[-4182,1912],[-4198,1900],[-4201,1872],[-4198,1842],[-4192,1812],[-4188,1788],[-4176,1779],[-4150,1776]],
 [4.2,[-4153.6,1919],[-4132,1910],[-4116,1898],[-4111,1872],[-4110,1846],[-4124,1820],[-4150,1812]],
 [3.6,[-4150,1776],[-4134,1773],[-4126,1772]]];
const lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>v<a?a:v>b?b:v;
export function shapePark(W,height,inside,add){const[nw,nh,st]=W.near,[X0,,Z0]=W.box,O=Float32Array.from(W.H),at=(i,j)=>O[j*nw+i],mid=j=>{const u=(-4165-X0)/st,i=u|0;return lerp(at(i,j),at(i+1,j),u-i)};
 for(let j=Math.ceil((1680-Z0)/st);j<=(2000-Z0)/st;j++){const z=Z0+j*st,c=(mid(j-1)+2*mid(j)+mid(j+1))/4,q=cl((z-1920)/70,0,1),x0=z<1930?-4236:z<1960?-4245:-4262;
  for(let i=Math.ceil((x0-X0)/st);i<=(-4060-X0)/st;i++){const x=X0+i*st,e=x>-4075?.5:1;W.H[j*nw+i]=lerp(O[j*nw+i],c+(x<-4165?lerp(.05,.105,q):lerp(.05,.025,q))*(-4165-x),e)}}
 for(const[w,...q]of PATHS){const r={id:W.roads.length,c:1,one:false,lift:false,w,name:'',p:[],len:0,park:1};const P=[];for(let k=0;k+1<q.length;k++){const[a,b,c,d]=[q[Math.max(0,k-1)],q[k],q[k+1],q[Math.min(q.length-1,k+2)]],n=Math.max(1,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/6));for(let i=0;i<n;i++){const t=i/n,h=n=>.5*(2*b[n]+(c[n]-a[n])*t+(2*a[n]-5*b[n]+4*c[n]-d[n])*t*t+(3*b[n]-a[n]-3*c[n]+d[n])*t*t*t);P.push([h(0),h(1)])}}P.push(q.at(-1));
  P.forEach(([x,z],k)=>{if(k)r.len+=Math.hypot(x-r.p[k-1].x,z-r.p[k-1].z);r.p.push({x,z,o:0,j:0,s:r.len})});W.roads.push(r);add(r)}
 // the survey's trees are guesses: inside the park they are planted again, along the paths and between the rides
 W.trees=W.trees.filter(t=>!inside(PAID,t.x,t.z)&&!(t.x>-4322&&t.x<-4255&&t.z>1985&&t.z<2080))}
