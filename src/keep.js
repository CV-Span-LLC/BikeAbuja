// Asks the browser to keep the game's files on the device (public/keep.js does the keeping). Called once the city stands, so it never slows a start.
export function keepFiles(){if(!import.meta.env?.PROD||!navigator.serviceWorker||!isSecureContext)return;
 navigator.serviceWorker.register('/keep.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(r=>r.active?.postMessage({used:[...new Set(performance.getEntriesByType('resource').map(e=>e.name))]})).catch(()=>{})}
