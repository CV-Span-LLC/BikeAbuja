"""Pack the crowd small for the game: tools/source/people.bin (from build_people.py and add_poses.py) becomes two files,
public/people/first.bin (the outfits the ride opens with, the movements) and public/people/more.bin (the other outfits, fetched while riding).
Positions are rounded to 1/8192 m; everything else is kept exactly. Numbers are stored as differences, column by column, which squeezes well.
Run from the project folder: python3 tools/pack_people.py      (unpacked by unpackPerson() in src/crowd.js)"""
import struct,json,gzip,numpy as np
FIRST=['tee','office','kaftan','lady','hijab','jeans']
b=open('tools/source/people.bin','rb').read();n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);o=4+n
A=lambda t,at,c:np.frombuffer(b,t,c,o+at)
def cols(a):
    m=8*a.dtype.itemsize;M=(1<<m)-1;d=np.diff(a.astype(np.int64),axis=0,prepend=0)&M
    d=np.where(d>>(m-1),((M-d)<<1)|1,d<<1)&M;d=d.T.reshape(-1)
    return (d&255).astype('u1').tobytes()+((d>>8).astype('u1').tobytes() if m==16 else b'')
def person(l):
    N=l['n'];pos=A('<f4',l['pos'],N*3).reshape(-1,3);idx=A('<u2',l['idx'],l['i']);assert abs(pos).max()<3.99
    seen=np.full(N,-1);order=[]
    for v in [*idx,*range(N)]:
        if seen[v]<0:seen[v]=len(order);order.append(v)
    hi=0;w=np.empty(len(idx),'<u2')
    for i,v in enumerate(seen[idx]):
        w[i]=hi-v
        if v==hi:hi+=1
    r=cols(np.round(pos[order]*8192).astype('<i2'))
    for k,t,c in(('nor','i1',4),('uv','<u2',2),('bi','u1',4),('bw','u1',4),('fd','i1',4)):r+=cols(A(t,l[k],N*c).reshape(-1,c)[order])
    return r+(w&255).astype('u1').tobytes()+(w>>8).astype('u1').tobytes()
def write(name,head,fits,anims=()):
    blob=b'';head=dict(head)
    if anims:
        head['sex']=[]
        for x in anims:
            a=A('<f4',x['anim'],x['rows']*h['bones']*12);assert abs(a).max()<3.99
            head['sex'].append({**x,'anim':len(blob)});blob+=np.round(a*8192).astype('<i2').tobytes();blob+=b'\0'*(-len(blob)%4)
    head['fit']=[]
    for f in fits:
        lod=[]
        for l in f['lod']:lod.append({'n':l['n'],'i':l['i'],'at':len(blob)});blob+=person(l)
        head['fit'].append({'name':f['name'],'sex':f['sex'],'lod':lod})
    j=json.dumps(head).encode();j+=b' '*(-len(j)%4);d=struct.pack('<I',len(j))+j+blob
    open(f'public/people/{name}.bin','wb').write(d);print(name,len(d),'squeezed',len(gzip.compress(d,9)),[f['name'] for f in fits])
write('first',{'bones':h['bones'],'run':h['run'],'fs':h['fs'],'poses':h['poses']},[next(f for f in h['fit'] if f['name']==k) for k in FIRST],h['sex'])
write('more',{},[f for f in h['fit'] if f['name'] not in FIRST])
