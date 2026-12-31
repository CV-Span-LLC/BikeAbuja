"""Sirens and air horns for src/sound.js: python3 -I tools/make_sirens.py FOLDER_WITH_FREESOUND_OGGS
Writes public/sounds/sirens.mp3 (all clips one after another) and sirens.json ({name: [start, length]}).
Every recording is public domain (CC0) from freesound.org; the folder holds one NUMBER.ogg for each:
 157867 wail, 157866 yelp, 157868 piercer, 157869 electronic air horn: one real Whelen siren box, by Jefflix
 521779 two-tone, by se2001.  619087 fire engine with its air horn, by mrrap4food.  131930 a true air horn, by mcpable
vip, ambulance, bullion and fire are loops: their end runs into their start. air_1, air_2 and truck are single blasts."""
import sys,json,subprocess,pathlib
import numpy as np
SR=32000;IN=pathlib.Path(sys.argv[1]);OUT=pathlib.Path(__file__).resolve().parent.parent/'public/sounds';R=np.random.default_rng(4)
def load(i):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(IN/f'{i}.ogg'),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    return x-x.mean()
def cut(x,at,n,up=.012,down=.03):
    y=x[int(at*SR):int((at+n)*SR)].copy();a,b=int(up*SR),int(down*SR);y[:a]*=np.sin(np.linspace(0,np.pi/2,a))**2;y[-b:]*=np.cos(np.linspace(0,np.pi/2,b))**2;return y
level=lambda x,to:x*to/np.sqrt((x[np.abs(x)>.02*np.abs(x).max()]**2).mean())
W,Y,Z,H,T,F,A=(level(load(i),.2) for i in(157867,157866,157868,157869,521779,619087,131930))
gap=lambda n:np.zeros(int(n*SR))
# the box was recorded at the microphone: a little of the street comes back to it
t=np.arange(int(.55*SR))/SR;ir=R.standard_normal(len(t))*np.exp(-t*9)*(t>.018);ir=np.convolve(ir,np.ones(6)/6,'same');ir/=np.sqrt((ir**2).sum())
def out(x,wet=.22,loop=True):
    n=len(x);N=n+len(ir);w=np.fft.irfft(np.fft.rfft(x,N)*np.fft.rfft(ir,N),N)
    if loop:w[:N-n]+=w[n:];return x+wet*w[:n]
    return np.concatenate([x,np.zeros(N-n)])+wet*w
yelp=lambda k:cut(Y,.30,.38*k);wail=lambda k,s=4.94:cut(W,s,5.*k);blast=lambda n:cut(H,1,n,.006,.02)*1.12
def loopof(x,at,n,q=.25):
    """n seconds that end where they began: the q seconds after the end are laid over the start"""
    a,b,k=int(at*SR),int((at+n)*SR),int(q*SR);y=x[a:b].copy();r=np.linspace(0,np.pi/2,k);y[:k]=y[:k]*np.sin(r)+x[b:b+k]*np.cos(r);return y
C={
 'vip':out(np.concatenate([wail(1),blast(.32),gap(.09),blast(.85),yelp(9),blast(.5),cut(Z,.42,2.0),gap(.05),wail(1),yelp(6),blast(.28),gap(.08),blast(.28),gap(.08),blast(.9)])),
 'bullion':out(np.concatenate([cut(Z,.42,1.7),blast(.75),yelp(5),blast(.22),gap(.07),blast(.22),gap(.07),blast(.5),cut(Z,1,1.1),yelp(4),blast(1.05)])),
 'ambulance':out(np.concatenate([loopof(T,.61,1.17*6,.02),yelp(5)*.9]),.10),
 'fire':level(loopof(F,4.9,13.5),.2),
 'air_1':out(blast(.55),.3,False),'air_2':out(np.concatenate([blast(.28),gap(.09),blast(.95)]),.3,False),
 'truck':cut(A,.36,2.05,.01,.2)}
J={};parts=[gap(.1)];at=.1
for k,x in C.items():
    x=np.tanh(x*.95)/.95
    # a loop is followed by its own beginning, so that the encoder has something true to work with at the seam
    tail=np.concatenate([x[:int(.1*SR)],gap(.1)]) if k in('vip','bullion','ambulance','fire') else gap(.1)
    J[k]=[round(at,4),round(len(x)/SR,4)];parts+=[x,tail];at+=(len(x)+len(tail))/SR
x=np.concatenate(parts);x=(np.clip(x,-1,1)*32000).astype('<i2')
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','96k',str(OUT/'sirens.mp3')],input=x.tobytes(),check=True)
(OUT/'sirens.json').write_text(json.dumps(J));print(J,(OUT/'sirens.mp3').stat().st_size)
