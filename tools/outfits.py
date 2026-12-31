"""Dress five Rocketbox avatars (MIT) in clothes for Abuja's heat: cut and swap their parts, and drape new garments over them.
Used by build_people.py, build_riders.py and build_heroes.py (all run inside Blender). y up, forward +z, wearer's left +x."""
import bpy,numpy as np
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
Z=Matrix(((1,0,0),(0,0,1),(0,-1,0)));FULL={'m15':'Male_Adult_15','m04':'Male_Adult_04','m17':'Male_Adult_17','f08':'Female_Adult_08','f11':'Female_Adult_11'}
SKIN,TOP,BOT,HEADW,TRIM,SHOE,PLAIN,GOODS=1,2,3,4,5,6,7,8 # part 0: texture as it is (skin found by the mask)
class Bod: # P positions, W weights by bone, U uv, C atlas cell, T triangles, K part per triangle
    def __init__(s,P=(),W=(),U=(),C=(),T=(),K=()):s.P=np.array(P,float).reshape(-1,3);s.W=list(W);s.U=np.array(U,float).reshape(-1,2);s.C=list(C);s.T=np.array(T,int).reshape(-1,3);s.K=np.zeros(len(s.T),int) if K is None else np.array(K,int)
    def copy(s):return Bod(s.P.copy(),s.W,s.U.copy(),s.C,s.T.copy(),s.K.copy())
    def add(s,o):n=len(s.P);s.P=np.r_[s.P,o.P];s.W=s.W+list(o.W);s.U=np.r_[s.U,o.U];s.C=s.C+list(o.C);s.T=np.r_[s.T,o.T+n];s.K=np.r_[s.K,o.K];return s
    def tri(s,m):m=np.asarray(m,bool);return Bod(s.P.copy(),s.W,s.U.copy(),s.C,s.T[m],s.K[m])
    def w(s,*names):return np.array([sum(v for k,v in w.items() if any(n in k for n in names)) for w in s.W])
    def mean(s,a):return a[s.T].mean(1)
    def part(s,m,k):s.K=np.where(m,k,s.K);return s
def cut(b,d,only=None):
    """split triangles where the per-vertex number d changes sign"""
    P,U,W,C,D=list(b.P),list(b.U),list(b.W),list(b.C),list(d);T,K,e=[],[],{}
    def mid(i,j):
        k=(min(i,j),max(i,j))
        if k not in e:
            i,j=k;t=D[i]/(D[i]-D[j]);w={}
            for q,f in((i,1-t),(j,t)):
                for n,v in W[q].items():w[n]=w.get(n,0)+v*f
            e[k]=len(P);P.append(P[i]*(1-t)+P[j]*t);U.append(U[i]*(1-t)+U[j]*t);W.append(w);C.append(C[i]);D.append(0.)
        return e[k]
    for q,(t,k) in enumerate(zip(b.T,b.K)):
        s=[D[i]>=0 for i in t]
        if all(s) or not any(s) or only is not None and not only[q]:T.append(t);K.append(k);continue
        while not(s[0]!=s[1] and s[0]!=s[2]):t=np.roll(t,1);s=[D[i]>=0 for i in t]
        a,x,y=t;p,q2=mid(a,x),mid(a,y);T+=[[a,p,q2],[p,x,y],[p,y,q2]];K+=[k]*3
    r=Bod(P,W,U,C,T,K);r.D=np.array(D);return r
def load(A,key):
    who=FULL[key];bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=f"{A}/Avatars/{who if '/' in who else 'Adults/'+who}/Export/{who.split('/')[-1]}.fbx",use_image_search=False);bpy.context.scene.frame_set(1);bpy.context.view_layer.update()
    arm=next(o for o in bpy.data.objects if o.type=='ARMATURE');me=next(o for o in bpy.data.objects if o.type=='MESH');J={b.name[6:]:np.array(Z@(arm.matrix_world@b.matrix_local).translation) for b in arm.data.bones};PA={b.name[6:]:(b.parent.name[6:] if b.parent else None) for b in arm.data.bones}
    M=me.data;M.calc_loop_triangles();uv=M.uv_layers.active.data;gn=[g.name[6:] for g in me.vertex_groups];seen={};P,W,U,C,T,K=[],[],[],[],[],[]
    for t in M.loop_triangles:
        n=M.materials[t.material_index].name
        if 'opacity' in n:continue
        cell=key+('b' if 'body' in n else 'h');r=[]
        for l,vi in zip(t.loops,t.vertices):
            u=uv[l].uv;k=(vi,round(u.x,4),round(u.y,4),cell)
            if k not in seen:
                v=M.vertices[vi];w={gn[g.group]:g.weight for g in v.groups if g.weight>.004};s=sum(w.values()) or 1;seen[k]=len(P);P.append(Z@(me.matrix_world@v.co));W.append({a:b/s for a,b in w.items()} or {'Pelvis':1});U.append((u.x%1.0001,1-(u.y%1.0001)));C.append(cell)
            r.append(seen[k])
        T.append(r);K.append(0)
    d=J['L Toe0']-J['L Foot']+J['R Toe0']-J['R Foot'];a=-np.arctan2(d[0],d[2]);c,s=np.cos(a),np.sin(a);R=np.array(((c,0,s),(0,1,0),(-s,0,c)));b=Bod(P,W,U,C,T,K);b.P=b.P@R.T
    J={k:R@v for k,v in J.items()};b.P[:,1]-=0;return b,J,PA
def bvh(b):return BVHTree.FromPolygons([Vector(p) for p in b.P],[tuple(map(int,t)) for t in b.T])
def smooth(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def rad(tree,o,d,far=1.2):h=tree.ray_cast(Vector(o+d*far),Vector(-d),far);return far-h[3] if h[0] else 0.
def rings(P,wrap=True,flip=False,cap=False):
    """triangles over a grid of rows x columns"""
    n,m=P.shape[:2];T=[]
    for i in range(n-1):
        for j in range(m if wrap else m-1):
            a,b,c,d=i*m+j,i*m+(j+1)%m,(i+1)*m+j,(i+1)*m+(j+1)%m;q=[[a,b,c],[b,d,c]];T+=[t[::-1] for t in q] if flip else q
    return T
def blend(*wv):
    w={}
    for d,f in wv:
        for k,v in d.items():
            if f*v>1e-4:w[k]=w.get(k,0)+f*v
    s=sum(w.values());return {k:v/s for k,v in w.items()}
def grid(P,W,part,cell='cloth',us=None,vs=None):
    """a garment from a grid of points (rows down, columns round the body, anticlockwise from above)"""
    n,m=P.shape[:2];Q=np.concatenate([P,P[:,:1]],1);U=np.array([[(((us or 2)*j/m)%1 if j<m else .9999*(((us or 2)*1.0)%1 or 1),(vs or 1)*i/(n-1)*.999) for j in range(m+1)] for i in range(n)])
    U[...,0]=np.array([[abs(((us or 2)*j/m)%2-1) for j in range(m+1)]]*n);b=Bod(Q.reshape(-1,3),[W[i][j%m] for i in range(n) for j in range(m+1)],U.reshape(-1,2),[cell]*(n*(m+1)),rings(Q,False),None);b.K=np.full(len(b.T),part);return b
def skirt(body,J,y0,y1,off,flare,part,pleat=0,n=14,m=36,knee=.5,hug=None):
    """hangs from the waist: follows the hips, then falls straight and flares; the legs carry it"""
    legs=body.tri(body.mean(body.w('Arm','Hand','Finger'))<.3);t=bvh(legs);c=(J['L Thigh']+J['R Thigh'])/2;ys=y0+(y1-y0)*np.linspace(0,1,n)**.9;P=np.zeros((n,m,3));W=[];last=None
    for i,y in enumerate(ys):
        th=np.arange(m)/m*2*np.pi;r=np.array([rad(t,np.array((c[0],y,c[2])),np.array((np.sin(a),0,np.cos(a)))) for a in th])+off
        r=np.maximum.reduce([np.roll(r,k)*np.cos(k*2*np.pi/m) for k in range(-7,8)]) # cloth spans the gap between the legs
        if last is not None:r=np.maximum(r,last+flare*(ys[i-1]-y))
        last=r;g=(y0-y)/(y0-y1);r=r+pleat*g*np.cos(th*9+1.3*np.sin(th*2));P[i]=np.c_[c[0]+np.sin(th)*r,np.full(m,y),c[2]+np.cos(th)*r]
        k=smooth((J['L Thigh'][1]+.06-y)/.30);kn=smooth((J['L Calf'][1]+.10-y)/.22)*knee*1.6;kn=min(kn,1);row=[]
        for j in range(m):
            l=smooth(.5+.5*np.sin(th[j])*1.15);f={'L Thigh':l*(1-kn),'R Thigh':(1-l)*(1-kn),'L Calf':l*kn,'R Calf':(1-l)*kn};row.append(blend(({'Pelvis':1},1-k*.92),(f,k*.92)))
        W.append(row)
    return grid(P,W,part,us=4,vs=1)
def hood(body,J,part,down=.30,off=.013,face=(.052,.080),drop=.0,m=40):
    """hijab: a shell over head, neck and shoulders with an opening for the face"""
    h=body.tri(body.mean(body.w('Forearm','Hand','Finger'))<.3);t=bvh(h);c=J['Head']+np.array((0,.055,.012));hd=bvh(body.tri(np.array([body.C[a[0]][-1]=='h' for a in body.T])));nh=11;nd=11;P=np.zeros((nh+nd,m,3));W=[];th=np.arange(m)/m*2*np.pi;S=np.c_[np.sin(th),0*th,np.cos(th)]
    for i in range(nh):
        f=.06+i/(nh-1)*(np.pi*.62);r=np.array([rad(hd,c,np.array((np.sin(a)*np.sin(f),np.cos(f),np.cos(a)*np.sin(f))),.5) for a in th]);r=np.where(r<.05,.1,r);r=np.maximum(r,(np.roll(r,1)+np.roll(r,-1))/2)+off+.006*np.sin(th*3+i)
        P[i]=c+np.c_[np.sin(th)*np.sin(f)*r,np.cos(f)*r,np.cos(th)*np.sin(f)*r];W.append([{'Head':1.}]*m)
    a0=P[nh-1].copy();y1=J['Neck'][1]-down;ax=J['Neck']+np.array((0,0,.012));last=np.hypot(a0[:,0]-ax[0],a0[:,2]-ax[2])*.86
    for i in range(nd):
        g=(i+1)/nd;y=a0[:,1].mean()*(1-g)+y1*g-(.05*np.cos(th)*g if drop else 0);r=np.array([rad(t,np.array((ax[0],yy,ax[2])),s) for s,yy in zip(S,np.broadcast_to(y,(m,)))]);r=np.minimum(r,.30-.080*np.abs(S[:,0])**2.)+off+.010;r=np.maximum(r,last+(.012 if g>.3 else -.012));r=(np.roll(r,1)+2*r+np.roll(r,-1))/4+.006*g*np.cos(th*11);last=r
        P[nh+i]=np.c_[ax[0]+S[:,0]*r,np.broadcast_to(y,(m,)),ax[2]+S[:,2]*r];k=smooth(g*1.9);W.append([blend(({'Head':1.},(1-k)),({'Neck':.5,'Spine2':.5},k*(1-smooth(g*1.4-.4))),({'Spine2':.55,('L' if s[0]>0 else 'R')+' Clavicle':.45*abs(s[0])*(1-.7*g*abs(s[0])),('L' if s[0]>0 else 'R')+' UpperArm':.45*abs(s[0])**2*.7*g,'Spine1':.45*(1-abs(s[0]))},k*smooth(g*1.4-.4))) for s in S])
    b=grid(P,W,part,us=4);e=J['Head']+np.array((0,.045,0));q=((b.P[:,0]-e[0])/face[0])**2+((b.P[:,1]-e[1]-.012)/face[1])**2-1;q=np.where(b.P[:,2]<e[2]+.02,1.,q);b=cut(b,q);b=b.tri(b.mean(b.D)>0) # face opening
    top=Bod(np.r_[P[0],[c+np.array((0,np.linalg.norm(P[0,0]-c)+.002,0))]],[{'Head':1.}]*(m+1),np.full((m+1,2),.5),['cloth']*(m+1),[[m,(j+1)%m,j] for j in range(m)][::1],[part]*m);top.T=top.T[:,::-1];return b.add(top)
def cap(body,J,part,kind='hula',m=28):
    """caps and head ties sit on the skull; 'hula' tall and flat, 'fila' folded over one ear, 'wrap' tied cloth, 'gele' pleated fan, 'hair' cropped hair, 'afro'"""
    hd=bvh(body.tri(np.array([body.C[a[0]][-1]=='h' for a in body.T])));c=J['Head']+np.array((0,.10,.008));th=np.arange(m)/m*2*np.pi;S=np.c_[np.sin(th),0*th,np.cos(th)];cs=np.cos(th)
    rim=c[1]+{'hair':-.03,'afro':-.02}.get(kind,.018)+(.022*cs if kind not in('hair','afro') else .055*cs+.0);sk=lambda y,o:np.array([rad(hd,np.array((c[0],yy,c[2])),s,.4) for s,yy in zip(S,np.broadcast_to(y,(m,)))])+o;top=max(p[1] for p in body.P);rows=[]
    if kind in('hair','afro'):
        o={'hair':.007,'afro':.052}[kind];n=9
        for i in range(n):
            f=(1-i/(n-1))*(np.pi*.5);lo=rim;q=[]
            for j,a in enumerate(th):
                d=np.array((np.sin(a)*np.cos(np.pi/2-f),np.sin(np.pi/2-f),np.cos(a)*np.cos(np.pi/2-f)));k=np.array((c[0],0,c[2]));k[1]=rim[j]+(c[1]+.01-rim[j])*(i/(n-1));r=rad(hd,k,d,.4);r=r if r>.03 else .09;e=smooth(i/(n-1)*4);q.append(k+d*(r+(o*(.12+.88*e))+(.004*np.sin(a*9+i*2) if kind=='afro' else 0)))
            rows.append(np.array(q))
    else:
        H={'hula':.112,'fila':.135,'wrap':.115,'gele':.17}[kind];r0=np.maximum(sk(rim+.012,.009),.075);r0=np.maximum(r0,sk(rim+.045,.007))
        for g in np.linspace(0,1,7 if kind!='gele' else 9):
            y=rim+(c[1]+.018+H-rim)*g if kind!='gele' else rim+(H-.03+.05*np.sin(th*1+.6))*g;r=r0*{'hula':1-.045*g,'fila':1-.02*g,'wrap':1+.17*np.sin(min(1,g*1.1)*np.pi)-.05*g,'gele':1+.62*np.sin(min(1,g*1.05)*np.pi*.62)*(1+.10*np.cos(th*2+.7))}[kind]
            if kind in('gele','wrap'):r=r*(1+(.045 if kind=='gele' else .02)*np.sin(th*(9 if kind=='gele' else 5)+g*5))
            P=np.c_[c[0]+S[:,0]*r,np.broadcast_to(y,(m,)),c[2]+S[:,2]*r]
            if kind=='fila':P[:,0]+=.050*g**2;P[:,1]-=np.clip((P[:,0]-c[0])/.1,0,1)*.075*g**1.5
            if kind=='gele':P[:,2]-=.055*g;P[:,1]+=.03*g*S[:,0]
            rows.append(P)
        e=rows[-1];mid=e.mean(0)+np.array((0,.006 if kind!='gele' else -.05,0))
        for f in(.94,.6,.25,.01):rows.append(mid+(e-mid)*f+np.array((0,.006*(1-f),0)))
    P=np.stack(rows)
    if kind in('hair','afro'):P=np.concatenate([P[:-1],P[-1:].mean(1,keepdims=True)+(P[-1:]-P[-1:].mean(1,keepdims=True))*.05])
    return grid(P[::-1],[[{'Head':1.}]*m]*len(P),part,cell='hair' if kind in('hair','afro') else 'cloth',us=2)
def strip(rowsL,W,part,cell='cloth'):
    P=np.array(rowsL,float);n,m=P.shape[:2];b=Bod(P.reshape(-1,3),[W[i][j] if isinstance(W[i],list) else W[i] for i in range(n) for j in range(m)],[(j/(m-1),i/(n-1)) for i in range(n) for j in range(m)],[cell]*(n*m),rings(P,False,True),None);b.K=np.full(len(b.T),part);return b
def agbada(body,J,part):
    """the big robe: two wide sheets, front and back, slung over the arms"""
    t=bvh(body);out=Bod();m=25;n=12;L=J['L UpperArm'];Fo=J['L Forearm'];Ha=J['L Hand'];nk=J['Neck'];top=[]
    pts=[(0,nk[1]-.005,'n'),(.075,nk[1]-.002,'n'),(L[0]*.75,L[1]+.055,'c'),(L[0]+.03,L[1]+.045,'u'),((L[0]+Fo[0])/2,(L[1]+Fo[1])/2+.055,'u'),(Fo[0],Fo[1]+.055,'f'),(Fo[0]*.45+Ha[0]*.55,Fo[1]*.45+Ha[1]*.55+.052,'f')];xs=np.array([p[0] for p in pts]);yt=np.array([p[1] for p in pts]);ed=xs[-1]
    aw=lambda s,x:{'Neck':.4,'Spine2':.6} if x<.08 else {'Spine2':.35,s+' Clavicle':.65} if x<L[0]*.9 else {s+' UpperArm':1.} if x<Fo[0]-.03 else {s+' Forearm':1.}
    for sg in(1,-1):
        P=np.zeros((n,m,3));W=[]
        for i in range(n):
            g=i/(n-1);row=[]
            for j in range(m):
                s=j/(m-1)*2-1;x=abs(s)*ed;y0=np.interp(x,xs,yt);xb=abs(s)**.9*.40;yb=.60+.05*abs(s)**2;q=g;X=x*(1-smooth(q))+xb*smooth(q);y=y0+(yb-y0)*q;X*=np.sign(s) or 1
                z=0.;h=t.ray_cast(Vector((X,y,sg*.8)),Vector((0,0,-sg)),1.2);z=max(sg*h[0][2] if h[0] else -.3,.01+.13*smooth(g*2.2)*(1-.55*abs(s)**2));z=z+.016+.010*np.sin(s*16+g*2)*smooth(g*2)
                if abs(s)>.97:z=0.
                P[i,j]=(X,y,sg*z);side='L' if X>0 else 'R';k=smooth(g*1.35);low={'Spine':.35*(1-g),'Pelvis':.5+.35*g,side+' Thigh':.30*g}
                row.append(blend((aw(side,x),1-k),(low,k)))
            W.append(row)
        for i in range(1,n):
            z=P[i,:,2]*sg;w=z.copy();w[1:-1]=np.maximum(z[1:-1],(z[:-2]+z[2:])/2);P[i,:,2]=np.maximum(w,np.where(np.abs(np.arange(m)-12)<12,P[i-1,:,2]*sg*.96,0))*sg
        b=strip(P,W,part)
        if sg<0:b.T=b.T[:,::-1]
        b.U=b.U*np.array((1,1));q=np.hypot(b.P[:,0]/.085,(b.P[:,1]-nk[1]-.0)/(.16 if sg>0 else .05))-1;b=cut(b,q);b=b.tri(b.mean(b.D)>0);e=b.mean(np.hypot(b.P[:,0]/.085,(b.P[:,1]-nk[1])/(.16 if sg>0 else .05)))
        out.add(b)
    return out
def tie(body,J,part):
    t=bvh(body);y0=J['Neck'][1]-.028;P=[]
    for i in range(9):
        g=i/8;y=y0-g*.42;w=(.020 if i<1 else .013 if i<2 else .016+.022*g) if i<8 else .001;h=t.ray_cast(Vector((0,y,.8)),Vector((0,0,-1)),1.);z=(h[0][2] if h[0] else .1)+.010;P.append([(-w,y,z),(0,y,z+.005),(w,y,z)])
    return strip(P,[{'Neck':.4,'Spine2':.6} if i<2 else {'Spine2':1.} if i<4 else {'Spine2':.4,'Spine1':.6} if i<6 else {'Spine1':.6,'Spine':.4} for i in range(9)],part)
def ring(body,J,y,h,off,part,bone,m=32):
    t=bvh(body.tri(body.mean(body.w('Arm','Hand','Finger'))<.3));c=J['Pelvis'];P=[]
    for yy,o in((y+h/2,off*.4),(y+h/2-.004,off),(y-h/2+.004,off),(y-h/2,off*.4)):
        th=np.arange(m)/m*2*np.pi;P.append(np.array([np.array((c[0],yy,c[2]))+np.array((np.sin(a),0,np.cos(a)))*(rad(t,np.array((c[0],yy,c[2])),np.array((np.sin(a),0,np.cos(a))))+o) for a in th]))
    return grid(np.stack(P),[[bone]*m]*4,part)
def bag(J,part,side='R'):
    h=J[side+' Hand'];f=(J[side+' Finger2']-h);c=h+f*1.0;d=f/np.linalg.norm(f);ax=np.array((0,0,1.));sd=np.cross(d,ax);b=Bod()
    def box(o,a,bx,cx,k):
        q=[o+sx*a+sy*bx+sz*cx for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)]
        for F in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)):b.add(Bod([q[i] for i in F],[{side+' Hand':1.}]*4,[(0,0),(1,0),(1,1),(0,1)],['cloth']*4,[[0,1,2],[0,2,3]],[k,k]))
    box(c+d*.21,d*.105,ax*.15,sd*.045,part);[box(c+d*.055+ax*q,d*.055,ax*.006,sd*.006,part) for q in(-.07,.07)];box(c+d*.0,d*.006,ax*.075,sd*.006,part);return b
def basin(J,part,goods):
    m=24;c=J['Head']+np.array((0,.235,.01));P=[];th=np.arange(m)/m*2*np.pi
    for r,y in((.02,0),(.13,.0),(.19,.055),(.235,.125),(.25,.128),(.23,.12),(.185,.07)):P.append(np.c_[c[0]+np.sin(th)*r,np.full(m,c[1]+y),c[2]+np.cos(th)*r])
    b=grid(np.stack(P),[[{'Head':1.}]*m]*7,part);b.T=b.T[:,::-1];rng=np.random.default_rng(4)
    for i in range(16):
        a=i*2.4;r=.045*np.sqrt(i);o=c+np.array((np.sin(a)*r,.115+.055*(1-r/.2)+.01*rng.random(),np.cos(a)*r));v=[];k=[]
        for y in(-1,-.5,.35,1):
            for q in range(6):s=np.sqrt(max(0,1-y*y));v.append(o+.046*np.array((s*np.sin(q*1.0472),y,s*np.cos(q*1.0472))))
        b.add(Bod(v,[{'Head':1.}]*24,np.full((24,2),.5),['cloth']*24,rings(np.zeros((4,6)),True,True),[goods]*36))
    return b
def retarget(b,J0,J1,radial,bones=None):
    """move a part from one skeleton to another: along each bone by its length, across it by `radial`"""
    N={'UpperArm':'Forearm','Forearm':'Hand','Hand':'Finger2','Thigh':'Calf','Calf':'Foot','Clavicle':'UpperArm'};X={}
    for k in J0:
        s,q=(k[:2],k[2:]) if k[:2] in('L ','R ') else('',k);n=s+N[q] if q in N else None
        if n and n in J0 and n in J1 and k in J1:
            a=J0[n]-J0[k];c=J1[n]-J1[k];la,lc=np.linalg.norm(a),np.linalg.norm(c);a/=la;c/=lc;R=np.array(Vector(a).rotation_difference(Vector(c)).to_matrix());e=radial.get(q,1);X[k]=(R@(np.eye(3)*e+(lc/la-e)*np.outer(a,a)),J0[k],J1[k])
    def of(k):
        q=k
        if q in X:return X[q]
        s=k[:2]
        if 'Finger' in k and s+'Hand' in X:return X[s+'Hand']
        if ('Toe' in k or 'Foot' in k):return(np.eye(3)*radial.get('Foot',1),J0[s+'Foot'],J1[s+'Foot'])
        return(np.eye(3),J0['Pelvis'],J1['Pelvis'])
    P=np.zeros_like(b.P)
    for i,(p,w) in enumerate(zip(b.P,b.W)):
        s=0
        for k,v in w.items():M,o,q=of(k);P[i]+=v*(q+M@(p-o));s+=v
        P[i]/=s
    r=b.copy();r.P=P;return r
ARM=('Clavicle','UpperArm','Forearm','Hand','Finger')
def along(b,J,s,A='UpperArm',B='Forearm'):
    a,c=J[f'{s} {A}'],J[f'{s} {B}'];d=c-a;return ((b.P-a)@d)/(d@d)
def sleeves(b,J,t):
    """keep cloth up to t along the upper arm (or, past 1, the forearm)"""
    for s in 'LR':
        k=along(b,J,s) if t<=1 else along(b,J,s,'Forearm','Hand')+1;sel=b.w(*[f'{s} {q}' for q in('UpperArm','Forearm','Hand','Finger')])>.5;b=cut(b,np.where(sel,t-k,1.),only=sel[b.T].all(1));k=along(b,J,s) if t<=1 else along(b,J,s,'Forearm','Hand')+1;sel=b.w(*[f'{s} {q}' for q in('UpperArm','Forearm','Hand','Finger')])>.5;b=b.tri(~(b.mean(np.where(sel,k,-9.))>t))
    return b
def arms(src,Js,Jd,t,rad=1.16):
    """bare arms from the T-shirt avatar, from t along the upper arm to the fingertips"""
    out=Bod()
    for s in 'LR':
        k=along(src,Js,s);sel=src.w(f'{s} UpperArm',f'{s} Forearm',f'{s} Hand',f'{s} Finger')>.55;b=cut(src,np.where(sel,k-t,-1.),only=sel[src.T].all(1));k=along(b,Js,s);sel=b.w(f'{s} UpperArm',f'{s} Forearm',f'{s} Hand',f'{s} Finger')>.5;out.add(b.tri((b.mean(k)>t)&sel[b.T].all(1)))
    out.K[:]=0;return retarget(out,Js,Jd,{'UpperArm':rad*1.04,'Forearm':rad,'Hand':1.06+(rad-1)*.25})
def head(src,Js,Jd,nohat=None):
    b=src.tri([src.C[t[0]][-1]=='h' for t in src.T]);b.P=b.P+(Jd['Neck']-Js['Neck']);return b.tri(~nohat(b)) if nohat else b
def legs(src,Js,Jd,y1):
    b=src.tri((src.mean(src.w('Thigh','Calf','Foot','Toe','Pelvis'))>.5)&(src.mean(src.P[:,1])<y1)&np.array([src.C[t[0]][-1]=='b' for t in src.T]));return retarget(b,Js,Jd,{})
def clean(b):
    u=np.unique(b.T);m=np.full(len(b.P),-1);m[u]=np.arange(len(u));return Bod(b.P[u],[b.W[i] for i in u],b.U[u],[b.C[i] for i in u],m[b.T],b.K)
# ---------- the wardrobe ----------
def uvbox(b,x0,y0,x1,y1,cell):return b.mean((b.U[:,0]>=x0)&(b.U[:,0]<=x1)&(b.U[:,1]>=y0)&(b.U[:,1]<=y1)&np.array([c==cell for c in b.C]))>.5
class Ward:
    def __init__(s,A):s.S={k:load(A,k) for k in FULL}
    def b(s,k):return s.S[k][0].copy()
    def hat15(s,b):return (b.mean(np.array([c=='m15h' for c in b.C])*1.)>.5)&(b.mean(b.U[:,1])>.62)&(b.mean(b.U[:,0])>.10)&(b.mean(b.P[:,1])>1.70)
    def hat17(s,b):q=np.array([c=='m17h' for c in b.C]);return (b.mean(q*1.)>.5)&(b.mean(b.P[:,1])>1.705)&((b.mean(b.U[:,1])<.26)|(b.mean(b.U[:,1])>.66))
    def head(s,k,hat=True):
        b,J,_=s.S[k];b=b.tri(b.mean(np.array([c[-1]=='h' for c in b.C])*1.)>.5).copy()
        if k=='m15':b=b.tri(~s.hat15(b))
        if k=='m17':b.part(s.hat17(b),HEADW)
        if k=='m04': # crop the big hair close to the skull
            c=J['Head']+np.array((0,.085,.012));d=b.P-c;r=np.linalg.norm(d,axis=1);h=(r>.098)&((b.P[:,1]>c[1]-.045)&(b.P[:,2]<.075)|(b.P[:,1]>c[1]+.055));q=np.where(h,.098+(r-.098)*.34,r);b.P=c+d*(q/np.maximum(r,1e-6))[:,None]
        return b
    def torso15(s,y,sleeve):
        """the kaftan's upper part as a shirt: hem at y, sleeves to `sleeve`"""
        b,J,_=s.S['m15'];b=b.tri((b.mean(np.array([c=='m15b' for c in b.C])*1.)>.5)&(b.mean(b.w('Finger','Hand'))<.6)&(b.mean(b.w('Toe','Foot','Calf'))<.4))
        b=b.tri(~((b.mean(b.U[:,0]<.33)>.5)|(b.mean(b.U[:,0]>.67)>.5))|(b.mean(b.w('Clavicle','UpperArm','Forearm','Spine2'))>.5)) # leave the trousers
        b=cut(b,b.P[:,1]-y);b=b.tri(b.mean(b.P[:,1])>y);b=b if sleeve is None else sleeves(b,J,sleeve);b.K[:]=TOP;return b
    def crew(s,b,J):
        """trim the stand-up collar to a round neck"""
        c=J['Neck'];q=np.hypot((b.P[:,0])/.098,(b.P[:,1]-c[1]-.02-(b.P[:,2]-c[2])*-.55)/.050);return b
    def male(s,hd,lg,hem,sleeve,bare=.0,fit=1.,short=False):
        J=s.S['m15'][1];b=s.torso15(hem,sleeve);a=b.w('UpperArm','Forearm');ax=J['Pelvis']
        if fit!=1:k=smooth((1.30-b.P[:,1])/.3)*(1-np.clip(a,0,1))*(1-fit);b.P[:,0]*=1-k;b.P[:,2]=ax[2]+(b.P[:,2]-ax[2])*(1-k)
        b.add(s.head(hd))
        if sleeve is not None and sleeve<1.9:b.add(arms(s.S['f08'][0],s.S['f08'][1],J,sleeve-.22))
        else:h=s.b('m15');b.add(h.tri((h.mean(h.w('Hand','Finger'))>=.6)&(h.mean(np.array([c=='m15b' for c in h.C])*1.)>.5)))
        l=legs(s.S[lg][0],s.S[lg][1],J,hem+.14 if lg!='m15' else hem+.05)
        if lg=='m15':l=l.tri((l.mean(l.U[:,0]<.335)>.5)|(l.mean(l.U[:,0]>.665)>.5))
        sh=l.mean(l.U[:,1])>.445;l.part(True,BOT);l.part(sh,0)
        if lg!='m15':q=l.P[:,1]>hem-.05;l.P[q,0]*=.93;l.P[q,2]*=.93
        if short: # knee-length shorts, bare shins and ankle socks
            feet=l.tri(sh&(l.mean(l.P[:,1])<.10));l=l.tri(~sh);l=cut(l,l.P[:,1]-.455);l=l.tri(l.mean(l.P[:,1])>.455);q=smooth((.75-l.P[:,1])/.3)*.10;ctr=np.where(l.P[:,0]>0,J['L Calf'][0],J['R Calf'][0]);l.P[:,0]=ctr+(l.P[:,0]-ctr)*(1+q)
            f,Jf=s.dress11();f=f.tri((f.K==0)&(f.mean(f.w('Calf','Foot','Thigh'))>.5)&(f.mean(f.P[:,1])<.56)&(f.mean(f.w('Hand','Finger'))<.1));f=retarget(f,Jf,J,{'Calf':1.17,'Thigh':1.2,'Foot':1.15});f.part(f.mean(f.P[:,1])<.135,PLAIN if False else 0);b.add(f).add(feet)
        return b.add(l),J
    def dress11(s,hem=None):
        b,J,_=s.S['f11'];b=b.copy();b8=np.array([c=='f11b' for c in b.C])*1.;y=b.mean(b.P[:,1]);belt=uvbox(b,0,.27,.335,.385,'f11b')|uvbox(b,.665,.27,1,.385,'f11b')
        hand=b.mean(b.w('Hand','Finger'))>.6;leg=(b.mean(b.w('Calf','Foot','Toe'))>.35)|(b.mean(b.w('Thigh'))>.35)&((b.mean(b.U[:,0])<.33)|(b.mean(b.U[:,0])>.67));is_b=b.mean(b8)>.5
        b.part(is_b&~hand&~leg,TOP);b.part(belt&is_b&(y>.95),TRIM);b.K=np.where(leg&is_b,0,b.K)
        # boots become bare shins and flat shoes
        for sd in 'LR':
            a,c=J[sd+' Calf'],J[sd+' Foot'];m=(b.w(sd+' Calf',sd+' Foot',sd+' Toe',sd+' Thigh')>.5)&(b.P[:,1]>.075)&(b.P[:,1]<.505)&(b8>0)&((b.U[:,0]<.33)|(b.U[:,0]>.67));t=np.clip((a[1]-b.P[:,1])/(a[1]-c[1]),0,1);ctr=a+(c-a)*t[:,None];ctr[:,2]+=-.012*np.sin(t*np.pi);d=b.P-ctr;d[:,1]=0;r=np.hypot(d[:,0],d[:,2]);R=np.interp(t,[0,.3,.7,.93,1],[.052,.056,.041,.034,.036]);k=np.where(r>0,R*(1+.5*(r/.062-1).clip(-.3,.3))/np.maximum(r,1e-6),1);b.P=np.where((m&(t>.0))[:,None],ctr+d*k[:,None]+np.array((0,1,0))*(b.P[:,1]-ctr[:,1])[:,None],b.P)
            u=b.U.copy();u[m,1]=.33+.11*t[m];u[m,0]=.06+.16*np.abs(((u[m,0]*3)%1)*2-1);b.U=u;b.C=['f08b' if q else c for q,c in zip(m,b.C)]
        ft=(b.mean(b.P[:,1])<.085)&is_b;b.part(ft,SHOE);return b,J
    def top08(s,hem,hair=False):
        b,J,_=s.S['f08'];b=b.copy();y=b.mean(b.P[:,1]);tee=uvbox(b,.325,.0,.675,.80,'f08b');b=b.tri(~uvbox(b,.33,.78,.67,.98,'f08b')) if hair else b;tee=uvbox(b,.325,.0,.675,.80,'f08b');b.part(tee,TOP);return b,J
    def veiled(s):b=s.S['f08'][0];return b.tri((b.mean(b.w('Thigh','Calf'))<.3)&np.array([b.C[t[0]]=='f08b' for t in b.T])).add(s.head('f11'))
    def legs11(s):b,J=s.dress11();b=b.tri((b.mean(b.w('Calf','Foot','Toe','Thigh'))>.5)&(b.mean(b.P[:,1])<.66)&(b.K!=TOP));return b
    def make(s,n):
        M=lambda *a,**k:s.male(*a,**k)
        if n in('kaftan','elder','senator'):
            hd={'kaftan':'m15','elder':'m15','senator':'m04'}[n];b,J,_=s.S['m15'];b=b.copy();is_b=b.mean(np.array([c=='m15b' for c in b.C])*1.)>.5;y=b.mean(b.P[:,1]);b=b.tri(is_b).copy();hand=b.mean(b.w('Hand','Finger'))>.6;ft=(b.mean(b.w('Foot','Toe','Calf'))>.5)&(b.mean(b.U[:,1])>.445);low=(b.mean(b.U[:,0]<.335)>.5)|(b.mean(b.U[:,0]>.665)>.5);b.part(True,TOP);b.part(low&(b.mean(b.w('Thigh','Calf','Foot'))>.5),BOT);b.part(hand|ft,0)
            if n=='senator':b=sleeves(b,J,1.55) if False else b
            b.add(s.head(hd))
            if n=='kaftan':b.add(cap(b,J,HEADW,'hula'))
            if n=='elder':b.add(agbada(b,J,TOP)).add(cap(b,J,HEADW,'fila'))
            return b,J
        if n=='tee':return M('m04','m17',.85,.62)
        if n=='capboy':return M('m17','m04',.84,.60,short=True)
        if n=='rider':return M('m17','m17',.86,.66,short=True)
        if n=='ankara':b,J=M('m15','m17',.80,.70);return b.add(cap(b,J,PLAIN,'hair')),J
        if n=='office':
            b,J=M('m04','m17',.80,None);y0=.985;b=cut(b,b.P[:,1]-y0,only=b.K==TOP);low=(b.K==TOP)&(b.mean(b.P[:,1])<y0)&(b.mean(b.w('Forearm','Hand'))<.3);b.part(low,BOT);arm=b.w('UpperArm','Forearm','Hand','Finger')>.4;k=smooth((1.12-b.P[:,1])/.14)*.13*~arm;vt=np.zeros(len(b.P),bool);vt[np.unique(b.T[(b.K==TOP)|low])]=1;k=k*vt;b.P[:,0]*=1-k;b.P[:,2]*=1-k*.9;b.part((b.K==0)&(b.mean(b.P[:,1])<.11),SHOE)
            u=b.tri((b.K==TOP)|(b.K==BOT));b.add(ring(u,J,y0,.036,.007,SHOE,{'Pelvis':.6,'Spine':.4}));return b.add(tie(u,J,TRIM)),J
        if n=='clerk':
            b,J=M('m15','m04',.84,.70);b.part((b.K==0)&(b.mean(b.P[:,1])<.11),SHOE);b.add(cap(b,J,PLAIN,'hair'));return b.add(bag(J,TRIM)),J
        if n=='jeans':b,J=s.top08(0);b.part(uvbox(b,0,.56,.33,1,'f08b')|uvbox(b,.67,.56,1,1,'f08b'),BOT);return b,J
        if n in('hijab','abaya','lady','gown','trader'):
            b,J=s.top08(0,True);b=b.tri(~(b.mean(b.w('Thigh','Calf','Foot','Toe','Pelvis'))>.5)|(b.K==TOP));lg=s.legs11()
            if n!='lady': # long hair is swapped for a tied-back head
                b=b.tri(b.mean(np.array([c=='f08h' for c in b.C])*1.)<.5);b.add(s.head('f11'))
            long=n!='lady';hug=b.copy().add(s.S['f08'][0].tri(s.S['f08'][0].mean(s.S['f08'][0].w('Thigh','Calf'))>.5))
            if n in('hijab','abaya'):
                # cover the arms: loosen them into sleeves
                a=b.w('UpperArm','Forearm')
                for sd in 'LR':
                    for A,B in(('UpperArm','Forearm'),('Forearm','Hand')):
                        p,q=J[f'{sd} {A}'],J[f'{sd} {B}'];d=(q-p);t=np.clip((b.P-p)@d/(d@d),0,1);c=p+d*t[:,None];w=b.w(f'{sd} {A}');v=b.P-c;r=np.linalg.norm(v,axis=1);e=(.016+.022*(t if A=='Forearm' else .2))*w;b.P=b.P+v/np.maximum(r,1e-5)[:,None]*e[:,None]
                sl=(b.K==0)&(b.mean(a)>.55)&~(b.mean(b.w('Hand','Finger'))>.45)&np.array([b.C[t[0]]=='f08b' for t in b.T]);b.part(sl,TOP);fr=b.copy().tri(sl);b=b.tri(~sl);fr.C=['cloth']*len(fr.C);b.add(clean(fr))
            part={'hijab':BOT,'abaya':TOP,'lady':BOT,'gown':TOP,'trader':BOT}[n];sk=skirt(hug,J,1.05 if n in('abaya','gown') else .99,.10 if long else .47,{'abaya':.030,'gown':.016,'hijab':.018,'lady':.006,'trader':.018}[n],{'abaya':.16,'gown':.10,'hijab':.13,'lady':.015,'trader':.05}[n],part,pleat=.018 if long else .0,knee=.62)
            b.add(lg.tri(lg.mean(lg.P[:,1])<(.30 if long else .62))).add(sk)
            if n in('hijab','abaya'):b.add(hood(s.veiled(),J,HEADW,down=.24 if n=='hijab' else .40,drop=1))
            if n=='gown':b.add(cap(b,J,HEADW,'wrap'))
            if n=='trader':b.add(cap(b,J,HEADW,'wrap')).add(basin(J,TRIM,GOODS))
            if n=='lady':b.add(bag(J,TRIM));b.part(b.K==SHOE,SHOE)
            return b,J
        if n in('dress','gele','modest'):
            b,J=s.dress11()
            if n=='gele':
                sk=skirt(s.S['f08'][0],J,1.0,.12,.030,.045,TOP,pleat=.014,knee=.62);b=b.tri(~((b.K==TOP)&(b.mean(b.P[:,1])<.96)&(b.mean(b.w('Hand','Forearm','UpperArm'))<.3)));b=b.tri(~((b.K==0)&(b.mean(b.P[:,1])>.34)&(b.mean(b.P[:,1])<1.0)&(b.mean(b.w('Hand','Finger'))<.3)));b.add(sk).add(cap(b,J,HEADW,'gele'))
            if n=='dress':b=sleeves(b,J,.72);b.add(arms(s.S['f08'][0],s.S['f08'][1],J,.52,1.0));b.add(cap(b,J,PLAIN,'afro'))
            if n=='modest':
                b=b.tri(~((b.K==0)&(b.mean(b.P[:,1])>.34)&(b.mean(b.P[:,1])<1.0)&(b.mean(b.w('Hand','Finger'))<.3)));b=b.tri(~((b.K==TOP)&(b.mean(b.P[:,1])<.86)&(b.mean(b.w('Hand','Forearm','UpperArm'))<.3)));b.add(skirt(s.S['f08'][0],J,1.0,.10,.034,.10,BOT,pleat=.018,knee=.62)).add(hood(s.veiled(),J,HEADW,down=.19,drop=0))
            return b,J
        raise KeyError(n)
NAMES=['kaftan','elder','senator','tee','capboy','ankara','office','clerk','jeans','hijab','abaya','lady','gown','trader','dress','gele','modest'];MEN=8
# atlas cells: x,y,w,h in 4096ths of a square sheet
CELL={'m15b':(0,0,1024,1024),'m04b':(1024,0,1024,1024),'m17b':(2048,0,1024,1024),'f08b':(3072,0,1024,1024),'f11b':(0,1024,1024,1024),'m15h':(1024,1024,1024,512),'m04h':(1024,1536,1024,512),'m17h':(2048,1024,1024,512),'f08h':(2048,1536,1024,512),'f11h':(3072,1024,1024,512),'cloth':(3072,1536,512,512),'hair':(3584,1536,512,512)};SHEET=(4096,2048)
RCELL={'m15b':(0,0,1024,1024),'m17b':(1024,0,1024,1024),'f08b':(0,1024,1024,1024),'m17h':(1024,1024,1024,512),'cloth':(1024,1536,512,512),'hair':(1536,1536,512,512)}
def sheet_uv(b,cells=CELL,size=SHEET):
    o=np.zeros_like(b.U)
    for i,(u,c) in enumerate(zip(b.U,b.C)):x,y,w,h=cells[c];o[i]=((x+2+np.clip(u[0],0,1)*(w-4))/size[0],(y+2+np.clip(u[1],0,1)*(h-4))/size[1])
    return o
def to_mesh(b,name='o'):
    """a Blender mesh: welded, smooth, one material per part, bone weights as vertex groups"""
    b=clean(b);uv=sheet_uv(b) if all(c in CELL for c in b.C) else b.U;ix={};m=np.array([ix.setdefault(tuple(np.round(p,4)),len(ix)) for p in b.P]);V=np.zeros((len(ix),3));V[m]=b.P;keep=[i for i,t in enumerate(m[b.T]) if len(set(t))==3];F=m[b.T][keep]
    me=bpy.data.meshes.new(name);me.from_pydata(V.tolist(),[],F.tolist())
    for i in range(9):me.materials.append(bpy.data.materials.get(f'P{i}') or bpy.data.materials.new(f'P{i}'))
    u=me.uv_layers.new(name='u');u.data.foreach_set('uv',uv[b.T[keep]].reshape(-1));me.polygons.foreach_set('material_index',b.K[keep].astype('i4'));me.polygons.foreach_set('use_smooth',np.ones(len(keep),bool));me.update()
    ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob);gs={};done=set()
    for i,w in enumerate(b.W):
        if m[i] in done:continue
        done.add(m[i])
        for k,v in w.items():
            if k not in gs:gs[k]=ob.vertex_groups.new(name=k)
            gs[k].add([int(m[i])],float(v),'REPLACE')
    return ob
