from pathlib import Path
import numpy as np, ctypes as C, struct,json,copy,hashlib,itertools
from source_read import read,D
P=Path.cwd();SRC=P.parent/'time-bridge-r12-texture-test/candidate';dest=P/'candidate';dest.mkdir(exist_ok=True)
lib=C.CDLL(str(P/'vendor/meshoptimizer/libmeshopt.so'));f=lib.meshopt_simplifyWithAttributes
u=C.c_uint32;fl=C.c_float;sz=C.c_size_t;ptr=C.c_void_p;f.argtypes=[ptr,ptr,sz,ptr,sz,sz,ptr,sz,ptr,sz,ptr,sz,fl,C.c_uint,ptr];f.restype=sz
sha=lambda b:hashlib.sha256(b).hexdigest()
def readglb(b):
 n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),b[28+n:]
def acc(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];return np.frombuffer(b,dtype=dt,count=a['count']*n,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n).copy()
def view(j,b,i):v=j['bufferViews'][i];s=v.get('byteOffset',0);return b[s:s+v['byteLength']]
def write(j,b):
 j['buffers']=[{'byteLength':len(b)}];jj=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();jj+=b' '*((-len(jj))%4);return b'glTF'+struct.pack('<II',2,12+8+len(jj)+8+len(b))+struct.pack('<II',len(jj),0x4e4f534a)+jj+struct.pack('<II',len(b),0x004e4942)+b
geo=json.load(open('geo-hints.json'));out=[];new_hints=[]
for side,name in enumerate(['Robo-Hand-2K','SciFi-Hand-Glove-2K']):
 old=(SRC/(name+'.glb')).read_bytes();j,b=readglb(old);q=copy.deepcopy(j);_,world=read(D/(name+'.glb'));scale=np.ptp(np.vstack([a[1]for a in world])[:,2])/.7442566379424
 data=bytearray();q['bufferViews']=[];mapping={};hnew=[];rows=[];k=0
 def put(x,v):
  while len(data)%4:data.append(0)
  v2=copy.deepcopy(v);v2['byteOffset']=len(data);v2['byteLength']=len(x);data.extend(x);q['bufferViews'].append(v2);return len(q['bufferViews'])-1
 for m in q['meshes']:
  for p in m['primitives']:
   source=world[k][1]/scale;ix=acc(j,b,p['indices']).reshape(-1).astype(np.uint32);P=np.ascontiguousarray(source,np.float32)
   A=p['attributes'];attrs=np.concatenate([acc(j,b,A['NORMAL']),acc(j,b,A['TEXCOORD_0'])],axis=1).astype(np.float32);w=np.array([.8,.8,.8,1.1,1.1],np.float32)
   lock=np.zeros(len(P),np.uint8);lock[P[:,2]<-.025]=1
   # Preserve actual coordinate extrema and all source seam vertices at outer part boundaries.
   for a in range(3):
    lock[np.argmin(P[:,a])]=1;lock[np.argmax(P[:,a])]=1
   target=max(3,int(len(ix)*.45)//3*3);destix=np.empty_like(ix);err=fl()
   n=f(destix.ctypes.data,ix.ctypes.data,len(ix),P.ctypes.data,len(P),12,attrs.ctypes.data,20,w.ctypes.data,5,lock.ctypes.data,target,.00085,1,C.byref(err));newix=destix[:n].copy().reshape(-1,3)
   protected=ix.reshape(-1,3);prot=protected[np.all(lock[protected]>0,axis=1)]
   st={tuple(x)for x in newix};lost=sum(tuple(x) not in st for x in prot)
   if lost: raise RuntimeError(('protected tris lost',name,k,lost))
   used=np.unique(newix.reshape(-1));remap=np.full(len(P),-1,np.int64);remap[used]=np.arange(len(used));assert np.all(remap[lock>0]>=0)
   hint=np.array([t for n0,t in geo[side]['ranges'][k] for _ in range(n0)],np.int8);assert len(hint)==len(P);hnew.append([[len(list(gr)),int(t)] for t,gr in itertools.groupby(hint[used].tolist())])
   for key,i in A.items():
    a=j['accessors'][i];x=acc(j,b,i)[used].copy();v=j['bufferViews'][a['bufferView']];qq=q['accessors'][i];qq['bufferView']=put(x.tobytes(),v);qq['count']=len(x)
    for field,fn in [('min',np.min),('max',np.max)]:
     if field in qq:qq[field]=fn(x,axis=0).tolist()
   i=p['indices'];a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];x=remap[newix].reshape(-1).astype('<u4');qq=q['accessors'][i];qq['bufferView']=put(x.tobytes(),v);qq['count']=len(x);qq['min']=[int(x.min())];qq['max']=[int(x.max())]
   rows.append({'primitive':k,'tri_before':len(ix)//3,'tri_after':n//3,'verts_before':len(P),'verts_after':len(used),'locked':int(lock.sum()),'protected_triangles':len(prot),'protected_lost':lost,'relative_error':err.value})
   k+=1
 for im,oldim in zip(q['images'],j['images']):
  v=j['bufferViews'][oldim['bufferView']];im['bufferView']=put(view(j,b,oldim['bufferView']),v)
 while len(data)%4:data.append(0)
 result=write(q,data);(dest/(name+'.glb')).write_bytes(result)
 out.append({'name':name,'sourceSHA':sha(old),'candidateSHA':sha(result),'bytes_before':len(old),'bytes_after':len(result),'tri_before':sum(x['tri_before']for x in rows),'tri_after':sum(x['tri_after']for x in rows),'verts_before':sum(x['verts_before']for x in rows),'verts_after':sum(x['verts_after']for x in rows),'protected_triangles':sum(x['protected_triangles']for x in rows),'lost':0,'rows':rows});new_hints.append(hnew);print(out[-1],flush=True)
(Path.cwd()/'lod-receipt.json').write_text(json.dumps(out,indent=2));(Path.cwd()/'lod-hints.mjs').write_text('export const HINTS='+json.dumps(new_hints,separators=(',',':'))+';\n')
