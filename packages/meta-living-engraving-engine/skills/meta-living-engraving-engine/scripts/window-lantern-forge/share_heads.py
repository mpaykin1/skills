"""Atlas exact source-buffer sharing between existing full street lantern and mini head geometry."""
from pathlib import Path
import json,struct,base64,gzip,hashlib
import numpy as np
d=Path(__file__).resolve().parent;masters=d.parent/'lantern-gpu-assets/masters';pack=json.loads((d/'head-templates.json').read_text())
def glb(path):
 b=path.read_bytes();l=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+l]);bin=b[28+l:]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(bin,dtype='<f4' if a['componentType']==5126 else '<u4',count=a['count']*{'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']],offset=o)
 return hashlib.sha256(b).hexdigest(),j,acc
def decode(p,k,dt):return np.frombuffer(gzip.decompress(base64.b64decode(p[k])),dtype=dt)
def diff(a):return np.diff(np.concatenate((np.zeros(1,dtype=np.uint16),a))).astype('<u2')
def encode(a):return base64.b64encode(gzip.compress(a.tobytes(),compresslevel=9,mtime=0)).decode()
out=[];proof=[]
for m in pack:
 full,j,a=glb(masters/(m['id']+'-high.glb'));rec={k:v for k,v in m.items() if k!='primitives'};rec['fullSource']=full;rec['primitives']=[];stats=[]
 for p,fp in zip(m['primitives'],j['meshes'][0]['primitives']):
  fullattrs=np.concatenate([a(fp['attributes'][k]).reshape(-1,w) for k,w in [('POSITION',3),('NORMAL',3),('TEXCOORD_0',2)]],axis=1)
  headattrs=np.concatenate([decode(p,k,'<f4').reshape(-1,w) for k,w in [('position',3),('normal',3),('uv',2)]],axis=1)
  # Exact float bit patterns; normalize signed zero only for matching if strict bytes fail (do not silently accept).
  fullmap={v.tobytes():i for i,v in enumerate(fullattrs)}
  idx=np.array([fullmap.get(v.tobytes(),-1) for v in headattrs],dtype=np.int64)
  missing=np.where(idx<0)[0]
  mapped=idx>=0
  assert np.array_equal(fullattrs[idx[mapped]].view(np.uint32),headattrs[mapped].view(np.uint32))
  remap=np.where(mapped,idx,65535).astype('<u2')
  sparse=headattrs[missing].astype('<f4')
  restore=np.empty_like(headattrs);restore[mapped]=fullattrs[idx[mapped]];restore[missing]=sparse
  assert np.array_equal(restore.view(np.uint32),headattrs.view(np.uint32))
  srcix=decode(p,'index','<u2');low=decode(p,'low' if p.get('low') else 'index','<u2')
  stat={'material':p['material'],'exactMappedVertices':int(np.sum(mapped)),'sparseExactOverrides':int(len(missing)),'exactDecodedAttributes':int(restore.nbytes),'highTriangles':int(len(srcix)//3),'lowTriangles':int(len(low)//3)}
  stats.append(stat)
  if p['material']==2:rec['primitives'].append(p)
  else:rec['primitives'].append({'material':p['material'],'count':len(headattrs),'fullCount':len(fullattrs),'remapDelta':encode(diff(remap)),'sparse':encode(sparse),'indexDelta':encode(diff(srcix)),**({'lowDelta':encode(diff(low))} if p.get('low') else {})})
 out.append(rec);proof.append({'id':m['id'],'sourceHead':m['source'],'sourceFull':full,'mapped':stats})
(d/'shared-head-templates.json').write_text(json.dumps(out,separators=(',',':')))
(d/'shared-head-proof.json').write_text(json.dumps(proof,indent=2))
print('old', (d/'head-templates.json').stat().st_size,'shared', (d/'shared-head-templates.json').stat().st_size)
