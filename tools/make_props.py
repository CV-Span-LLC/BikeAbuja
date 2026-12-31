# Bins, skips, heaps of waste, manhole covers and a handcart for src/waste.js. Run with Blender:
#   Blender -b --factory-startup -P tools/make_props.py -- <folder with Poly Haven models: ph/> public/data
# Shapes are made here, except the rubbish bag, the cardboard box and the manhole cover (Poly Haven, CC0), which are thinned out.
# Output waste.bin and waste-s.bin (fewer corners): header length, JSON header, then positions int16, normals int8, uv uint16, colour uint8 x4 (last: how
# much of the tint it takes) and indices uint16 or uint32. Up is +y, and every prop stands on y = 0.
import bpy,sys,json,struct,math
import numpy as np
SRC,OUT=sys.argv[sys.argv.index('--')+1:][:2];TAU=math.tau
def load(name,part,n,axis=None):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f'{SRC}/ph/{name}/{name}.gltf');o=[]
    for ob in[o for o in bpy.data.objects if o.type=='MESH' and(part is None or part in o.name+o.data.name)]:
        bpy.context.view_layer.objects.active=ob;t=sum(len(p.vertices)-2 for p in ob.data.polygons);m=ob.modifiers.new('d','DECIMATE');m.ratio=min(1,n/t);d=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();d.calc_loop_triangles()
        M=np.array(ob.matrix_world);P=np.array([v.co[:] for v in d.vertices])@M[:3,:3].T+M[:3,3];N=np.array([c.vector[:] for c in d.corner_normals])@np.linalg.inv(M[:3,:3]);U=np.array([l.uv[:] for l in d.uv_layers[0].data])
        L=np.array([t.loops[:] for t in d.loop_triangles]);V=np.array([t.vertices[:] for t in d.loop_triangles]);o.append((P[V],N[L],U[L]))
    P,N,U=(np.concatenate([q[i] for q in o]) for i in range(3));f=lambda a:np.stack([a[...,0],a[...,2],-a[...,1]],-1) # Blender z-up to y-up
    return f(P),f(N),U
def rot(ax,a):
    c,s=math.cos(a),math.sin(a);return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
class M:
    def __init__(s,lo):s.P=[];s.N=[];s.U=[];s.C=[];s.lo=lo
    def add(s,P,N,U,cell,c=(1,1,1),m=0,R=None,t=(0,0,0),k=1):
        P=np.asarray(P,float)*k;N=np.asarray(N,float);R=np.eye(3) if R is None else R;P=P@R.T+np.asarray(t,float);N=N@R.T;N/=np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-9)
        U=np.clip(np.asarray(U,float),0,1)*.992+.004;U=(U+np.array([cell[0],2-cell[1]]))/np.array([4,3]);s.P.append(P);s.N.append(N);s.U.append(U);q=np.empty(P.shape[:2]+(4,));q[...,:3]=c;q[...,3]=m;s.C.append(q)
    def quad(s,a,b,c,d,cell,uv=((0,0),(1,0),(1,1),(0,1)),col=(1,1,1),m=0,**k):
        a,b,c,d=(np.array(v,float) for v in(a,b,c,d));n=np.cross(b-a,c-a);s.add([[a,b,c],[a,c,d]],[[n]*3]*2,[[uv[0],uv[1],uv[2]],[uv[0],uv[2],uv[3]]],cell,col,m,**k)
    def box(s,w,h,d,x,y,z,cell=(1,1),c=(1,1,1),m=0,R=None,uv=.5):
        w,h,d=w/2,h/2,d/2
        for n,u,v,a,b,e in(((1,0,0),(0,0,-1),(0,1,0),d,h,w),((-1,0,0),(0,0,1),(0,1,0),d,h,w),((0,0,1),(1,0,0),(0,1,0),w,h,d),((0,0,-1),(-1,0,0),(0,1,0),w,h,d),((0,1,0),(1,0,0),(0,0,-1),w,d,h),((0,-1,0),(1,0,0),(0,0,1),w,d,h)):
            n,u,v=(np.array(q,float) for q in(n,u,v));p=[n*e+u*a*i+v*b*j for i,j in((-1,-1),(1,-1),(1,1),(-1,1))];q=min(1,2*a*uv),min(1,2*b*uv);s.quad(*p,cell,((.1*0,0),(q[0],0),(q[0],q[1]),(0,q[1])),c,m,R=R,t=(x,y,z))
    def cyl(s,r,h,x,y,z,ax='y',n=12,cell=(1,1),c=(1,1,1),m=0,r2=None,R=None,cap=1,u=(0,1,0,1)):
        r2=r if r2 is None else r2;n=max(5,n//2) if s.lo else n;a=np.arange(n+1)/n*TAU;A={'y':np.eye(3),'x':rot('z',-math.pi/2),'z':rot('x',math.pi/2)}[ax];A=A if R is None else R@A
        lo=np.stack([np.cos(a)*r,np.full(n+1,-h/2),-np.sin(a)*r],1);hi=np.stack([np.cos(a)*r2,np.full(n+1,h/2),-np.sin(a)*r2],1);nn=np.stack([np.cos(a),np.full(n+1,(r-r2)/h),-np.sin(a)],1);U=lambda i,v:(u[0]+(u[1]-u[0])*i/n,u[2]+(u[3]-u[2])*v)
        for i in range(n):s.add([[lo[i],lo[i+1],hi[i+1]],[lo[i],hi[i+1],hi[i]]],[[nn[i],nn[i+1],nn[i+1]],[nn[i],nn[i+1],nn[i]]],[[U(i,0),U(i+1,0),U(i+1,1)],[U(i,0),U(i+1,1),U(i,1)]],cell,c,m,A,(x,y,z))
        if cap:
            for e,q,Y in((1,hi,h/2),(-1,lo,-h/2)):
                for i in range(n):
                    p=[(0,Y,0),q[i],q[i+1]] if e>0 else[(0,Y,0),q[i+1],q[i]];s.add([p],[[(0,e,0)]*3],[[(.5,.5),(.6,.5),(.5,.6)]],cell,c,m,A,(x,y,z))
    # skin over rounded rectangles: [height, half width, half depth, shift in z, corner radius]
    def loft(s,S,cell=(1,1),c=(1,1,1),m=0,inside=False,top=False,bot=False,R=None,t=(0,0,0),nc=4):
        nc=2 if s.lo else nc;rings=[]
        for y,w,d,z,r in S:
            p=[]
            for q,(sx,sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
                for i in range(nc+1):
                    a=(q+i/nc)*math.pi/2;ca,sa=math.cos(a),math.sin(a);p.append((sx*(w-r)+ca*r,y,z+sz*(d-r)+sa*r,ca,sa))
            p.append(p[0]);rings.append(np.array(p))
        n=len(rings[0]);l=np.concatenate([[0],np.cumsum(np.hypot(*(np.diff(rings[-1][:,[0,2]],axis=0).T)))]);l=l/l[-1];y0,y1=S[0][0],S[-1][0]
        for a,b in zip(rings,rings[1:]):
            dy=b[0,1]-a[0,1];sl=(np.abs(a[0,0])-np.abs(b[0,0]))
            for i in range(n-1):
                j=i+1;f=lambda r,k:(r[k,3],sl/max(abs(dy),.02)*np.sign(dy or 1),r[k,4]);v=lambda r:(r[0,1]-min(y0,y1))/max(abs(y1-y0),1e-6)
                P=[a[i,:3],b[i,:3],b[j,:3],a[j,:3]];N=[f(a,i),f(b,i),f(b,j),f(a,j)];U=[(l[i],v(a)),(l[i],v(b)),(l[j],v(b)),(l[j],v(a))];o=((0,1,2),(0,2,3)) if not inside else((0,2,1),(0,3,2));g=-1 if inside else 1
                s.add([[P[k] for k in q] for q in o],[[np.array(N[k])*g for k in q] for q in o],[[U[k] for k in q] for q in o],cell,c,m,R,t)
        for ok,r,e in((top,rings[-1],1),(bot,rings[0],-1)):
            if ok:
                C=r[:-1,:3].mean(0)
                for i in range(n-1):q=[C,r[i+1,:3],r[i,:3]] if e>0 else[C,r[i,:3],r[i+1,:3]];s.add([q],[[(0,e,0)]*3],[[(.5+.4*v[0],.7+.25*v[2]) for v in q]],cell,c,m,R,t)
def make(lo):
    rg=np.random.default_rng(11);U=lambda a,b:a+(b-a)*rg.random()
    bag=load('trashbag',None,90 if lo else 330);card=load('cardboard_box_01',None,60 if lo else 190);out={}
    def abag(m,x,y,z,k=1,white=False):
        P,N,V=bag;R=rot('y',U(0,6.3))@rot('x',U(-.5,.5))@rot('z',U(-.5,.5));k*=U(.8,1.25)
        if white:m.add(P,N,V,(0,2),[(.92,.91,.86),(.62,.72,.86),(.80,.70,.54),(.28,.38,.72)][int(rg.integers(4))],0,R,(x,y,z),k)
        else:q=U(.75,1);m.add(P,N,V,(1,0),(q,q,q),0,R,(x,y,z),k)
    def abox(m,x,y,z):P,N,V=card;q=U(.55,.95);m.add(P,N,V,(2,0),(q,q*.97,q*.92),0,rot('y',U(0,6.3))@rot('x',U(-1.2,1.2)),(x,y+.16,z),U(.7,1.3))
    def slip(m,x,y,z,nx=0,nz=0,k=1): # one flat, creased piece of litter
        i=int(rg.choice(16,p=PW));a,b=U(.05,.15)*k,U(.05,.14)*k;q=U(.55,1);u0,v0=(i%4)/4,1-(i//4+1)/4;R=rot('y',U(0,6.3));n=1 if lo else 2;H=np.array([[U(.004,.05)*k for _ in range(n+1)] for _ in range(n+1)]);G=lambda i_,j:np.array([(i_/n*2-1)*a*(1+U(-.12,.12)*0),H[i_][j],(j/n*2-1)*b])
        for i_ in range(n):
            for j in range(n):
                P=[G(i_,j),G(i_,j+1),G(i_+1,j+1),G(i_+1,j)];w=lambda i2,j2:(u0+.25*(.03+.94*i2/n),v0+.25*(.03+.94*j2/n));V=[w(i_,j),w(i_,j+1),w(i_+1,j+1),w(i_+1,j)]
                S=rot('x',nz)@rot('z',-nx)@R;m.quad(*P,(2,1),V,(q,q*.96,q*.9),0,R=S,t=(x,y,z))
    def bottle(m,x,y,z):
        c=[(.62,.78,.88),(.40,.62,.36),(.80,.42,.16),(.75,.77,.78)][int(rg.integers(4))];R=rot('y',U(0,6.3))@rot('z',math.pi/2+U(-.25,.25));k=U(.8,1.2);m.cyl(.034*k,.17*k,x,y+.035*k,z,n=8,c=c,R=R);d=R@np.array([0,.115*k,0]);m.cyl(.033*k,.06*k,x+d[0],y+.035*k+d[1],z+d[2],n=8,c=c,r2=.013*k,R=R);d=R@np.array([0,.15*k,0]);m.cyl(.015*k,.02*k,x+d[0],y+.035*k+d[1],z+d[2],n=6,c=(.16,.32,.66),R=R)
    # a mound: height field on a grid, its picture repeats every eight steps
    def mound(m,f,x0,x1,z0,z1,st=.22):
        st=st*(2 if lo else 1);q=4 if lo else 8;nx,nz=max(2,round((x1-x0)/st)),max(2,round((z1-z0)/st));X=lambda i:x0+(x1-x0)*i/nx;Z=lambda j:z0+(z1-z0)*j/nz;H=np.array([[f(X(i),Z(j)) for j in range(nz+1)] for i in range(nx+1)])
        def Nn(i,j):a,b=max(0,i-1),min(nx,i+1);c,d=max(0,j-1),min(nz,j+1);return np.array([-(H[b,j]-H[a,j])/(X(b)-X(a)),1,-(H[i,d]-H[i,c])/(Z(d)-Z(c))])
        for i in range(nx):
            for j in range(nz):
                h=[H[i,j],H[i,j+1],H[i+1,j+1],H[i+1,j]]
                if max(h)<=-.05:continue
                k=[(i,j),(i,j+1),(i+1,j+1),(i+1,j)];P=[(X(a),H[a,b],Z(b)) for a,b in k];N=[Nn(a,b) for a,b in k];u,v=i%q/q,j%q/q;V=[(u,v),(u,v+1/q),(u+1/q,v+1/q),(u+1/q,v)];m.add([[P[0],P[1],P[2]],[P[0],P[2],P[3]]],[[N[0],N[1],N[2]],[N[0],N[2],N[3]]],[[V[0],V[1],V[2]],[V[0],V[2],V[3]]],(3,1))
    def bump(s):
        w=[(rg.uniform(1,4.5),rg.uniform(1,4.5),rg.uniform(0,6),rg.uniform(.3,1)) for _ in range(7)];return lambda x,z:sum(k*math.sin(a*x*s+c)*math.sin(b*z*s+c*1.7) for a,b,c,k in w)/3
    # bins with wheels
    G=(.10,.105,.11)
    def bin_(st):
        m=M(lo);w=1;m.loft([(.07,.20,.235,.03,.05),(.30,.225,.265,.02,.055),(.93,.272,.335,0,.06),(.932,.292,.355,0,.065),(.985,.292,.355,0,.065),(.985,.268,.331,0,.055)],m=w,bot=True)
        m.loft([(.985,.268,.331,0,.055),(.16,.205,.25,.02,.05)],c=(.42,.42,.42),m=w,inside=False)if False else m.loft([(.16,.205,.25,.02,.05),(.985,.268,.331,0,.055)],c=(.40,.40,.40),m=w,inside=True)
        if st!='full' and st!='over':m.quad((-.2,.17,-.23),(-.2,.17,.26),(.2,.17,.26),(.2,.17,-.23),(1,1),col=(.22,.20,.18),m=.6)
        if not lo:
            for x in(-.13,0,.13):m.box(.022,.62,.016,x,.52,.302,m=w,R=rot('x',.085))
        for e in(-1,1):m.cyl(.10,.055,e*.235,.10,-.285,'x',16,c=G);m.cyl(.045,.062,e*.235,.10,-.285,'x',10,c=(.5,.5,.5))
        m.cyl(.012,.5,0,.10,-.285,'x',6,c=(.4,.4,.42));m.cyl(.016,.46,0,.955,-.40,'x',8,m=w)
        for e in(-.2,.2):m.box(.03,.05,.07,e,.955,-.37,m=w)
        an={'shut':0,'open':-4.45,'full':-.42 if True else 0,'over':-1.75}[st];R=rot('x',an);t=(0,.992,-.352);m.loft([(0,.298,.362,.362,.065),(.035,.298,.362,.362,.065),(.062,.255,.31,.362,.06),(.07,.12,.17,.362,.05)],m=w,top=True,R=R,t=t);m.quad((-.29,-.001,0),(.29,-.001,0),(.29,-.001,.72),(-.29,-.001,.72),(1,1),col=(.5,.5,.5),m=w,R=R,t=t)
        if st=='full':
            for x,z in((-.09,.05),(.1,-.06)):abag(m,x,.66,z,.8,x>0)
            for _ in range(4):slip(m,U(-.2,.2),1.0,U(.0,.28),U(-.4,.4),U(-.4,.4))
        if st=='over':
            for x,y,z,k in((-.08,.72,.08,.95),(.12,.80,-.05,.95),(0,1.08,.10,.85),(-.13,1.02,-.10,.75)):abag(m,x,y,z,k,rg.random()<.35)
            abag(m,.50,0,.20,1.05);abag(m,-.46,0,.30,.95,True);abox(m,.18,0,.66)
            for _ in range(16):a=U(0,6.3);r=U(.45,1.15);slip(m,math.cos(a)*r,.004,math.sin(a)*r+.1)
            for _ in range(4):bottle(m,U(-.9,.9),0,U(.45,1.0))
        return m
    for s in('shut','open','full','over'):out['bin_'+s]=bin_(s)
    # the big steel skip of the markets
    def skip(st):
        m=M(lo);T,B,y0,y1,D=1.95,1.38,.14,1.52,.92;cc=(3,0);O=(1,1,1);I=(.42,.40,.36)
        for s in(1,-1):
            q=[(-B,y0),(B,y0),(T,y1),(-T,y1)];n=4 # the long sides, in strips so that the picture is not stretched
            for off,cell,col,fl in((0,cc,O,s),(-.03,(0,1),(.62,.58,.52),-s)):
                z=s*(D+off);
                for i in range(n):
                    a,b=i/n,(i+1)/n;p=[(-B+2*B*a,y0,z),(-B+2*B*b,y0,z),(-T+2*T*b,y1,z),(-T+2*T*a,y1,z)];v=[(a,0),(b,0),(b,.8),(a,.8)]
                    if fl<0:p=[p[1],p[0],p[3],p[2]];v=[v[1],v[0],v[3],v[2]]
                    m.quad(*p,cell,v,col,1 if off==0 else 0)
            for off,cell,col in((0,cc,O),(-.03,(0,1),(.62,.58,.52))): # sloping ends
                p=[(s*(B+off),y0,s*D),(s*(B+off),y0,-s*D),(s*(T+off),y1,-s*D),(s*(T+off),y1,s*D)]
                if off:p=[p[1],p[0],p[3],p[2]]
                m.quad(*p,cell,((0,0),(.9,0),(.9,.8),(0,.8)),col,0 if off else 1)
            for x in(-1.05,-.35,.35,1.05):m.box(.075,y1-y0,.055,x*1.12,(y0+y1)/2,s*(D+.028),cc,O,1,rot('z',-x*.20))
            m.box(2*T+.12,.09,.09,0,y1,s*(D+.02),cc,(.9,.9,.9),1);m.box(.09,.09,2*D+.1,s*T,y1,0,cc,(.9,.9,.9),1);m.box(.12,.12,2*D-.1,s*(B-.25),.07,0,(0,1),(.7,.66,.6))
            for z in(-.62,.62):m.cyl(.055,.24,s*(T+.02),1.12,z,'x',10,(0,1),(.75,.7,.62));m.cyl(.085,.03,s*(T+.14),1.12,z,'x',10,(0,1),(.75,.7,.62))
        m.quad((-B,y0,D),(B,y0,D),(B,y0,-D),(-B,y0,-D),(0,1),((0,0),(1,0),(1,.6),(0,.6)),(.55,.50,.44));m.quad((-B,y0+.02,D),(B,y0+.02,D),(B,y0+.02,-D),(-B,y0+.02,-D),(0,1),((0,0),(1,0),(1,.6),(0,.6)),(.34,.30,.26));m.quad((-B,y0,-D),(B,y0,-D),(B,y0,D),(-B,y0,D),(0,1),col=(.3,.28,.25))
        if st=='empty':
            for _ in range(9):slip(m,U(-1.1,1.1),y0+.03,U(-.75,.75))
            abag(m,-.8,y0,.3,.8);abag(m,.95,y0,-.45,.7)
            for _ in range(10):slip(m,U(-2.4,2.4),.004,U(1.0,1.7)*(1 if rg.random()<.7 else -1),k=1.2)
        else:
            b=bump(1);over=st=='over';top=(lambda x,z:1.30+b(x,z)*.16) if not over else(lambda x,z:1.36+.62*max(0,1-(x/1.9)**2)*max(0,1-(z/1.0)**2)**.7+b(x,z)*.17);mound(m,top,-T+.06,T-.06,-D+.05,D-.05)
            for _ in range(15 if over else 8):x,z=U(-1.6,1.6),U(-.72,.72);abag(m,x,top(x,z)-.20,z,1.1,rg.random()<.4)
            for _ in range(4 if over else 2):x,z=U(-1.5,1.5),U(-.6,.6);abox(m,x,top(x,z)-.05,z)
            for _ in range(60 if over else 34):x,z=U(-1.8,1.8),U(-.85,.85);slip(m,x,top(x,z)+.02,z,U(-.5,.5),U(-.5,.5),1.35)
            for _ in range(8):x,z=U(-1.6,1.6),U(-.7,.7);bottle(m,x,top(x,z),z)
            if over: # what no longer fits lies round it
                b2=bump(1.3);g=lambda x,z:-.06+(.42+.14*b2(x,z))*max(0,1-((x-.3)/2.5)**2)*max(0,1-((z-1.25)/.95)**2);mound(m,g,-2.3,2.9,.35,2.3)
                for _ in range(11):x,z=U(-1.9,2.3),U(1.05,1.9);abag(m,x,max(0,g(x,z))-.06,z,1.05,rg.random()<.4)
                for _ in range(3):x=U(-1.8,2.2);abox(m,x,.1,1.6)
                for s_ in range(3):abag(m,-2.35+U(-.2,.2),0,U(-.6,.6),1.05,s_==1)
                for _ in range(46):x,z=U(-2.9,3.1),U(1.0,3.0);slip(m,x,max(.004,g(x,z)+.02),z,k=1.3)
                for _ in range(8):bottle(m,U(-2.6,2.8),max(0,0),U(2.0,2.8))
        return m
    for s in('empty','full','over'):out['skip_'+s]=skip(s)
    # waste tipped at the roadside: long side along the road (x), +z towards the traffic, thinning out into the lane
    def heap(L,D,h,nb,nx,nl):
        m=M(lo);b=bump(1.1);f=lambda x,z:-.07+h*max(0,1-(x/L)**2)**.8*max(0,1-(z/D)**2)*(.72+.42*b(x,z));mound(m,f,-L,L,-D,D,.24)
        for i in range(nb):a=U(0,6.3);r=math.sqrt(rg.random())*.92;x,z=math.cos(a)*r*L,math.sin(a)*r*D;abag(m,x,max(0,f(x,z))-.10,z,1.1,rg.random()<.42)
        for i in range(nx):x,z=U(-L*.8,L*.8),U(-D*.7,D*.8);abox(m,x,max(0,f(x,z)),z)
        for i in range(nl):a=U(0,6.3);r=rg.random()**.6*1.5;x,z=math.cos(a)*r*L,math.sin(a)*r*D*(1.15 if math.sin(a)>0 else .9);y=f(x,z) if abs(x)<L and abs(z)<D else 0;slip(m,x,max(.004,y+.02),z,U(-.35,.35) if y>.05 else 0,U(-.35,.35) if y>.05 else 0,1.35)
        for i in range(nl//6):a=U(0,6.3);r=U(.2,1.35);x,z=math.cos(a)*r*L,math.sin(a)*r*D;bottle(m,x,max(0,f(x,z) if abs(x)<L and abs(z)<D else 0),z)
        return m
    out['heap_a']=heap(2.9,1.25,.80,22,5,95);out['heap_b']=heap(4.2,1.45,1.0,34,7,140);out['heap_c']=heap(1.9,1.0,.55,11,3,60)
    m=M(lo)
    for i in range(70):a=U(0,6.3);r=rg.random()**.6*2.6;slip(m,math.cos(a)*r,.004,math.sin(a)*r*.6,k=1.3)
    for i in range(7):bottle(m,U(-2.2,2.2),0,U(-1,1))
    out['litter']=m
    m=M(lo);[abag(m,*p,1.05,i==1) for i,p in enumerate(((0,0,0),(.45,0,.12),(-.42,0,.1),(.1,.32,.05)))];[slip(m,U(-.9,.9),.004,U(-.2,.8)) for _ in range(8)];out['bags']=m
    for k,part,n in(('lid','Cylinder.001',620),('ring','Cylinder.008',500)):
        P,N,V=load('water_manhole_cover',part,n//4 if lo else n);m=M(lo);m.add(P,N,V,(0,0),(1,1,1));out[k]=m
    # a branch with a red rag, stuck in an open manhole to warn drivers
    m=M(lo);W_=(.34,.25,.17)
    def twig(a,d,l,r,n):
        d=d/np.linalg.norm(d);y=np.array([0,1.0,0]);v=np.cross(y,d);c=float(y@d);K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);R=np.eye(3)+K+K@K/(1+c+1e-6);m.cyl(r,l,*(a+d*l/2),n=6,c=W_,r2=r*.6,R=R)
        for q in range(n):
            e=a+d*l*U(.45,1);h=rot('y',U(0,6.3))@rot('x',U(-1,1));g=U(.7,1.1);s_=U(.035,.065);m.quad((-s_*.5,0,0),(0,0,-s_),(s_*.5,0,0),(0,0,s_),(1,1),col=(.20*g,.34*g,.12*g),R=h,t=e);m.quad((0,0,s_),(s_*.5,0,0),(0,0,-s_),(-s_*.5,0,0),(1,1),col=(.24*g,.40*g,.15*g),R=h,t=e)
    twig(np.array([0,-.35,0]),np.array([.12,1,.05]),1.75,.028,22)
    for i in range(9):t_=.55+i*.09;b_=np.array([.12*t_,-.35+t_*1.45,.05*t_]);twig(b_,np.array([math.cos(i*2.4)*.8,.75,math.sin(i*2.4)*.8]),U(.35,.7),.012,30)
    for q in((0,1),(1,0)):
        p=[(.13,1.02,.05),(.13+.26,.95,.05+.05),(.13+.24,.72,.05+.09),(.12,.80,.05)];p=p if q[0] else p[::-1];m.quad(*p,(1,1),col=(.80,.08,.07))
    out['branch']=m
    # handcart of the street cleaners
    m=M(lo);m.loft([(.42,.36,.50,0,.05),(.98,.46,.66,0,.06)],c=(.95,.62,.10),bot=True);m.loft([(.44,.34,.48,0,.05),(.98,.44,.64,0,.05)],c=(.42,.28,.06),inside=True);m.loft([(.96,.48,.68,0,.06),(1.0,.48,.68,0,.06)],c=(.8,.5,.08))
    for e in(-1,1):m.cyl(.24,.06,e*.50,.24,-.05,'x',18,c=G);m.cyl(.12,.07,e*.50,.24,-.05,'x',10,c=(.6,.6,.6));m.box(.04,.04,.75,e*.36,.99,-.95,c=(.35,.36,.38));m.box(.04,.42,.04,e*.3,.21,.42,c=(.35,.36,.38))
    m.cyl(.022,.76,0,.99,-1.3,'x',8,c=(.12,.12,.12));m.cyl(.02,1.0,0,.24,-.05,'x',6,c=(.4,.4,.4));[abag(m,x,.6,z,1.0,w) for x,z,w in((-.1,.25,False),(.14,-.2,True),(-.05,-.1,False))];out['cart']=m
    return out
PW=np.array([5,5,4,3,3,3,6,3,2,2,5,2,3,1,1,1],float);PW/=PW.sum()
for lo,name in((0,'waste'),(1,'waste-s')):
    H={};B=b''
    for k,m in make(lo).items():
        P=np.concatenate([p.reshape(-1,3) for p in m.P]);N=np.concatenate([p.reshape(-1,3) for p in m.N]);U=np.concatenate([p.reshape(-1,2) for p in m.U]);C=np.concatenate([p.reshape(-1,4) for p in m.C]);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
        s=float(np.abs(P).max())*1.0001;a=np.concatenate([np.round(P/s*32767),np.round(N*127),np.round(np.clip(U,0,1)*65535),np.round(np.clip(C,0,1)*255)],1).astype(np.int64);q,inv=np.unique(a,axis=0,return_inverse=True);inv=inv.reshape(-1);n=len(q);it=np.uint16 if n<65536 else np.uint32
        parts=[q[:,:3].astype('<i2').tobytes(),np.pad(q[:,3:6].astype('i1'),((0,0),(0,1))).tobytes(),q[:,6:8].astype('<u2').tobytes(),q[:,8:].astype('u1').tobytes(),inv.astype(it).tobytes()];off=[]
        for p in parts:B+=b'\0'*(-len(B)%4);off.append(len(B));B+=p
        lo_,hi=P.min(0),P.max(0);H[k]=dict(n=n,i=len(inv),s=s,w=it().itemsize,o=off,b=[round(float(v),3) for v in(*lo_,*hi)]);print(name,k,len(inv)//3,'faces',n,'corners')
    h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(f'{OUT}/{name}.bin','wb').write(struct.pack('<I',len(h))+h+B)
