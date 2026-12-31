# Makes the smaller pictures that phones load instead of the full-size ones. Run after rebuilding any texture: python3 tools/shrink.py
import re,glob,os
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public')
def half(src,dst,size=None,q=82):
    im=Image.open(src);size=size or(im.width//2,im.height//2)
    # each channel on its own: the alpha channel holds a mask, not transparency
    Image.merge(im.mode,[c.resize(size,Image.LANCZOS) for c in im.split()]).save(dst,'WEBP',quality=q,method=6,alpha_quality=85,exact=True)
os.makedirs(R+'/tex/s',exist_ok=True)
for f in[f for f in glob.glob(R+'/tex/*.webp')if not re.search(r'1[1-9]\.webp$',f)]: # layers from 11 on are for full detail only
 half(f,R+'/tex/s/'+os.path.basename(f),(512,512))
half(R+'/people/people.webp',R+'/people/people-s.webp');half(R+'/data/ground.jpg',R+'/data/ground-s.webp',q=85)
