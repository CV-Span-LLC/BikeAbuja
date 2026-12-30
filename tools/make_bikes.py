# Turns the downloaded motorcycle and tuk-tuk (.glb) into the small files the game loads:
#   Blender -b --factory-startup -P tools/make_bikes.py -- <folder with the .glb files> public/cars [okada keke]
# Output is laid out like the cars (tools/make_cars.py), but each part is [colour, roughness, metal, tinted, lamp, axis y, axis z, steers, spins] for bikeMat in src/bikes.js.
import os,sys
ARG=sys.argv[sys.argv.index('--')+1:];src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'make_cars.py')).read().split('\nfor name,C in CARS.items():')[0];exec(src)
ONLY=ARG[2:]or['okada','keke'];AX=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1)
rub=[0x131314,.93,0];blk=[0x17181a,.55,.05];alu=[0x8f9396,.38,.9];alk=[0x4d5154,.42,.8];chrome=[0xc9cdd0,.16,1];pnt=[0xffffff,.24,.12];vin=[0x141415,.62,0];amb=[0xe08a1a,.05,.2];red=[0xa01010,.05,.2];len_=[0xe8edf0,.05,.2];hood=[0x17191a,.88,0]
def box(w,h,d,x,y,z):
    T=[];N=[]
    for a in range(3):
        for s in(1,-1):
            n=np.zeros(3);n[a]=s;u=np.zeros(3);u[(a+1)%3]=1;v=np.cross(n,u);q=[(n+u*i+v*j)*[w/2,h/2,d/2]+[x,y,z]for i,j in((-1,-1),(1,-1),(1,1),(-1,1))];T+=[q[0],q[1],q[2],q[0],q[2],q[3]];N+=[n]*6
    return np.array(T,np.float32),np.array(N,np.float32)
for name in ONLY:
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f'{ARG[0]}/{name}.glb');O=[]
    for o in[o for o in bpy.context.scene.objects if o.type=='MESH'and o.data.materials and o.data.materials[0].name!='ground']:
        p,q,uv=tris(o,AX);O.append([o,p,q,uv])
    A=np.concatenate([x[1]for x in O]);lo,hi=A.min(0),A.max(0);mid=(lo+hi)/2;L=2.0 if name=='okada'else 2.80;s=L/(hi[2]-lo[2]);P={} # P: part -> triangles
    def put(m,p,q,tint=0,lamp=0,w=(0,0,0,0)):
        if len(p):P.setdefault((*m,tint,lamp,*w),[]).append((p,q))
    for o,p,q,uv in O:
        p=(p-[mid[0],lo[1],mid[2]])*s;mt=o.data.materials[0].name;num=o.name[-3:]
        f=lambda w:(p[np.repeat(w,3)],q[np.repeat(w,3)])
        if name=='okada':
            if num in('061',):continue # the centre stand
            # the model stands on its centre stand: put the front wheel down on the road
            t=-math.atan2(.090,1.25);c,sn=math.cos(t),math.sin(t);R=lambda v:np.stack([v[:,0],c*v[:,1]+sn*v[:,2],-sn*v[:,1]+c*v[:,2]],1)
            p=R(p-[0,.295,-.545])*1.03+[0,.304,-.545+.035];q=R(q)
            if num in('096','097','099','102'):p=p+[0,-.03,-.01] # the bars, to where the rider's hands are
            if num=='107':p=p+[0,.01,.16]
            Rr=(.304,-.51);Fw=(.304,.775);T=p.reshape(-1,3,3).mean(1);n=q.reshape(-1,3,3).mean(1);cc=texels(o,uv);l=cc.mean(1);w=(0,0,0,0)
            if num in('008','009','010','011','012','013','014','015','016','021'):
                rear=num in('008','009','010','011');ax=Rr if rear else Fw;w=(*ax,0 if rear else 1,1);r=np.hypot(T[:,1]-ax[0],T[:,2]-ax[1]);ty=r>.236;put(rub,*f(ty),0,0,w);dk=l<.2;put([0x26282a,.45,.6],*f(~ty&dk),0,0,w);put(alk,*f(~ty&~dk),0,0,w);continue
            if num=='149':w=(*Fw,1,0)
            blue=cc[:,2]>cc[:,0]*1.5;am=(cc[:,0]>.4)&(cc[:,0]>cc[:,2]*2);green=(cc[:,1]>cc[:,0]*1.5)&(cc[:,1]>cc[:,2]*1.5);b=~blue&~am&~green
            low=T[:,1]<.10;blue&=~low;b&=~low
            put(pnt,*f(blue),1,0,w);put(amb,*f(am));put(blk,*f(green))
            if num=='146':k=n[:,2]>.55;put(len_,*f(b&k),0,1);put(blk,*f(b&~k));continue
            if num in('151','143','149'):put(pnt,*f(b),0,0,w);continue
            put(blk,*f(b&(l<.2)),0,0,w);put(alk,*f(b&(l>=.2)&(l<.40)),0,0,w);put(alu if num not in('150','106')else chrome,*f(b&(l>=.40)),0,0,w)
        else:
            T=p.reshape(-1,3,3).mean(1);k=2.80/2.885;front=T[:,2]>.6
            for sel,ax in((front,(.24,1.163*k,1,1)),(~front,(.24,-1.02*k,0,1))):
                if mt=='Llanta':put(rub,*f(sel),0,0,ax)
                if mt=='Metal_Rin':put([0x9fa3a6,.45,.7],*f(sel),0,0,ax)
            if mt=='Body_01':
                cc=texels(o,uv);dk=(cc.max(1)<.18)&(T[:,2]>.45);am=(cc[:,0]>.7)&(cc[:,1]<.55)&(cc[:,1]>.2)&(np.abs(T[:,2])>.8)&(cc[:,2]>.05);put([0xe9ae10,.24,.12],*f(~dk&~am));put(blk,*f(dk&~am));put(amb,*f(am))
            if mt=='material':g=T[:,1]<1.02;put(vin,*f(g));p=p*[1.014,1,1]-[0,0,.010]*(p[:,2:]<-1);put(hood,*f(~g))
            if mt=='Glass':put([0x3c4a4a,.05,.2],*f(~front)) # the windscreen is left open, so the driver can be seen
    if name=='okada':
        put([0xf2f1e8,.24,.12],*box(.25,.128,.006,0,.60,-1.03),0,3);put(blk,*box(.10,.10,.10,0,.63,-.98));put(red,*box(.12,.05,.05,0,.755,-1.0),0,2)
    else:
        B_=np.concatenate([x[0]for k,v in P.items()if k[0]in(0xe9ae10,0x17181a)for x in v]).reshape(-1,3,3)
        def hit(x,y,s): # the body's outermost z behind or ahead of a point
            a_,b_,c_=B_[:,0],B_[:,1],B_[:,2];d=(b_[:,1]-c_[:,1])*(a_[:,0]-c_[:,0])+(c_[:,0]-b_[:,0])*(a_[:,1]-c_[:,1]);d=np.where(np.abs(d)<1e-9,1e9,d);u=((b_[:,1]-c_[:,1])*(x-c_[:,0])+(c_[:,0]-b_[:,0])*(y-c_[:,1]))/d;v=((c_[:,1]-a_[:,1])*(x-c_[:,0])+(a_[:,0]-c_[:,0])*(y-c_[:,1]))/d;w=(u>=0)&(v>=0)&(u+v<=1);z=(u*a_[:,2]+v*b_[:,2]+(1-u-v)*c_[:,2])[w];return z.min()if s<0 else z.max()
        zr=hit(0,.60,-1);zf=hit(0,.88,1);print('   rear',zr,'front',zf,'corner',hit(.44,.70,-1));put([0xf2f1e8,.24,.12],*box(.25,.128,.006,0,.60,zr-.008),0,3)
        for sx in(1,-1):put(red,*box(.10,.14,.03,sx*.44,.70,hit(sx*.44,.70,-1)-.008),0,2)
        D=[];N=[] # headlamp
        for i in range(20):
            e=lambda j:[.085*math.cos(j*math.pi/10),.88+.085*math.sin(j*math.pi/10),zf+.012];D+=[[0,.88,zf+.04],e(i),e(i+1)];N+=[[0,0,1],[.5*math.cos(i*math.pi/10),.5*math.sin(i*math.pi/10),.8],[.5*math.cos(i*math.pi/10+.31),.5*math.sin(i*math.pi/10+.31),.8]]
        put(len_,np.array(D,np.float32),np.array(N,np.float32),0,1)
    keys=list(P);parts=[[(3,i,1.),np.concatenate([x[0]for x in P[k]]).astype(np.float32),np.concatenate([x[1]for x in P[k]]).astype(np.float32),None]for i,k in enumerate(keys)]
    n0=sum(len(x[1])for x in parts)//3
    for x in parts:x[3]=np.zeros((len(x[1]),2),np.float32)
    small=lambda x:len(x[1])<360
    for x in parts:
        if not small(x)and(name=='okada'or keys[x[0][1]][8]):x[1],x[2],x[3]=thin(x[1],x[2],x[3],min(1,90000/n0))
    ok=seen(parts);at=0
    for x in parts:n=len(x[1])//3;w=np.repeat(ok[at:at+n]|small(x),3);at+=n;x[1],x[2],x[3]=x[1][w],x[2][w],x[3][w]
    parts=[x for x in parts if len(x[1])];tot=sum(len(x[1])for x in parts)//3;lods=[]
    for near in(15000,2600):
        G=[]
        for x in parts:
            n=len(x[1])//3;wh=keys[x[0][1]][8];r=min(1,near/tot)
            if name=='keke':r=(1 if near>5000 else .30)if not wh else min(1,(7000 if near>5000 else 900)/sum(len(y[1])/3 for y in parts if keys[y[0][1]][8]))
            if name=='okada'and near<5000 and keys[x[0][1]][0]==0x131314:r*=3
            if near<5000 and n<60 and not keys[x[0][1]][4]:continue
            G.append((*(thin(x[1],x[2],x[3],max(r,min(1,24/n)),60)if not small(x)else(x[1],x[2],x[3])),x[0][1]))
        lods.append(G)
    blob=b'';info=[]
    for G in lods:
        p,q,uv=[np.concatenate([x[k]for x in G])for k in range(3)];t=np.concatenate([np.full(len(x[0]),x[3])for x in G]);i,ix=weld(p,q,uv*0,t.astype(np.int64));n=len(i)
        info.append(dict(n=int(n),i=int(len(ix)),big=False));assert n<65536
        for c in(np.round(p[i]*8192).clip(-32767,32767).astype('<i2').tobytes(),np.round(q[i]*127).astype(np.int8).tobytes(),t[i].astype(np.uint8).tobytes(),ix.astype('<u2').tobytes()):blob+=c+b'\0'*(-len(c)%4)
    A=np.concatenate([x[1]for x in parts]);print(name,'size',(A.max(0)-A.min(0)).round(3),'low',A.min(0).round(3),'high',A.max(0).round(3),'from',n0,'seen',tot,[x['i']//3 for x in info])
    if name=='okada':
        for i,k in enumerate(keys):
            v=[x for x in parts if x[0][1]==i]
            if v and k[7:]==(1,1)or v and k[8]:e=v[0][1];print('   wheel',hex(k[0]),k[5:],'y',e[:,1].min().round(3),e[:,1].max().round(3),'z',((e[:,2].min()+e[:,2].max())/2).round(3))
    h=json.dumps(dict(parts=[list(map(float,k))for k in keys],lods=info)).encode();h+=b' '*(-len(h)%4);z=gzip.compress(struct.pack('<I',len(h))+h+blob,9,mtime=0);open(f'{ARG[1]}/{name}.bin','wb').write(z);print('  ',len(z)//1000,'kB')
