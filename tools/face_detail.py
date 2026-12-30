"""Finishing touches on the faces in public/people/people.webp: bright eyes, lips with their own colour, crisper skin.
Also gives the man in the cap his forehead back: those triangles were labelled as cap.
Run once after build_people_skins.py (not twice on the same file), then run shrink.py.   face_detail.py <people.webp in> <out> <public/people>"""
import sys,json,struct,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as blur
a=np.asarray(Image.open(sys.argv[1]),'f4')/255;L=a[...,:3]**2.2;A=a[...,3].copy();yy,xx=np.mgrid[0:512,0:1024].astype('f4')
mask=Image.new('L',(1024,512));dr=ImageDraw.Draw(mask)
def forehead(f):
    b=bytearray(open(f,'rb').read());n0=struct.unpack('<I',b[:4])[0];h=json.loads(bytes(b[4:4+n0]));o=4+n0
    for l in ([l for q in h['fit'] for l in q['lod']] if 'fit' in h else [dict(n=h['n'],uv=h['uv'],fd=h['nor'],idx=h['idx'],i=h['i'])]):
        uv=np.frombuffer(bytes(b),'<u2',l['n']*2,o+l['uv']).reshape(-1,2)/65535*[4096,2048]-[2048,1024];fd=np.frombuffer(b,'i1',l['n']*4,o+l['fd']).reshape(-1,4)
        q=(np.rint(fd[:,3]/8)==4)&(uv[:,0]>330)&(uv[:,0]<690)&(uv[:,1]>55)&(uv[:,1]<150);fd[q,3]=0
        for t in np.frombuffer(bytes(b),'<u2',l['i'],o+l['idx']).reshape(-1,3):
            if q[t].all():dr.polygon([tuple(uv[i]) for i in t],fill=255)
        print(f.split('/')[-1],int(q.sum()))
    open(f,'wb').write(b)
for f in('../../tools/source/people.bin','okada2.bin'):forehead(sys.argv[3]+'/'+f)  # then pack_people.py
fm=blur(np.asarray(mask,'f4')/255,3);fm=np.clip(fm*4,0,1);s=(slice(1024,1536),slice(2048,3072));g=L[s].mean(2);near=np.median(g[115:135,480:545]);top=np.median(g[mask_:=np.asarray(mask)>0]);L[s]*=(1+(near/top-1)*fm)[...,None];A[s]=A[s]*(1-fm)+.5*fm
# head cell, lips: centre and half size, eye picture: box and how much to lift it
F={'m15':(1024,1024,(517,205,42,13),(195,430,390,512,2.6)),'m04':(1024,1536,(517,210,44,14),(195,430,390,512,2.6)),'m17':(2048,1024,(517,208,42,12),(100,317,205,415,3.6)),'f08':(2048,1536,(517,207,52,14),(195,430,390,512,2.6)),'f11':(3072,1024,(511,208,53,14),(195,430,390,512,2.6))}
for k,(x,y,(cx,cy,rx,ry),(ex0,ey0,ex1,ey1,ev)) in F.items():
    s=(slice(y,y+512),slice(x,x+1024));c=L[s].copy();sk=np.clip((1-A[s])*2,0,1);g=c.mean(2)
    w=sk*(yy<330);d=np.clip(g/np.maximum(blur(g,9),.02),.6,1.5)**.55*np.clip(g/np.maximum(blur(g,2.2),.02),.75,1.3)**.6;c*=(1+(d-1)*w)[...,None]
    r=np.hypot((xx-cx)/rx,(yy-cy)/ry);m=np.clip((1.12-r)/.35,0,1)*sk;c*=1+m[...,None]*(np.array((1.42,.86,.92))*(1.0+.16*np.clip((yy-cy)/ry,-1,1))[...,None]-1)
    e=(xx>=ex0)*(xx<ex1)*(yy>=ey0)*(yy<ey1);c*=(1+(ev-1)*e)[...,None];L[s]=c
o=np.dstack([np.clip(L,0,1)**(1/2.2),A]);Image.fromarray((o*255+.5).astype('uint8'),'RGBA').save(sys.argv[2],quality=86,alpha_quality=88,method=4,exact=True)
