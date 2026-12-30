// Speaks every line in src/words.js with Nigerian voices from ElevenLabs and packs them into public/voices/voices.bin.
//   node tools/make_voices.mjs            says which voices it would use and what it costs; spends nothing
//   node tools/make_voices.mjs --sample   makes one line per voice, to listen to first (tools/source/voices/<voice>)
//   node tools/make_voices.mjs --make     makes every line that is missing, then packs
// The key is read from .env.local (ELEVENLABS_API_KEY=...), which Git ignores and the game never sees.
// Made clips stay in tools/source/voices, so a second run only pays for new or changed lines.
// To choose voices yourself: --men id,id --women id,id (voice ids in your ElevenLabs account).
import{readFileSync,writeFileSync,existsSync,mkdirSync}from'node:fs';import{createHash}from'node:crypto';import{WORDS,MEN}from'../src/words.js';
const A=process.argv.slice(2),has=k=>A.includes(k),opt=k=>{const i=A.indexOf(k);return i<0?null:A[i+1].split(',')},here=new URL('..',import.meta.url).pathname,BASE=process.env.ELEVEN_BASE||'https://api.elevenlabs.io',DIR=process.env.VOICE_DIR||here+'tools/source/voices',OUT=process.env.VOICE_OUT||here+'public/voices/voices.bin',MODEL=opt('--model')?.[0]||'eleven_v3',EACH=2;
const env=existsSync(here+'.env.local')?readFileSync(here+'.env.local','utf8'):'',KEY=process.env.ELEVENLABS_API_KEY||/^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\s]+)/m.exec(env)?.[1];
if(!KEY){console.log('No key yet. Put this line in '+here+'.env.local:\nELEVENLABS_API_KEY=your key');process.exit(1)}
const call=async(path,body)=>{for(let n=0;;n++){const r=await fetch(BASE+path,{method:body?'POST':'GET',headers:{'xi-api-key':KEY,'Content-Type':'application/json'},body:body&&JSON.stringify(body)});if(r.ok)return r;if((r.status==429||r.status>=500)&&n<5){await new Promise(d=>setTimeout(d,1500*2**n));continue}const t=(await r.text()).slice(0,300);throw new Error(`ElevenLabs answered ${r.status} for ${path.split('?')[0]}: ${t}`)}},get=async p=>(await call(p)).json();
const NG=v=>/nigeria/i.test([v.accent,v.locale,v.labels?.accent,v.description,v.name].join(' '))||/-NG$/i.test(v.locale||'');
// the voices of the last run are kept (cast.json), so nothing is paid for twice; else voices already in the account come first, then the most used Nigerian ones in the public library
const SAVED=DIR+'/cast.json',mine=(await get('/v1/voices')).voices,cast=[],old=existsSync(SAVED)&&!opt('--men')&&!opt('--women')?JSON.parse(readFileSync(SAVED,'utf8')):null;if(old)cast.push(...old);else
for(const[sex,flag]of[['male','--men'],['female','--women']]){const ids=opt(flag);let L;
 if(ids)L=ids.map(id=>{const v=mine.find(v=>v.voice_id==id);if(!v)throw new Error('Voice '+id+' is not in your account');return v});
 else{L=mine.filter(v=>NG(v)&&(v.labels?.gender||v.gender)==sex);if(L.length<EACH)for(const v of(await get(`/v1/shared-voices?accent=nigerian&gender=${sex}&language=en&page_size=50&sort=usage_character_count_1y`)).voices)if(L.length<EACH&&NG(v)&&!L.some(q=>q.name==v.name))L.push({...v,add:true})}
 if(!L.length)throw new Error('No Nigerian '+sex+' voice found. Choose one with '+flag);
 for(const v of L.slice(0,EACH))cast.push({id:v.voice_id,owner:v.public_owner_id,add:v.add,name:v.name,woman:sex=='female'})}
const file=(v,t)=>`${DIR}/${v.id}/${createHash('sha1').update(MODEL+'|'+t).digest('hex').slice(0,16)}.mp3`,jobs=[];
cast.forEach((v,i)=>{for(const[k,L]of Object.entries(WORDS))if(!(v.woman&&MEN.includes(k)))for(const t of L)if(!jobs.some(j=>j.i==i&&j.t==t))jobs.push({i,v,k,t})});
const todo=jobs.filter(j=>!existsSync(file(j.v,j.t))),chars=L=>L.reduce((n,j)=>n+j.t.length,0);
console.log('Voices:');for(const v of cast)console.log(` ${v.woman?'woman':'man  '} ${v.name} (${v.id})${v.add?' from the public library, will be added to your account':''}`);
console.log(`${jobs.length} clips, ${todo.length} still to make: about ${chars(todo)} credits with ${MODEL}.`);
if(!has('--make')&&!has('--sample'))process.exit(0);
for(const v of cast)if(v.add){const id=(await(await call(`/v1/voices/add/${v.owner}/${v.id}`,{new_name:v.name})).json()).voice_id;if(id!=v.id)console.log(` ${v.name} is now ${id}`);v.use=id;v.add=false}mkdirSync(DIR,{recursive:true});writeFileSync(SAVED,JSON.stringify(cast));
const work=has('--sample')?cast.map(v=>jobs.find(j=>j.v==v&&j.k=='row')).filter(j=>!existsSync(file(j.v,j.t))):todo;let done=0;
const one=async j=>{const r=await call(`/v1/text-to-speech/${j.v.use||j.v.id}?output_format=mp3_24000_48`,{text:j.t.replace(/’/g,"'"),model_id:MODEL,voice_settings:{stability:.5,similarity_boost:.8}}),b=Buffer.from(await r.arrayBuffer());if(b.length<800)throw new Error('Empty clip for: '+j.t);mkdirSync(`${DIR}/${j.v.id}`,{recursive:true});writeFileSync(file(j.v,j.t),b);if(++done%25==0||done==work.length)console.log(`${done} of ${work.length}`)};
const q=[...work];await Promise.all([0,1].map(async()=>{while(q.length)await one(q.shift())}));
if(has('--sample')){for(const j of cast.map(v=>jobs.find(j=>j.v==v&&j.k=='row')))console.log(j.v.name+': '+file(j.v,j.t));process.exit(0)}
const clips={},bits=[];let at=0;for(const j of jobs){const b=readFileSync(file(j.v,j.t));clips[j.i+'|'+j.t]=[at,b.length,+(b.length/6000).toFixed(2)];bits.push(b);at+=b.length}
const h=Buffer.from(JSON.stringify({voices:cast.map(v=>({name:v.name,woman:v.woman})),clips})),l=Buffer.alloc(4);l.writeUInt32LE(h.length);mkdirSync(OUT.replace(/\/[^/]*$/,''),{recursive:true});writeFileSync(OUT,Buffer.concat([Buffer.from('VOX1'),l,h,...bits]));console.log(`${OUT}: ${(at/1e6).toFixed(1)} MB`);
