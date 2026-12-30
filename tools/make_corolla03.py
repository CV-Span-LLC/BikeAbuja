# The 2003-07 Corolla (E130) for the game, from the small textured model "2006 Toyota Corolla" (public/cars/LICENSE.txt). Body from the model, wheels made here,
# skin from tools/corolla03_skin.py. Same file format as tools/make_cars.py:  Blender -b --factory-startup -P tools/make_corolla03.py -- model.glb public/cars
import bpy,sys,json,struct,gzip,math
import numpy as np
F,OUT=sys.argv[-2:];LEN=4.53;WIDE=.97
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=F)
o=next(o for o in bpy.context.scene.objects if o.type=='MESH'and o.data.materials[0].name=='Material.005') # the closed outer shell
me=o.data;me.calc_loop_triangles();V=np.array([o.matrix_world@v.co for v in me.vertices],np.float64);V=np.stack([V[:,0],V[:,2],-V[:,1]],1)
uvl=np.array([d.uv[:]for d in me.uv_layers.active.data]);tl=np.array([t.loops[:]for t in me.loop_triangles]);lv=np.array([l.vertex_index for l in me.loops])
T=V[lv[tl]];U=uvl[tl];mid=(V[:,2].min()+V[:,2].max())/2;s=LEN/np.ptp(V[:,2]);T=(T-[0,V[:,1].min(),mid])*s*[WIDE,1,1];R=.21*s;wf,wr=(.975-mid)*s,(-.72-mid)*s
r=np.minimum(np.hypot(T[...,1]-R,T[...,2]-wf),np.hypot(T[...,1]-R,T[...,2]-wr)).max(1);wheel=(r<R*1.05)&(np.abs(T[...,0]).min(1)>.55);print('triangles',len(T),'wheels',wheel.sum());T,U=T[~wheel],U[~wheel]
n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);T=T[np.linalg.norm(n,axis=1)>1e-9];U=U[np.linalg.norm(n,axis=1)>1e-9]
def soft(T,ang=48): # one normal per corner: the mean of the faces round it that turn less than `ang`
    n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);l=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;u=n/l;_,k=np.unique(np.round(T.reshape(-1,3)*2e3).astype(int),axis=0,return_inverse=True);k=k.ravel();at={}
    for i,a in enumerate(k):at.setdefault(a,[]).append(i//3)
    c=math.cos(math.radians(ang));N=np.empty((len(k),3))
    for i,a in enumerate(k):f=np.array(at[a]);w=f[(u[f]@u[i//3])>c];q=n[w].sum(0);N[i]=q/(np.linalg.norm(q)+1e-12)
    return N.reshape(-1,3,3)
N=soft(T)
if (N[:,0]*(T.mean(1)-[0,.7,0])).sum(1).mean()<0:T=T[:,::-1];U=U[:,::-1];N=-N[:,::-1]
# rounder: cut each triangle in four and push the new points out along the curve the normals describe
def round_(T,N,U,k=.75):
    a,b,c=T[:,0],T[:,1],T[:,2];na,nb,nc=N[:,0],N[:,1],N[:,2]
    def m(p,q,n,o):d=q-p;h=(p+q)/2+k*((d*n).sum(1,keepdims=True)*-n+(d*o).sum(1,keepdims=True)*o)/8*1.0;l=n+o;return h,l/(np.linalg.norm(l,axis=1,keepdims=True)+1e-9)
    ab,nab=m(a,b,na,nb);bc,nbc=m(b,c,nb,nc);ca,nca=m(c,a,nc,na);u,v,w=U[:,0],U[:,1],U[:,2];uv,vw,wu=(u+v)/2,(v+w)/2,(w+u)/2;S=lambda *q:np.stack(q,1)
    return np.concatenate([S(a,ab,ca),S(ab,b,bc),S(ca,bc,c),S(ab,bc,ca)]),np.concatenate([S(na,nab,nca),S(nab,nb,nbc),S(nca,nbc,nc),S(nab,nbc,nca)]),np.concatenate([S(u,uv,wu),S(uv,v,vw),S(wu,vw,w),S(uv,vw,wu)])
T2,N2,U2=round_(T,N,U)
W=float(2*np.percentile(np.abs(T[(np.abs(T[...,2])<1.1)&(T[...,1]<.8)][...,0]),98));H=float(T[...,1].max());cx=.485*s*WIDE;tw=.098
TYRE,RIM,DARK=0x101011,0xb9bec2,0x1c1d1f;table=[[0,0xffffff,0,0]]+[[k,c,1,q]for q in(0,1)for k,c in((1,TYRE),(2,RIM),(3,DARK))]
def wheels():
    P=[];Q=[];K=[]
    def tri(a,b,c,part,n=None,out=(1,0,0)):
        a,b,c=map(np.array,(a,b,c));g=np.cross(b-a,c-a)
        if n is None and g@np.array(out)<0:b,c=c,b;g=-g
        if n is None:l=np.linalg.norm(g);n=[g/l if l>1e-12 else g]*3
        P.append([a,b,c]);Q.append(n);K.append(part)
    def lathe(pr,part,m=36): # profile: (outwards, radius)
        for (x0,r0),(x1,r1) in zip(pr,pr[1:]):
            l=math.hypot(x1-x0,r1-r0);nx,nr=(r0-r1)/l,(x1-x0)/l
            for j in range(m):
                A,B=2*math.pi*j/m,2*math.pi*(j+1)/m;p=lambda x,r,t:(x,r*math.cos(t),r*math.sin(t));q=lambda t:np.array([nx,nr*math.cos(t),nr*math.sin(t)])
                tri(p(x0,r0,A),p(x1,r1,A),p(x1,r1,B),part,[q(A),q(A),q(B)]);tri(p(x0,r0,A),p(x1,r1,B),p(x0,r0,B),part,[q(A),q(B),q(B)])
    r=R*.665
    lathe([(-tw+.02,R*.62),(-tw,R*.8),(-tw+.02,R*.96),(-tw+.045,R),(tw-.045,R),(tw-.018,R*.965),(tw-.002,R*.87),(tw-.006,R*.75),(tw-.03,R*.655)],1)
    lathe([(tw-.022,r*1.02),(tw-.012,r*.995),(tw-.014,r*.94),(tw-.05,r*.90)],2);lathe([(tw-.055,r*.94),(tw-.055,.0)],3)
    lathe([(tw-.032,r*.40),(tw-.016,r*.37),(tw-.013,r*.15),(tw-.009,r*.13),(tw-.008,0.0)],2,24)
    for i in range(6): # broad flat arms, so the gaps between them are the rounded triangles of the real wheel cover
        t=i*math.pi/3;d=np.array([0,math.cos(t),math.sin(t)]);e=np.array([0,-math.sin(t),math.cos(t)]);x=np.array([1.,0,0]);q=lambda rr,w,h:d*rr+e*w+x*(tw+h)
        for r0,r1,w0,w1,h0,h1 in((r*.30,r*.70,r*.20,r*.165,-.015,-.013),(r*.70,r*.95,r*.165,r*.21,-.013,-.018)):
            a,b,c,f=q(r0,-w0,h0),q(r0,w0,h0),q(r1,w1,h1),q(r1,-w1,h1);tri(a,b,c,2);tri(a,c,f,2)
            for g,s_ in((1,1),(-1,-1)):
                a,b=q(r0,g*w0,h0),q(r1,g*w1,h1);c,f=b-x*.03,a-x*.03
                tri(a,f,c,2,out=e*g);tri(a,c,b,2,out=e*g)
    for i in range(5):
        t=i*2*math.pi/5;c=np.array([tw-.0125,r*.25*math.cos(t),r*.25*math.sin(t)])
        for j in range(6):A,B=j*math.pi/3,(j+1)*math.pi/3;tri(c,c+[0,.008*math.cos(A),.008*math.sin(A)],c+[0,.008*math.cos(B),.008*math.sin(B)],3)
    P,Q,K=np.array(P,float),np.array(Q,float),np.array(K);g=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);w=(g*Q[:,0]).sum(1)<0;P[w]=P[w][:,::-1];Q[w]=Q[w][:,::-1]
    o=[]
    for rear,z in((0,wf),(1,wr)):
        for sd in(1,-1):
            p=P.copy();q=Q.copy()
            if sd<0:p[...,0]*=-1;q[...,0]*=-1;p=p[:,::-1];q=q[:,::-1]
            o.append((p+[sd*cx,R,z],q,K+3*rear))
    return[np.concatenate([x[i]for x in o])for i in range(3)]
wp,wn,wk=wheels();blob=b'';info=[]
for t,n,u in((T2,N2,U2),(T2,N2,U2),(T,N,U)):
    p=np.concatenate([t,wp]).reshape(-1,3);q=np.concatenate([n,wn]).reshape(-1,3);uv=np.concatenate([u,np.zeros((len(wp),3,2))]).reshape(-1,2);k=np.repeat(np.concatenate([np.zeros(len(t),int),wk]),3)
    P16=np.round(p*8192).clip(-32767,32767).astype('<i2');Q8=np.round(q*127).astype(np.int8);UV=np.round(uv.clip(0,1)*65535).astype('<u2');key=np.concatenate([P16,Q8,UV,k[:,None]],1).astype(np.int64);_,i,ix=np.unique(key,axis=0,return_index=True,return_inverse=True);ix=ix.ravel()
    o_=np.argsort(np.unique(ix,return_index=True)[1]);b=np.empty(len(i),int);b[o_]=np.arange(len(i));i=i[o_];ix=b[ix];info.append(dict(n=len(i),i=len(ix),big=False));assert len(i)<65536
    for c in(P16[i],Q8[i],k[i].astype(np.uint8),UV[i],ix.astype('<u2')):c=c.tobytes();blob+=c+b'\0'*(-len(c)%4)
h=json.dumps(dict(cab=None,L=LEN,W=round(W,3),H=round(H,3),r=round(R,4),wf=round(float(wf),4),wr=round(float(wr),4),cx=round(cx,4),py=.42,ry=.78,scan=1,parts=table,lods=info)).encode();h+=b' '*(-len(h)%4)
z=gzip.compress(struct.pack('<I',len(h))+h+blob,9,mtime=0);open(OUT+'/corolla03.bin','wb').write(z);print(h.decode()[:400],[x['i']//3 for x in info],len(z)//1000,'kB')
