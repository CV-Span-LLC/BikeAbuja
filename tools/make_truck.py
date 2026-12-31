# The refuse truck, from "Maintenance vehicles" by OndyRen on Sketchfab (CC BY 4.0). Run with Blender, then the picture part with python3 (needs PIL):
#   Blender -b --factory-startup -P tools/make_truck.py -- <unpacked folder> public/cars
#   python3 tools/make_truck.py picture <unpacked folder> public/cars
# Same file layout as tools/make_cars.py: the whole body wears its photographed picture (kind 0), the wheels are separate so that they turn.
import sys,json,struct,gzip,math
import numpy as np
if len(sys.argv)>2 and sys.argv[1]=='picture':
    from PIL import Image,ImageDraw,ImageFont
    S,O=sys.argv[2:4];im=Image.open(f'{S}/textures/vehicle3_baseColor.png').convert('RGB').resize((2048,2048),Image.LANCZOS);W=2048
    f=lambda p:ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Narrow Bold.ttf',p)
    def words(x,y,L): # the picture is stored bottom up
        w=int(.27*W);h=int(.155*W);t=Image.new('RGBA',(w,h));d=ImageDraw.Draw(t)
        for s,yy,p,c in L:d.text((w/2,h*yy),s,font=f(p),fill=c,anchor='mm')
        t=t.transpose(Image.FLIP_TOP_BOTTOM);im.paste(t,(int(x*W-w/2),int(y*W-h/2)),t)
    T=[('KEEP ABUJA CLEAN',.36,58,(250,248,240,238)),('REFUSE COLLECTION',.72,44,(22,60,40,235))];words(.320,.405,T);words(.322,.835,T)
    d=ImageDraw.Draw(im);d.rectangle([int(.712*W),int(.655*W),int(.772*W),int(.722*W)],fill=(214,104,34)) # no foreign sign on the nose
    a=np.asarray(im,float)/255;hsv=a.max(2)-a.min(2);r,g,b=a[...,0],a[...,1],a[...,2];m=np.zeros_like(a);m[...,0]=((r>.45)&(r>g*1.35)&(g>b*1.2)).astype(float)
    for x0,x1,y0,y1 in((.690,.960,.790,.945),(.032,.115,.350,.440),(.530,.625,.785,.882)):
        q=np.zeros(r.shape,bool);q[int(y0*W):int(y1*W),int(x0*W):int(x1*W)]=1;q&=(r<.62)&(b>r*.92);m[q]=(0,1,0)
    im.save(f'{O}/waste.webp',quality=80,method=6);Image.fromarray((m*255).astype('uint8')).resize((1024,1024),Image.BOX).save(f'{O}/waste-m.webp',quality=70,method=6);sys.exit()
import bpy
SRC,OUT=sys.argv[sys.argv.index('--')+1:][:2];L_=7.4;KEY='vehicle3'
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=SRC+'/scene.gltf')
def tris(m,M):
    m.calc_loop_triangles();li=np.array([t.loops[:] for t in m.loop_triangles]).ravel();vi=np.array([l.vertex_index for l in m.loops]);v=np.array([q.co[:] for q in m.vertices])@M[:3,:3].T+M[:3,3];N=np.array([q.vector[:] for q in m.corner_normals])@np.linalg.inv(M[:3,:3])
    f=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1);p=f(v[vi[li]]);q=f(N[li]);q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9;uv=np.array([u.uv[:] for u in m.uv_layers[0].data])[li];n=len(p)//3
    bad=(np.cross(p[1::3]-p[0::3],p[2::3]-p[0::3])*(q[0::3]+q[1::3]+q[2::3])).sum(1)<0
    for k in(p,q,uv):t=k.reshape(n,3,-1);t[bad]=t[bad][:,[0,2,1]]
    return p,q,uv
ob=max((o for o in bpy.data.objects if o.type=='MESH' and o.data.materials[0].name==KEY),key=lambda o:len(o.data.polygons));bpy.context.view_layer.objects.active=ob;R0=[]
for ratio in(1,.42,.12):
    if ratio<1:m=ob.modifiers.new('d','DECIMATE');m.ratio=ratio
    e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();R0.append(tris(e,np.array(ob.matrix_world)));ob.modifiers.clear()
p=R0[0][0];lo,hi=p.min(0),p.max(0);s=L_/(hi[2]-lo[2]);mid=[(lo[0]+hi[0])/2-.03/s,lo[1],(lo[2]+hi[2])/2]
R0=[((p-mid)*s,q,uv) for p,q,uv in R0];p,q,uv=R0[0];print('box',p.min(0),p.max(0))
# wheels: the outermost low corners at front and back
g=p[p[:,1]<.05];F=g[g[:,2]>0];B=g[g[:,2]<0];wf,wr=[(k[:,2].min()+k[:,2].max())/2 for k in(F,B)]
R=.505;cx=.90 # measured from the tyres: 1.01 m high, their outer face 1.06 m from the middle
nose=(uv[:,0]>.785)&(uv[:,0]<.845)&(1-uv[:,1]>.57)&(1-uv[:,1]<.60);py=float(p[nose][:,1].mean()) if nose.any() else .8
body=p[(p[:,1]>1.3)&(p[:,1]<2.4)&(p[:,2]<.6)];W=2*np.percentile(np.abs(body[:,0]),98);H=p[:,1].max();print('plate',py,'W',W,'H',H)
parts=[[0,0xffffff,0,0],[0,0xffffff,1,0],[0,0xffffff,1,1]];blob=b'';info=[]
for p,q,uv in R0:
    k=p.reshape(-1,3,3);t=np.zeros(len(k),int)
    for i,z in((1,wf),(2,wr)):t[np.all(np.hypot(k[...,1]-R,k[...,2]-z)<R*1.03,1)&(np.abs(k[...,0]).min(1)>.55)]=i
    part=np.repeat(t,3);print('faces',len(k),'in wheels',(t>0).sum());K=np.concatenate([np.round(p*5e3),np.round(q*40),np.round(uv*8192),part[:,None]],1).astype(np.int32);_,i,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();n=len(i)
    ch=[np.round(p[i]*8192).clip(-32767,32767).astype('<i2').tobytes(),np.round(q[i]*127).astype(np.int8).tobytes(),part[i].astype(np.uint8).tobytes(),np.round(np.clip(uv[i],0,1)*65535).astype('<u2').tobytes(),inv.astype('<u2').tobytes()];info.append(dict(n=n,i=len(inv),big=False))
    for c in ch:blob+=c+b'\0'*(-len(c)%4)
r3=lambda v,n=3:round(float(v),n)
h=json.dumps(dict(cab=None,L=L_,W=r3(W),H=r3(H),r=r3(R,4),wf=r3(wf,4),wr=r3(wr,4),cx=r3(cx,4),py=r3(py),ry=.62,scan=1,parts=parts,lods=info)).encode();h+=b' '*(-len(h)%4);z=gzip.compress(struct.pack('<I',len(h))+h+blob,9,mtime=0);open(f'{OUT}/waste.bin','wb').write(z);print(h.decode()[:260],len(z))
