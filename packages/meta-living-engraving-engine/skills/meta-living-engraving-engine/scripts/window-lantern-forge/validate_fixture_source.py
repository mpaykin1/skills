"""Fail closed source fixture gate for META Engraving. Verifies actual original head GLBs, not filenames."""
import argparse,base64,gzip,hashlib,json,struct
from pathlib import Path
import numpy as np
def sha(b):return hashlib.sha256(b).hexdigest()
def load_glb(p):
 b=p.read_bytes(); assert b[:4]==b'glTF' and len(b)==struct.unpack_from('<I',b,8)[0]; n=struct.unpack_from('<I',b,12)[0]
 return b,json.loads(b[20:20+n]),b[28+n:]
def verify(templates,masters):
 out=[]
 for rec in json.loads(templates.read_text()):
  raw,j,b=load_glb(masters/(rec['id']+'-high-head.glb'))
  if sha(raw)!=rec['source']:raise ValueError('source provenance mismatch')
  if len(rec['primitives'])!=4 or len(j['meshes'][0]['primitives'])!=4:raise ValueError('not a complete layered lantern')
  def accessor(aid):
   a=j['accessors'][aid]; v=j['bufferViews'][a['bufferView']]; off=v.get('byteOffset',0)+a.get('byteOffset',0); n=a['count']*{'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']]*4
   return b[off:off+n]
  metrics=[]
  for p,src in zip(rec['primitives'],j['meshes'][0]['primitives']):
   if p['material']!=src['material']:raise ValueError('material mismatch')
   read=lambda v:gzip.decompress(base64.b64decode(p[v],validate=True))
   for key,attr in [('position','POSITION'),('normal','NORMAL'),('uv','TEXCOORD_0')]:
    if read(key)!=accessor(src['attributes'][attr]):raise ValueError('high nonexact geometry/attributes')
   high=np.frombuffer(read('index'),dtype='<u2').astype('<u4'); exact=np.frombuffer(accessor(src['indices']),dtype='<u4')
   if not np.array_equal(high,exact):raise ValueError('high index mismatch')
   low=np.frombuffer(read('low' if 'low' in p else 'index'),dtype='<u2')
   if len(low)%3 or low.max()>=p['count'] or len(low)==0:raise ValueError('bad LOD')
   xyz=np.frombuffer(read('position'),dtype='<f4').reshape(-1,3)
   if not np.isfinite(xyz).all():raise ValueError('nonfinite')
   tri=xyz[low.reshape(-1,3)]
   area=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)*.5
   if np.min(area)<=0:raise ValueError('degenerate LOD')
   if p['material']==0 and len(high)<3000:raise ValueError('primitive shell, original authored source required')
   metrics.append({'material':p['material'],'highTriangles':int(len(high)//3),'lowTriangles':int(len(low)//3),'exactSourceHigh':True,'minLowArea':float(area.min())})
  out.append({'id':rec['id'],'source':rec['source'],'sourceGeometryDigest':sha(b''.join(gzip.decompress(base64.b64decode(p['position'])) for p in rec['primitives'])),'primitives':metrics})
 if len({o['sourceGeometryDigest'] for o in out})!=len(out) or len(out)<3:raise ValueError('missing structurally distinct source families')
 return out
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('templates',type=Path);p.add_argument('masters',type=Path);a=p.parse_args();print(json.dumps(verify(a.templates,a.masters),indent=2))
