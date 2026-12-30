"""Add poses to tools/source/people.bin after build_people.py (then run pack_people.py): prayer, sitting, clapping, worship, calling, scrubbing, dancing, football.
python3 tools/add_poses.py   (safe to run again: it replaces what it added). Needs numpy only: the joints are worked out from the walk itself."""
import json,struct,numpy as np
F='tools/source/people.bin';d=open(F,'rb').read();L=struct.unpack('<I',d[:4])[0];H=json.loads(d[4:4+L]);blob=d[4+L:];BASE=H['sex'][0]['frames']+1+H['run']+2
B=['Pelvis','Spine','Spine1','Spine2','Neck','Head']+[f'{s} {b}' for s in 'LR' for b in('Clavicle','UpperArm','Forearm','Hand','Thigh','Calf','Foot','Toe0')]
PAR={'Spine':'Pelvis','Spine1':'Spine','Spine2':'Spine1','Neck':'Spine2','Head':'Neck'}
for s in 'LR':PAR.update({f'{s} Clavicle':'Neck',f'{s} UpperArm':f'{s} Clavicle',f'{s} Forearm':f'{s} UpperArm',f'{s} Hand':f'{s} Forearm',f'{s} Thigh':'Pelvis',f'{s} Calf':f'{s} Thigh',f'{s} Foot':f'{s} Calf',f'{s} Toe0':f'{s} Foot'})
def rot(ax,a):
    a=np.radians(a);c,s=np.cos(a),np.sin(a);return np.array({'x':((1,0,0),(0,c,-s),(0,s,c)),'y':((c,0,s),(0,1,0),(-s,0,c)),'z':((c,-s,0),(s,c,0),(0,0,1))}[ax],float)
X=lambda a:rot('x',a);Y=lambda a:rot('y',a);Z=lambda a:rot('z',a)
def slerp(A,B_,t):
    R=A.T@B_;c=np.clip((np.trace(R)-1)/2,-1,1);a=np.arccos(c)
    if a<1e-5:return A
    k=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])/(2*np.sin(a));K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]);return A@(np.eye(3)+np.sin(a*t)*K+(1-np.cos(a*t))*K@K)
# Every pose names the direction of a part in the world (x: tipping forward is plus; arms and legs hang down, so forward is minus). What is left out follows its parent.
def both(f):
    o={}
    for s,m in(('L',1),('R',-1)):o.update({f'{s} {k}':v for k,v in f(m).items()})
    return o
STAND={'Pelvis':X(0),**both(lambda m:{'UpperArm':X(0),'Forearm':X(0),'Thigh':X(0),'Calf':X(0),'Foot':X(0)})}
fold=lambda m:{'UpperArm':Z(m*12)@X(12),'Forearm':Y(-m*52)@X(-68),'Hand':Y(-m*62)@X(-78)}
QIYAM={**STAND,'Head':X(16),**both(fold)}
RUKU={'Pelvis':X(66),'Spine':X(74),'Spine2':X(80),'Neck':X(78),'Head':X(70),**both(lambda m:{'UpperArm':Z(m*5)@X(-12),'Forearm':X(-4),'Hand':X(-20),'Thigh':X(8),'Calf':X(4),'Foot':X(0)})}
KNEEL={'Pelvis':X(22),'Spine':X(20),'Neck':X(14),'Head':X(16),**both(lambda m:{'UpperArm':X(-18),'Forearm':X(-36),'Thigh':X(-28),'Calf':X(103),'Foot':X(74),'Toe0':X(20)})}
SUJOOD={'Pelvis':X(100),'Spine':X(106),'Spine1':X(112),'Spine2':X(116),'Neck':X(110),'Head':X(104),**both(lambda m:{'UpperArm':Z(m*55)@X(-10),'Forearm':Y(-m*35)@X(-62),'Hand':X(-88),'Thigh':X(-2),'Calf':X(105),'Foot':X(76),'Toe0':X(8)})}
JULUS={'Pelvis':X(4),'Spine':X(6),'Neck':X(12),'Head':X(24),**both(lambda m:{'UpperArm':Z(m*5)@X(-16),'Forearm':Y(-m*8)@X(-58),'Hand':X(-84),'Thigh':Y(m*9)@X(-84),'Calf':X(88),'Foot':X(118),'Toe0':X(118)})}
SEAT=lambda lean=0:{'Pelvis':X(-4+lean),'Spine':X(lean),'Neck':X(6),'Head':X(4),**both(lambda m:{'UpperArm':Z(m*7)@X(-22),'Forearm':Y(-m*12)@X(-66),'Hand':X(-86),'Thigh':Y(m*9)@X(-86),'Calf':X(31),'Foot':X(6)})}
EAT={**SEAT(9),'R UpperArm':Z(-20)@X(-46),'R Forearm':Y(26)@X(-142),'R Hand':Y(26)@X(-150),'Head':X(14)}
def clap(w):return{**STAND,'Pelvis':Y(3-w*.1),**both(lambda m:{'UpperArm':Z(m*16)@X(-24),'Forearm':Y(-m*(30-w))@X(-104),'Hand':Y(-m*(20-w*.4))@X(-112),'Thigh':X(0),'Calf':X(0),'Foot':X(0)})}
def praise(q):return{**STAND,'Spine1':Z(q*5),'Neck':Z(q*4)@X(-10),'Head':Z(q*3)@X(-16),**both(lambda m:{'UpperArm':Z(m*30+q*6)@X(-138),'Forearm':Z(m*12+q*8)@X(-166),'Hand':Z(q*8)@X(-172),'Thigh':X(0),'Calf':X(0),'Foot':X(0)})}
def call(q):return{**STAND,'Spine2':Y(8*q),'R UpperArm':Z(-26)@X(-128),'R Forearm':Z(26*q)@X(-168),'R Hand':Z(34*q)@X(-176),'L UpperArm':Z(26)@X(12),'L Forearm':Y(-40)@X(-60)}
def scrub(q):return{'Pelvis':X(30)@Y(q*6),'Spine':X(38)@Y(q*8),'Neck':X(30),'Head':X(22),**both(lambda m:{'UpperArm':Y(q*16)@X(-52-m*q*10),'Forearm':Y(q*22)@X(-82-m*q*8),'Hand':X(-70),'Thigh':Z(m*7)@X(-16),'Calf':X(14),'Foot':X(0)})}
def dance(q):
    o={'Pelvis':Z(q*8)@Y(q*12)@X(6),'Spine':Z(-q*3)@X(8),'Spine2':Z(-q*8)@Y(-q*14)@X(9),'Neck':Z(-q*4)@X(4),'Head':Z(q*5)@X(2)}
    for s,m in(('L',1),('R',-1)):
        u=m*q;o.update({f'{s} UpperArm':Z(m*30)@X(-34-u*22),f'{s} Forearm':Y(-m*26)@X(-98-u*20),f'{s} Hand':X(-96),f'{s} Thigh':Z(m*9)@X(-20-u*12),f'{s} Calf':X(22+u*12),f'{s} Foot':X(max(0,u)*12)})
    return o
def kick(t):# 0 leg drawn back, 1 on the ball, 2 follow through; right foot
    th,kn,ft=[(34,96,60),(-14,14,26),(-62,-34,-20)][t];return{'Pelvis':X([4,-4,-14][t])@Y([-16,0,18][t]),'Spine':X([10,6,2][t])@Y([8,0,-10][t]),'Neck':X(14),'Head':X(20),'L Thigh':X([-20,-12,-6][t]),'L Calf':X([22,16,8][t]),'L Foot':X(0),'R Thigh':X(th),'R Calf':X(kn),'R Foot':X(ft),'L UpperArm':Z(48)@X([-40,-10,24][t]),'L Forearm':Z(30)@X([-70,-40,0][t]),'R UpperArm':Z(-44)@X([30,14,-24][t]),'R Forearm':Z(-30)@X([10,-20,-60][t])}
KEEPER={'Pelvis':X(22),'Spine':X(24),'Neck':X(6),'Head':X(0),**both(lambda m:{'UpperArm':Z(m*38)@X(-30),'Forearm':Z(m*12)@X(-78),'Hand':X(-100),'Thigh':Z(m*14)@X(-38),'Calf':Z(m*4)@X(34),'Foot':X(0)})}
SPRAY={**STAND,'Spine':X(6),'Head':X(12),'R UpperArm':Z(-10)@X(-20),'R Forearm':Y(14)@X(-72),'R Hand':X(-78),'L UpperArm':Z(6)@X(-46),'L Forearm':Y(-22)@X(-80),'L Hand':X(-84)}
LINE=[(RUKU,4),(QIYAM,4),(KNEEL,4),(SUJOOD,4),(JULUS,0)];ROWS=[]# one line of movement: bow, stand, kneel, prostrate, sit back
NAMES={'bow':0,'stand':4,'kneel':8,'prostrate':12,'sit':16,'seat':17,'eat':18,'clap':19,'praise':21,'call':23,'scrub':25,'dance':27,'kick':29,'keeper':32,'spray':33}
def full(p):# world direction of every part
    G={}
    for b in B:G[b]=p[b] if b in p else (G[PAR[b]] if b in PAR else np.eye(3))
    return G
def seq():
    for i,(p,n) in enumerate(LINE):
        yield p,False
        for k in range(1,n):
            a,b=full(p),full(LINE[i+1][0]);t=k/n;yield{q:slerp(a[q],b[q],t) for q in B},False
    for p in(SEAT(),EAT):yield p,True
    for p in(clap(26),clap(-6),praise(1),praise(-1),call(1),call(-1),scrub(1),scrub(-1),dance(1),dance(-1),kick(0),kick(1),kick(2),KEEPER,SPRAY):yield p,False
out=b'';off=[]
for s in H['sex']:
    A=np.frombuffer(blob,'<f4',s['rows']*22*12,s['anim']).reshape(-1,22,3,4)[:BASE].astype(float);S=A[s['frames']];J={}
    for b,p in PAR.items():
        i,j=B.index(b),B.index(p);D=A[:,i]-A[:,j];x=np.linalg.lstsq(D[:,:,:3].reshape(-1,3),-D[:,:,3].reshape(-1),rcond=None)[0];J[b]=S[i,:,:3]@x+S[i,:,3]
    J['Pelvis']=(J['L Thigh']+J['R Thigh'])/2+[0,.05,0]
    for q in 'LR':J[f'{q} Calf'][0]=(J[f'{q} Thigh'][0]+J[f'{q} Foot'][0])/2
    # limbs are first laid straight along their axis, because the standing pose has slightly bent knees and elbows
    AL={b:np.eye(3) for b in B}
    for q in 'LR':
        for a,b in(('UpperArm','Forearm'),('Forearm','Hand'),('Thigh','Calf'),('Calf','Foot')):
            v=J[f'{q} {b}']-J[f'{q} {a}'];v/=np.linalg.norm(v);w=np.array([0,-1.,0]);c=np.cross(v,w);k=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);AL[f'{q} {a}']=np.eye(3)+k+k@k/(1+v@w)
        AL[f'{q} Hand']=AL[f'{q} Forearm']
    CLEAR={'Toe0':J['L Toe0'][1],'Calf':.065,'Foot':.075,'Hand':.045};rows=[]
    for p,seat in seq():
        G=full(p);P={}
        for b in B:P[b]=J[b].copy() if b not in PAR else P[PAR[b]]+G[PAR[b]]@AL[PAR[b]]@(J[b]-J[PAR[b]])
        fore=P['Head']+G['Head']@np.array([0,.15,.12])
        low=min([P[f'{q} {k}'][1]-c for q in 'LR' for k,c in CLEAR.items()]+[fore[1]-.02]);mv=np.array([0,-low,0.])
        if not seat:mv[2]=(J['L Toe0'][2]+J['R Toe0'][2]-P['L Toe0'][2]-P['R Toe0'][2])/2
        M=np.zeros((22,3,4),'<f4')
        for i,b in enumerate(B):g=G[b]@AL[b];M[i,:,:3]=g@S[i,:,:3];M[i,:,3]=g@(S[i,:,3]-J[b])+P[b]+mv
        rows.append(M);
        if len(rows)-1 in(0,12,16,17,19,30):print(s['frames'],[k for k,v in NAMES.items() if v==len(rows)-1],{k:(P[k]+mv).round(2).tolist() for k in('Pelvis','Head','L Hand','L Calf','L Foot','L Toe0')},'forehead',(fore+mv).round(2))
    s['rows']=BASE+len(rows);off.append(np.concatenate([A.astype('<f4'),np.array(rows)]).astype('<f4').tobytes())
# the new tables go at the end; the old ones are dropped by moving everything else down
cut=min(x['pos'] for f in H['fit'] for x in f['lod']);tab=b'';new=[]
for t in off:new.append(len(tab));tab+=t
sh=len(tab)-cut
for s,n in zip(H['sex'],new):s['anim']=n
for f in H['fit']:
    for l in f['lod']:
        for k in('pos','nor','uv','bi','bw','idx','fd'):l[k]+=sh
H['poses']={k:BASE+v for k,v in NAMES.items()};h=json.dumps(H).encode();h+=b' '*(-len(h)%4);open(F,'wb').write(struct.pack('<I',len(h))+h+tab+blob[cut:]);print('people.bin',len(tab)+len(blob)-cut,H['poses'])
