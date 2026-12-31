// After a build: squeeze the binary files in dist
import{readdirSync,readFileSync,writeFileSync}from'node:fs';import{squeezed}from'./squeeze.mjs';
for(const d of['data','people'])for(const f of readdirSync('dist/'+d))if(f.endsWith('.bin'))writeFileSync(`dist/${d}/${f}`,squeezed(`${d}/${f}`,readFileSync(`dist/${d}/${f}`)))
