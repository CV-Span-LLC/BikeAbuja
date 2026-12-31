"""The wider surroundings for src/street.js: python3 tools/make_around.py FOLDER_WITH_RECORDINGS (Freesound previews named by their number, .ogg)
Writes public/sounds/around.mp3 (all clips one after another) and around.json (start, length, kind: 1 is a loop whose last .4 s overlaps its start).
All recordings are CC0; who made them is on the credits page. The ambulance and the convoy come from sirens.mp3, set far away here."""
import sys,json,subprocess,pathlib,tempfile
import numpy as np
SR=32000;ROOT=pathlib.Path(__file__).resolve().parent.parent;IN=pathlib.Path(sys.argv[1])
def read(p,a,l):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(a),'-t',str(l),'-i',str(p),'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,'<i2')/32768
def spec(x,f):S=np.fft.rfft(x);return np.fft.irfft(S*f(np.maximum(np.fft.rfftfreq(len(x),1/SR),1)),len(x))
hi=lambda x,c,n=4:spec(x,lambda q:1/(1+(c/q)**n)**.5)
lo=lambda x,c,n=2:spec(x,lambda q:1/(1+(q/c)**n)**.5)
def fade(x,a,b):x=x.copy();i,j=int(a*SR),int(b*SR);x[:i]*=np.sin(np.linspace(0,np.pi/2,i))**2;x[-j:]*=np.cos(np.linspace(0,np.pi/2,j))**2;return x
def even(x,k=.6): # brings loud and quiet passages closer together
    n=int(.4*SR);e=np.sqrt(np.convolve(x**2,np.ones(n)/n,'same')+1e-9);return x*(e/e.mean())**-k
def far(x,seed): # late, dull copies off distant walls
    R=np.random.default_rng(seed);y=x*.6;
    for _ in range(26):d=int(R.uniform(.03,.9)*SR);z=np.zeros_like(x);z[d:]=x[:-d];y+=z*R.uniform(.2,.5)*np.exp(-d/SR/.4)
    return lo(y,1500)
C=[];rms=lambda x:np.sqrt(np.mean(x**2))
def add(n,x,level=.1,kind=0):
    x=x*(level/rms(x));p=np.abs(x).max();x=np.tanh(x/.9)*.9 if p>.9 else x;C.append((n,x,kind))
f=lambda n:IN/f'{n}.ogg'
add('crowd',even(hi(read(f(411123),10,20.4),140)),.1,1)
add('walk',even(hi(read(f(716384),40,16.4),160)),.1,1)
add('birds_1',even(hi(read(f(171513),1,18.4),1300)),.08,1)
add('birds_2',even(hi(read(f(704918),1,18.4),1300)),.08,1)
add('night',even(hi(read(f(632261),.5,14.4),400)),.08,1)
add('truck',hi(read(f(128160),2,8.4),45),.1,1)
add('sweep',fade(hi(read(f(850592),.6,6.6),200),.05,.6),.1)
add('steps',fade(hi(read(f(789609),.2,6),120),.2,1.2),.1)
add('siren_fire',fade(hi(read(f(568971),10,15.5),300),2,4),.1)
add('siren_city',fade(hi(read(f(732689),1.5,18),300),3,5),.1)
add('siren_police',fade(hi(read(f(635741),1,18),300),3,5),.1)
S=json.loads((ROOT/'public/sounds/sirens.json').read_text());P=ROOT/'public/sounds/sirens.mp3'
add('siren_ambulance',fade(far(read(P,*S['ambulance']),1),2.2,3.5),.1);add('siren_escort',fade(far(read(P,S['vip'][0],10),2),2.5,4),.1)
g=np.zeros(int(.12*SR));o=[g];at=len(g);J={}
for n,x,k in C:J[n]=[round(at/SR,4),round(len(x)/SR,4),k];o+=[x,g];at+=len(x)+len(g)
y=(np.clip(np.concatenate(o),-1,1)*32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','56k',str(ROOT/'public/sounds/around.mp3')],input=y,check=True)
(ROOT/'public/sounds/around.json').write_text(json.dumps(J,separators=(',',':')));print(round(at/SR),'s',(ROOT/'public/sounds/around.mp3').stat().st_size,J)
