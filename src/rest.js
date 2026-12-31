// Building the city keeps the page busy for seconds. Between two pieces of it, `if(long())await rest()` lets the page answer a press or
// show a change, about ten times a second. (Messages, not timers: a page in the background would get only one timer a second.)
let from=0;const queue=[],line=typeof window!='undefined'&&typeof MessageChannel!='undefined'?new MessageChannel:null;if(line)line.port1.onmessage=()=>queue.shift()?.();
export const long=()=>performance.now()-from>90,rest=()=>new Promise(r=>{const go=()=>{from=performance.now();r()};
 // several parts of the loading may be resting at once: every one of them has its own turn
 if(line){queue.push(go);line.port2.postMessage(0)}else setTimeout(go,0)});
