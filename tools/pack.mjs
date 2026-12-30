// After a build: squeeze the binary files in dist. The game spots a squeezed file by its first bytes and opens it itself (see bytes() in src/world.js).
import{readdirSync,readFileSync,writeFileSync}from'node:fs';import{gzipSync}from'node:zlib';
for(const d of['dist/data','dist/people'])for(const f of readdirSync(d))if(f.endsWith('.bin')){const b=readFileSync(`${d}/${f}`);if(b[0]!=0x1f||b[1]!=0x8b)writeFileSync(`${d}/${f}`,gzipSync(b,{level:9}))}
