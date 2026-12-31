"""The two riders a player can choose: a boy and a girl in casual clothes, with every finger joint, ready to be posed live.
Bodies, heads and shoes come from Microsoft Rocketbox (MIT); the T-shirts, sports pants, helmets and hair are made here, the jeans are from the same library.
blender --background --factory-startup --python tools/build_heroes.py -- <Rocketbox Assets dir> <out dir> <work dir>
then hero_skins.py for the picture both of them share."""
import bpy,os,sys,json,struct,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
A,OUT,WORK=sys.argv[sys.argv.index('--')+1:][:3];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import outfits as O
from outfits import Bod,cut,bvh,smooth,blend,clean
O.FULL.update(sf1='Professions/Sports_Female_01',sm1='Professions/Sports_Male_01',sm4='Professions/Sports_Male_04')
SRC={k:O.load(A,k) for k in('sf1','sm1','sm4','f11','m17')}
# ---------- cloth: shells grown from the body, smoothed so that they hang like fabric ----------
def weld(b):
    """one vertex per place, so that smoothing does not tear the texture seams"""
    k={};m=np.zeros(len(b.P),int);keep=[]
    for i,p in enumerate(np.round(b.P,4)):
        t=tuple(p)
        if t not in k:k[t]=len(keep);keep.append(i)
        m[i]=k[t]
    T=m[b.T];ok=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]);return Bod(b.P[keep],[b.W[i] for i in keep],b.U[keep],['cloth']*len(keep),T[ok],b.K[ok])
def split(b):
    """every triangle into four"""
    P,W,U,e=list(b.P),list(b.W),list(b.U),{};T=[]
    def mid(i,j):
        k=(min(i,j),max(i,j))
        if k not in e:e[k]=len(P);P.append((P[i]+P[j])/2);U.append((U[i]+U[j])/2);W.append(blend((W[i],.5),(W[j],.5)))
        return e[k]
    for x,y,z in b.T:a,c,d=mid(x,y),mid(y,z),mid(z,x);T+=[[x,a,d],[a,y,c],[d,c,z],[a,c,d]]
    return Bod(P,W,U,['cloth']*len(P),T,np.repeat(b.K,4))
def edges(T):
    E=np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1);u,n=np.unique(E,axis=0,return_counts=True);return u,n
def relax(b,n,k=.5,hold=None,edge=True):
    u,c=edges(b.T);i,j=u.T;d=np.bincount(np.r_[i,j],minlength=len(b.P));rim=np.zeros(len(b.P),bool);rim[u[c==1].ravel()]=True;w=np.full(len(b.P),k);w[rim]=0 if edge else k
    if hold is not None:w*=1-hold
    for _ in range(n):
        s=np.zeros_like(b.P);np.add.at(s,i,b.P[j]);np.add.at(s,j,b.P[i]);b.P=b.P+(s/np.maximum(d,1)[:,None]-b.P)*w[:,None]
    return b
def normals(b):
    a,c,d=(b.P[b.T[:,i]] for i in range(3));f=np.cross(c-a,d-a);n=np.zeros_like(b.P)
    for i in range(3):np.add.at(n,b.T[:,i],f)
    return n/np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
def clear(b,tree,gap,reach=9.):
    """push cloth out until it stands `gap` clear of what is underneath"""
    gap=np.broadcast_to(gap,(len(b.P),))
    for i,p in enumerate(b.P):
        q,n,_,d=tree.find_nearest(Vector(p))
        if q is None or d>reach:continue
        s=(Vector(p)-q).dot(n)
        if s<gap[i]:b.P[i]=p+np.array(n)*(gap[i]-s)
    return b
def garment(src,mask,off,soft,tree,fine=1,after=2):
    g=clean(weld(src).tri(mask))if not isinstance(mask,Bod) else mask
    for _ in range(fine):g=split(g)
    g.P=g.P+normals(g)*np.asarray(off)[...,None] if np.ndim(off) else g.P+normals(g)*off
    for _ in range(after):g=relax(g,soft,.5,edge=False);g=clear(g,tree,off)
    return relax(g,3,.4,edge=False)
def trim(b,d):b=cut(b,d);return clean(b.tri(b.mean(b.D)>0))
def hem(b,depth=.006,turn=.004):
    """turn the open edges in, so cloth has a thickness"""
    N=normals(b);E={}
    for t in b.T:
        for i,j in((0,1),(1,2),(2,0)):E[(t[i],t[j])]=1
    rim=[(i,j) for i,j in E if (j,i) not in E];V=sorted({i for e in rim for i in e});n=len(b.P);ix={v:n+k for k,v in enumerate(V)};K=np.zeros(len(b.P),int);K[b.T.ravel()]=np.repeat(b.K,3)
    P=np.array([b.P[v]-N[v]*depth for v in V]);return Bod(np.r_[b.P,P],b.W+[b.W[v] for v in V],np.r_[b.U,b.U[V]],b.C+['cloth']*len(V),np.r_[b.T,[[j,i,ix[i]] for i,j in rim],[[j,ix[i],ix[j]] for i,j in rim]],np.r_[b.K,[K[i] for i,_ in rim]*2])
def paint(b,fs,k,only=None):
    """a new colour where every f is above 0, with clean edges"""
    fs=fs if isinstance(fs,(list,tuple)) else [fs]
    for f in fs:b=cut(b,f(b),only=None if only is None else np.isin(b.K,only))
    q=np.ones(len(b.T),bool)
    for f in fs:q&=b.mean(f(b))>0
    if only is not None:q&=np.isin(b.K,only)
    b.K=np.where(q,k,b.K);return b
def drape(b,J,girl):
    """cloth spans from the fullest part of the chest and falls from there instead of following the body"""
    x,y,z=b.P.T;cz=J['Pelvis'][2];Y=np.arange(J['Pelvis'][1]-.2,J['Neck'][1]+.05,.01);arm=b.w('UpperArm','Forearm')>.3
    for sg,drop in((1,.30 if girl else .22),(-1,.30)):
        f=(sg*(z-cz)>0)&~arm&(np.abs(x)<.105);E=np.array([max((sg*(z-cz))[f&(np.abs(y-v)<.012)],default=0) for v in Y])
        E=np.where((Y>J['Neck'][1]-.13),0,E)
        for i in range(len(Y)-2,-1,-1):E[i]=max(E[i],E[i+1]-drop*.01)
        E=np.convolve(np.pad(E,4,'edge'),np.ones(9)/9,'valid');g=~arm&(sg*(z-cz)>0);e=np.interp(y,Y,E);w=np.sqrt(np.clip(1-(np.abs(x)/.170)**3.2,0,1));t=e*w+.001;z=np.where(g&(sg*(z-cz)<t),cz+sg*t,z)
    b.P[:,2]=z;return b
def bone(b,J,a,c):
    d=J[c]-J[a];return (b.P-J[a])@d/(d@d)
def wmax(b,s,*q):return b.w(*[f'{s} {x}' for x in q])
def folds(b,J,s):
    """soft creases where cloth gathers"""
    n=normals(b);x,y,z=b.P.T;h=np.zeros(len(b.P));yh=J['Pelvis'][1]
    low=np.exp(-((y-yh-.10)/.07)**2);h+=.0032*low*np.sin(y*150+2.2*np.sin(x*17+z*9)+z*14)*(.5+.5*np.sin(x*11+1+z*5))
    for sd,k in(('L',1),('R',-1)):
        a=J[f'{sd} UpperArm'];d=np.linalg.norm(b.P-a-np.array((-.02*k,-.07,.02)),axis=1);h+=.0030*np.exp(-(d/.075)**2)*np.sin((x*k-y*.7)*120+z*25)
    b.P=b.P+n*(h*s)[:,None];return b
# ---------- small parts ----------
def tube(path,rad,W,k,cell='cloth',m=8,flat=1.):
    P=np.array(path,float);n=len(P);t=np.gradient(P,axis=0);t/=np.linalg.norm(t,axis=1)[:,None];up=np.array((0,0,1.));R=[]
    for i in range(n):
        a=np.cross(t[i],up);a/=max(np.linalg.norm(a),1e-6);c=np.cross(a,t[i]);r=rad[i] if np.ndim(rad) else rad
        R.append([P[i]+a*np.cos(h)*r+c*np.sin(h)*r*flat for h in np.arange(m)/m*2*np.pi])
    R=np.array(R);b=Bod(R.reshape(-1,3),[w for w in W for _ in range(m)],[(j/m,i/(n-1)) for i in range(n) for j in range(m)],[cell]*(n*m),O.rings(R,True,True),None);b.K=np.full(len(b.T),k)
    c=(R[0]-P[0]);
    if np.dot(np.cross(R[0][1]-R[0][0],R[1][0]-R[0][0]),c[0])<0:b.T=b.T[:,::-1]
    return b
def braid(J,top,W0,length,k,z0):
    """one neat plait down the back"""
    out=Bod();n=46
    for s in range(3):
        u=np.linspace(0,1,n);ph=u*2*np.pi*5.2+s*2*np.pi/3;w=.0125*(1-.45*u);y=top[1]-length*u;zz=top[2]-.022*np.sin(np.minimum(u*2.2,1)*np.pi/2)-.030*u
        P=np.c_[top[0]+np.sin(ph)*w,y,zz+np.sin(ph*2)*w*.55];r=.0105*(1-.35*u)*np.where(u>.93,(1-u)/.07*.8+.2,1);W=[blend(({'Head':1.},1-smooth(v*1.7)),({'Neck':1.},smooth(v*1.7)*(1-smooth(v*1.6-.6))),({'Spine2':1.},smooth(v*1.6-.6))) for v in u];out.add(tube(P,r,W,k,'hair',8,.85))
    e=out.P[np.argsort(out.P[:,1])[:12]].mean(0);out.add(tube([e+np.array((0,d,0)) for d in(.030,.026,.012,.008)],[.008,.0125,.0125,.008],[{'Spine2':1.}]*4,KIT['tie'],m=12));return out
def helmet(hd,J,k_shell,k_in,k_strap):
    """a road helmet: shell with long vents, dark liner, straps under the chin"""
    t=bvh(hd);c=J['Head']+np.array((0,.098,.012));n=56;m=108;th=np.arange(m)/m*2*np.pi
    def skull(d):r=O.rad(t,c,d,.4);return r if .03<r<.16 else .10
    # rim height: high over the brow, down behind the ears
    rim=lambda a:np.interp(np.cos(a),[-1,-.55,-.1,.3,.75,1],[-.42,-.36,-.10,.02,.16,.20])
    G=np.zeros((n+1,m,3));Li=np.zeros((n+1,m,3));F=np.zeros((n+1,m));AZ=np.zeros((n+1,m));EL=np.zeros((n+1,m));base=np.zeros((n+1,m))
    for j,a in enumerate(th):
        lo=np.arcsin(rim(a))
        for i in range(n+1):
            e=np.pi/2-(np.pi/2-lo)*i/n;d=np.array((np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)));base[i,j]=skull(d);EL[i,j]=e;AZ[i,j]=a
    for _ in range(26): # an even, egg-like form
        b2=base.copy();b2[1:-1]=(base[:-2]+base[2:]+np.roll(base,1,1)[1:-1]+np.roll(base,-1,1)[1:-1])/4;b2[-1]=(np.roll(base,1,1)[-1]+np.roll(base,-1,1)[-1]+base[-2])/3;b2[0]=b2[1].mean();base=np.maximum(b2,base*.985)
    for i in range(n+1):
        for j in range(m):
            a,e=th[j],EL[i,j];d=np.array((np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)));back=max(0,-np.cos(a))*np.cos(e);g=i/n
            x=d[0]*base[i,j];ridge=.0042*np.cos(x*2*np.pi/.036)*smooth((e-.10)/.4)
            thick=.0175+.012*back**1.5*(1-.55*g)+ridge*.25-.007*smooth((g-.90)/.10);G[i,j]=c+d*(base[i,j]+thick)*np.array((.95,.985,1.05));Li[i,j]=c+d*(base[i,j]+.0055)*np.array((.985,1,1.02))
    # vents: long slots running front to back
    def vent(P):
        q=P-c;x=np.abs(q[:,0]);z=q[:,2];y=q[:,1];v=np.full(len(P),-1.)
        for x0,w,z0,z1 in((.0,.0065,.040,.092),(.0,.0065,-.092,-.040),(.034,.0065,.034,.086),(.034,.0065,-.088,-.036),(.063,.006,.018,.062),(.063,.006,-.066,-.020)):
            cz,hz=(z0+z1)/2,(z1-z0)/2;xx=x0*(1-.34*np.clip(np.abs(z)/.12,0,1)**2);v=np.maximum(v,1-(np.abs(x-xx)/w)**2.6-(np.abs(z-cz)/hz)**4)
        return np.where(y>.030,v,-1.)
    mk=lambda G,k:(lambda b:(setattr(b,'K',np.full(len(b.T),k)),b)[1])(Bod(G.reshape(-1,3),[{'Head':1.}]*(G.shape[0]*m),[(j/m,i/n) for i in range(G.shape[0]) for j in range(m)],['cloth']*(G.shape[0]*m),O.rings(G)))
    sh=clean(weld(mk(G,k_shell)));f=normals(sh);
    if ((sh.P-c)*f).sum()<0:sh.T=sh.T[:,::-1]
    sh=cut(sh,-vent(sh.P));sh=clean(sh.tri(sh.mean(sh.D)>0));n0=len(sh.T);sh=hem(sh,.0095);sh.K[n0:]=k_in
    # the slot walls and the edge are dark foam
    li=clean(weld(mk(Li,k_in)))
    if ((li.P-c)*normals(li)).sum()<0:li.T=li.T[:,::-1]
    out=Bod().add(sh).add(li)
    # little lip that closes the gap between shell and liner
    e=Bod(np.r_[G[-1],Li[-1]],[{'Head':1.}]*(2*m),np.zeros((2*m,2)),['cloth']*(2*m),[t for j in range(m) for t in([j,(j+1)%m,m+j],[(j+1)%m,m+(j+1)%m,m+j])],[k_in]*(2*m));out.add(e)
    # a dial at the back, straps in front of and behind the ear
    ear=J['Head']+np.array((0,.045,.0))
    def on(p,o=.0022):q,nn,_,_d=t.find_nearest(Vector(p));return np.array(q)+np.array(nn)*o
    for s in(1,-1):
        chin=np.array((s*.052,J['Head'][1]-.018,J['Head'][2]+.035));f0=np.array((s*.079,J['Head'][1]+.100,J['Head'][2]+.052));b0=np.array((s*.076,J['Head'][1]+.055,J['Head'][2]-.052));mid=np.array((s*.070,J['Head'][1]+.012,J['Head'][2]+.018))
        for p0,p1 in((f0,mid),(b0,mid),(mid,chin),(chin,np.array((0,J['Head'][1]-.040,J['Head'][2]+.052)))):
            Q=[on(p0+(p1-p0)*u,.0028) for u in np.linspace(0,1,9)];Q=np.array(Q);Q[1:-1]=(Q[:-2]+Q[1:-1]*2+Q[2:])/4;out.add(ribbon(Q,.0052,t,[{'Head':1.}]*9,k_strap))
    return out
def ribbon(Q,w,t,W,k):
    T_=np.gradient(Q,axis=0);L=[];R=[]
    for q,d in zip(Q,T_):
        _,n,_,_=t.find_nearest(Vector(q));s=np.cross(d,np.array(n));s/=max(np.linalg.norm(s),1e-6);n=np.array(n);L.append(q+s*w+n*.0006);R.append(q-s*w+n*.0006)
    P=np.stack([L,R],1);n=len(Q);b=Bod(P.reshape(-1,3),[w_ for w_ in W for _ in(0,1)],[(j,i/(n-1)) for i in range(n) for j in(0,1)],['cloth']*(2*n),O.rings(P,False),None);b.K=np.full(len(b.T),k);b2=b.copy();b2.T=b2.T[:,::-1];return b.add(b2)
# ---------- colours. 0 keeps the picture as it is ----------
KIT=dict(main=11,band=12,dark=13,pants=14,stripe=15,glove=16,sock=17,shell=18,foam=19,strap=20,tie=21,shoe=0,zip=22,hair=23)
COL={'girl':{11:0xe8604c,12:0xe8604c,13:0xc94a3a,14:0x1d2026,15:0xf0ece4,17:0xf2f0ea,18:0xf1eee6,19:0x15171a,20:0x17191c,21:0xe8604c},
     'boy':{11:0xf0ede5,12:0x12704a,13:0x12704a,14:0x3b4c68,18:0x20252b,19:0x111316,20:0x17191c}}
def shoes(J,rad,body):
    b,Js,_=SRC['sm4'];q=(b.mean(b.w('Foot','Toe','Calf'))>.6)&(b.mean(b.P[:,1])<.135)&np.array([b.C[t[0]]=='sm4b' for t in b.T]);y=b.mean(b.P[:,1]);b=clean(b.tri(q));out=Bod()
    for s in 'LR':
        p=b.tri(b.mean(b.P[:,0])*(1 if s=='L' else -1)>0);p=clean(p);o=Js[s+' Foot'];g=Js[s+' Foot'][1];d=p.P-np.array((o[0],0,o[2]));p.P=d*np.array((rad,rad,rad))+np.array((J[s+' Foot'][0],0,J[s+' Foot'][2]));p.P[:,1]+=J[s+' Foot'][1]-g*rad;out.add(p)
    return out
def person(sex):
    girl=sex=='girl';b,J,PA=SRC['sf1' if girl else 'sm1'];hk='f11' if girl else 'm17';h,Jh,_=SRC[hk];body=b.copy();skin=weld(b);tb=bvh(skin)
    # head and neck of the chosen face
    hd=h.tri([h.C[t[0]]==hk+'h' for t in h.T]);hd=clean(hd);hd.P=hd.P+(J['Neck']-Jh['Neck'])
    if girl:q=hd.mean(hd.U[:,1])>.665;q&=hd.mean(hd.U[:,0])>.13;q&=~((hd.mean(hd.U[:,1])>.86)&(hd.mean(hd.U[:,0])<.36));q|=hd.mean(hd.U[:,1])<.10*0+.0;neck=hd.mean(hd.U[:,1])>.665;yy=hd.mean(hd.P[:,1]);bun=(hd.mean(hd.P[:,2])<J['Head'][2]-.105)|((hd.mean(hd.U[:,1])<.10)&((hd.mean(hd.U[:,0])<.13)|(hd.mean(hd.U[:,0])>.87)|(abs(hd.mean(hd.U[:,0])-.49)<.095)))|q&(yy>J['Neck'][1]+.05);hd=clean(hd.tri(~bun))
    else:
        cap=(hd.mean(hd.U[:,1])>.695)&(hd.mean(hd.U[:,0])>.19)|(hd.mean(hd.U[:,1])<.26)&((hd.mean(hd.U[:,0])<.31)|(hd.mean(hd.U[:,0])>.675));capm=hd.tri(cap);hd=clean(hd.tri(~cap))
    print(sex,'head',len(hd.T),'top',hd.P[:,1].max().round(3),'body top',b.P[:,1].max().round(3),flush=True)
    th=bvh(hd);both=clean(skin.copy());tall=BVHTree.FromPolygons([Vector(p) for p in np.r_[skin.P,hd.P]],[tuple(map(int,t)) for t in np.r_[skin.T,hd.T+len(skin.P)]])
    y=skin.mean(skin.P[:,1]);nk=J['Neck'];ax=J['Head']-nk;ax=ax/np.linalg.norm(ax);up=lambda q:(q.P-nk)@ax
    arm=np.maximum(skin.w('L UpperArm','L Forearm','L Hand','L Finger'),skin.w('R UpperArm','R Forearm','R Hand','R Finger'))
    f0=J['L Foot'][1];cz=J['Pelvis'][2];noarm=skin.mean(arm)<.2
    TH=lambda q:np.where(q.P[:,0]>0,bone(q,J,'L Thigh','L Calf'),bone(q,J,'R Thigh','R Calf'));CA=lambda q:np.where(q.P[:,0]>0,bone(q,J,'L Calf','L Foot'),bone(q,J,'R Calf','R Foot'))
    if girl: # ---- sports pants, ankle socks, running shoes
        leg=garment(skin,noarm&(y<J['Pelvis'][1]+.10)&(y>f0),.0034,5,tb,1,2);leg.K[:]=KIT['pants'];leg=trim(leg,leg.P[:,1]-(f0+.070))
        def off(q):
            t=np.clip(TH(q),0,1);u=np.clip(CA(q),0,1);lo_=TH(q)>1;return [np.where(lo_,J['L Calf'][i]*(1-u)+J['L Foot'][i]*u,J['L Thigh'][i]*(1-t)+J['L Calf'][i]*t) for i in(0,2)]
        leg=paint(leg,[lambda q:np.abs(q.P[:,0])-off(q)[0],lambda q:.0125-(q.P[:,2]-off(q)[1]+.006),lambda q:.0125+(q.P[:,2]-off(q)[1]+.006)],KIT['stripe']);leg=hem(leg,.004)
        sock=garment(skin,noarm&(y<f0+.13),.0026,2,tb,0,1);sock.K[:]=KIT['sock'];sock=trim(sock,f0+.052-sock.P[:,1]);sock=trim(sock,sock.P[:,1]-f0*.55);sock=hem(sock,.003);sh=shoes(J,.92,skin);legs=[leg,sock,sh]
    else: # ---- jeans and trainers
        j,Jj,_=SRC['m17'];l=O.legs(j,Jj,J,J['Pelvis'][1]+.03);l=l.tri(l.mean(l.P[:,1])<J['Pelvis'][1]+.03);v=l.mean(l.U[:,1])>.445;l.part(True,KIT['pants']);l.part(v,0);q=l.P[:,1]>J['Pelvis'][1]-.10;f=smooth((l.P[:,1]-J['Pelvis'][1]+.10)/.08)*.05;l.P[:,0]*=1-f;l.P[:,2]=cz+(l.P[:,2]-cz)*(1-f);leg=clean(l);legs=[leg]
    legs[0]=leg=trim(leg,J['Pelvis'][1]+(.035 if girl else -.015)-leg.P[:,1]) if girl else clean((lambda c:c.tri(c.mean(c.D)>0))(cut(leg,J['Pelvis'][1]-.045-leg.P[:,1])))
    # ---- T-shirt
    LA=[bone(skin,J,s+' UpperArm',s+' Forearm') for s in 'LR'];al=np.where(skin.P[:,0]>0,LA[0],LA[1]);al=np.where(arm>.35,al,-1.);hemY=J['Pelvis'][1]+(-.030 if girl else -.075)
    reg=(skin.mean(al)<1.12)&(y>hemY-.16)&(skin.mean(up(skin))<.115)&~(skin.mean(skin.w('Hand','Finger'))>.1)&~(skin.mean(skin.w('Forearm'))>.9)&~((skin.mean(arm)>.5)&(skin.mean(al)>1.12))
    A_=lambda q:np.where(q.w('UpperArm','Forearm')>.35,np.where(q.P[:,0]>0,bone(q,J,'L UpperArm','L Forearm'),bone(q,J,'R UpperArm','R Forearm')),-1.)
    top=garment(skin,reg,.010 if girl else .014,26,tb,1,2);top=drape(top,J,girl);top=relax(top,22,.5,edge=False);top=clear(top,tb,.008)
    k=np.clip((top.P[:,1]-hemY)/(nk[1]-.20-hemY),0,1);torso=top.w('UpperArm','Forearm')<.2;loose=(.15 if girl else .15)*np.sin(np.pi*np.clip(k*.8+.2,0,1))*torso;top.P[:,0]*=1+loose*.6;top.P[:,2]=cz+(top.P[:,2]-cz)*(1+loose)
    top=relax(top,10,.5,edge=False);top=clear(top,tall,.007);lt=bvh(leg);top=clear(top,lt,.009,.035);top=relax(top,3,.4,edge=False);top=drape(top,J,girl);top=relax(top,9,.5,edge=False);top=drape(top,J,girl);top=relax(top,4,.5,edge=False);top=clear(top,lt,.008 if girl else .016,.05);top=relax(top,2,.3,edge=False);
    # sleeves stand off the arm and widen towards the end
    for sd in 'LR':
        a_,c_=J[sd+' UpperArm'],J[sd+' Forearm'];t=np.clip(bone(top,J,sd+' UpperArm',sd+' Forearm'),0,1);w=top.w(sd+' UpperArm',sd+' Forearm');ct=a_+(c_-a_)*t[:,None];d=top.P-ct;r=np.linalg.norm(d,axis=1);top.P+=d/np.maximum(r,1e-6)[:,None]*((.007 if girl else .011)+(.014 if girl else .017)*t)[:,None]*np.clip(w*1.4-.3,0,1)[:,None]
    top=folds(top,J,.9 if girl else 1.2);top.K[:]=KIT['main']
    slv=.60 if girl else .70;top=trim(top,np.where(top.w('UpperArm','Forearm')>.35,slv-A_(top),1.));tilt=lambda q:.016*np.clip((q.P[:,2]-cz)/.1,-1,1);top=trim(top,top.P[:,1]-hemY-tilt(top))
    nl=lambda q:up(q)+(.016 if girl else .008)*np.clip((q.P[:,2]-nk[2])/.06,-1,1);nk0=.012 if girl else .024;top=trim(top,nk0-nl(top))
    if not girl: # sleeves cut in one with the shoulder, in a second colour
        rag=lambda q:np.abs(q.P[:,0])-.070-.40*np.clip(nk[1]-.01-q.P[:,1],-.05,.5);top=paint(top,[rag,lambda q:q.P[:,1]-nk[1]+.42,lambda q:q.w('UpperArm','Clavicle','Forearm')-.05],KIT['band'])
    top=paint(top,lambda q:nl(q)-nk0+.013,KIT['dark']);top=hem(top,.007)
    # ---- skin that still shows: arms, the fingertips and, for shorts, the lower legs
    bb=body.tri([body.C[t[0]][-1]=='b' for t in body.T]);bb=clean(bb);y2=bb.mean(bb.P[:,1]);ar=bb.w('UpperArm','Forearm','Hand','Finger')
    keep=(bb.mean(ar)>.5)&((bb.mean(A_(bb))>slv-.14)|(bb.mean(bb.w('Hand','Finger'))>.25))
    sk=clean(bb.tri(keep));neck=hd.copy()
    lowneck=hd.mean((hd.P-nk)@ax)<-.075;hd=clean(hd.tri(~lowneck))
    out=Bod().add(sk).add(hd)
    for p in[top]+legs:out.add(p)
    out.add(helmet(hd if girl else Bod().add(hd).add(capm.tri(capm.mean(capm.P[:,2])<J['Head'][2]+.10)),J,KIT['shell'],KIT['foam'],KIT['strap']))
    if girl:out.add(braid(J,np.array((0,J['Head'][1]+.040,J['Head'][2]-.080)),None,.25,KIT['hair'],0))
    for n,p in dict(skin=sk,head=hd,top=top,leg=leg).items():print('  ',n,len(p.T),flush=True)
    return clean(out),J,PA
CELL={'body':(0,0,1024,1024),'head':(1024,0,1024,1024),'shoe':(0,1024,1024,1024),'cloth':(1024,1024,512,512),'hair':(1536,1024,512,512)}
def save(sex):
    b,J,PA=person(sex);ORDER=[]
    def walk(n):
        if n in ORDER or n not in J:return
        if PA[n]:walk(PA[n])
        ORDER.append(n)
    for n in J:walk(n)
    ok=lambda n:n in('Pelvis','Spine','Spine1','Spine2','Neck','Head') or (n[:2] in('L ','R ') and (n[2:] in('Clavicle','UpperArm','Forearm','Hand','Thigh','Calf','Foot','Toe0') or n[2:].startswith('Finger')));keep=[];ix={}
    def near(n):
        while n and n not in ix:n=PA.get(n)
        return ix[n] if n else 0
    for n in ORDER:
        if ok(n):p=near(PA[n]) if keep else -1;ix[n]=len(keep);keep.append([n,p,*[round(float(v),5) for v in J[n]]])
    # which part of the shared picture each point reads
    kind=lambda c:{'b':'body','h':'head'}.get(c[-1]) if c not in('cloth','hair') else c
    cells=['shoe' if c in('sm4b','m17b') else kind(c) for c in b.C];used={}
    U=np.array(b.U);n=normals(weldn(b))[weldn.m] if False else None
    for t in b.T:
        c=cells[t[0]]
        if c in('body','head','shoe'):used.setdefault(c,[]).append(U[t].reshape(-1).tolist())
    json.dump(used,open(f'{WORK}/{sex}-uv.json','w'))
    for i,c in enumerate(cells):
        if c=='cloth':
            p=b.P[i];o=J['Pelvis'];U[i]=(np.arctan2(abs(p[0]),p[2]-o[2])/np.pi*.96+.02,np.clip((J['Neck'][1]+.08-p[1])/.75,0,1)*.96+.02)
    UV=np.array([((CELL[c][0]+2+u[0]*(CELL[c][2]-4))/2048,(CELL[c][1]+2+u[1]*(CELL[c][3]-4))/2048) for c,u in zip(cells,U)])
    # smooth normals within one part, sharp between parts
    key={};N=np.zeros_like(b.P);a,c,d=(b.P[b.T[:,i]] for i in range(3));f=np.cross(c-a,d-a);grp=np.array([0 if k in(11,12,13,22) else 1 if k in(14,15) else k+2 for k in b.K]);acc={}
    pk=np.round(b.P,4)
    for t,fn,g in zip(b.T,f,grp):
        for v in t:q=(*pk[v],g);acc[q]=acc.get(q,0)+fn
    seen={};V=[];I=[];BI=[];BW=[];C=[]
    for t,k,g in zip(b.T,b.K,grp):
        for v in t:
            q=(int(v),int(k))
            if q not in seen:
                nn=acc[(*pk[v],g)];nn=nn/max(np.linalg.norm(nn),1e-12);w={}
                for a_,x in b.W[v].items():z=near(a_);w[z]=w.get(z,0)+x
                w=sorted(w.items(),key=lambda e:-e[1])[:4] or [(0,1)];s=sum(e[1] for e in w) or 1;w=[(a_,x/s) for a_,x in w]+[(0,0)]*(4-len(w));seen[q]=len(V);V.append((*b.P[v],*nn,*UV[v]));BI.append([e[0] for e in w]);BW.append([e[1] for e in w]);h=COL[sex].get(int(k));C.append((h>>16,h>>8&255,h&255,{18:200,19:150,20:150}.get(int(k),255)) if h is not None else (0,0,0,0))
            I.append(seen[q])
    V=np.array(V,'f4');blob=b'';h={'n':len(V),'i':len(I),'q':16384,'bones':keep};bw=np.round(np.array(BW)*255).astype(int);bw[:,0]+=255-bw.sum(1)
    for k,a_ in(('pos',np.c_[np.rint(V[:,:3]*16384),V[:,0]*0].astype('i2')),('nor',np.c_[np.rint(V[:,3:6]*127),V[:,0]*0].astype('i1')),('uv',(np.clip(V[:,6:],0,1)*65535).astype('u2')),('bi',np.array(BI,'u1')),('bw',bw.astype('u1')),('col',np.array(C,'u1')),('idx',np.array(I,'u2'))):h[k]=len(blob);blob+=a_.tobytes();blob+=b'\0'*(-len(blob)%4)
    j=json.dumps(h,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(f'{OUT}/{sex}.bin','wb').write(struct.pack('<I',len(j))+j+blob);print('HERO',sex,len(V),'points',len(I)//3,'triangles',len(keep),'bones',len(blob)//1024,'KB',flush=True)
for s in(sys.argv[sys.argv.index('--')+4:] or ['girl','boy']):save(s)
