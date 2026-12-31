"""One picture sheet for bins, skips and waste (src/waste.js): Poly Haven scans (CC0) and litter drawn here.
usage: make_props_tex.py <folder of scans: ph/ and tex/> <out dir>"""
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
src,out=sys.argv[1:3];C=512;R=np.random.default_rng(7)
col=Image.new('RGB',(C*4,C*3),(128,128,128));nor=Image.new('RGB',(C*4,C*3),(128,128,200))
def scan(p,x,y,arm=True,k=1.0,sat=1.0):
    d=Image.open(p[0]).convert('RGB').resize((C,C),Image.LANCZOS);n=Image.open(p[1]).convert('RGB').resize((C,C),Image.LANCZOS);r=Image.open(p[2]).convert('RGB').resize((C,C),Image.LANCZOS)
    a=np.asarray(d,float)/255;q=np.asarray(r,float)/255
    if arm:a=a*(.5+.5*q[...,:1])
    a=a*k;g=a.mean(2,keepdims=True);a=g+(a-g)*sat
    m=np.asarray(n).copy();m[...,2]=(q[...,1]*255).astype('uint8')
    col.paste(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')),(x*C,y*C));nor.paste(Image.fromarray(m),(x*C,y*C))
ph=lambda a:[f'{src}/ph/{a}/textures/{a}_{m}_1k.jpg' for m in('diff','nor_gl','arm')]
tx=lambda a:[f'{src}/tex/{a}/{m}.jpg' for m in 'dnr']
scan(ph('water_manhole_cover'),0,0,k=.9);scan(ph('trashbag'),1,0);scan(ph('cardboard_box_01'),2,0)
# the same bag in pale plastic
d=np.asarray(Image.open(ph('trashbag')[0]).convert('RGB').resize((C,C),Image.LANCZOS),float)/255;g=d.mean(2,keepdims=True);d=np.clip(.50+.50*(np.clip(g*3.2,0,1)**.55)+(d-g)*1.4,0,1)*np.array([1,.99,.96]);n=np.asarray(Image.open(ph('trashbag')[1]).convert('RGB').resize((C,C),Image.LANCZOS)).copy();n[...,2]=105;ao=1-np.clip(np.abs(n[...,:2].astype(float)-128).sum(2,keepdims=True)/150,0,.5);col.paste(Image.fromarray((d*ao*255).astype('uint8')),(0,2*C));nor.paste(Image.fromarray(n),(0,2*C));scan(tx('green_metal_rust'),3,0,False);scan(tx('rusty_metal_02'),0,1,False,.62,.62)
def noise(n,o=5,b=2):
    a=np.zeros((n,n));w=1
    for i in range(o):
        s=min(n,b*2**i);t=R.random((s,s));a+=w*np.asarray(Image.fromarray((t*255).astype('uint8')).resize((n,n),Image.BICUBIC),float)/255;w*=.55
    return(a-a.min())/(a.max()-a.min())
def heightn(h,k):
    gx=np.roll(h,-1,1)-np.roll(h,1,1);gy=np.roll(h,-1,0)-np.roll(h,1,0);return np.clip(128-gx*k,0,255),np.clip(128+gy*k,0,255)
def put(img,h,rough,x,y,k):
    a,b=heightn(h,k);n=np.stack([a,b,np.broadcast_to(rough*255,h.shape)],2).astype('uint8');col.paste(img,(x*C,y*C));nor.paste(Image.fromarray(n),(x*C,y*C))
# hard plastic, almost white: takes its colour from the bin. Dirt gathers low down.
n=noise(C);f=noise(C,7,8);v=np.linspace(0,1,C)[:,None]**3;g=.86-.12*n-.10*f-.34*v*(.4+f);im=Image.fromarray((np.clip(np.stack([g,g*(1-.05*v),g*(1-.14*v)],2),0,1)*255).astype('uint8'));d=ImageDraw.Draw(im)
for _ in range(90):
    x,y=R.random(2)*C;a=R.random()*3.1;l=6+R.random()*40;s=int(150+R.random()*90);d.line([x,y,x+np.cos(a)*l,y+np.sin(a)*l],fill=(s,s,s),width=1)
put(im,f*.6+n,.52,1,1,60)
# litter: sixteen pieces that lie flat, each with its own creases
S=128
def piece(i):
    W=S*4;im=Image.new('RGB',(W,W),(200,200,196));d=ImageDraw.Draw(im);F=lambda*a,**k:d.rectangle(*a,**k)
    if i in(0,1):im.paste((206,222,232),(0,0,W,W));F([0,W*.36,W,W*.64],fill=(28,84,168) if i==0 else (20,128,84));d.ellipse([W*.32,W*.08,W*.68,W*.33],fill=(232,240,244));[d.line([W*.1,W*(.42+.06*j),W*.9,W*(.42+.06*j)],fill=(236,242,246),width=9) for j in range(3)]
    elif i==2:im.paste((196,38,30),(0,0,W,W));d.ellipse([W*.14,W*.22,W*.86,W*.7],fill=(246,196,42));F([W*.24,W*.4,W*.76,W*.52],fill=(196,38,30));F([0,0,W,W*.07],fill=(214,214,214));F([0,W*.93,W,W],fill=(214,214,214))
    elif i==3:im.paste((24,122,62),(0,0,W,W));F([W*.1,W*.2,W*.9,W*.42],fill=(244,238,220));d.ellipse([W*.3,W*.5,W*.7,W*.88],fill=(236,150,34))
    elif i in(4,5):
        im.paste((214,208,192),(0,0,W,W));F([W*.06,W*.05,W*.94,W*.14],fill=(60,58,56))
        for c in range(3):
            for j in range(17):
                if i==4 and c==1 and j<8:continue
                F([W*(.06+c*.31),W*(.19+j*.045),W*(.06+c*.31+.27*(1 if j%5 else .6)),W*(.19+j*.045+.018)],fill=(120,116,108))
        if i==4:F([W*.37,W*.19,W*.64,W*.53],fill=(112,108,104))
    elif i in(6,7):im.paste(((22,23,26) if i==6 else (34,40,92)),(0,0,W,W))
    elif i==8:im.paste((238,237,230),(0,0,W,W));F([W*.12,W*.12,W*.88,W*.88],outline=(206,204,196),width=16);d.ellipse([W*.3,W*.34,W*.74,W*.7],fill=(206,112,38))
    elif i==9:im.paste((168,134,92),(0,0,W,W));[d.line([0,W*j/22,W,W*j/22],fill=(148,116,78),width=5) for j in range(22)]
    elif i==10:im.paste((112,92,48),(0,0,W,W));[d.line([W*.5,0,W*.5,W],fill=(74,60,32),width=16)]+[d.line([W*.5,W*j/7,W*(.5+.5*s),W*(j/7-.12)],fill=(84,68,36),width=7) for j in range(9) for s in(-1,1)]
    elif i==11:im.paste((226,172,52),(0,0,W,W));[d.line([W*R.random(),0,W*R.random(),W],fill=(120,84,30),width=int(6+R.random()*16)) for _ in range(9)]
    elif i==12:im.paste((236,236,240),(0,0,W,W));F([0,W*.3,W,W*.7],fill=(206,30,40));F([W*.2,W*.42,W*.8,W*.58],fill=(248,248,248))
    elif i==13:im.paste((62,72,48),(0,0,W,W));[F([W*j/9,0,W*(j+.45)/9,W],fill=(188,178,150)) for j in range(9)]
    elif i==14:im.paste((214,86,28),(0,0,W,W));[d.ellipse([W*R.random()-30,W*R.random()-30,W*R.random()+30+W*.2,W*R.random()+30+W*.2],fill=(236,226,204)) for _ in range(0)];F([W*.1,W*.1,W*.9,W*.2],fill=(246,240,226))
    else:im.paste((146,150,152),(0,0,W,W));F([W*.2,W*.2,W*.8,W*.8],fill=(172,176,178))
    im=im.resize((S,S),Image.LANCZOS);h=noise(S,5,3);h=np.abs(h-.5)**.7;a=np.asarray(im,float)/255;gx=np.roll(h,-2,1)-np.roll(h,2,1);a=a*(1+gx[...,None]*1.6)*(.93-.25*noise(S,4,3)[...,None]);return Image.fromarray((np.clip(a,0,1)*255).astype('uint8')),h
P=[piece(i) for i in range(16)];im=Image.new('RGB',(C,C));H=np.zeros((C,C))
for i,(p,h) in enumerate(P):im.paste(p,(i%4*S,i//4*S));H[i//4*S:i//4*S+S,i%4*S:i%4*S+S]=h
put(im,H,.55,2,1,180)
# what a heap is made of between the bags: dark earth full of small litter
n=noise(C,7,4);f=noise(C,7,12);b=np.stack([.24+.16*n-.05*f,.18+.12*n-.05*f,.12+.08*n-.03*f],2);im=Image.fromarray((np.clip(b,0,1)*255).astype('uint8'));H=n*.6+f*.4;wt=np.array([5,5,4,3,3,3,6,3,2,2,5,2,3,1,1,1],float);wt/=wt.sum()
for j in range(620):
    p,h=P[R.choice(16,p=wt)];s=int(16+R.random()**2*52);r=p.resize((s,max(6,int(s*(.4+R.random()*.7)))),Image.LANCZOS);m=Image.new('L',r.size,0);w,hh=r.size;ImageDraw.Draw(m).polygon([(w*R.random()*.3,0),(w*(1-.3*R.random()),hh*.2*R.random()),(w-1,hh*(1-.3*R.random())),(w*.4*R.random(),hh-1)],fill=255)
    an=R.random()*360;r=r.rotate(an,expand=True);m=m.rotate(an,expand=True);k=.34+.42*R.random();q=np.asarray(r,float);g=q.mean(2,keepdims=True);r=Image.fromarray(((g+(q-g)*.62)*k*np.array([1,.95,.86])).astype('uint8'));x,y=(R.random(2)*C).astype(int)
    for ox in(0,-C):
        for oy in(0,-C):
            sh=m.filter(ImageFilter.GaussianBlur(2)).point(lambda v:v//2);im.paste((14,11,8),(x+ox+2,y+oy+3),sh);im.paste(r,(x+ox,y+oy),m)
    q=np.asarray(m)>99
    for yy,xx in zip(*np.nonzero(q)):H[(y+yy)%C,(x+xx)%C]=.5+j/620*.8
put(im,H,.86,3,1,70)
for q,s in((1,''),(.5,'-s')):
    W=(int(C*4*q),int(C*3*q));col.resize(W,Image.LANCZOS).save(f'{out}/waste{s}.webp',quality=82 if q==1 else 76,method=6);nor.resize(W,Image.LANCZOS).save(f'{out}/waste-n{s}.webp',quality=80 if q==1 else 74,method=6)
