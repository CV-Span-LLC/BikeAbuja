"""Pose Rocketbox avatars on a motorbike / in a tricycle and save them as still meshes.
blender --background --factory-startup --python tools/build_riders.py -- <Rocketbox Assets dir> <out dir>"""
import bpy,os,sys,json,struct,numpy as np
from mathutils import Matrix,Vector
A,OUT=sys.argv[sys.argv.index('--')+1:][:2];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import outfits as O
# aims in rider space: x = rider's left, y = up, z = forward
RIDE={'Spine':(0,.97,.16),'Spine1':(0,.98,.14),'Spine2':(0,.99,.10),'Neck':(0,.99,.05),'UpperArm':(.38,-.66,.62),'Forearm':(-.02,-.22,.97),'Hand':(-.12,-.25,.95),'Thigh':(.30,-.20,.93),'Calf':(-.06,-.93,-.32),'Foot':(.05,-.28,.95)}
SIT={**RIDE,'Spine':(0,.99,-.08),'Spine1':(0,1,-.05),'Spine2':(0,1,0),'UpperArm':(.20,-.94,.20),'Forearm':(-.18,-.28,.93),'Hand':(-.1,-.15,.98),'Thigh':(.12,-.05,.99),'Calf':(0,-.99,.12)}
KID={'Spine':'Spine1','Spine1':'Spine2','Spine2':'Neck','Neck':'Head','UpperArm':'Forearm','Forearm':'Hand','Hand':'Finger2','Thigh':'Calf','Calf':'Foot','Foot':'Toe0'}
JOB=[('okada','tee',RIDE),('okada2','capboy',RIDE),('driver','ankara',RIDE),('fare','lady',SIT),('fare2','kaftan',SIT),('guard','clerk',{**SIT,'UpperArm':(.26,-.90,.34),'Forearm':(-.30,-.42,.86)})]
if len(sys.argv)>sys.argv.index('--')+3:JOB=[j for j in JOB if j[0]==sys.argv[-1]]
W=O.Ward(A)
for name,fit,AIM in JOB:
    bpy.ops.wm.read_factory_settings(use_empty=True);b,J=W.make(fit)
    if name=='guard':b=b.tri(b.K!=O.TRIM)
    H={k:Vector(v) for k,v in J.items()};PA=W.S['m15' if fit in O.NAMES[:O.MEN] else 'f08'][2];rot,pos={},{}
    def do(n):
        if n in pos:return
        p=PA[n] if PA[n] in H else None
        if not p:rot[n]=Matrix.Identity(3);pos[n]=Vector((0,0,0));return
        do(p);pos[n]=pos[p]+rot[p]@(H[n]-H[p]);rot[n]=rot[p].copy();s=1 if n.startswith('L ') else -1;q=n[2:] if n[:2] in('L ','R ') else n
        if q in AIM:
            kid=n[:len(n)-len(q)]+KID[q];a=AIM[q];a=Vector((a[0]*s,a[1],a[2])).normalized();cur=(rot[n]@(H[kid]-H[n])).normalized();rot[n]=cur.rotation_difference(a).to_matrix()@rot[n]
    for n in H:do(n)
    ob=O.to_mesh(b,name);gn=[g.name for g in ob.vertex_groups];md=ob.modifiers.new('d','DECIMATE');md.ratio=.42;M=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();M.calc_loop_triangles();uv=M.uv_layers.active.data;seen={};V=[];I=[]
    off=pos['Pelvis']
    for t in M.loop_triangles:
        for l,vi in zip(t.loops,t.vertices):
            u=uv[l].uv;key=(vi,round(u.x,4),round(u.y,4),t.material_index)
            if key not in seen:
                v=M.vertices[vi];p=Vector();q=Vector();w=sum(g.weight for g in v.groups) or 1;n0=M.corner_normals[l].vector
                for g in v.groups:
                    k=gn[g.group];k=k if k in pos else 'Head';p+=(g.weight/w)*(pos[k]+rot[k]@(v.co-H[k]));q+=(g.weight/w)*(rot[k]@n0)
                q.normalize();seen[key]=len(V);V.append((*(p-off),*q,u.x,u.y,t.material_index))
            I.append(seen[key])
    V=np.array(V,'f4');blob=b'';h={'n':len(V),'i':len(I)}
    for k,a in(('pos',V[:,:3]),('nor',np.c_[V[:,3:6]*127,V[:,8]*8].astype('i1')),('uv',(np.clip(V[:,6:8],0,1)*65535).astype('u2')),('idx',np.array(I,'u2'))):h[k]=len(blob);blob+=a.tobytes();blob+=b'\0'*(-len(blob)%4)
    j=json.dumps(h).encode();j+=b' '*(-len(j)%4);open(f'{OUT}/{name}.bin','wb').write(struct.pack('<I',len(j))+j+blob);print(name,'verts',len(V),'tris',len(I)//3)
