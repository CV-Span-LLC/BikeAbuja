// Thin things that stand still and must not be ridden or walked through: lamp posts, traffic-light posts, tree trunks, sign posts, bridge piers.
const C=8,H=new Map,key=(i,j)=>i*8192+j,moving=[];
export const posts=[];
export function addPost(x,z,r,y,kind='pole'){const p={x,z,r,y,kind},k=key(Math.floor(x/C),Math.floor(z/C)),a=H.get(k);posts.push(p);a?a.push(p):H.set(k,[p]);return p}
// the few street signs that are moved along with the rider
export function setSigns(list){moving.length=0;for(const[x,z,y]of list)moving.push({x,z,r:.05,y,kind:'pole'})}
export function eachPost(x,z,R,y,f){const n=Math.ceil(R/C),ci=Math.floor(x/C),cj=Math.floor(z/C);
 for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const a=H.get(key(ci+i,cj+j));if(a)for(const p of a)if(y-p.y>-1.6&&y-p.y<2.6&&Math.abs(p.x-x)<=R&&Math.abs(p.z-z)<=R)f(p)}
 for(const p of moving)if(Math.abs(y-p.y)<2&&Math.abs(p.x-x)<=R&&Math.abs(p.z-z)<=R)f(p)}
