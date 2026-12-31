// Lists of plain numbers that grow, held as tightly as the graphics chip wants them. The city's shapes are millions of numbers: ordinary lists hold
// each in eight bytes and leave the page a second copy to make, which is more than Safari gives a page on a phone. A list grows by whole blocks, so
// nothing is copied until it is done. scale: for numbers from -1 to 1 kept as small whole ones.
import{BufferAttribute}from'three';
export class List{constructor(K,scale=0){this.K=K;this.scale=scale;this.old=[];this.a=new K(384);this.n=0;this.length=0}
 push(...v){let{a,n}=this;const l=v.length,s=this.scale;if(n+l>a.length){this.old.push(a.subarray(0,n));a=this.a=new this.K(Math.max(l,Math.min(49152,a.length*2)));n=0}if(s)for(let i=0;i<l;i++)a[n+i]=Math.round(v[i]*s);else for(let i=0;i<l;i++)a[n+i]=v[i];this.n=n+l;this.length+=l}
 // all the numbers in one piece; the list is empty afterwards
 done(){const r=new this.K(this.length);let o=0;for(const b of this.old){r.set(b,o);o+=b.length}r.set(this.a.subarray(0,this.n),o);this.old=[];this.a=null;return r}}
// an index as small as it can be
export const index=(l,most)=>{const a=l instanceof List?l.done():l;return most>65535?a:new Uint16Array(a)};
// a finished shape, stored in about half the room for light graphics; the page lets go of its copy once the graphics chip has it
const gone=function(){this.array=new this.array.constructor(0)};
export function pack(g){if(!g||g.userData.packed)return g;g.userData.packed=true;g.boundingSphere||g.computeBoundingSphere();g.boundingBox||g.computeBoundingBox();const A=g.attributes;
 const small=(k,K,most)=>{const a=A[k];if(!a||!(a.array instanceof Float32Array)||a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute)return;const s=a.itemSize,n=a.count,w=s==3&&K==Int8Array?4:s,o=new K(n*w);for(let i=0;i<n;i++)for(let j=0;j<s;j++){const v=a.array[i*s+j];if(v>1||v<-1)return;o[i*w+j]=Math.round(v*most)}g.setAttribute(k,new BufferAttribute(o,w,true))};
 small('normal',Int8Array,127);small('color',Uint8Array,255);// browsers without half size numbers keep the full ones
 if(typeof Float16Array!='undefined')for(const k of['aW','aK','aA']){const a=A[k];if(a?.array instanceof Float32Array&&!a.isInstancedBufferAttribute&&!a.isInterleavedBufferAttribute)g.setAttribute(k,new BufferAttribute(new Float16Array(a.array),a.itemSize))}
 for(const q of[...Object.values(g.attributes),g.index])if(q&&!q.isInstancedBufferAttribute&&!q.isInterleavedBufferAttribute)q.onUpload(gone);return g}
