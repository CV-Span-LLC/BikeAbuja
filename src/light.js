// Light graphics, for slow devices: simpler cars, people and places, a shorter view and no camera effects. The picture itself stays sharp.
// It is chosen by the rider (asked once when the device looks or proves slow, or under Pause) and kept on the device.
const KEY='abuja-light',get=()=>{try{return localStorage.getItem(KEY)}catch{return null}};
// Phones and tablets ride with light graphics unless their rider asks for more: Safari closes a page that takes too much memory.
// If a page never got as far as the ride, it was probably closed for that, so the next one is light whatever was asked.
export const TOUCH=typeof matchMedia=='function'&&matchMedia('(pointer:coarse)').matches;
const HALF='abuja-loading',mark=v=>{try{v?localStorage.setItem(HALF,v):localStorage.removeItem(HALF)}catch{}},fell=TOUCH&&(()=>{try{return localStorage.getItem(HALF)==='full'}catch{return false}})();
export const picked=fell?'1':get(),LIGHT=picked==='1'||picked===null&&TOUCH;if(fell)keep(true);
// (a page the rider leaves says goodbye first; one that was closed for its size does not)
export const loading=()=>{if(TOUCH){mark(LIGHT?'light':'full');addEventListener('pagehide',()=>mark())}},loaded=()=>mark();
export function keep(v){try{localStorage.setItem(KEY,v?'1':'0');return true}catch{return false}}
// where detail gives way to the simple shape, and where drawing stops, in metres
export const D=LIGHT?{car:13,man:7,folk:95,parkNear:11,park:85,parked:28,tree:18,trees:190,blocks:380,city:1100,tall:2600,wide:900,walk:1000,fence:500,cars:24,people:22,shade:42}
 :{car:32,man:16,folk:1e9,parkNear:30,park:0,parked:0,tree:62,trees:340,blocks:1300,city:2700,tall:1e9,wide:1e9,walk:1900,fence:1500,cars:0,people:0,shade:66};
// a good guess before anything is loaded; the ride itself is timed later (see frame() in main.js)
export function weak(gl,nav=navigator){let g='';try{const x=gl.getExtension('WEBGL_debug_renderer_info');g=String(gl.getParameter(x?x.UNMASKED_RENDERER_WEBGL:gl.RENDERER))}catch{}return weakBy(g,nav.deviceMemory,nav.hardwareConcurrency)}
export function weakBy(gpu,mem,cores){return/swiftshader|llvmpipe|softpipe|basic render|software/i.test(gpu)||/intel.*(hd graphics(?! [56]\d\d)|gma)|mali-(4|t)\d|adreno[^\d]*[2-5]\d\d\b|powervr (sgx|rogue g)|geforce (8|9|gt ?[1-6])\d\d|radeon hd/i.test(gpu)||mem<=2||cores<=2||mem<=4&&cores<=4}
