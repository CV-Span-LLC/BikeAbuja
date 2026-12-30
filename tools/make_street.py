"""Street life for src/street.js: python3 tools/make_street.py FOLDER_WITH_EARSHOT_WAVS
Writes public/sounds/street.mp3 (all clips one after another) and street.json (where each one is).
Two sorts of clip. Real things (horns, laughter, a broom ...) are earshot takes learned from public-domain recordings.
Chatter and engines are computed here: chatter is a throat and a mouth saying syllables that mean nothing, spoken evenly with
stepped high and low pitch the way Nigerian English and Pidgin are; engines are laid down one firing at a time."""
import sys,json,subprocess,pathlib
import numpy as np,soundfile as sf,soxr
from numba import njit
SR=32000;ROOT=pathlib.Path(__file__).resolve().parent.parent;IN=[pathlib.Path(a) for a in sys.argv[1:]];X=int(.4*SR)

@njit(cache=False)
def mouth(src,F,B,G,hop):
    # formants in parallel, their pitch gliding from frame to frame
    n=len(src);out=np.zeros(n);K=F.shape[1]
    for k in range(K):
        y1=y2=0.;sg=1. if k%2==0 else -1.
        for i in range(n):
            p=i/hop;j=min(int(p),len(F)-2);u=p-j;f=F[j,k]*(1-u)+F[j+1,k]*u;b=B[k];r=np.exp(-np.pi*b/SR);c=2*r*np.cos(2*np.pi*f/SR)
            g=(1-r)*np.sqrt(1-2*r*np.cos(4*np.pi*f/SR)+r*r);y=g*src[i]+c*y1-r*r*y2;y2=y1;y1=y;out[i]+=sg*G[k]*y
    return out
VOW={'a':(740,1290,2500),'e':(430,2050,2650),'E':(590,1850,2550),'i':(300,2280,2950),'o':(430,840,2500),'O':(600,960,2500),'u':(320,790,2350)}
CON=['stop']*5+['voiced']*5+['nasal']*4+['glide']*4+['fric']*3+['none']*2
def talker(R,secs,woman,effort=1.,busy=.72):
    """one person talking for secs seconds, in phrases with pauses"""
    n=int(secs*SR);hop=160;fr=n//hop+2;f0=np.zeros(fr);amp=np.zeros(fr);asp=np.zeros(fr);fri=np.zeros(fr);ff=np.full(fr,3500.);F=np.zeros((fr,5))
    base=(R.uniform(178,235) if woman else R.uniform(98,140));size=(1.16 if woman else 1.)*R.uniform(.95,1.05);rate=R.uniform(4.7,6.1);last=np.array([500,1500,2500.])
    F[:]=np.array([500,1500,2500,3500,4400])*size;t=R.uniform(0,1.2)
    while t<secs-.3:
        N=int(R.integers(3,15));end=R.choice(['fall','rise','level'],p=[.55,.25,.2]);tone=0.;q=R.uniform(.75,1.1)
        for s in range(N):
            d=1/rate*R.uniform(.78,1.25)*(1.55 if s==N-1 else 1);c=R.choice(CON);v=np.array(VOW[R.choice(list('aaeEiiooOu'))])
            if R.random()<.55:tone=R.choice([-2.2,0.,2.6])
            dd=-3.2*s/max(6,N)+(-2.5 if end=='fall' and s==N-1 else 0)
            a0=int(t*SR/hop);a1=min(fr-1,int((t+d)*SR/hop));L=a1-a0
            if L<3:break
            cl=min(L-2,int({'stop':.075,'voiced':.05,'nasal':.06,'glide':.05,'fric':.085,'none':0}[c]*SR/hop))
            for i in range(L):
                u=i/L;k=a0+i;w=min(1,max(0,(i-cl)/max(1,.045*SR/hop)));w=w*w*(3-2*w);f=last*(1-w)+v*w;f0[k]=base*2**((tone+dd+R.normal(0,.10)+(4.5*max(0,u-.4) if end=='rise' and s==N-1 else 0))/12)
                env=min(1,(1-u)/.22)**.6;
                if i<cl:
                    if c=='stop':amp[k]=0;fri[k]=.5*(i>=cl-2);ff[k]=R.choice([1200,2600,4200])
                    elif c=='voiced':amp[k]=.18*q;f=np.array([240,f[1],2400])
                    elif c=='nasal':amp[k]=.42*q;f=np.array([260,1050,2250])
                    elif c=='glide':amp[k]=.55*q;f=np.array([330,R.choice([800,2100]) if i==0 else F[k-1,1]/size,2500])
                    elif c=='fric':amp[k]=0;fri[k]=.22;ff[k]=ff[k-1] if i else R.choice([3200,4600,5600])
                else:amp[k]=q*env*(.72 if v[0]<400 else 1)*R.uniform(.93,1.05);asp[k]=.05
                F[k,:3]=f*size
            last=v;t+=d
        t+=R.uniform(.12,.45) if R.random()<busy else R.uniform(.8,2.4)
    # smooth the tracks, then the throat: a rounded pulse each period, softer when quiet
    sm=lambda a,k:np.convolve(np.pad(a,(k//2,k-1-k//2),'edge'),np.ones(k)/k,'valid')
    hold=f0.copy();lastf=base
    for i in range(fr):
        if hold[i]>0:lastf=hold[i]
        else:hold[i]=lastf
    hold=sm(hold,7);amp=sm(amp,3);F[:,0]=sm(F[:,0],3);F[:,1]=sm(F[:,1],4);F[:,2]=sm(F[:,2],4);ti=np.arange(n)/hop;ix=np.arange(fr);I=lambda a:np.interp(ti,ix,a)
    fz=I(hold)*(1+.012*np.interp(ti,ix,sm(R.normal(0,1,fr),5)));ph=np.cumsum(fz/SR)%1;oq=.62;g=np.where(ph<oq*.68,.5*(1-np.cos(np.pi*ph/(oq*.68))),np.where(ph<oq,np.cos(np.pi*.5*(ph-oq*.68)/(oq*.32)),0));src=np.diff(g,prepend=0)*SR/2600
    A=I(amp)*effort;noise=R.normal(0,1,n);src=src*A+noise*(.035*A+I(asp)*A)
    y=mouth(src,F,np.array([80,105,150,220,300.])*1.15,np.array([1,.62,.34,.16,.08])*(1. if effort>.8 else .9),hop)
    # hiss of consonants, straight from the teeth
    h=np.zeros(n);z1=z2=0.;w=I(fri)*effort;y+=band(noise*w,2600,6800)*.06
    y=spec(y,lambda q:(1+(q/480)**2)**.36/(1+(q/6500)**4)**.5)
    return y/np.sqrt(np.mean(y**2)+1e-12)*.1
def spec(x,f):
    S=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(S*f(q),len(x))
def band(x,a,b):return spec(x,lambda q:1/(1+(a/np.maximum(q,1))**6)**.5/(1+(q/b)**6)**.5)
def air(x,R,wet,far):
    """open street: a few late, dull copies off the house fronts, and air that swallows the top"""
    y=x.copy()
    for _ in range(9):
        d=int(R.uniform(.018,.21)*SR);y[d:]+=wet*R.uniform(.2,.6)*np.exp(-d/SR/.10)*x[:-d]
    return spec(y,lambda q:1/(1+(q/far)**2)/(1+(110/np.maximum(q,1))**4)**.5)
def group(seed,who,secs):
    """a few people in one conversation: mostly one at a time"""
    R=np.random.default_rng(seed);y=np.zeros(int(secs*SR)+X);T=[talker(R,len(y)/SR,w,busy=.9) for w in who];on=np.zeros((len(T),len(y)));t=0;k=0
    while t<len(y):
        L=int(R.uniform(1.6,4.2)*SR);on[k,t:t+L]=1;t+=L-int(R.uniform(-.25,.5)*SR);k=(k+int(R.integers(1,len(T))))%len(T)
    for a,o in zip(T,on):y+=a*np.convolve(o,np.ones(1600)/1600,'same')
    return air(y,R,.35,5200)
def motor(seed,secs,hz,cyl,res,rough,knock=0.,wob=.012):
    """an engine ticking over: hz firings a second, cyl cylinders that never fire quite alike. Loops exactly."""
    R=np.random.default_rng(seed);N=int(secs*SR);K=int(round(hz*secs/cyl)*cyl);y=np.zeros(N);M=int(.20*SR);t=np.arange(M)/SR;each=1+R.normal(0,rough,cyl)
    for k in range(K):
        at=int((k+R.normal(0,wob))/K*N);p=np.zeros(M);a=each[k%cyl]*(1+R.normal(0,rough*.5))
        for f,g,d in res:p+=g*np.sin(2*np.pi*f*(1+R.normal(0,.01))*t)*np.exp(-t*d)*(1-np.exp(-t*900))
        p+=np.convolve(R.normal(0,1,M),np.ones(5)/5,'same')*np.exp(-t*55)*.22
        if knock:p+=knock*R.uniform(.5,1.2)*np.convolve(R.normal(0,1,M),[1,-.4],'same')*np.exp(-t*330)
        y[(at+np.arange(M))%N]+=a*p
    # the body of the car rattles along: bring up what a small speaker can play
    y=np.tanh(y/np.sqrt(np.mean(y**2))*.9);y=spec(y,lambda q:(q/(q+95))**1.5*(1+(q/170)**2)**.2/(1+(q/1500)**2));y=y/np.sqrt(np.mean(y**2))
    y+=spec(R.normal(0,1,N),lambda q:1/(1+(q/450)**2))*.3
    return np.concatenate([y,y[:X]])
def take(n):
    for d in IN:
        if (d/f'{n}.wav').exists():
            x,s=sf.read(d/f'{n}.wav');x=x.mean(1) if x.ndim>1 else x;return soxr.resample(x,s,SR)
    raise SystemExit('missing '+n)
C=[];rms=lambda x:np.sqrt(np.mean(x**2))
def add(n,x,level,kind=0):
    """kind 0 once, 1 a loop that is noise, 2 a loop that repeats exactly"""
    x=x*(level/rms(x));pk=np.abs(x).max()
    if pk>.93:x=np.tanh(x/pk*1.6)/np.tanh(1.6)*.93 if kind else x*.93/pk
    C.append((n,x,kind))
loop=lambda x,s:np.concatenate([x[:int(s*SR)],x[int(s*SR):int(s*SR)+X]])
add('men',group(11,[0,0,0],11),.09,1);add('women',group(23,[1,1,1],11),.09,1);add('mixed',group(37,[0,1,0],11),.09,1)
add('cafe',loop(take('cafe'),12),.08,1);add('city',loop(take('city'),14),.08,1)
add('petrol',motor(1,3,27,4,[(54,1,16),(108,.7,24),(216,.30,40),(410,.12,60)],.10),.10,2)
add('diesel',motor(2,3,22,4,[(44,1,14),(88,.8,22),(190,.45,45),(520,.20,80)],.16,.55),.10,2)
add('keke',motor(3,3,14,1,[(96,1,30),(205,.8,42),(430,.5,70),(900,.22,120)],.22,.20,.03),.10,2)
for n in['honk_1','honk_2','honk_3','honk_4','laugh_1','laugh1_1','cough_1','moto_1','door_1','door_2','broom','dog','rooster']:add(n,take(n),.11)
gap=np.zeros(int(.12*SR));out=[gap];at=len(gap);J={}
for n,x,k in C:
    J[n]=[round(at/SR,4),round(len(x)/SR,4),k];out+=[x,gap];at+=len(x)+len(gap)
y=np.concatenate(out).astype(np.float32);tmp=IN[0].parent/'street.wav';sf.write(tmp,y,SR)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(tmp),'-c:a','libmp3lame','-b:a','64k',str(ROOT/'public/sounds/street.mp3')],check=True)
(ROOT/'public/sounds/street.json').write_text(json.dumps(J,separators=(',',':')));print(round(at/SR),'s',(ROOT/'public/sounds/street.mp3').stat().st_size)
