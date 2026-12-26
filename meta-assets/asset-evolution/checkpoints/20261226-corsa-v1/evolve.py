#!/usr/bin/env python3
"""STR1 licensed vehicle importer, lossless storage, structural variants and GLB interchange."""
import argparse, gzip, json, hashlib, struct
from pathlib import Path
import numpy as np

PROFILES = {
 "original": (0.,0.,0.,0.,0.),
 "grand-tour": (.15,.11,.07,.11,.13),
 "club-sport": (-.07,-.06,-.07,-.06,-.09),
 "fastback": (.06,-.03,.04,-.025,.19),
}
COLORS = [[.18,.23,.29],[.025,.038,.049],[.032,.035,.042],[.021,.022,.026],[.38,.395,.427],[.58,.584,.589],[.072,.071,.074],[.39,.009,.023],[.54,.014,.028],[.54,.014,.028],[.74,.81,.94],[.91,.891,.813],[.02,.197,.54],[.95,.634,.038],[.053,.056,.064],[.126,.14,.164],[.74,.053,.015],[.23,.22,.21],[.092,.091,.088],[.018,.021,.023],[.39,.357,.293]]
def parse(raw):
    if len(raw)<44 or raw[:4]!=b'STR1': raise ValueError('not STR1')
    header=np.array(struct.unpack_from('<6f',raw,4))
    offset=28; groups=[]
    for _ in range(2):
        n,i=struct.unpack_from('<II',raw,offset);offset+=8
        end=offset+n*16+i*4
        if not n or i%3 or end>len(raw):raise ValueError('invalid block')
        v=np.frombuffer(raw,'<i2',n*8,offset).reshape(-1,8).copy();offset+=n*16
        idx=np.frombuffer(raw,'<u4',i,offset).copy();offset+=i*4
        if idx.max()>=n or v[:,6].min()<0 or v[:,6].max()>=len(COLORS):raise ValueError('invalid index or material')
        groups.append((v,idx))
    if offset!=len(raw):raise ValueError('trailing bytes')
    return header,groups

def encode(h,groups):
    return struct.pack('<4s6f',b'STR1',*h)+b''.join(struct.pack('<II',len(v),len(i))+v.astype('<i2').tobytes()+i.astype('<u4').tobytes() for v,i in groups)
def smooth(a,b,t):
    x=np.clip((t-a)/(b-a),0.,1.)
    return x*x*(3.-2.*x)
def shape(p,h,profile):
    roof,shoulder,front,axle,tail=profile; x,y,z=p.T; rear,fore=h[3:5]
    # axle regions translate rigidly, preserving wheel arches and running gear.
    zshift=axle*(smooth(fore+.45,rear-.45,z)-.5)*2
    zshift+=tail*smooth(rear+.39,rear+.93,z)-front*(1-smooth(fore-.99,fore-.38,z))
    cabin=smooth(.69,1.18,y)*smooth(fore-.25,fore+.64,z)*(1-smooth(rear-.54,rear+.29,z))
    crest=smooth(.73,1.18,y)*smooth(fore-.62,fore+.24,z)*(1-smooth(rear-.24,rear+.55,z))
    return np.column_stack((x*(1+shoulder*crest),y+roof*cabin,z+zshift))
def evolve(h,groups,name):
    if name=='original':return h.copy(),[(v.copy(),i.copy()) for v,i in groups]
    p=PROFILES[name]; v,idx=groups[0]; v=v.copy()
    xyz=v[:,:3].astype(float)/12000.
    new=shape(xyz,h,p); eps=1e-5
    J=np.stack([(shape(xyz+np.eye(3)[j]*eps,h,p)-shape(xyz-np.eye(3)[j]*eps,h,p))/(2*eps) for j in range(3)],axis=-1)
    if np.min(np.linalg.det(J))<.35:raise ValueError('unsafe deformation')
    normal=v[:,3:6]/32767.
    normal=np.linalg.solve(J.transpose(0,2,1),normal[...,None])[...,0]
    normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-10)
    quant=np.rint(new*12000)
    if np.abs(quant).max()>32767:raise ValueError('position overflow')
    v[:,:3]=quant.astype(np.int16); v[:,3:6]=np.rint(normal*32767).astype(np.int16)
    h=h.copy(); h[3]+=p[3];h[4]-=p[3];h[5]+=p[3]+p[4]
    return h,[(v,idx.copy()),(groups[1][0].copy(),groups[1][1].copy())]
def to_glb(h,groups):
    blob=bytearray(); accessors=[]; views=[]; meshes=[]
    def acc(a,ctype,typ,target,normalized=False,bounds=False):
        a=np.ascontiguousarray(a); o=len(blob); blob.extend(a.tobytes()); n=a.nbytes
        while len(blob)%4:blob.append(0)
        view=len(views);views.append(dict(buffer=0,byteOffset=o,byteLength=n,target=target))
        d=dict(bufferView=view,componentType=ctype,count=len(a),type=typ)
        if normalized:d['normalized']=True
        if bounds:d.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
        i=len(accessors);accessors.append(d);return i
    for name,(v,indices) in zip(['Coachwork','Wheel master'],groups):
        pos=v[:,:3].astype('<f4')/12000.; normals=v[:,3:6].astype('<f4')/32767.
        normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-10)
        ao=np.clip(v[:,7],0,255).astype(float)/255.
        shade=np.rint((.42+.58*ao)*255).astype(np.uint8)
        colors=np.column_stack([shade,shade,shade,np.full(len(v),255,dtype=np.uint8)])
        attrs={'POSITION':acc(pos,5126,'VEC3',34962,bounds=True),'NORMAL':acc(normals,5126,'VEC3',34962),'COLOR_0':acc(colors,5121,'VEC4',34962,True)}
        tris=indices.reshape(-1,3); f=v[tris,6]; mat=np.where(f[:,1]==f[:,2],f[:,1],f[:,0]); primitives=[]
        for m in np.unique(mat):
            a=tris[mat==m].ravel(); small=len(v)<=65536
            primitives.append(dict(attributes=attrs,indices=acc(a.astype('<u2' if small else '<u4'),5123 if small else 5125,'SCALAR',34963),material=int(m)))
        meshes.append(dict(name=name,primitives=primitives))
    materials=[dict(name=f'Finish {i:02}',doubleSided=True,pbrMetallicRoughness=dict(baseColorFactor=[*c,1.],metallicFactor=.78 if i in (4,5,15,17) else .25 if i==0 else .04,roughnessFactor=.19 if i in (0,1,7,10) else .55)) for i,c in enumerate(COLORS)]
    nodes=[dict(name='Body',mesh=0)]
    for z in h[3:5]:
        r=h[1] if z>0 else h[2]; ratio=r/h[1]
        for s in [-1,1]:
            nodes.append(dict(name=f'Wheel_{len(nodes)}',mesh=1,translation=[float(s*h[0]),float(r),float(z)],scale=[float(s),float(ratio),float(s*ratio)]))
    doc=dict(asset=dict(version='2.0',generator='META Asset Evolution',copyright='Strada contributors (MIT); geometry derivatives'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,materials=materials,accessors=accessors,bufferViews=views,buffers=[dict(byteLength=len(blob))])
    j=json.dumps(doc,separators=(',',':')).encode(); j+=b' '*((-len(j))%4)
    return struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob
def build(src,out,name,glb=True):
    raw=src.read_bytes(); h,groups=parse(raw); h,groups=evolve(h,groups,name)
    packed=encode(h,groups)
    zipbytes=gzip.compress(packed,compresslevel=9,mtime=0)
    assert gzip.decompress(zipbytes)==packed
    if name=='original':assert raw==packed
    out.parent.mkdir(parents=True,exist_ok=True)
    out.with_suffix('.car.gz').write_bytes(zipbytes)
    if glb:out.with_suffix('.glb').write_bytes(to_glb(h,groups))
    return { "source_bytes":len(raw),"native_bytes":len(packed),"gzip_bytes":len(zipbytes),"triangles_body":len(groups[0][1])//3,"triangles_wheel":len(groups[1][1])//3,"sha256":hashlib.sha256(packed).hexdigest()}
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('out',type=Path);ap.add_argument('--profile',choices=PROFILES,default='original');ap.add_argument('--no-glb',action='store_true'); args=ap.parse_args()
    print(json.dumps(build(args.source,args.out,args.profile,not args.no_glb),indent=2))
