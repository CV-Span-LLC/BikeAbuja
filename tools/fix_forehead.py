# The rider's skin mask (see-through part of rider.webp) missed the forehead, so it stayed white. Add it: bright pixels above the eyes are skin.
import sys,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
p,q=sys.argv[1:3];i=Image.open(p).convert('RGBA');a=np.array(i);k=a.shape[1]/4096
x0,x1,y0,y1=[int(v*k) for v in(2700,3480,2140,2400)];b=a[y0:y1,x0:x1];l=b[...,:3].astype(float).mean(2)
s=np.clip((l-60)/50,0,1);b[...,3]=np.minimum(b[...,3],(255-127*s).astype('uint8'))
Image.fromarray(a).save(q,quality=86,method=5,exact=True);print(q,i.size)
