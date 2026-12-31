"""The picture each rider wears. Skin is stored as plain light and shade (half grey = flat) and tinted in the game; alpha marks skin (.5)
against what keeps its own colour (1). Only the parts of the body that show are kept: arms, hands, face, shins and shoes.
python3 -I hero_skins.py <Rocketbox Assets dir> <public/people> <work dir with girl-uv.json and boy-uv.json>"""
import os,sys,glob,json,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as blur,maximum_filter,distance_transform_edt
A,OUT,WORK=sys.argv[1:4];SC=2
CELL={'body':(0,0,1024,1024),'head':(1024,0,1024,1024),'shoe':(0,1024,1024,1024),'cloth':(1024,1024,512,512),'hair':(1536,1024,512,512)}
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));L=lambda c:np.clip(c,0,1)**2.2;S=lambda c:np.clip(c,0,1)**(1/2.2)
def hsv(c):
    mx,mn=c.max(2),c.min(2);d=mx-mn+1e-6;r,g,b=c[...,0],c[...,1],c[...,2];h=np.where(mx==r,(g-b)/d,np.where(mx==g,2+(b-r)/d,4+(r-g)/d))*60;return h%360,d/(mx+1e-6),mx
def skin(c,lo):h,s,v=hsv(c);h=np.where(h>180,h-360,h);return ss(-6,4,h)*(1-ss(30,38,h))*ss(.16,.28,s)*(1-ss(.74,.88,s))*ss(lo,lo+.12,v)
def tex(k,w,h):return np.asarray(Image.open(glob.glob(f'{A}/Avatars/*/*/Textures/{k}_color.tga')[0]).convert('RGB').resize((w,h),Image.LANCZOS),float)/255
def fill(o,m):i=distance_transform_edt(~m,return_distances=False,return_indices=True);return o[i[0],i[1]]
for sex,bk,hk in(('girl','f021_body','f011_head'),('boy','m021_body','m022_head')):
    tris=json.load(open(f'{WORK}/{sex}-uv.json'));N=2048*SC;sheet=np.full((N,N,4),.5,'f4');sheet[...,3]=1
    for c,(x,y,w,h) in CELL.items():
        x,y,w,h=(v*SC for v in(x,y,w,h));at=(slice(y,y+h),slice(x,x+w));yy,xx=np.mgrid[0:h,0:w];yy=yy/h;xx=xx/w
        if c=='cloth': # soft folds: the light here is also the height, which the game turns into relief. Across: front to back. Down: collar to hem
            rg=np.random.default_rng(11 if sex=='girl' else 4);H=np.zeros((h,w));ch=lambda a,b_:rg.uniform(a,b_)
            def stroke(x0,y0,x1,y1,wd,am,bend=0):
                t=np.clip(((xx-x0)*(x1-x0)+(yy-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2),0,1);nx,ny=-(y1-y0),(x1-x0);l=np.hypot(nx,ny);d=((xx-x0-(x1-x0)*t)*nx+(yy-y0-(y1-y0)*t)*ny)/l-bend*np.sin(np.pi*t);e=np.hypot(xx-x0-(x1-x0)*t,yy-y0-(y1-y0)*t);q=d/(wd*(.55+.45*np.sin(np.pi*t)));return am*np.sin(np.pi*np.clip(t*.94+.03,0,1))**.7*(np.exp(-q*q)-.45*np.exp(-(q-1.7)**2))*(np.abs(e)<wd*4.5)
            for _ in range(9):a_=ch(-.5,.7);x0,y0=.50+ch(-.03,.03),.30+ch(-.02,.05);r=ch(.18,.40);H+=stroke(x0,y0,x0-r*np.cos(a_),y0+r*np.sin(a_),ch(.012,.022),ch(.4,1),ch(-.02,.02)) # from the armpit across the chest
            for _ in range(8):a_=ch(-.3,.9);x0,y0=.52+ch(-.02,.03),.30+ch(-.02,.05);r=ch(.18,.40);H+=stroke(x0,y0,x0+r*np.cos(a_),y0+r*np.sin(a_),ch(.012,.022),ch(.4,.9),ch(-.02,.02)) # and across the back
            for _ in range(13):x0=ch(-.05,.75);y0=ch(.60,.88);r=ch(.18,.38);H+=stroke(x0,y0,x0+r,y0+ch(-.05,.05),ch(.010,.020),ch(.4,1.),ch(-.025,.025)) # gathered at the waist
            for _ in range(9):x0=ch(.05,.95);y0=ch(.55,.70);H+=stroke(x0,y0,x0+ch(-.05,.05),1.05,ch(.012,.026),ch(.3,.7),ch(-.01,.01)) # falling to the hem
            H=blur(H,2*SC);n=blur(np.random.default_rng(3).standard_normal((h,w)),(1.2,1.2),mode='wrap');n/=n.std();sheet[(*at,slice(0,3))]=S(np.repeat((.5*np.clip(1+.17*H+.012*n,.55,1.35))[...,None],3,2));continue
        if c=='hair':
            r=np.random.default_rng(7);n=blur(r.standard_normal((h,w)),(1.2*SC,14*SC),mode='wrap');n/=n.std();sheet[(*at,slice(0,3))]=np.clip(.085+.035*n,.02,.22)[...,None]*np.array((1,.93,.90));continue
        m=Image.new('L',(w,h));d=ImageDraw.Draw(m)
        for u in tris[c]:d.polygon([(u[i]*w,u[i+1]*h) for i in(0,2,4)],fill=255,outline=255)
        used=maximum_filter(np.asarray(m)>0,9*SC);im=tex({'body':bk,'head':hk,'shoe':'m026_body'}[c],w,h);li=L(im)
        if c=='shoe' and sex=='boy': # jeans: folds and weave of the real pair, evened out so the game can colour them; the trainers stay as they are
            D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'source/');rd=lambda f:np.asarray(Image.open(D+f).convert('RGB').resize((w,h),Image.LANCZOS),float)/255;im=rd('denim.webp');g=L(rd('jeans.webp')).mean(2);tw=1+.045*np.sin((xx*w+yy*h)*np.pi/2.2);den=.5*np.clip(1+(g/.5-1)*.9,.4,1.5)*tw;sn=ss(.440,.447,yy);o=L(im)*sn[...,None]+(den*(1-sn))[...,None];o=fill(o,used);sheet[(*at,slice(0,3))]=S(o);continue
        if c=='shoe':
            g=li.mean(2);red=(li[...,0]-li[...,1]).clip(0,1);o=np.repeat(np.clip(g*1.05,0,.9)[...,None],3,2);o=fill(o,used);sheet[(*at,slice(0,3))]=S(o);continue
        if c=='body':sk=np.ones((h,w))
        else:
            sk=skin(im,.30);eye=(xx<.36)&(yy>.60)&~((yy<.70)&(xx>.14)) if sex=='girl' else (xx<.275)&(yy>.60);sk=sk*(1-eye);sk=blur(sk,.8*SC)
        m9=(sk>.6)&used;ref=np.percentile(li[m9],70,axis=0);lr=li.mean(2)/ref.mean()
        if c=='head':
            face=(np.abs(xx-.5)<.21)&(yy>.12)&(yy<.62)
            if sex=='boy':
                # a clean shave: the beard's place takes the tone of the cheeks, with their pores laid over it
                lip=np.exp(-(((xx-.5)/.043)**2+((yy-.405)/.0165)**2)**3);bx=np.abs(xx-.5)
                zone=ss(.345,.375,yy)*(1-ss(.60,.66,yy))*(1-ss(.20,.26,bx));zone*=1-lip
                nose=np.exp(-((bx/.050)**2+((yy-.340)/.024)**2)**2);zone*=1-nose
                rg=np.random.default_rng(5);pore=1+.035*blur(rg.standard_normal((h,w)),1.6*SC)/.18*.6+.03*blur(rg.standard_normal((h,w)),5*SC)/.055*.5
                ok=((1-zone)*(sk>.7)*(lr>.55)*(yy<.62)*(yy>.27)*(bx<.33)).astype(float);form=blur(lr*ok,38*SC)/(blur(ok,38*SC)+1e-4);form=np.clip(form,.80,1.05)
                shadow=1-.13*np.exp(-((bx/.045)**2+((yy-.437)/.010)**2))-.07*ss(.47,.56,yy) # below the lip and under the chin
                lr2=form*pore*shadow;lr=lr*(1-zone)+lr2*zone;sk=np.maximum(sk,zone);li=li*(1-zone[...,None])+(lr2[...,None]*ref)*zone[...,None]
            lx,ly,rx,ry=((.499,.409,.050,.020) if sex=='girl' else (.499,.405,.050,.018))
            detail=np.clip(lr/np.maximum(blur(lr,7*SC),.02),.6,1.5)**.35;lr=lr*np.where(face,detail,1)
        ch=np.clip(li/np.maximum(ref,.01)/np.maximum(lr,.1)[...,None],.4,1.7);ns=.5*np.clip(lr[...,None]**1.05*(.75+.25*ch),0,1.6);o=li.copy()
        if c=='head':
            q=np.exp(-(((xx-lx)/rx)**2+((yy-ly)/ry)**2)**3);ns*=1+q[...,None]*(np.array((1.28,.92,.98) if sex=='girl' else (1.08,.95,.95))-1)
            hair=(1-sk)*(1-eye);o*=(1-.55*hair)[...,None];o=o*(1-hair[...,None])+np.repeat(o.mean(2,keepdims=True),3,2)*np.array((1.06,.98,.94))*hair[...,None]
            # white, clear eyes
            e0=(xx<.35)&(yy>.86) if sex=='girl' else (xx<.275)&(xx>.12)&(yy>.62)&(yy<.80);g=o.mean(2);ix,iy=(.2632,.932) if sex=='girl' else (.1885,.716);rr=np.hypot(xx-ix,yy-iy);iris=1-ss(.0165,.0200,rr);o=o*(1-iris[...,None]*(1-np.array((.62,.42,.30))))*(1-.9*(1-ss(.0060,.0075,rr)))[...,None];o=np.where(e0[...,None],np.clip(o,0,.62),o*np.where(eye&~e0,.55,1)[...,None])
        else:
            lo=blur(np.where(used,lr,1.),40*SC);ns=ns/np.clip(lo,.5,1.5)[...,None]*.98 # even skin over the arms and hands
        o=o*(1-sk[...,None])+ns*sk[...,None];o=fill(o,used);ska=fill(sk,used);sheet[(*at,slice(0,3))]=S(o);sheet[(*at,3)]=1-.5*ska
    im=(np.clip(sheet,0,1)*255+.5).astype('uint8');Image.fromarray(im,'RGBA').save(f'{OUT}/{sex}.webp',quality=82,alpha_quality=85,method=4,exact=True)
    s=Image.merge('RGBA',[c.resize((N//2,N//2),Image.LANCZOS) for c in Image.fromarray(im,'RGBA').split()]);s.save(f'{OUT}/{sex}-s.webp',quality=80,alpha_quality=80,method=4,exact=True);s.convert('RGB').resize((1000,1000)).save(f'{WORK}/{sex}-sheet.jpg')
