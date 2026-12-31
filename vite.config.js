import tailwindcss from '@tailwindcss/vite'
import { marks } from './tools/squeeze.mjs'
// While developing, the pages the server makes (About, Privacy, Places and so on) come from the local copy started with `npm run demo`.
const pages='^/(about|credits|privacy|terms|copyright|places|bikes|how-to-play)/'
export default ({command})=>({ base:'./', plugins:[tailwindcss()], define:command=='build'?{ __MARKS__:JSON.stringify(marks()) }:{}, server:{ proxy:{ [pages]:'http://127.0.0.1:8097' } }, worker:{ format:'es' }, build:{ target:'es2022', chunkSizeWarningLimit:1500, assetsInlineLimit:0 } })
