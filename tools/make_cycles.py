# Turns the five downloaded bicycles (.glb) into the small files the game loads:
#   Blender -b --factory-startup -P tools/make_cycles.py -- <folder with road.glb electric.glb cruiser.glb bmx.glb track.glb> public/cars [road ...]
# Bike space, as in src/cycles.js: metres, +z forward, +x the rider's left, y up from the road, z=0 at the cranks.
# Each file is a gzipped header (JSON) and one mesh for each moving part and material. Makers' names and stickers are left out.
import os,sys,re
ARG=sys.argv[sys.argv.index('--')+1:];src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'make_cars.py')).read().split('\nfor name,C in CARS.items():')[0];exec(src)
def loose(p):
    V,i=np.unique(np.round(p*2e4).astype(np.int64),axis=0,return_inverse=True);i=i.reshape(-1,3);L=np.arange(len(V))
    while 1:
        m=L[i].min(1);N=L.copy()
        for k in range(3):np.minimum.at(N,i[:,k],m)
        N=N[N]
        if(N==L).all():return L[i[:,0]]
        L=N
def less(p,q,ratio,angle=42):
    n=len(p)//3
    if ratio>.98 or n<24:return p,q
    V,inv=np.unique(np.round(p*2e4).astype(np.int64),axis=0,return_inverse=True);F=inv.reshape(-1,3);F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    m=bpy.data.meshes.new('t');m.from_pydata((V/2e2).tolist(),[],F.tolist());o=bpy.data.objects.new('t',m);bpy.context.scene.collection.objects.link(o);d=o.modifiers.new('d','DECIMATE');d.ratio=ratio;d.use_collapse_triangulate=True
    e=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));e.polygons.foreach_set('use_smooth',[True]*len(e.polygons));e.set_sharp_from_angle(angle=math.radians(angle))
    t=bpy.data.objects.new('e',e);r=tris(t,lambda x:x);bpy.data.objects.remove(o);bpy.data.objects.remove(t);return r[0]/100,r[1]
FW,RW,ST,FR,CR,PL,PR='fw rw steer frame crank pedL pedR'.split()
PEDT={PL:0,PR:0} # filled in from the pedal's own slope
def nums(*a):
    s=set()
    for x in a:s|=set(range(x[0],x[1]+1))if isinstance(x,tuple)else{x}
    return s
# each rule: (name, material, middle, tris) -> (part, material, share of triangles kept), 'cable' to cut it at the head tube, or None to leave it out
def bmx(n,m,c,t):
    k=n.rsplit('_',1)[0];b=n.split('_')[0];num=int(b[-3:])if re.search(r'\.\d{3}$',b)else 0;front=c[2]>.3
    if k.startswith('Plane')and 'tyre'in k:return(FW if front else RW,'rub',.55)
    if m=='material':return(FW if front else RW,'alu',1)
    if b=='BezierCurve.001':return('cable','blk',1)
    if b=='Circle'and m=='gear':return(CR,'dark',1)
    if b.startswith('BezierCurve')and m=='gear':return(CR,'blk',1)
    if m in('pedal','studs'):return(PL if c[0]>0 else PR,'blk'if m=='pedal'else'spk',1)
    if b=='Circle.002':return(RW,'dark',1)
    if b=='Circle.008':return(FR,'dark'if m=='chain_link'else'spk',.6)
    if b.startswith('Cylinder')and num in nums((22,25),(30,33)):return(FW if front else RW,'spk',.6)
    if b.startswith('Cylinder')and num in nums((18,21),(46,49)):return(FW if front else RW,'spk',1)
    steer=b.startswith('Cylinder')and num in nums(4,5,6,28,34,35,36,(42,45),(52,55),56)or b=='Plane.004'
    if b=='Cylinder.004'and m=='black_body':steer=0
    M={'body_color':'paint','body_1':'paint','body_2':'paint','black_body':'blk','handlebar':'chr','handle_grip':'grip','screws_nuts':'spk','stand':'dark','brake':'dark','brake_holder':'blk','seat':'mat','gear':'dark','brake_shoe':'mat','brake_shoe_holder':'dark','brake_inner_wire':'spk'}.get(m,'dark')
    return(ST if steer else FR,M,1)
def road(n,m,c,t):
    b=n.split('_')[0];M={'metal.black':'blk','metal.silver':'alu','metal.silver2':'spk','seat.skin':'mat','seat.plastic':'blk','rama':'paint','orange.metal':'ink','Blue':'car','light.orange':'red'}.get(m,'blk')
    if b.startswith('protector')or b in('spitsi1.004','NurbsPath.003','NurbsPath.007'):return None
    if b.startswith('wheel left'):return(FW if c[2]>.3 else RW,{'wheel.black':'rub','wheel.orange':'tan','metal.black':'car'}[m],1)
    if b.startswith('spitsi'):return(FW if c[2]>.3 else RW,'bspk',.22)
    if b in('Circle.002','Circle.018','Circle.028','Circle.052'):return(FW,'dark'if b=='Circle.002'else M,.5 if t>2000 else 1)
    if b in('Circle.020','Circle.027','Circle.019','Circle.051','Plane.020'):return(RW,'dark'if b=='Circle.020'else M,.5 if t>2000 else 1)
    if b in('Plane.018','Plane.026'):return(PL if c[0]>0 else PR,M,1)
    if b=='Plane.022':return(FR,'dark',.17)
    if b=='Plane.006':return(CR,'alu',1)
    if b in('Circle.039','Circle.026','Circle.040','Circle.041','Circle.042','Circle.043','Circle.044'):return(CR,'car'if b in('Circle.039','Circle.026')else'spk',1 if t>600 else .5)
    if b=='NurbsPath.011':return('cable','blk',.7)
    if b in('NurbsPath','NurbsPath.002'):return(FR,'dark',.3)
    if m=='wheel.orange':return(FR,'mat',1)
    steer=c[2]>.355 and b not in('1',)
    return(ST if steer else FR,M,.45 if t>4000 and M!='paint'else 1)
def electric(n,m,c,t):
    b=n.split('_Mat')[0].split('_Met')[0].split('_Fra')[0].split('_pla')[0];k=int(b[4:])if re.match(r'bike\d+$',b)else -1;front=c[2]>.25
    if b.lower().startswith(('sticker','object'))or 'transparent'in m:return None
    if b=='Tires':return(FW if front else RW,'tex',1)
    if b.startswith(('Wheel-metal','Tire-air'))or k in nums((21,40),51,52,53,(56,74),82)or b in('Frame07','Frame08')or b in('bolts',):return(FW if front else RW,'bspk'if k in nums((21,40),(56,74))or b[:5]=='Frame'else'alu'if b[:5]=='Wheel'or k==51 else'dark',1)
    if m=='Material_6'and k in(91,92)or b.startswith('reflectors')and m=='Material_6':return(FW if front else RW,'lens',1)
    if b.startswith('chain'):return(FR,'dark',1)
    if b=='plastic_peddles04':return(CR,'blk',1)
    if b in('plastic_peddles03','plastic_peddles02')or k==49:return(CR,'dark',1)
    if b in('plastic_peddles00','plastic_peddles01')or k in(19,48):return(PL if c[0]>0 else PR,'blk',1)
    if k in(104,164):return(ST if front else FR,'perf',1)
    if b.startswith('reflectors'):return(ST,'lens'if t==52 else'blk',1)
    if k==93:return(FR,'red',1)
    if b in('Frame11',):return(FR,'blk',1)
    if b=='Box007':return(FR,'blk',1)
    if b=='phone-reader00':return(ST,'blk',1)
    if m=='Frame':return(FR,'paint',1)
    if m=='Material_6':return(ST if c[2]>.2 else FR,{'plastic_seat00':'mat'}.get(b,'grip'if b.startswith('plastic_handles0')and t==1968 else'blk'),1)
    if k in(43,44,77,78,79,83,84,85):return(ST if front else FR,'dark',1)
    return(ST if c[2]>.2 else FR,'alu',.6 if k==42 else 1)
def track(n,m,c,t,lo,hi,l,col): # raw places, before scaling
    if m=='Bike_Rims':
        w=FW if c[2]>0 else RW
        if t==4608:return(w,'rub'if l<.2 else'car',.8)
        return(w,'bspk'if t==74 else'spk'if t in(20,130)else'dark',1)
    if m=='Bike_chain':
        if t==1440:return(RW,'dark',1)
        if t in(4368,2240,1436,540,168):return(CR,{4368:'dark',2240:'blk',1436:'blk',540:'spk',168:'spk'}[t],1)
        if max(-lo[0],hi[0])>.0625:return(PL if c[0]>0 else PR,'blk'if l<.3 else'alu',1)
        return(FR,'dark'if l<.4 else'spk',1)
    if t in(192,1294,1206,896,346,154,48,600,686,32)and l>.4:return(FR,'paint',1)
    if t==2424:return(ST,'paint',1)
    if t==734:return(FR,'blk',1)
    s=ST if c[2]>.26 else FR
    if t==2876:return(ST,'grip',1)
    if t in(3688,98,196)and l<.06 or t==3688:return(FR,'mat',1)
    return(s,'blk'if l<.3 else'alu',1)
def cruiser(n,m,c,t):
    b=re.split(r'_(?=[A-Z]|rubber)',n)[0];front=c[2]>.1
    if b.startswith(('LOGO','Cube.009','group_6')):return None # the maker's sign, a stray piece and a loose chain (chain() draws a tight one)
    if b in('Tire.001','Tire.004'):return(FW if front else RW,'rub',.10)
    if b in('Tire.002','Tire.005'):return(FW if front else RW,'rub',.5)
    if b.startswith('Rim'):return(FW if front else RW,'blk',.2)
    if b.startswith('Spokes'):return(FW if front else RW,'spk',.11)
    if b.startswith(('Drum','ScrewPlate')):return(FW if front else RW,'dark',.07 if t>9000 else 1)
    if b=='Cylinder':return(RW,'blk',.07)
    if b=='Circle.001':return(RW,'spk',.6)
    if b.startswith('pedal'):return(PL if c[0]>0 else PR,'blk',1)
    if b.startswith('crankarm'):return(CR,'alu',.6)
    if b.startswith(('gearbig','frameshaft')):return(CR,'dark',1)
    if b=='Cylinder.024'or b.startswith(('Cube.005','Cube.006','Cylinder.029','Cylinder.030','Cylinder.025','Cylinder.072','Cylinder.016','Cylinder.027','Bolt.003','Cube.004')):return(ST,'blk',.25 if t>9000 else 1)
    if b.startswith(('Cylinder.032','Cylinder.033')):return(ST,'grip',.07)
    if b=='Cylinder.068':return(ST,'chr',1)
    if b.startswith(('Shimano','Hayes')):return(ST,'spk'if m.startswith('Shiny')else'blk',.4)
    if b=='Cube.138':return(ST,{'MIRROR':'chr','Realistic_Glass_01':'lens'}.get(m,'blk'),.4)
    if b=='Cube.148':return(ST,'lens',1)
    if m=='Anodised_Aluminium':return(FR,'paint',.035 if t>50000 else .14 if t>30000 else .3 if t>9000 else 1)
    if b=='Cube':return(FR,'mat',.12)
    if b=='Cube.002':return(FR,'ink',.4)
    if b.startswith('Feder'):return(FR,'spk',.35)
    return(FR,'dark'if m in('Material.021','Gold_scratces','Material.009')else'blk',.14 if t>20000 else .5 if t>1200 else 1)
CAP={'Tire.001':5200,'Tire.004':5200,'Tire.002':900,'Tire.005':900,'Spokes':2700,'Rim':1500,'Drum':1500,'Cylinder.029':3000,'Cylinder.002':3000,'Cylinder.006':3000,'Cylinder.023':4200,'Cylinder.032':2000,'Cylinder.033':2000,'Cube_':2200,'Shimano':1500,'Hayes':1400,'Feder':2200,'Cube.138':1500,'Cylinder.019':500,'pedal':900,'Cylinder.001':1500,'Cylinder.003':1500}
def capped(n,m,c,t): # and no part gets more triangles than it is worth
    r=cruiser(n,m,c,t);return r and(r[0],r[1],min(r[2],next((v for k,v in CAP.items()if n.startswith(k)),1100)/t))
def chain(x,cy,cz,cr,ry,rz,rr,L=.0127): # a tight chain round both sprockets: pairs of plates, link after link
    d=np.array([ry-cy,rz-cz]);D=np.hypot(*d);u=d/D;w=np.array([-u[1],u[0]]);k=(cr-rr)/D;a=math.sqrt(1-k*k);A,Q=np.array([cy,cz]),np.array([ry,rz]);P=[]
    n1,n2=u*k+w*a,u*k-w*a;arc=lambda o,r,p,q:[o+r*np.array([math.cos(p+(q-p)*i/40),math.sin(p+(q-p)*i/40)])for i in range(41)]
    an=lambda v:math.atan2(v[1],v[0]);a1,a2=an(n1),an(n2);mid=an(-u);w1=(mid-a1+math.pi)%(2*math.pi)-math.pi;w2=(a2-mid+math.pi)%(2*math.pi)-math.pi;P+=arc(A,cr,a1,a1+w1)+arc(A,cr,a1+w1,a1+w1+w2)
    mid=an(u);w3=(mid-a2+math.pi)%(2*math.pi)-math.pi;w4=(a1-mid+math.pi)%(2*math.pi)-math.pi;P+=arc(Q,rr,a2,a2+w3)+arc(Q,rr,a2+w3,a2+w3+w4);P.append(P[0]);P=np.array(P)
    l=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];n=int(round(l[-1]/L/2))*2;t=np.linspace(0,l[-1],n+1);J=np.stack([np.interp(t,l,P[:,i])for i in(0,1)],1);V,N=[],[]
    for i in range(n):
        p,q=J[i],J[i+1];e=(q-p)/np.hypot(*(q-p));f=np.array([-e[1],e[0]]);out=.0036 if i%2 else .0024
        for s in(1,-1):
            for lo,hi,h in((-.0036,.0163,.0040),):
                c=[(x+s*out+sx*.0006,*(p+e*(lo if a else hi)+f*(h if b else-h)))for sx in(1,-1)for a in(0,1)for b in(0,1)];c=np.array(c)
                for q4 in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)):
                    g=c[list(q4)];m=np.cross(g[1]-g[0],g[2]-g[0]);m/=np.linalg.norm(m)
                    if m@(g.mean(0)-c.mean(0))<0:g=g[::-1];m=-m
                    V+=[g[0],g[1],g[2],g[0],g[2],g[3]];N+=[m]*6
    print('  chain',n,'links',len(V)//3,'tris');return np.array(V,np.float32),np.array(N,np.float32)
B={
 'cruiser':dict(ax=lambda p:np.stack([p[:,1]-.5435,p[:,2],p[:,0]],1),R=.29,bb=(.7355,0),rule=capped),
 'bmx':dict(ax=lambda p:np.stack([-p[:,0],p[:,2],p[:,1]],1),R=.255,bb=(-30.12,-17.857),r=(38.3,),rule=bmx),
 'road':dict(ax=lambda p:np.stack([p[:,1],p[:,2],p[:,0]],1),R=.34,bb=(.6345,-.2165),rule=road),
 'track':dict(ax=lambda p:np.stack([p[:,1],p[:,2],p[:,0]],1),R=.335,bb=(.306,-.1395),rule=track),
 # this one is drawn at an angle, with the chain on the wrong side: turn it and mirror it
 'electric':dict(ax=lambda p:np.stack([-(p[:,0]*.646-p[:,1]*.763)-.0095,p[:,2],-(p[:,0]*.763+p[:,1]*.646)],1),R=.325,bb=(.268,-.2397),rule=electric)}
for name in ARG[2:]or list(B):
    C=B[name];bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=next(p for p in(f'{ARG[0]}/{name}.glb',f'{ARG[0]}/{name}/scene.gltf')if os.path.exists(p)));O=[]
    for o in[o for o in bpy.context.scene.objects if o.type=='MESH'and o.data.materials]:
        p,q,uv=tris(o,C['ax'])
        if len(p):O.append([o,p,q,uv,o.data.materials[0].name,re.sub(r'(_0|_Aluminium)\.\d{3}$',r'\1',o.name)])
    if name=='cruiser': # long parts come cut into pieces: join them again, so that simplifying leaves no gaps
        K={}
        for x in O:K.setdefault((x[5],x[4]),[]).append(x)
        O=[[v[0][0],np.concatenate([x[1]for x in v]),np.concatenate([x[2]for x in v]),v[0][3],v[0][4],k[0]]for k,v in K.items()]
    T=np.concatenate([x[1]for x in O if re.search('Tire\\.00[14]|tyre|Tires|wheel left|Rims',x[0].name)]);y0=T[:,1].min();f=T[T[:,2]>C['bb'][1]];r=T[T[:,2]<C['bb'][1]];R=(f[:,1].max()-y0)/2;s=C['R']/R;org=np.array([0,y0,C['bb'][1]]);G={}
    zf,zr=[((a[:,2].min()+a[:,2].max())/2-org[2])*s for a in(f,r)];bb=(C['bb'][0]-y0)*s
    print(name,'scale',round(s,5),'front',round(zf,4),'rear',round(zr,4),'bb',round(bb,4))
    def put(rule,p,q):
        if rule and len(p):G.setdefault((rule[0],rule[1],rule[2]if len(p)<2400 or rule[1]=='paint'else rule[2]*cut),[]).append((p,q))
    cut=dict(cruiser=1,road=.5,track=.5,electric=.7,bmx=.8)[name] # big plain parts lose this much more
    for o,p,q,uv,m,_ in O:
        P=((p-org)*s).astype(np.float32)
        if o.name.startswith('Circle.002_')and name=='road':P[:,1:]=(P[:,1:]-[C['R'],zf])*[.42,.42]+[C['R'],zf] # a plain front hub: only the back one holds gears
        if name=='road'and o.name.startswith('spitsi')and P[:,2].mean()>.3: # and its spokes reach down to it
            v=P[:,1:]-[C['R'],zf];r=np.hypot(*v.T);P[:,1:]=v*((.021+(r-r.min())*(r.max()-.021)/(r.max()-r.min()))/r)[:,None]+[C['R'],zf]
        if name in('road','electric')and re.match({'road':r'(Plane\.0(01|04|05|07|08|16|17)|NurbsPath(\.002)?|Circle\.03[78])_','electric':r'(plastic_seat00|bike50|bike99|bike100|bike101)_'}[name],o.name):P[:,1]-=.055 # the seat post pushed down, to the rider's legs
        if name=='track':
            g=loose(p);c=texels(o,uv)
            for k in np.unique(g):w=g==k;n_=int(w.sum());w3=np.repeat(w,3);a=p[w3];lo,hi=a.min(0),a.max(0);l=c[w].mean();put(track(o.name,m,(lo+hi)/2,int(w.sum()),lo,hi,l,c[w].mean(0)),P[w3]-[0,.055 if hi[2]<-.24 and hi[1]>1.08 or n_==336 else 0,0],q[w3])
            continue
        rule=C['rule'](o.name,m,(P.min(0)+P.max(0))/2,len(P)//3)
        if rule and rule[1]=='tex':w=np.repeat(texels(o,uv).mean(1)>.2,3);put((rule[0],'alu',1),P[w],q[w]);put((rule[0],'rub',1),P[~w],q[~w])
        else:put(rule,P,q)
    J=lambda sel:np.concatenate([x[0]for k,v in G.items()if sel(k)for x in v])
    # cables bend at the head tube: cut them along the steering axis
    HB,HT={'cruiser':((0,0),(0,0)),'bmx':((49.4,7.7),(44.5,22.6)),'road':((.86,1.55),(.70,1.915)),'track':((.37,.785),(.30,.974)),'electric':((0,0),(0,0))}[name]
    if name=='electric':a=J(lambda k:k[0]==FR and k[1]=='paint');hb,ht=(.66,.42),(.85,.35)
    elif name=='cruiser': # the steering axis is the middle of the steerer tube
        a=np.concatenate([(x[1]-org)*s for x in O if x[5].startswith('Cylinder.024')]);w,v=np.linalg.eigh(np.cov(a[:,1:].T));e=v[:,1]/v[0,1];m=(a.max(0)+a.min(0))[1:]/2;hb,ht=[tuple(m+e*k)for k in(-.075,.075)];print('  axis',hb,ht,'degrees',round(math.degrees(math.atan2(-e[1],1)),1))
        a=J(lambda k:k[0]==CR and k[1]=='dark');cog=np.concatenate([(x[1]-org)*s for x in O if x[5].startswith('Circle.001')]);G.setdefault((FR,'dark',1),[]).append(chain(((cog[:,0].min()+cog[:,0].max())/2),bb,0.,.1755*s*(1.0),C['R'],zr,(cog[:,1].max()-cog[:,1].min())/2-.003))
    else:hb,ht=[((y-y0)*s,(z-org[2])*s)for z,y in(HB,HT)]
    for k in[k for k in G if k[0]=='cable']:
        for p,q in G.pop(k):
            c=p.reshape(-1,3,3).mean(1);z=hb[1]+(c[:,1]-hb[0])*(ht[1]-hb[1])/(ht[0]-hb[0]);w=np.repeat(c[:,2]>z,3);put((ST,*k[1:]),p[w],q[w]);put((FR,*k[1:]),p[~w],q[~w])
    # cranks: turned so the left one points straight down; each pedal lies level on its own axle
    ped={};CL=0
    for g in(PL,PR):
        a=J(lambda k:k[0]==g);lo,hi=a.min(0),a.max(0);ped[g]=(lo+hi)/2
        if name=='track':ped[g]=np.array([ped[g][0],((.366 if g==PR else .246)-y0)*s,((.046 if g==PR else-.325)-org[2])*s])
    d=ped[PR][1:]-ped[PL][1:];CL=np.hypot(*d)/2;mid=(ped[PR][1:]+ped[PL][1:])/2;ang=math.atan2(d[1],d[0]);print('  crank',round(CL,4),'middle',mid.round(4),'angle',round(math.degrees(ang),1),'pedal x',ped[PL][0].round(4),ped[PR][0].round(4))
    def rot(v,a):c,k=math.cos(a),math.sin(a);return np.stack([v[:,0],v[:,1]*c+v[:,2]*k,-v[:,1]*k+v[:,2]*c],1).astype(np.float32)
    if name=='road':
        for g in(PL,PR):a=J(lambda k:k[0]==g)-ped[g];w,v=np.linalg.eigh(a[:,1:].T@a[:,1:]);e=v[:,1]*(1 if v[1,1]>0 else-1);PEDT[g]=-math.atan2(e[0],e[1]);print('  pedal slope',round(math.degrees(PEDT[g]),1))
    BBc=np.array([0,bb,0]);px=(ped[PL][0]-ped[PR][0])/2;out={}
    for(g,m,ra),v in G.items():
        for p,q in v:
            if g==CR:p,q=rot(p-BBc,ang),rot(q,ang)
            elif g in(PL,PR):
                e=1 if g==PL else-1;p=p-ped[g];t=0
                if name=='road':t=PEDT[g]
                p,q=rot(p,t),rot(q,t)
                if name=='track':p=p*[1,-1,1];q=q*[1,-1,1];p=p.reshape(-1,3,3)[:,[0,2,1]].reshape(-1,3).astype(np.float32);q=q.reshape(-1,3,3)[:,[0,2,1]].reshape(-1,3).astype(np.float32)
            elif g in(FW,RW):p=p-np.array([0,C['R'],zf if g==FW else zr],np.float32)
            out.setdefault((g,m),[]).append(less(p.astype(np.float32),q,ra))
    blob=[b'',b''];parts=[];tot={}
    for(g,m),v in sorted(out.items()):
        p=np.concatenate([x[0]for x in v]);q=np.concatenate([x[1]for x in v]);K=np.concatenate([np.round(p*16384).clip(-32767,32767),np.round(q*32767)],1).astype(np.int32);U,ix=np.unique(K,axis=0,return_inverse=True);ix=ix.ravel();ix3=ix.reshape(-1,3);ix3=ix3[(ix3[:,0]!=ix3[:,1])&(ix3[:,1]!=ix3[:,2])&(ix3[:,0]!=ix3[:,2])];assert len(U)<65536
        parts.append(dict(g=g,m=m,n=len(U),i=int(ix3.size)));blob[0]+=U.astype('<i2').tobytes();blob[1]+=ix3.astype('<u2').tobytes();tot[g]=tot.get(g,0)+len(ix3)
        if m in('grip','mat')and g in(ST,FR):
            for sx in(1,-1):
                a=p[p[:,0]*sx>.05]if g==ST else p
                if len(a):print('  ',g,m,sx,'low',a.min(0).round(3),'high',a.max(0).round(3))
    print('  ',sum(tot.values()),tot)
    h=json.dumps(dict(R=C['R'],bb=round(float(bb),4),front=round(float(zf),4),rear=round(float(zr),4),hb=[round(float(x),4)for x in hb],ht=[round(float(x),4)for x in ht],crank=round(float(CL),4),px=round(float(px),4),parts=parts)).encode();h+=b' '*(-len(h)%4)
    z=gzip.compress(struct.pack('<I',len(h))+h+blob[0]+blob[1],9,mtime=0);os.makedirs(ARG[1],exist_ok=True);open(f'{ARG[1]}/cycle-{name}.bin','wb').write(z);print('  ',len(z)//1000,'kB')
