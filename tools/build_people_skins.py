"""One sheet for the whole crowd. Skin and cloth are stored as plain light and shade (half grey = flat) so the game can give every
person their own skin tone, fabric and colours; alpha marks skin (0.5) against everything that keeps its own colour (1).
build_people_skins.py <Rocketbox Assets dir> <out dir> <cloth map from build_people.py> [rider]"""
import sys,glob,json,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as blur,maximum_filter
A,OUT,MAP=sys.argv[1:4];RID=len(sys.argv)>4;SC=2 if RID else 1
FULL={'m15':'Male_Adult_15','m04':'Male_Adult_04','m17':'Male_Adult_17','f08':'Female_Adult_08','f11':'Female_Adult_11'}
CELL={'m15b':(0,0,1024,1024),'m04b':(1024,0,1024,1024),'m17b':(2048,0,1024,1024),'f08b':(3072,0,1024,1024),'f11b':(0,1024,1024,1024),'m15h':(1024,1024,1024,512),'m04h':(1024,1536,1024,512),'m17h':(2048,1024,1024,512),'f08h':(2048,1536,1024,512),'f11h':(3072,1024,1024,512),'cloth':(3072,1536,512,512),'hair':(3584,1536,512,512)};SHEET=(4096,2048)
if RID:CELL={'m15b':(0,0,1024,1024),'m17b':(1024,0,1024,1024),'f08b':(0,1024,1024,1024),'m17h':(1024,1024,1024,512),'cloth':(1024,1536,512,512),'hair':(1536,1536,512,512)};SHEET=(2048,2048)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def hsv(c):
    mx,mn=c.max(2),c.min(2);d=mx-mn+1e-6;r,g,b=c[...,0],c[...,1],c[...,2];h=np.where(mx==r,(g-b)/d,np.where(mx==g,2+(b-r)/d,4+(r-g)/d))*60;return h%360,d/(mx+1e-6),mx
def skin(c,lo):h,s,v=hsv(c);h=np.where(h>180,h-360,h);return ss(-4,4,h)*(1-ss(30,36,h))*ss(.18,.28,s)*(1-ss(.72,.85,s))*ss(lo,lo+.12,v)
L=lambda c:np.clip(c,0,1)**2.2
S=lambda c:np.clip(c,0,1)**(1/2.2)
tris={};[tris.setdefault(c,[]).append(u) for c,u in json.load(open(MAP))]
W,H=SHEET[0]*SC,SHEET[1]*SC;sheet=np.zeros((H,W,4),'f4');sheet[...,3]=1
for c,(x,y,w,h) in CELL.items():
    w*=SC;h*=SC;x*=SC;y*=SC;yy,xx=np.mgrid[0:h,0:w];yy=yy/h;xx=xx/w
    if c=='cloth':
        n=sum(blur(np.random.default_rng(i).standard_normal((h,w)),(q*3,q),mode='wrap')*q*a for i,(q,a) in enumerate(((3,.25),(9,.6),(26,1.1))));n=n/n.std();o=np.repeat((.5*(1+.10*n))[...,None],3,2);sheet[y:y+h,x:x+w,:3]=S(o);continue
    if c=='hair':
        n=blur(np.random.default_rng(7).standard_normal((h,w)),1.6*SC,mode='wrap');n/=n.std();sheet[y:y+h,x:x+w,:3]=np.clip(.075+.030*n,.02,.2)[...,None]*np.array((1,.92,.88));continue
    k,hd=c[:3],c[3]=='h';im=np.asarray(Image.open(glob.glob(f"{A}/Avatars/Adults/{FULL[k]}/Textures/*_{'head' if hd else 'body'}_color.tga")[0]).convert('RGB').resize((w,h),Image.LANCZOS),float)/255
    m=Image.new('L',(w,h));d=ImageDraw.Draw(m)
    for u in tris.get(c,[]):d.polygon([(u[i]*w,u[i+1]*h) for i in(0,2,4)],fill=255,outline=255)
    cl=blur(maximum_filter(np.asarray(m)/255.,9*SC),1.5*SC)
    if hd:
        sk=skin(im,.30);eye=((yy>.62)&(xx<.2))|((yy>.83)&(xx<.38));eye|=k=='m17' and False;sk=sk*(1-eye)
        if k=='m15':sk=sk*(1-(yy>.63))
        im=im*(1-.45*eye[...,None])
    else:sk=skin(im,.40)
    if k=='m15' and not hd:sk*=yy>.80
    if k in('m04','m17') and not hd:sk*=yy>.80
    sk=blur(sk,.8*SC)
    li=L(im);m9=sk>.6;ref=np.percentile(li[m9],80 if hd else 70,axis=0) if m9.sum()>50 else np.array((.3,.2,.15));lr=li.mean(2)/ref.mean();ns=.5*np.clip(lr[...,None]**1.1*(.72+.28*np.clip(li/np.maximum(ref,.01)/np.maximum(lr,.1)[...,None],.4,1.7)),0,1.6);o=li.copy()
    if hd:o*=(1-(.62 if k!='m04' else .72)*(1-sk)*(1-eye))[...,None] # hair goes to a natural near-black
    if not hd or tris.get(c):
        g=li.mean(2)
        if c=='f08b': # wipe the printed crest off the T-shirt
            a=(slice(int(.445*h),int(.66*h)),slice(int(.40*w),int(.60*w)));z=(slice(int(.08*h),int(.295*h)),slice(int(.40*w),int(.60*w)));e=np.minimum.reduce([ss(0,.10,(yy[a]-.445)/.2),ss(0,.12,(.66-yy[a])/.16),ss(0,.12,(xx[a]-.40)/.2),ss(0,.12,(.60-xx[a])/.2)]);q=g[z][:e.shape[0],:e.shape[1]];g=g.copy();rim=np.median(g[int(.67*h):int(.72*h),int(.4*w):int(.6*w)]);g[a]=g[a]*(1-e)+q/np.median(q)*rim*e
        sg=(26 if k!='f11' else 40)*SC;mw=blur(cl,sg)+1e-3;mean=blur(g*cl,sg)/mw;f=np.clip(g/np.maximum(mean,.004),.25,1.8);f=np.clip(1+(f-1)*{'m15':1.25,'f11':.9,'m04':.7,'m17':.8,'f08':.8}[k],.3,1.6);o=o*(1-cl[...,None])+.5*f[...,None]*cl[...,None];sk=sk*(1-cl)
    o=o*(1-sk[...,None])+ns*sk[...,None];sheet[y:y+h,x:x+w,:3]=S(o);sheet[y:y+h,x:x+w,3]=1-.5*sk
im=Image.fromarray((np.clip(sheet,0,1)*255+.5).astype('uint8'),'RGBA');im.save(f"{OUT}/{'rider' if RID else 'people'}.webp",quality=84 if RID else 80,alpha_quality=85,method=4,exact=True);im.resize((1400,int(1400*H/W))).convert('RGB').save(MAP+('.r' if RID else '')+'.jpg')
