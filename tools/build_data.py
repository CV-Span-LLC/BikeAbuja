"""Turns OpenStreetMap + elevation tiles into the compact files the page loads.
Run: python3 tools/build_data.py   (sources live in tools/source)"""
import json, math, os, re, struct, heapq, collections, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R=os.path.dirname(os.path.abspath(__file__)); S=R+'/source'; O=R+'/../public/data'; os.makedirs(O,exist_ok=True)
LAT0,LON0=9.0600,7.4900
KX=111320*math.cos(math.radians(LAT0)); KZ=110574
def xz(la,lo): return ((lo-LON0)*KX, -(la-LAT0)*KZ)      # x east, z south, metres
X0,X1=-8500,5000; Z0,Z1=-3900,3900                       # ridable area
CX,SC=(X0+X1)//2,4                                       # positions are stored as (x-CX)*SC and z*SC in 16 bits, so quarter metres and up to 8 km each way
els=json.load(open(S+'/abuja.json'))['elements']
# the western strip (Utako, Jabi) was fetched later. What lies west of the first map goes last, so the dice below fall the same for the older city
have={(e['type'],e['id']) for e in els}; els+=[e for e in json.load(open(S+'/west.json'))['elements'] if (e['type'],e['id']) not in have]
def west_of(e):
    g=[e] if 'lat' in e else [p for p in e.get('geometry') or [] if p] or [p for m in e.get('members') or [] for p in m.get('geometry') or [] if p]
    return bool(g) and (sum(p['lon'] for p in g)/len(g)-LON0)*KX<-4970
els.sort(key=west_of)

# ---------- elevation ----------
Zm=13; n=2**Zm; tiles={}
for f in os.listdir(S+'/dem'):
    if not f.endswith('.png') or f=='urls.txt': continue
    x,y=map(int,f[:-4].split('_')); a=np.asarray(Image.open(f'{S}/dem/{f}').convert('RGB')).astype(float)
    tiles[x,y]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
xs=sorted({k[0] for k in tiles}); ys=sorted({k[1] for k in tiles})
M=np.vstack([np.hstack([tiles[x,y] for x in xs]) for y in ys])
def blur(a,s):
    r=int(s*3); k=np.exp(-np.arange(-r,r+1)**2/(2*s*s)); k/=k.sum()
    p=np.pad(a,r,mode='edge')
    p=np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),0,p); return np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),1,p)
def sample(X,Z,A):
    lo=X/KX+LON0; la=-Z/KZ+LAT0
    px=((lo+180)/360*n-xs[0])*256-.5; py=((1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n-ys[0])*256-.5
    px=np.clip(px,0,A.shape[1]-1.001); py=np.clip(py,0,A.shape[0]-1.001)
    i=px.astype(int); j=py.astype(int); u=px-i; v=py-j
    return (A[j,i]*(1-u)+A[j,i+1]*u)*(1-v)+(A[j+1,i]*(1-u)+A[j+1,i+1]*u)*v
res=19.0; soft=blur(M,95/res)                            # city: iron out rooftops in the radar data
raw=blur(M,.6)
rel=np.clip((raw-blur(M,25)-18)/30,0,1); rel=blur(rel,2) # hills and rock keep their detail
H=soft*(1-rel)+raw*rel
def grid(x0,x1,z0,z1,st):
    X,Z=np.meshgrid(np.arange(x0,x1+1,st),np.arange(z0,z1+1,st)); return sample(X.astype(float),Z.astype(float),H)
near=grid(X0,X1,Z0,Z1,20); far=grid(-16000,12400,-11600,11600,200)
# the plaza of the City Gate is level
GX,GZ=-4511,2683
_x,_z=np.meshgrid(np.arange(X0,X1+1,20),np.arange(Z0,Z1+1,20)); _d=np.hypot(_x-GX+5,_z-GZ-3); _m=near[_d<40].mean(); print('plaza spread',np.ptp(near[_d<40])); _k=np.clip((78-_d)/30,0,1); near=near*(1-_k)+_m*_k
BASE=float(near.min())
print('near',near.shape,near.min(),near.max(),'far',far.shape)
q=lambda a:np.clip(np.round((a-BASE)*50+5000),0,65535).astype('<u2')
open(O+'/terrain.bin','wb').write(q(near).tobytes()+q(far).tobytes())
NW=near.shape[1]
def hy(x,z):
    u=min(max((x-X0)/20,0),near.shape[1]-1.001); v=min(max((z-Z0)/20,0),near.shape[0]-1.001); i=int(u);j=int(v);u-=i;v-=j
    return near[j,i]*(1-u)*(1-v)+near[j,i+1]*u*(1-v)+near[j+1,i]*(1-u)*v+near[j+1,i+1]*u*v-BASE

# ---------- helpers ----------
def pts(g): return [xz(p['lat'],p['lon']) for p in g if p]
def area(p): return sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p)))/2
def cen(p): return sum(a for a,_ in p)/len(p), sum(b for _,b in p)/len(p)
def rings(e):
    if e['type']=='way': return [pts(e['geometry'])] if 'geometry' in e else []
    seg=[pts(m['geometry']) for m in e.get('members',[]) if m.get('role')=='outer' and 'geometry' in m]; out=[]
    while seg:
        c=seg.pop(0); go=True
        while go and math.dist(c[0],c[-1])>.05:
            go=False
            for i,s in enumerate(seg):
                if math.dist(c[-1],s[0])<.05: c+=s[1:]
                elif math.dist(c[-1],s[-1])<.05: c+=s[::-1][1:]
                elif math.dist(c[0],s[-1])<.05: c=s[:-1]+c
                elif math.dist(c[0],s[0])<.05: c=s[::-1][:-1]+c
                else: continue
                seg.pop(i); go=True; break
        out.append(c)
    return out
def simp(p,eps):
    if len(p)<3: return p
    a,b=p[0],p[-1]; dx,dz=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dz) or 1e-9
    k,m=0,0
    for i in range(1,len(p)-1):
        d=abs((p[i][0]-a[0])*dz-(p[i][1]-a[1])*dx)/L if L>1e-6 else math.dist(p[i],a)
        if d>m:k,m=i,d
    return simp(p[:k+1],eps)[:-1]+simp(p[k:],eps) if m>eps else [a,b]
inb=lambda x,z,m=0:X0+m<x<X1-m and Z0+m<z<Z1-m

# ---------- roads ----------
SP={'motorway':(11.5,5),'trunk':(11,5),'primary':(10.5,4),'secondary':(9,3),'tertiary':(8,3),'motorway_link':(6,3),'trunk_link':(6,3),'primary_link':(5.5,3),'secondary_link':(5.5,2),'tertiary_link':(5.5,2),'unclassified':(7,2),'residential':(6.5,2),'living_street':(6,2),'service':(4.2,1),'pedestrian':(5,0),'footway':(2,0),'path':(1.4,0),'track':(3,0)}
names=[''];nid={'':0}
def name(s):
    s=(s or '').strip()
    if s not in nid: nid[s]=len(names); names.append(s)
    return nid[s]
FIX={'Matama Avenue':'Maitama Avenue'}
node={}; ways=[]
for e in els:
    t=e.get('tags',{}); h=t.get('highway')
    if e['type']!='way' or h not in SP or t.get('area')=='yes' or 'geometry' not in e: continue
    g=pts(e['geometry']); ns=e['nodes']
    if len(g)!=len(ns) or t.get('tunnel') in('yes','building_passage') : continue
    if not any(inb(*p,60) for p in g): continue
    w,c=SP[h]; ow=t.get('oneway')
    if h=='motorway': ow=ow or 'yes'
    if t.get('junction')=='roundabout': ow='yes'
    if ow=='-1': g=g[::-1];ns=ns[::-1];ow='yes'
    one=ow=='yes'
    if not one and h in('motorway','trunk','primary'): w=12
    if t.get('lanes','').isdigit() and c>1: w=max(w if not one else 0,3.5*int(t['lanes'])+.5)
    br=t.get('bridge')=='yes'; lay=max(1,int(t.get('layer','1') or 1)) if br else 0
    for p,k in zip(g,ns): node[k]=p
    ways.append(dict(n=ns,w=w,c=c,one=one,br=br,lay=lay,nm=name(FIX.get(t.get('name'),t.get('name')))))
adj=collections.defaultdict(list); deg=collections.Counter()
for w in ways:
    for a,b in zip(w['n'],w['n'][1:]):
        d=math.dist(node[a],node[b]); adj[a].append((b,d)); adj[b].append((a,d))
        if w['c']>=1: deg[a]+=1;deg[b]+=1
off={}; pq=[]
for w in ways:
    if w['br']:
        for k in w['n']: off[k]=max(off.get(k,0),6.4*w['lay'])
# short culverts are not flyovers: only lift a bridge that crosses another road or is long
cell=collections.defaultdict(list)
for w in ways:
    if w['br'] or w['c']<1: continue
    for a,b in zip(w['n'],w['n'][1:]):
        A,B=node[a],node[b]
        for i in range(int(min(A[0],B[0])//60),int(max(A[0],B[0])//60)+1):
            for j in range(int(min(A[1],B[1])//60),int(max(A[1],B[1])//60)+1): cell[i,j].append((A,B,a,b))
def cross(A,B,C,D):
    f=lambda p,q,r:(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
    return f(A,B,C)*f(A,B,D)<0 and f(C,D,A)*f(C,D,B)<0
off={}
for w in ways:
    if not w['br']: continue
    hit=False
    for a,b in zip(w['n'],w['n'][1:]):
        A,B=node[a],node[b]
        for i in range(int(min(A[0],B[0])//60),int(max(A[0],B[0])//60)+1):
            for j in range(int(min(A[1],B[1])//60),int(max(A[1],B[1])//60)+1):
                hit=hit or any(cross(A,B,s[0],s[1]) for s in cell[i,j])
    w['lift']=hit and w['c']>0
    if w['lift']:
        for k in w['n']: off[k]=max(off.get(k,0),6.4*w['lay'])
print('flyovers',sum(w.get('lift',False) for w in ways))
pq=[(-v,k) for k,v in off.items()]; heapq.heapify(pq)
while pq:
    v,k=heapq.heappop(pq); v=-v
    if v<off.get(k,0)-1e-6: continue
    for b,d in adj[k]:
        nv=v-d*.055
        if nv>off.get(b,0)+.01: off[b]=nv; heapq.heappush(pq,(-nv,b))
buf=bytearray(); recs=0; raster=[]
for w in ways:
    P=[(*node[k],off.get(k,0),1 if deg[k]>=3 else 0) for k in w['n']]
    Q=[P[0]]
    for p in P[1:]:
        a=Q[-1]
        if math.dist(a[:2],p[:2])<.4 and p is not P[-1]: continue
        # a ramp tail that dies between nodes still needs a vertex where it meets the ground
        Q.append(p)
    if len(Q)<2: continue
    # round off corners so bends do not look like folded paper
    C=[Q[0]]
    for i in range(1,len(Q)-1):
        a,p,b=Q[i-1],Q[i],Q[i+1]; la,lb=math.dist(a[:2],p[:2]),math.dist(p[:2],b[:2])
        t=abs(math.degrees(math.atan2((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]),(p[0]-a[0])*(b[0]-p[0])+(p[1]-a[1])*(b[1]-p[1]))))
        if p[3] or t<5 or t>100 or w['c']==0: C.append(p); continue
        d=min(la*.48,lb*.48,16); m=lambda q,l:[p[k]+(q[k]-p[k])*d/l for k in range(3)]; A,B_=m(a,la),m(b,lb); n_=2 if t<14 else 4
        for k in range(n_+1):
            s=k/n_; C.append(tuple((1-s)**2*A[j]+2*s*(1-s)*p[j]+s*s*B_[j] for j in range(3))+(0,))
    Q=C+[Q[-1]]
    raster.append((w,[q[:2] for q in Q]))
    buf+=struct.pack('<HBBHH',len(Q),w['c'],(1 if w['one'] else 0)|(2 if w.get('lift') else 0),int(w['w']*10),w['nm'])
    for x,z,o,j in Q: buf+=struct.pack('<hhH',*(max(-32767,min(32767,round(v*SC))) for v in(x-CX,z)),int(round(o*100))|(j<<15))
    recs+=1
open(O+'/roads.bin','wb').write(struct.pack('<I',recs)+buf); print('roads',recs,len(buf))

# road / building occupancy raster (1 m) for fences and trees
OW,OH=X1-X0,Z1-Z0
occ=Image.new('L',(OW,OH),0); dr=ImageDraw.Draw(occ); P=lambda p:[(a-X0,b-Z0) for a,b in p]
for w,g in raster:
    dr.line(P(g),fill=1,width=int(w['w']+(3 if w['c']>1 else 1)),joint='curve')

# ---------- buildings ----------
LM={ # hand-built in src/landmarks.js, so the plain footprint is dropped
 'Abuja National Mosque','Abuja Velodrome','Millennium Tower','Nigerian Senate','Nigerian House of Representatives','National Assembly Service Commission','Nigerian National Petroleum Cooperation Towers','World Trade Centre, Abuja'}
B=[]; seen=set(); lm={}
drop_near=[(xz(9.05175,7.49475),62),(xz(9.0602,7.48979),75)]
CBD=xz(9.0525,7.4880)
rnd=random.Random(7)
for e in els:
    t=e.get('tags',{})
    if 'building' not in t or t['building'] in('roof','no') : continue
    nm=t.get('name','')
    if nm in('Quronickelodeon Izon',): nm=''                 # not a place
    for r in rings(e):
        if len(r)>1 and math.dist(r[0],r[-1])<.05: r=r[:-1]
        if len(r)<3: continue
        x,z=cen(r)
        if not inb(x,z,30): continue
        if nm in LM: lm.setdefault(nm,[]).append([[round(a,1),round(b,1)] for a,b in r]); continue
        if any(math.dist((x,z),c)<rr for c,rr in drop_near): continue
        r=simp(r+[r[0]],.35)[:-1]
        A=area(r)
        if abs(A)<14 or len(r)<3: continue
        if A>0: r=r[::-1]
        A=abs(A); key=(round(x),round(z))
        if key in seen: continue
        seen.add(key)
        lv=t.get('building:levels','').split(';')[0]; lv=int(lv) if lv.isdigit() else 0
        try: ht=float(t.get('height','0').split()[0])
        except: ht=0
        d=math.dist((x,z),CBD); k=t['building']; named=bool(nm); rn=rnd.random()
        off_=k in('office','commercial','hotel','hospital','retail','public') or re.search('Ministry|Bank|Plaza|House|Hotel|Commission|Mall|Tower|Federal|National|Secretariat|Embassy|Suites',nm)
        if ht: hgt=ht
        elif lv: hgt=lv*3.4+.8
        elif nm=='Ship House': hgt=34
        elif d<1500 and A>500: hgt=3.5*round(3+rn*rn*7+(2 if named else 0))+1
        elif off_ and A>350: hgt=3.5*round(3+rn*4)+1
        elif A>1500: hgt=3.5*round(1.6+rn*2.6)+1
        elif A>420: hgt=3.4*round(1.6+rn*2)+.6
        elif A>110: hgt=3.3*(2 if rn<.62 else 1)+.5
        else: hgt=3.1
        if nm=='Ship House': hgt=34
        glass=(d<1700 and A>450 and hgt>13 and rnd.random()<.5) or 'World Trade' in nm or nm.startswith('Tower ')
        style=2 if glass else 1 if (hgt>11 or A>700 or off_) else 0
        if k in('retail','commercial') and hgt<16: style=3
        B.append((r,hgt,style,name(nm),A)); dr.polygon(P(r),fill=2)
# ---------- keep every building off the roads ----------
# Mapped footprints and road widths come from different surveys, so some overlap. Slice off the strip that stands in the road;
# if too little would be left, slide the building back; if that fails too, leave it out.
SEG=[]; SH=collections.defaultdict(list)
for w,g in raster:
    if w['c']<1: continue
    hw=w['w']/2+(3.0 if w['c']>1 else .9)
    for a,c in zip(g,g[1:]):
        l=math.dist(a,c)
        if l<.05: continue
        i=len(SEG); SEG.append((*a,*c,hw))
        for X_ in range(int((min(a[0],c[0])-hw)//40),int((max(a[0],c[0])+hw)//40)+1):
            for Z_ in range(int((min(a[1],c[1])-hw)//40),int((max(a[1],c[1])+hw)//40)+1): SH[X_,Z_].append(i)
SEG=np.array(SEG)
def near_segs(r,pad=0):
    x0,x1=min(p[0] for p in r)-pad,max(p[0] for p in r)+pad; z0,z1=min(p[1] for p in r)-pad,max(p[1] for p in r)+pad; q=set()
    for X_ in range(int(x0//40),int(x1//40)+1):
        for Z_ in range(int(z0//40),int(z1//40)+1): q.update(SH.get((X_,Z_),()))
    if not q: return None
    s=SEG[sorted(q)]; k=(np.maximum(s[:,0],s[:,2])+s[:,4]>x0)&(np.minimum(s[:,0],s[:,2])-s[:,4]<x1)&(np.maximum(s[:,1],s[:,3])+s[:,4]>z0)&(np.minimum(s[:,1],s[:,3])-s[:,4]<z1)
    return s[k] if k.any() else None
def edge(r,step=1.):
    o=[]
    for a,c in zip(r,r[1:]+r[:1]):
        n_=max(1,int(math.dist(a,c)/step)); o+=[(a[0]+(c[0]-a[0])*i/n_,a[1]+(c[1]-a[1])*i/n_) for i in range(n_)]
    return np.array(o)
def inside(r,P_):
    q=np.array(r); ax,az=q[:,0],q[:,1]; bx,bz=np.roll(ax,-1),np.roll(az,-1); x,z=P_[:,:1],P_[:,1:]
    with np.errstate(divide='ignore',invalid='ignore'): c=((az>z)!=(bz>z))&(x<(bx-ax)*(z-az)/(bz-az)+ax)
    return c.sum(1)%2==1
def worst(r):
    """deepest intrusion into a road: (metres, segment) or None"""
    s=near_segs(r)
    if s is None: return None
    E=edge(r); ax,az,bx,bz,hw=s.T; dx,dz=bx-ax,bz-az; L2=dx*dx+dz*dz
    t=np.clip(((E[:,:1]-ax)*dx+(E[:,1:]-az)*dz)/L2,0,1); d=hw-np.hypot(E[:,:1]-ax-t*dx,E[:,1:]-az-t*dz); m=d.max(0)
    for i in range(len(s)):
        k=np.linspace(0,1,max(2,int(math.sqrt(L2[i])/2)+1)); 
        if inside(r,np.c_[ax[i]+dx[i]*k,az[i]+dz[i]*k]).any(): m[i]+=hw[i]
    i=int(m.argmax()); return (float(m[i]),s[i]) if m[i]>.15 else None
def chop(r,s,side):
    ax,az,bx,bz,hw=s; l=math.hypot(bx-ax,bz-az); nx,nz=-(bz-az)/l*side,(bx-ax)/l*side; f=lambda p:(p[0]-ax)*nx+(p[1]-az)*nz-hw-.05; o=[]
    for a,c in zip(r,r[1:]+r[:1]):
        fa,fc=f(a),f(c)
        if fa>=0: o.append(a)
        if (fa>=0)!=(fc>=0): t=fa/(fa-fc); o.append((a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t))
    u=[]
    for p in o:
        if not u or math.dist(u[-1],p)>.3: u.append(p)
    if len(u)>1 and math.dist(u[0],u[-1])<=.3: u.pop()
    return u
def clear(r):
    A0=abs(area(r)); q=list(r)
    for _ in range(14):
        w=worst(q)
        if not w: return q,'cut'
        c=[u for u in(chop(q,w[1],1),chop(q,w[1],-1)) if len(u)>2]; q=max(c,key=lambda u:abs(area(u))) if c else []
        if len(q)<3 or abs(area(q))<max(14,.5*A0): break
    q=list(r)
    for _ in range(16):
        w=worst(q)
        if not w:
            if math.dist(cen(q),cen(r))<14 and not any(px[int(x-X0),int(z-Z0)]==2 for x,z in edge(q,2.) if 0<=x-X0<OW and 0<=z-Z0<OH): return q,'moved'
            break
        ax,az,bx,bz,hw=w[1]; l=math.hypot(bx-ax,bz-az); nx,nz=-(bz-az)/l,(bx-ax)/l; g=cen(r); s_=1 if (g[0]-ax)*nx+(g[1]-az)*nz>0 else -1; m_=min(w[0],4)+.1; q=[(x+nx*s_*m_,z+nz*s_*m_) for x,z in q]
    return None,'left out'
bad=[i for i,b_ in enumerate(B) if worst(b_[0])]; tally=collections.Counter(); badset=set(bad)
occ=Image.new('L',(OW,OH),0); dr=ImageDraw.Draw(occ); px=occ.load()
for w,g in raster: dr.line(P(g),fill=1,width=int(w['w']+(3 if w['c']>1 else 1)),joint='curve')
for i,b_ in enumerate(B):
    if i not in badset: dr.polygon(P(b_[0]),fill=2)
for i in bad:
    r,k=clear(B[i][0]); tally[k]+=1
    if r is None: 
        if B[i][3]: tally['named left out']+=1
        B[i]=None; continue
    if area(r)>0: r=r[::-1]
    B[i]=(r,*B[i][1:4],abs(area(r))); dr.polygon(P(r),fill=2)
B=[b_ for b_ in B if b_]; print('buildings that stood in a road:',len(bad),dict(tally),'still in a road:',sum(1 for b_ in B if worst(b_[0])))
# Wuse Market is mapped only as an outline: fill it with rows of lock-up stalls
for e in els:
    if e.get('tags',{}).get('name')!='Wuse Market' or e['type']!='way': continue
    r=pts(e['geometry']); L=max(range(len(r)-1),key=lambda i:math.dist(r[i],r[i+1])); a,c=r[L],r[L+1]; l=math.dist(a,c); ux,uz=(c[0]-a[0])/l,(c[1]-a[1])/l
    m=Image.new('L',(OW,OH),0); ImageDraw.Draw(m).polygon(P(r),fill=1); m=np.asarray(m); oc=np.asarray(occ); U=[x*ux+z*uz for x,z in r]; V=[-x*uz+z*ux for x,z in r]; k0=len(B); v=min(V)+4
    while v<max(V)-9:
        u=min(U)+3
        while u<max(U)-16:
            w_=rnd.choice((9,12,15)); q=[(uu*ux-vv*uz,uu*uz+vv*ux) for uu,vv in((u,v),(u+w_,v),(u+w_,v+6.5),(u,v+6.5))]
            if all(m[int(z-Z0),int(x-X0)] and not oc[int(z-Z0),int(x-X0)] for x,z in q+[cen(q)]) and not worst(q):
                if area(q)>0: q=q[::-1]
                B.append((q,rnd.choice((3.2,3.2,3.6,6.6)),3,0,w_*6.5)); dr.polygon(P(q),fill=2)
            u+=w_+(5 if rnd.random()<.25 else .6)
        v+=11.5
    print('market stalls',len(B)-k0)
# Two markets are only a dot on the map: rows of stalls on the open ground behind the road they stand on (size and layout are estimates)
def market(x,z,w,d,what):
    a=min((s for s in SEG if s[4]>5.9),key=lambda s:min(math.dist((x,z),(s[0]+(s[2]-s[0])*k/8,s[1]+(s[3]-s[1])*k/8)) for k in range(9)))
    l=math.hypot(a[2]-a[0],a[3]-a[1]); ux,uz=(a[2]-a[0])/l,(a[3]-a[1])/l; t=(x-a[0])*ux+(z-a[1])*uz; fx,fz=a[0]+ux*t,a[1]+uz*t; best=None
    for s_ in(1,-1):
        nx,nz=-uz*s_,ux*s_; oc=np.asarray(occ); L_=[]; v=a[4]+27; row=0
        while v<a[4]+27+d:
            u=-w/2
            while u<w/2:
                w_=(9,12,15)[(row*7+int(u))%3]; q=[(fx+ux*uu+nx*vv,fz+uz*uu+nz*vv) for uu,vv in((u,v),(u+w_,v),(u+w_,v+6.5),(u,v+6.5))]
                if all(not oc[int(zz-Z0),int(xx-X0)] for xx,zz in q+[cen(q)]) and not worst(q): L_.append(q)
                u+=w_+(5 if (row+int(u))%4==0 else .6)
            v+=6.5+(4.2 if row%2 else 6.5); row+=1
        if best is None or len(L_)>len(best): best=L_
    for q in best:
        if area(q)>0: q=q[::-1]
        B.append((q,rnd.choice((3.2,3.2,3.6,6.6)),3,0,abs(area(q)))); dr.polygon(P(q),fill=2)
    print(what,'stalls',len(best))
market(-5865,-991,170,95,'Utako'); market(-3681,-2938,120,62,'Mabushi')
b=bytearray(struct.pack('<I',len(B)))
for r,h,s,nm,A in B:
    b+=struct.pack('<BBHH',min(len(r),255),s,int(h*10),nm)
    for x,z in r[:255]: b+=struct.pack('<hh',round((x-CX)*SC),round(z*SC))
open(O+'/buildings.bin','wb').write(b); print('buildings',len(B),len(b))

# ---------- compound walls ----------
o=np.asarray(occ).copy(); F=bytearray(); fc=0
def free(ax,az,bx,bz,skip):
    m=max(2,int(math.dist((ax,az),(bx,bz))/1.0))
    for i in range(m+1):
        x=int(ax+(bx-ax)*i/m-X0); z=int(az+(bz-az)*i/m-Z0)
        if not(0<=x<OW and 0<=z<OH) or o[z,x]: return False
    return True
for r,h,s,nm,A in B:
    if s!=0 or A<110 or A>420: continue
    L=max(range(len(r)),key=lambda i:math.dist(r[i],r[(i+1)%len(r)])); a,c=r[L],r[(L+1)%len(r)]; l=math.dist(a,c); ux,uz=(c[0]-a[0])/l,(c[1]-a[1])/l
    U=[x*ux+z*uz for x,z in r]; V=[-x*uz+z*ux for x,z in r]; g=rnd.uniform(4,6.5)
    u0,u1,v0,v1=min(U)-g,max(U)+g,min(V)-g,max(V)+g; f=lambda u,v:(u*ux-v*uz,u*uz+v*ux); C=[f(u0,v0),f(u1,v0),f(u1,v1),f(u0,v1)]
    for i in range(4):
        p,qq=C[i],C[(i+1)%4]; D=math.dist(p,qq); k=max(2,int(D/4)); run=None
        gate=rnd.randrange(k) if i==rnd.randrange(4) else -1
        for j in range(k+1):
            A_=(p[0]+(qq[0]-p[0])*j/k,p[1]+(qq[1]-p[1])*j/k); B_=(p[0]+(qq[0]-p[0])*(j+1)/k,p[1]+(qq[1]-p[1])*(j+1)/k)
            ok=j<k and j!=gate and free(*A_,*B_,0)
            if ok and run is None: run=A_
            if not ok and run is not None:
                if math.dist(run,A_)>3 and inb(*run,30) and inb(*A_,30):
                    F+=struct.pack('<hhhh',*(round(v*SC) for v in(run[0]-CX,run[1],A_[0]-CX,A_[1]))); fc+=1
                    n_=int(math.dist(run,A_)); 
                    for q_ in range(1,n_): 
                        X_=int(run[0]+(A_[0]-run[0])*q_/n_-X0); Z_=int(run[1]+(A_[1]-run[1])*q_/n_-Z0); o[Z_,X_]=3
                run=None
open(O+'/fences.bin','wb').write(struct.pack('<I',fc)+F); print('fences',fc)

# ---------- ground cover (4 m) : R green, G paved/built, B rock ----------
st=4; G=[Image.new('L',(OW//st,OH//st),v) for v in(112,0,0)]; D=[ImageDraw.Draw(i) for i in G]; T=lambda p:[((a-X0)/st,(b-Z0)/st) for a,b in p]
water=[]; woods=[]; 
def paint(i,r,v): D[i].polygon(T(r),fill=v)
order=[('landuse',{'residential':(0,120),'commercial':(1,110),'retail':(1,130),'industrial':(1,90),'construction':(0,15),'brownfield':(0,30),'military':(0,130)}),('natural',{'scrub':(0,190),'grassland':(0,205),'wood':(0,235)}),('landuse',{'grass':(0,230),'forest':(0,240),'recreation_ground':(0,220)}),('leisure',{'park':(0,235),'garden':(0,240),'golf_course':(0,245),'pitch':(0,215)})]
for key,m in order:
    for e in els:
        t=e.get('tags',{}); v=t.get(key)
        if v in m and 'building' not in t:
            for r in rings(e):
                if len(r)>2:
                    paint(*[m[v][0],r,m[v][1]])
                    if v in('wood','forest','park','garden','scrub'): woods.append((r,v))
for e in els:
    t=e.get('tags',{})
    for r in rings(e):
        if len(r)<3: continue
        if t.get('name')=='National Arboretum': paint(0,r,225); woods.append((r,'scrub'))
        if t.get('natural')=='bare_rock': paint(2,r,255)
        if t.get('natural')=='water' or t.get('leisure')=='swimming_pool':
            r=simp(r,.5); r=r[:-1] if math.dist(r[0],r[-1])<.1 else r
            if len(r)>2 and all(inb(*p) for p in r): water.append(dict(p=[[round(a,1),round(b,1)] for a,b in r],pool=int('leisure' in t),y=round(min(hy(*p) for p in r),2)))
        if t.get('amenity')=='parking': paint(1,r,235)
for r,h,s,nm,A in B: paint(1,r,200)
paint(0,[(GX-4+math.cos(k/20*math.pi)*62,GZ+2+math.sin(k/20*math.pi)*62) for k in range(40)],235)   # lawn round the City Gate
for w,g in raster:
    if w['c']>0: D[1].line(T(g),fill=150,width=max(1,int((w['w']+4)/st)))
G=[G[0].filter(ImageFilter.GaussianBlur(2)),G[1].filter(ImageFilter.GaussianBlur(1.6)),G[2].filter(ImageFilter.GaussianBlur(5))]
Image.merge('RGB',G).save(O+'/ground.jpg',quality=88)

# ---------- trees : x,z, kind (0 broad, 1 palm, 2 flame, 3 bush), size ----------
for e in els:                                           # keep trees out of water, courts and rock
    t=e.get('tags',{})
    if t.get('natural') in('water','bare_rock') or t.get('leisure') in('pitch','swimming_pool','track') or t.get('amenity')=='parking':
        for r in rings(e):
            if len(r)>2:
                im=Image.new('L',(OW,OH),0) if False else None
                a=P(r); x0=int(max(0,min(p[0] for p in a)));x1=int(min(OW-1,max(p[0] for p in a)));z0=int(max(0,min(p[1] for p in a)));z1=int(min(OH-1,max(p[1] for p in a)))
                if x1<=x0 or z1<=z0: continue
                m=Image.new('L',(x1-x0+1,z1-z0+1),0); ImageDraw.Draw(m).polygon([(p[0]-x0,p[1]-z0) for p in a],fill=1); o[z0:z1+1,x0:x1+1][np.asarray(m)>0]=4
_j,_i=np.ogrid[0:OH,0:OW]; o[(_i+X0-GX+4)**2+(_j+Z0-GZ-2)**2<40**2]=4   # no trees at the City Gate
TR=[]; tc=collections.defaultdict(list)
def tree(x,z,k,s,gap=4):
    if not inb(x,z,20): return
    i,j=int(x-X0),int(z-Z0)
    if o[max(0,j-1):j+2,max(0,i-1):i+2].any(): return
    c=(int(x//8),int(z//8))
    for a in(-1,0,1):
        for b_ in(-1,0,1):
            for t in tc[c[0]+a,c[1]+b_]:
                if (t[0]-x)**2+(t[1]-z)**2<gap*gap: return
    tc[c].append((x,z)); TR.append((x,z,k,s))
for e in els:
    if e['type']=='node' and e.get('tags',{}).get('natural')=='tree': tree(*xz(e['lat'],e['lon']),0,rnd.uniform(.8,1.2),2)
PALM={'Constitution Avenue','Independence Avenue','Shehu Shagari Way','Aso Drive'}
for w,g in raster:
    if w['c']<2: continue
    palm=names[w['nm']] in PALM; stp=15 if w['c']>=3 else 23; dist=rnd.random()*stp
    for a,c in zip(g,g[1:]):
        L=math.dist(a,c)
        if L<.1: continue
        ux,uz=(c[0]-a[0])/L,(c[1]-a[1])/L
        while dist<L:
            for sd in(-1,1):
                if rnd.random()<(.75 if palm else .5):
                    of=(w['w']/2+rnd.uniform(3,4.6))*sd; k=1 if palm and rnd.random()<.8 else 2 if rnd.random()<.09 else 0
                    tree(a[0]+ux*dist-uz*of,a[1]+uz*dist+ux*of,k,rnd.uniform(.7,1.2),5)
            dist+=stp*rnd.uniform(.8,1.25)
        dist-=L
for r,h,s,nm,A in B:                                    # compound trees
    if s==0 and A>90 and rnd.random()<.75:
        x,z=cen(r); q_=math.sqrt(A)*.75+3; a=rnd.uniform(0,6.283); tree(x+math.cos(a)*q_,z+math.sin(a)*q_,rnd.choices((0,1,2,3),(70,12,7,11))[0],rnd.uniform(.5,1.05),4)
for r,v in woods:
    A=abs(area(r)); den={'wood':1/75,'forest':1/75,'park':1/260,'garden':1/200,'scrub':1/330}[v]; xs_=[p[0] for p in r]; zs_=[p[1] for p in r]
    m=Image.new('1',(int(max(xs_)-min(xs_))+2,int(max(zs_)-min(zs_))+2)); ImageDraw.Draw(m).polygon([(p[0]-min(xs_),p[1]-min(zs_)) for p in r],fill=1); m=np.asarray(m)
    for _ in range(int(m.size*den)):
        x=rnd.random()*(m.shape[1]-1); z=rnd.random()*(m.shape[0]-1)
        if m[int(z),int(x)]: tree(x+min(xs_),z+min(zs_),rnd.choices((0,1,2,3),(66,4,4,26) if v!='scrub' else (45,2,2,51))[0],rnd.uniform(.7,1.35))
for _ in range(26000*(X1-X0)//10000):                                   # loose savannah scatter
    tree(rnd.uniform(X0,X1),rnd.uniform(Z0,Z1),rnd.choices((0,1,2,3),(48,4,3,45))[0],rnd.uniform(.5,1.1),7)
open(O+'/trees.bin','wb').write(struct.pack('<I',len(TR))+b''.join(struct.pack('<hhBB',round((x-CX)*SC),round(z*SC),k,int(s*100)) for x,z,k,s in TR)); print('trees',len(TR))

# ---------- the rest ----------
areas=[dict(n='Three Arms Zone',p=[2300,-880]),dict(n='Area 1',p=[-2080,3230]),dict(n='Berger',p=[-4205,-810])]+[dict(n=e['tags']['name'] if 'Business' in e['tags']['name'] else re.sub(' District$','',e['tags']['name']),p=[round(v) for v in xz(e['lat'],e['lon'])]) for e in els if e['type']=='node' and e['tags'].get('place') in('suburb','district')]
stad=[[[round(a,1),round(b_,1)] for a,b_ in simp(r,.5)] for e in els if e.get('id')==13989805 for r in rings(e)]
json.dump(dict(base=round(BASE,2),lat0=LAT0,lon0=LON0,kx=KX,kz=KZ,box=[X0,X1,Z0,Z1],near=[near.shape[1],near.shape[0],20],far=[far.shape[1],far.shape[0],200,-16000,-11600],pos=[CX,SC],names=names,areas=areas,water=water,landmarks=lm,stadium=stad),open(O+'/city.json','w'),ensure_ascii=False,separators=(',',':'))
for k,v in lm.items(): print(k,[ (len(r),[round(q) for q in cen(r)],round(abs(area(r)))) for r in v])
print('water',len(water)); 

# ---------- traffic lights west of the first map (signals.json was made by hand for the older city) ----------
sg=json.load(open(O+'/signals.json')); edge=-4950
for k,v in(('signals','traffic_signals'),('crossings','crossing')):
    sg[k]=[p for p in sg[k] if p[0]>edge]+[[round(q,1) for q in xz(e['lat'],e['lon'])] for e in els if e['type']=='node' and e.get('tags',{}).get('highway')==v and X0+60<xz(e['lat'],e['lon'])[0]<=edge and Z0+60<xz(e['lat'],e['lon'])[1]<Z1-60]
    print(k,len(sg[k]))
json.dump(sg,open(O+'/signals.json','w'),separators=(',',':'))
