"""Turn Poly Haven scans (CC0) into evenly lit, tileable detail layers.  usage: build_textures.py <source dir> <out dir> [first layer, for adding new ones]"""
import sys,numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
src,out=sys.argv[1:3];FIRST=int(sys.argv[3]) if len(sys.argv)>3 else 0
L=['asphalt_04','asphalt_02','red_laterite_soil_stones','red_dirt_mud_01','sparse_grass','rock_face_03','pavement_03','painted_plaster_wall','concrete_wall_008','bark_willow','palm_bark',
   'corrugated_iron_02','clay_roof_tiles_02','worn_plaster_wall'] # the last three only in full detail, once the city is open
def blur(a,s):
    f=np.fft.fftfreq(a.shape[0]);k=np.exp(-2*(np.pi*s)**2*(f[:,None]**2+f[None]**2));return np.fft.ifft2(np.fft.fft2(a)*k).real
def go(i):
    n=L[i];op=lambda m:np.asarray(Image.open(f'{src}/{n}_{m}.jpg').convert('RGB'),float)/255
    c=op('Diffuse')**2.2;a=op('arm');c=c*(.45+.55*a[...,:1] if np.ptp(a,axis=2).max()>.1 else 1) # a grey picture holds the roughness only
    lum=c.mean(2);low=blur(lum,150);c=c*(lum.mean()/np.maximum(low,1e-3))[...,None]**.75
    c=c/c.mean((0,1))*.25
    Image.fromarray((np.clip(c,0,1)**(1/2.2)*255+.5).astype('uint8')).save(f'{out}/c{i}.webp',quality=80,method=6)
    q=op('nor_gl');q[...,2]=a[...,1];Image.fromarray((q*255+.5).astype('uint8')).save(f'{out}/n{i}.webp',quality=84,method=6)
    return n
print(list(ThreadPoolExecutor(6).map(go,range(FIRST,len(L)))))
