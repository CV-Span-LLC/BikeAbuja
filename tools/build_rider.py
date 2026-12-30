"""Export the player's rider with every finger joint, ready to be posed live in the browser.
blender --background --factory-startup --python tools/build_rider.py -- <Rocketbox Assets dir> <out dir> <file for the cloth map>"""
import bpy,os,sys,json,struct,numpy as np
A,OUT,MAP=sys.argv[sys.argv.index('--')+1:][:3];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import outfits as O
W=O.Ward(A);bpy.ops.wm.read_factory_settings(use_empty=True);b,J=W.make('rider');b=O.clean(b)
for i,c in enumerate(b.C): # thighs under the shorts borrow the arm's skin
    if c=='f11b':b.C[i]='f08b';b.U[i]=(.06+.16*(b.U[i][0]*3%1),.36)
PA=W.S['m15'][2];ORDER=[]
def walk(n):
    if n in ORDER or n not in J:return
    if PA[n]:walk(PA[n])
    ORDER.append(n)
for n in J:walk(n)
ok=lambda n:n in('Pelvis','Spine','Spine1','Spine2','Neck','Head') or (n[:2] in('L ','R ') and (n[2:] in('Clavicle','UpperArm','Forearm','Hand','Thigh','Calf','Foot','Toe0') or n[2:].startswith('Finger')))
keep=[];ix={}
def near(n):
    while n and n not in ix:n=PA[n]
    return ix[n] if n else 0
for n in ORDER:
    if ok(n):
        p=near(PA[n]) if keep else -1;ix[n]=len(keep);keep.append([n,p,*[round(float(v),5) for v in J[n]]])
json.dump([(b.C[t[0]],b.U[t].reshape(-1).tolist()) for t,k in zip(b.T,b.K) if k>=2 and k!=O.SHOE and b.C[t[0]] not in('cloth','hair')],open(MAP,'w'))
b.U=O.sheet_uv(b,O.RCELL,(2048,2048));b.C=['x']*len(b.C);ob=O.to_mesh(b,'rider');gn=[g.name for g in ob.vertex_groups];M=ob.data;M.calc_loop_triangles();uv=M.uv_layers.active.data
COL={0:(0,0,0,0),2:(0x0f,0x8a,0x55,255),3:(0xb9,0xa2,0x7c,255),4:(0xf2,0xf2,0xec,255)} # green T-shirt, khaki shorts, white cap
seen={};V=[];I=[];BI=[];BW=[];C=[]
for t in M.loop_triangles:
    for l,vi in zip(t.loops,t.vertices):
        u=uv[l].uv;n=M.corner_normals[l].vector;key=(vi,round(u.x,4),round(u.y,4),t.material_index)
        if key not in seen:
            v=M.vertices[vi];w={}
            for g in v.groups:q=near(gn[g.group]);w[q]=w.get(q,0)+g.weight
            w=sorted(w.items(),key=lambda q:-q[1])[:4] or [(0,1)];s=sum(q[1] for q in w) or 1;w=[(a,c/s) for a,c in w]+[(0,0)]*(4-len(w));seen[key]=len(V);V.append((*v.co,*n,u.x,u.y));BI.append([a for a,_ in w]);BW.append([c for _,c in w]);C.append(COL.get(t.material_index,(0,0,0,0)))
        I.append(seen[key])
V=np.array(V,'f4');blob=b'';h={'n':len(V),'i':len(I),'bones':keep}
for k,a in(('pos',V[:,:3]),('nor',np.c_[V[:,3:6]*32767,V[:,0]*0].astype('i2')),('uv',(np.clip(V[:,6:],0,1)*65535).astype('u2')),('bi',np.array(BI,'u1')),('bw',(np.array(BW)*65535).astype('u2')),('col',np.array(C,'u1')),('idx',np.array(I,'u2'))):h[k]=len(blob);blob+=a.tobytes();blob+=b'\0'*(-len(blob)%4)
j=json.dumps(h).encode();j+=b' '*(-len(j)%4);open(f'{OUT}/rider.bin','wb').write(struct.pack('<I',len(j))+j+blob);print('RIDER',len(V),len(I)//3,'bones',len(keep))
