// The crowd's shapes, packed by tools/pack_people.py: differences, column by column, low bytes before high bytes.
export function unpackPerson(u,at,n,count){let p=at;
 const cols=(K,c,wide)=>{const out=new K(n*c),m=n*c,M=wide?65535:255;for(let j=0;j<c;j++){let a=0;for(let i=0;i<n;i++){const q=p+j*n+i,z=wide?u[q]|u[q+m]<<8:u[q];a=(a+((z>>1)^-(z&1)))&M;out[i*c+j]=a}}p+=wide?m*2:m;return out};
 const P=cols(Int16Array,3,true),pos=new Float32Array(n*3);for(let i=0;i<pos.length;i++)pos[i]=P[i]/8192;
 const nor=cols(Int8Array,4),uv=cols(Uint16Array,2,true),bi=cols(Uint8Array,4),bw=cols(Uint8Array,4),fd=cols(Int8Array,4),idx=new Uint16Array(count);
 for(let i=0,hi=0;i<count;i++){idx[i]=hi-(u[p+i]|u[p+count+i]<<8);if(idx[i]==hi)hi++}
 return{pos,nor,uv,bi,bw,fd,idx}}
