"""What people say when the rider nearly hits them, hits them or stops to argue, spoken. Two steps:
  1. PYTHON_WITH_MLX_AUDIO tools/make_reactions.py speak FOLDER   says every line with a speech model that runs on this Mac (Qwen3-TTS
     VoiceDesign, Apache-2.0), once as a man and once as a woman, from a description of the voice. Lines already in FOLDER are kept (delete a bad one and add a number for another take).
  2. python3 tools/make_reactions.py pack FOLDER                  joins them into public/sounds/react.mp3 and react.json. gasp*.wav in FOLDER
     are earshot takes (gasp/breath) learned from public-domain recordings.
  Put the word police after FOLDER to do the same for the police lines, which only men say: they go to public/sounds/police.mp3 and .json.
The voices from tools/make_voices.mjs, once they exist, are used instead of these."""
import sys,json,glob,hashlib,subprocess,pathlib,time
import numpy as np,soundfile as sf
ROOT=pathlib.Path(__file__).resolve().parent.parent;STEP,DIR=sys.argv[1],pathlib.Path(sys.argv[2]);SR=24000;COPS='police' in sys.argv;NUM=[a for a in sys.argv[3:] if a.isdigit()];SEED=int(NUM[0]) if NUM else 0;OUT='police' if COPS else 'react'
KINDS=dict(bump='shouting in pain and shock, angry',miss='startled and annoyed, shouting at a cyclist who almost hit them',row='angry, arguing face to face',bell='relaxed, casual',left='shouting angrily after someone who is leaving',calm='calm and forgiving',driver='shouting impatiently out of a car window',help='shouting directions in traffic')
if COPS:KINDS=dict(cop_stop='a police officer shouting a firm order to a driver on the road',cop_ask='a police officer speaking firmly but politely to a driver',cop_ok='a police officer, relaxed and friendly',cop_bike='a police officer calling out to a cyclist, friendly',cop_hit='a police officer, startled and stern, shouting',cop_patrol='a police officer calling out cheerfully from a passing pick-up')
WHO=[['A Nigerian man in his thirties from Lagos, deep chest voice','A young Nigerian man of twenty two from Abuja, quick bright voice','A Nigerian man in his fifties, rough low voice'],['A Nigerian woman in her forties, a market trader, strong bright voice','A young Nigerian woman of twenty five from Abuja, clear voice','A Nigerian woman in her thirties, warm low voice']]
W=json.loads(subprocess.run(['node','-e',"import('%s').then(m=>console.log(JSON.stringify(m.WORDS)))"%(ROOT/'src/words.js').as_uri()],capture_output=True,text=True,check=True).stdout)
L=[(t,w,k,WHO[w][i%3]) for k in KINDS for i,t in enumerate(W[k]) for w in((0,) if COPS else (0,1))];name=lambda t,w:DIR/(hashlib.sha1(f'{w}|{t}'.encode()).hexdigest()[:12]+'.wav')
def trim(a):
    n=int(.01*SR);e=np.sqrt(np.convolve(a**2,np.ones(n)/n,'same'));on=np.flatnonzero(e>.03*e.max());return a[max(0,on[0]-n):on[-1]+4*n]
if STEP=='speak':
    from mlx_audio.tts.utils import load_model
    import mlx.core as mx
    m=load_model(glob.glob(str(pathlib.Path.home()/'.cache/huggingface/hub/models--mlx-community--Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit/snapshots/*'))[0]);t0=time.time()
    for i,(t,w,k,who) in enumerate(L):
        f=name(t,w)
        if f.exists():continue
        best=None;want=.5+.065*len(t)
        for go in range(3):
            mx.random.seed(SEED*9973+i*7+go);a=trim(np.concatenate([np.array(r.audio) for r in m.generate(text=t,instruct=f'{who}, strong Nigerian English accent, speaking Nigerian Pidgin, {KINDS[k]}',lang_code='english',verbose=False,max_tokens=90)]));d=len(a)/SR
            if best is None or abs(d-want)<abs(len(best)/SR-want):best=a
            if d<want*1.7:break
        sf.write(f,best,SR);print(i+1,'/',len(L),round(time.time()-t0),'s',t,w,round(len(best)/SR,2),flush=True)
else:
    import soxr
    out=[np.zeros(int(.06*SR))];at=len(out[0]);J={};gap=np.zeros(int(.06*SR))
    def add(k,x,level):
        global at
        on=np.abs(x)>.03*np.abs(x).max();x=x*level/np.sqrt(np.mean(x[on]**2));x=np.tanh(x/.8)*.8;x[-int(.02*SR):]*=np.linspace(1,0,int(.02*SR));J.setdefault(k,[]).append([round(at/SR,3),round(len(x)/SR,3)]);out.extend([x,gap]);at+=len(x)+len(gap)
    for t,w,k,_ in L:add(t,sf.read(name(t,w))[0],.16)
    for f in [] if COPS else sorted(DIR.glob('gasp*.wav')):
        x,s=sf.read(f);x=x.mean(1) if x.ndim>1 else x;add('*gasp',soxr.resample(x,s,SR),.09)
    tmp=DIR/'react-all.wav';sf.write(tmp,np.concatenate(out).astype(np.float32),SR);subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(tmp),'-c:a','libmp3lame','-b:a','40k',str(ROOT/'public/sounds'/f'{OUT}.mp3')],check=True)
    (ROOT/'public/sounds'/f'{OUT}.json').write_text(json.dumps(J,ensure_ascii=False,separators=(',',':')));print(len(L),'lines',round(at/SR),'s',(ROOT/'public/sounds'/f'{OUT}.mp3').stat().st_size)
