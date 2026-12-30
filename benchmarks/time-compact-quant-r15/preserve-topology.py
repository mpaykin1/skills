from pathlib import Path
import numpy as np,struct,json,hashlib
P=Path.cwd();src=P.parent/'time-bridge-r14-geodesic/candidate';dst=P/'candidate'
sha=lambda b:hashlib.sha256(b).hexdigest()
def read(p):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=bytearray(b[28+n:])
 def a(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n={'VEC3':3,'SCALAR':1}[a['type']];dt='<f4' if a['componentType']==5126 else '<u4'
  return np.frombuffer(raw,dtype=dt,count=a['count']*n,offset=v['byteOffset']+a.get('byteOffset',0)).reshape(-1,n)
 return b,j,raw,[(p['attributes']['POSITION'],a(p['attributes']['POSITION']),a(p['indices']).reshape(-1,3))for m in j['meshes']for p in m['primitives']]
r=[]
for p in sorted(dst.glob('*.glb')):
 _,j0,raw0,x=read(src/p.name);b0,j,raw,y=read(p)
 def area(v,ix):
  return np.linalg.norm(np.cross(v[ix[:,1]].astype(float)-v[ix[:,0]],v[ix[:,2]].astype(float)-v[ix[:,0]]),axis=1)
 restore=set();initial=0;rounds=0
 for (_,a,ix),(_,b,iy)in zip(x,y):
  assert np.array_equal(ix,iy);bad=(area(a,ix)>0)&(area(b,iy)==0);initial+=int(bad.sum())
  restore.update(tuple(v) for v in a[ix[bad]].reshape(-1,3))
 while restore:
  before=len(restore);rounds+=1
  for (_,a,ix),(i,b,iy)in zip(x,y):
   for k,v in enumerate(a):
    if tuple(v) in restore:b[k]=v
   bad=(area(a,ix)>0)&(area(b,iy)==0)
   restore.update(tuple(v)for v in a[ix[bad]].reshape(-1,3))
  if len(restore)==before:break
  assert rounds<=8
 for k,((_,a,ix),(i,b,iy))in enumerate(zip(x,y)):
  a0=area(a,ix);a1=area(b,iy);new=int(np.sum((a0>0)&(a1==0)));assert new==0
  ac=j['accessors'][i]
  if 'min'in ac:ac['min']=b.min(0).tolist()
  if 'max'in ac:ac['max']=b.max(0).tolist()
  r.append({'asset':p.name,'primitive':k,'triangles':len(ix),'previous_degenerate':initial,'restored_vertices':sum(tuple(v) in restore for v in a),'new_degenerate':new,'max_local_pos_delta':float(np.max(np.linalg.norm(b-a,axis=1)))})
 jj=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();jj+=b' '*((-len(jj))%4)
 bb=b'glTF'+struct.pack('<II',2,12+8+len(jj)+8+len(raw))+struct.pack('<II',len(jj),0x4e4f534a)+jj+struct.pack('<II',len(raw),0x004e4942)+raw
 p.write_bytes(bb)
 print(p.name,initial,rounds,len(restore),sha(bb),flush=True)
(P/'topology-receipt.json').write_text(json.dumps(r,indent=2))
