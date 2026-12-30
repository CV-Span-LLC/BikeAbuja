"""Bake the dressed crowd (outfits.py, from Microsoft Rocketbox avatars, MIT) and its walk, run and fright poses into tools/source/people.bin (then add_poses.py and pack_people.py).
blender --background --factory-startup --python tools/build_people.py -- <Rocketbox Assets dir> <out dir> <file for the cloth map>"""
import bpy,os,sys,json,struct,numpy as np
from mathutils import Matrix,Vector
A,OUT,MAP=sys.argv[sys.argv.index('--')+1:][:3];A+='/';sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import outfits as O
WHO=[('Male_Adult_15','m'),('Female_Adult_08','f')]
B=['Pelvis','Spine','Spine1','Spine2','Neck','Head']+[f'{s} {b}' for s in 'LR' for b in('Clavicle','UpperArm','Forearm','Hand','Thigh','Calf','Foot','Toe0')];B=['Bip01 '+b for b in B]
def imp(p):
    b=set(bpy.data.objects);bpy.ops.import_scene.fbx(filepath=p,use_image_search=False);n=[o for o in bpy.data.objects if o not in b]
    return next(o for o in n if o.type=='ARMATURE'),next((o for o in n if o.type=='MESH'),None)
rad=np.radians
def rot(ax,a):
    a=rad(a);c,s=np.cos(a),np.sin(a);return np.array({'x':((1,0,0),(0,c,-s),(0,s,c)),'y':((c,0,s),(0,1,0),(-s,0,c)),'z':((c,-s,0),(s,c,0),(0,0,1))}[ax],float)
PAR={'Spine':'Pelvis','Spine1':'Spine','Spine2':'Spine1','Neck':'Spine2','Head':'Neck'}
for _s in 'LR':PAR.update({f'{_s} Clavicle':'Neck',f'{_s} UpperArm':f'{_s} Clavicle',f'{_s} Forearm':f'{_s} UpperArm',f'{_s} Hand':f'{_s} Forearm',f'{_s} Thigh':'Pelvis',f'{_s} Calf':f'{_s} Thigh',f'{_s} Foot':f'{_s} Calf',f'{_s} Toe0':f'{_s} Foot'})
RUN=24 # frames of the run cycle; then one startled and one annoyed pose
def key(ks,u): # periodic smooth curve through (phase,value)
    u%=1;k=[(a-1,b) for a,b in ks]+ks+[(a+1,b) for a,b in ks];i=max(j for j in range(len(k)) if k[j][0]<=u);p=k[i-1:i+3];t=(u-p[1][0])/(p[2][0]-p[1][0]);h=p[2][0]-p[1][0]
    m0=(p[2][1]-p[0][1])/(p[2][0]-p[0][0])*h;m1=(p[3][1]-p[1][1])/(p[3][0]-p[1][0])*h;return (2*t**3-3*t*t+1)*p[1][1]+(t**3-2*t*t+t)*m0+(3*t*t-2*t**3)*p[2][1]+(t**3-t*t)*m1
HIP=[(0,34),(.15,14),(.33,-22),(.6,34),(.85,50)];KNEE=[(0,16),(.15,40),(.33,16),(.6,104),(.85,42)];ANK=[(0,4),(.15,14),(.33,-28),(.6,-8),(.85,6)]
def clips(stand,rest):
    """extra poses built by turning joints of the standing pose. y up, forward +z, left +x"""
    n=len(B);S=np.zeros((n,4,4));S[:,3,3]=1;S[:,:3]=stand.reshape(n,3,4);J={b[6:]:(S[i]@np.append(np.array(Z@rest[b].translation.to_4d())[:3],1))[:3] for i,b in enumerate(B)}
    def fk(D,lift=None):
        G,P={},{}
        for b in B:
            k=b[6:];q=PAR.get(k);d=D.get(k,np.eye(3))
            if q is None:G[k]=d;P[k]=J[k].copy()
            else:G[k]=G[q]@d;P[k]=P[q]+G[q]@(J[k]-J[q])
        low=min(min(P[f'{s} Toe0'][1]-J['L Toe0'][1],P[f'{s} Foot'][1]-J['L Foot'][1]+0.) for s in 'LR');up=(lift or 0)-low;o=np.zeros((n,12),'f4')
        for i,b in enumerate(B):
            k=b[6:];M=np.eye(4);M[:3,:3]=G[k];M[:3,3]=P[k]+[0,up,0]-G[k]@J[k];o[i]=(M@S[i])[:3].reshape(-1)
        return o,P
    out=[];z=[]
    for f in range(RUN):
        u=f/RUN;D={'Pelvis':rot('x',9)@rot('y',9*np.cos(2*np.pi*u)),'Spine':rot('y',-7*np.cos(2*np.pi*u)),'Spine1':rot('y',-8*np.cos(2*np.pi*u))@rot('x',4),'Spine2':rot('x',3),'Neck':rot('x',-6),'Head':rot('x',-8)}
        for s,o,m in(('L',0,1),('R',.5,-1)):
            v=u+o;sw=np.cos(2*np.pi*(v-.02));D[f'{s} Thigh']=rot('x',-key(HIP,v)-9);D[f'{s} Calf']=rot('x',key(KNEE,v));D[f'{s} Foot']=rot('x',-key(ANK,v))
            D[f'{s} UpperArm']=rot('z',m*7)@rot('x',8+42*sw);D[f'{s} Forearm']=rot('x',-(72-16*sw));D[f'{s} Hand']=rot('x',-6)
        w=(u%.5)/.5;fl=0 if w<.66 else .075*np.sin(np.pi*(w-.66)/.34);a,P=fk(D,fl);out.append(a);z.append(P['L Foot'][2]-P['Pelvis'][2])
    travel=(z[0]-z[round(.33*RUN)])/(round(.33*RUN)/RUN)
    D={'Pelvis':rot('x',-6),'Spine':rot('x',-3),'Spine1':rot('x',4),'Spine2':rot('x',9),'Neck':rot('x',8),'Head':rot('x',-12)}
    for s,m,k in(('L',1,1),('R',-1,.8)):D.update({f'{s} Thigh':rot('z',m*7)@rot('x',-22*k-4),f'{s} Calf':rot('x',44*k),f'{s} Foot':rot('x',-16*k),f'{s} Clavicle':rot('z',m*13),f'{s} UpperArm':rot('z',m*30)@rot('x',-46*k),f'{s} Forearm':rot('y',-m*22)@rot('x',-92),f'{s} Hand':rot('x',34)})
    out.append(fk(D)[0])
    D={'Spine1':rot('y',6),'Spine2':rot('x',4)@rot('y',6),'Head':rot('x',4)@rot('z',5),'R Clavicle':rot('z',-8),'R UpperArm':rot('z',-24)@rot('x',-52),'R Forearm':rot('y',18)@rot('x',-52),'R Hand':rot('x',-22),'L UpperArm':rot('z',14)@rot('x',8),'L Forearm':rot('x',-26)}
    out.append(fk(D)[0]);return np.stack(out).astype('f4'),float(travel)
# a frightened face: jaw drops, brows and lids go up, mouth corners pull back. metres, z up, forward -y
FACE={'MUpperLip':(0,0,.003),'LUpperlip':(0,0,.003),'RUpperlip':(0,0,.003),'LMouthCorner':(.003,.004,-.002),'RMouthCorner':(-.003,.004,-.002),'LInnerEyebrow':(-.001,0,.012),'RInnerEyebrow':(.001,0,.012),'MMiddleEyebrow':(0,0,.010),'LOuterEyebrow':(0,.001,.007),'ROuterEyebrow':(0,.001,.007),'LEyeBlinkTop':(0,.001,.0045),'REyeBlinkTop':(0,.001,.0045),'LEyeBlinkBottom':(0,0,-.002),'REyeBlinkBottom':(0,0,-.002),'LCheek':(0,0,-.002),'RCheek':(0,0,-.002)}
FS=.04
Z=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1))) # z-up to y-up
blob=b'';out={'bones':len(B),'run':RUN,'fs':FS,'sex':[],'fit':[]}
def put(a):
    global blob
    o=len(blob);blob+=a.tobytes();blob+=b'\0'*(-len(blob)%4);return o
FD={}
for k,(who,sex) in enumerate(WHO):
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
    arm,me=imp(f'{A}Avatars/Adults/{who}/Export/{who}.fbx');sc.frame_set(1);bpy.context.view_layer.update()
    par={b:b for b in B}
    for b in arm.data.bones:
        q=b
        while q and q.name not in B:q=q.parent
        par[b.name]=q.name if q else B[0]
    ab=arm.matrix_world.copy();rest={b:ab@arm.data.bones[b].matrix_local for b in B};mw=me.matrix_world.copy()
    src,_=imp(f'{A}Animations/all_animations_max_motextr_xy/{sex}_walk_neutral_01.max.fbx')
    F=36;anim=np.zeros((F,len(B),12),'f4');foot=[]
    rp=(rest[B[0]].translation.z);seq=[]
    for f in range(F):
        sc.frame_set(1+f);W={}
        for b in B:
            s=src.matrix_world@src.pose.bones[b].matrix;R=s.to_quaternion().to_matrix().to_4x4();p=arm.data.bones[b].parent
            if b==B[0]:pos=s.translation.copy()
            else:pos=W[p.name]@(rest[p.name].to_quaternion().to_matrix().to_4x4().inverted()@(rest[b].translation-rest[p.name].translation).to_4d()).to_3d() if p.name in W else None
            W[b]=Matrix.Translation(pos)@R
        seq.append(W)
    p0,p1=seq[0][B[0]].translation.copy(),seq[-1][B[0]].translation.copy();dr=(p1-p0)*(F/(F-1));dr.z=0;print('travel per cycle',round(dr.length,3))
    for f,w in enumerate(seq):
        o=Matrix.Translation(-dr*(f/F))
        for b in B:w[b]=o@w[b]
    c=sum((w[B[0]].translation for w in seq),Vector())/F
    # keep the lowest foot on the ground
    hr=min(rest[f'Bip01 {s} Toe0'].translation.z for s in 'LR');low=min(w[f'Bip01 {s} Toe0'].translation.z for w in seq for s in 'LR')
    ang=np.arctan2(dr.x,-dr.y)
    fix=Matrix.Rotation(-ang,4,'Z')@Matrix.Translation((-c.x,-c.y,hr-low))
    ys=[-(fix@w['Bip01 L Foot'].translation.to_4d()).y for w in seq]
    for f,w in enumerate(seq):
        for i,b in enumerate(B):
            r=rest[b];m=Z@fix@w[b]@(Matrix.Translation(r.translation)@r.to_quaternion().to_matrix().to_4x4()).inverted()@Z.inverted();anim[f,i]=np.array(m,'f4')[:3].reshape(-1)
    mean=anim.mean(0).reshape(len(B),3,4)
    for i in range(len(B)):
        u,_,v=np.linalg.svd(mean[i,:,:3]);mean[i,:,:3]=u@v
    ext,rt=clips(mean,rest);anim=np.concatenate([anim,mean.reshape(1,len(B),12),ext]).astype('f4') # then: standing, run cycle, startled, annoyed
    print('RUN travel',round(rt,2))
    J0=rest['Bip01 Head'].translation;jaw=arm.matrix_world@arm.data.bones['Bip01 MJaw'].head_local;JR=Matrix.Rotation(np.radians(15),3,'X');JK={'Bip01 MJaw','Bip01 MBottomLip','Bip01 MTongue','Bip01 LMouthBottom','Bip01 RMouthBottom'}
    print('AVATAR',who,'stride',round(max(ys)-min(ys),3),'height',round(rest['Bip01 Head'].translation.z,2),'turn',round(float(ang),2),flush=True)
    fc={}
    for b in arm.data.bones:
        if b.name in JK:fc[b.name[6:]]=None
        elif b.name[6:] in FACE:fc[b.name[6:]]=np.array(Z.to_3x3()@Vector(FACE[b.name[6:]]))
    FD[sex]=(fc,np.array(Z.to_3x3()@jaw),np.array(Z.to_3x3()@JR@Z.to_3x3().inverted()),{b[6:]:par[b][6:] for b in par})
    out['sex'].append({'frames':F,'travel':dr.length,'rows':len(anim),'runTravel':rt,'head':[*(Z@(J0+Vector((0,-.01,.02))).to_4d())][:3],'anim':put(anim)})
W=O.Ward(A);bpy.ops.wm.read_factory_settings(use_empty=True);UVS=[];SB=[b[6:] for b in B]
for n,name in enumerate(O.NAMES):
    b,J=W.make(name);b=O.clean(b);sex='m' if n<O.MEN else 'f';fc,jaw,JR3,up=FD[sex];fit={'name':name,'sex':'mf'.index(sex),'lod':[]}
    UVS+=[(b.C[t[0]],b.U[t].reshape(-1).tolist()) for t,k in zip(b.T,b.K) if k>=2 and k!=O.SHOE and b.C[t[0]] not in('cloth','hair')]
    src=O.to_mesh(b,name);gn=[g.name for g in src.vertex_groups]
    for ratio in(1,.17):
        ob=src.copy();ob.data=src.data.copy();bpy.context.scene.collection.objects.link(ob)
        if ratio<1:md=ob.modifiers.new('d','DECIMATE');md.ratio=ratio
        M=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();M.calc_loop_triangles();uv=M.uv_layers.active.data;seen={};V=[];I=[]
        for t in M.loop_triangles:
            pt=t.material_index
            for l,vi in zip(t.loops,t.vertices):
                u=uv[l].uv;q=M.corner_normals[l].vector;key=(vi,round(u.x,4),round(u.y,4),pt)
                if key not in seen:
                    v=M.vertices[vi];w={};p=np.array(v.co);fd=np.zeros(3)
                    for g in v.groups:
                        x=gn[g.group];y=SB.index(up.get(x,'Pelvis'));w[y]=w.get(y,0)+g.weight
                        if x in fc:fd+=g.weight*((JR3@(p-jaw)-(p-jaw)) if fc[x] is None else fc[x])
                    w=sorted(w.items(),key=lambda e:-e[1])[:4] or [(0,1)];sm=sum(e[1] for e in w) or 1;w=[(a,c/sm) for a,c in w]+[(0,0)]*(4-len(w));seen[key]=len(V);V.append((p,q,(u.x,u.y),[e[0] for e in w],[e[1] for e in w],fd,pt))
                I.append(seen[key])
        q=len(V);fit['lod'].append({'n':q,'i':len(I),'pos':put(np.array([v[0] for v in V],'f4')),'nor':put(np.array([[*(np.array(v[1])*127),0] for v in V],'i1')),'uv':put((np.clip([v[2] for v in V],0,1)*65535).astype('u2')),'bi':put(np.array([v[3] for v in V],'u1')),'bw':put((np.array([v[4] for v in V])*255+.5).astype('u1')),'idx':put(np.array(I,'u2')),'fd':put(np.array([[*np.clip(v[5]/FS*127,-127,127),v[6]*8] for v in V],'i1'))})
        print(name,ratio,q,len(I)//3,flush=True);bpy.data.objects.remove(ob)
    out['fit'].append(fit)
json.dump(UVS,open(MAP,'w'));h=json.dumps(out).encode();h+=b' '*(-len(h)%4);open(f'{OUT}/../../tools/source/people.bin','wb').write(struct.pack('<I',len(h))+h+blob);print('people.bin',len(blob))
