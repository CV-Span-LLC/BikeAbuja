// What a file looks like once built: the binary map and people files are squeezed. The game spots a squeezed file by its first bytes (bytes() in src/file.js).
import{readFileSync,readdirSync,statSync}from'node:fs';import{gzipSync}from'node:zlib';import{createHash}from'node:crypto';
export const squeezed=(name,b)=>/^(data|people)\/[^/]+\.bin$/.test(name)&&(b[0]!=0x1f||b[1]!=0x8b)?gzipSync(b,{level:9}):b;
// the mark of a file's contents, the same one server/index.js gives it
export const mark=b=>createHash('sha1').update(b).digest('base64url').slice(0,10);
export function marks(dir='public'){const o={};for(const f of readdirSync(dir,{recursive:true})){const n=f.replaceAll('\\','/');if(!/^(data|people|cars|tex|sounds|voices|ui)\//.test(n)||/(^|\/)\./.test(n)||!statSync(`${dir}/${f}`).isFile())continue;o[n]=mark(squeezed(n,readFileSync(`${dir}/${f}`)))}return o}
