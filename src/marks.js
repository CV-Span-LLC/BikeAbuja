// Every file the build knows gets the mark of its contents in its address (vite.config.js). A browser may then keep it for good and never has to
// ask again: a changed file has a new address. While developing there are no marks.
const MARKS=typeof __MARKS__=='undefined'?{}:__MARKS__;export const listed=n=>!!MARKS[n]||!Object.keys(MARKS).length;
export const marked=u=>{const n=u.replace(/^\.?\//,'').replace(/\?.*/,''),m=MARKS[n];return m?u.replace(/\?.*/,'')+'?v='+m:u};
