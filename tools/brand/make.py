#!/usr/bin/env python3
"""The Bike Abuja mark, icons and share picture. The mark is a bicycle whose frame is the Abuja City Gate: two towers, the beam between them,
and the legs that sweep out to the wheels. Needs Google Chrome (to draw, with an empty profile of its own) and Pillow.
  python3 tools/brand/make.py            writes public/icon*, favicon.ico, apple-touch-icon.png, admin/icon.svg and public/ui/places/bike-abuja.*
  python3 tools/brand/make.py drafts DIR writes a sheet to look at"""
import os,sys,subprocess,tempfile,time,pathlib
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[2];GREEN='#0b3b28';GOLD='#ffc64d'
CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
def mark(frame='#fff',wheel=GOLD,w=30):
    return (f'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="{wheel}" stroke-width="{w-2}"><circle cx="126" cy="340" r="84"/><circle cx="386" cy="340" r="84"/></g>'
            f'<path stroke="{frame}" stroke-width="{w}" d="M200 124V194C200 266 176 318 126 340M312 124V194C312 266 336 318 386 340M200 212H312M160 124H222M304 124H340Q360 124 360 146"/></g>')
def icon(r=112,k=.92,w=30,bg=GREEN):
    # the mark spans 28 to 484 and 109 to 438: centre it, then scale
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="{r}" fill="{bg}"/><g transform="translate(256 256) scale({k}) translate(-256 -274)">{mark(w=w)}</g></svg>'
def shoot(html,w,h,out,scale=1):
    with tempfile.TemporaryDirectory() as d:
        p=pathlib.Path(d);(p/'a.html').write_text(html);q=subprocess.Popen([CHROME,'--headless=new',f'--user-data-dir={d}/p','--no-first-run','--hide-scrollbars','--allow-file-access-from-files','--default-background-color=00000000','--virtual-time-budget=6000',f'--force-device-scale-factor={scale}',f'--window-size={w},{h}',f'--screenshot={d}/o.png',f'file://{d}/a.html'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        for _ in range(80):
            time.sleep(.3)
            if (p/'o.png').exists() and (p/'o.png').stat().st_size:break
        time.sleep(.4);im=Image.open(p/'o.png').convert('RGBA');im.load();q.terminate();q.wait();im.save(out) if out else None;return im
FONT='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..800&display=block">'
def share():
    art=(ROOT/'tools/source/load-art.webp').as_uri()
    return f'''<!DOCTYPE html>{FONT}<style>*{{margin:0;box-sizing:border-box}}body{{width:1200px;height:630px;overflow:hidden;position:relative;font-family:"Hanken Grotesk";color:#fff;-webkit-font-smoothing:antialiased;background:#0a1410}}
.a{{position:absolute;width:1200px;height:675px;left:0;top:-22px}}.s{{position:absolute;inset:0;background:linear-gradient(to top,#060b09 0,#060b09db 24%,#060b0973 40%,#060b0900 58%),radial-gradient(38% 74% at 6% 82%,#060b09b3 0,#060b0900 100%);-webkit-mask-image:linear-gradient(90deg,#000 40%,#0000 70%)}}
.l{{position:absolute;left:56px;bottom:50px}}.l svg{{display:block;width:172px;height:128px;margin:0 0 14px -6px;overflow:visible;filter:drop-shadow(0 2px 10px #0008)}}h1{{font-size:128px;font-weight:800;line-height:.9;letter-spacing:-.05em;margin-left:-6px;white-space:nowrap;text-shadow:0 2px 24px #0009}}h1 span{{color:{GOLD}}}p{{font-size:31px;line-height:1.25;margin-top:22px;letter-spacing:-.01em;text-shadow:0 1px 10px #000c}}</style>
<img class="a" src="{art}"><div class="s"></div><div class="l"><svg viewBox="28 109 456 329">{mark()}</svg><h1>Bike <span>Abuja</span></h1><p>Free 3D ride through the city</p></div>'''
if __name__=='__main__':
    if len(sys.argv)>2:
        D=pathlib.Path(sys.argv[2]);h='<body style="margin:0;background:#d9ddd9">'
        h+=''.join(f'<div style="display:inline-block;margin:12px;width:{s}px">{icon(w=30 if s>40 else 34)}</div>' for s in(300,96,64,48,32,16))
        shoot(h,680,340,D/'icons.png');shoot(share(),1200,630,D/'share.png')
    else:
        pub=ROOT/'public';big=lambda **a:shoot(f'<style>body{{margin:0}}svg{{display:block;width:512px}}</style>{icon(**a)}',512,512,None,2)
        a=big();fit=lambda im,n:im.resize((n,n),Image.LANCZOS)
        for n in(192,512):fit(a,n).save(pub/f'icon-{n}.png',optimize=True)
        fit(big(r=0,k=.72),512).convert('RGB').save(pub/'icon-mask-512.png',optimize=True);fit(big(r=0,k=.8),180).convert('RGB').save(pub/'apple-touch-icon.png',optimize=True)
        t=big(w=34);fit(t,48).save(pub/'favicon.ico',append_images=[fit(t,32),fit(t,16)],sizes=[(48,48),(32,32),(16,16)])
        (ROOT/'admin/icon.svg').write_text(icon(w=32)+'\n')
        p=shoot(share(),1200,630,None,2).convert('RGB').resize((1200,630),Image.LANCZOS);o=pub/'ui/places'
        p.save(o/'bike-abuja.jpg',quality=88,optimize=True,progressive=True);p.save(o/'bike-abuja.webp',quality=84,method=6);p.resize((800,420),Image.LANCZOS).save(o/'bike-abuja-800.webp',quality=82,method=6)
