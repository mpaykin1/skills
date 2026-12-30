"""META paired native Blender mesh contact gate. No Blender source is copied.
Usage: blender -b -t 2 --python audit-paired-bvh.py -- INPUT_DIR OUTPUT_JSON
INPUT_DIR contains indices.bin, weld.bin, jointlabel.bin and baseline-P.bin /
candidate-P.bin for identical source topology. P is a decimal sample key.
Positions are little-endian float32 XYZ, indices and weld ids uint32, dominant
joint ids uint8 (0=root, 1..15 = three joints per digit, 16=wrist).
A cross-digit count does not excuse new same-digit or garment contacts.
"""
import sys, json, hashlib
from pathlib import Path
from mathutils.bvhtree import BVHTree
import numpy as np
def run(root,out):
 def read(name,dtype): return np.fromfile(root/name,dtype=dtype)
 I=read('indices.bin','<u4').reshape(-1,3);w=read('weld.bin','<u4');lab=read('jointlabel.bin','u1')
 if len(w)!=len(lab) or I.size==0 or I.max()>=len(w) or lab.max()>16: raise ValueError('source topology/label dimensions')
 digits=np.where(lab[I]==16,6,np.where(lab[I]==0,0,(lab[I]-1)//3+1))
 klass=digits[:,0].copy();klass[~(digits==digits[:,:1]).all(axis=1)]=255
 def fixture():
  a=BVHTree.FromPolygons([(0,0,0),(2,0,0),(0,2,0)],[(0,1,2)],all_triangles=True)
  b=BVHTree.FromPolygons([(1.5,1.5,-.1),(1.5,1.5,.1),(2,2,0)],[(0,1,2)],all_triangles=True)
  c=BVHTree.FromPolygons([(.2,.2,-1),(.2,.2,1),(.3,.2,0)],[(0,1,2)],all_triangles=True)
  if a.overlap(b) or not a.overlap(c): raise RuntimeError('native BVH positive/negative fixture failed')
 fixture()
 def pairs(name):
  p=read(name,'<f4').reshape(-1,3)
  if len(p)!=len(w) or not np.isfinite(p).all(): raise ValueError('position dimension/nonfinite')
  t=BVHTree.FromPolygons(p.tolist(),I.tolist(),all_triangles=True,epsilon=0)
  o=np.asarray(t.overlap(t),dtype=np.int64)
  if not len(o):return set()
  o=o[o[:,0]<o[:,1]];a=w[I[o[:,0]]];b=w[I[o[:,1]]]
  o=o[~(a[:,:,None]==b[:,None,:]).any(axis=(1,2))]
  return set(map(tuple,o.tolist()))
 def cross(p):
  if not p:return set()
  o=np.asarray(list(p),dtype=np.int64);x=klass[o[:,0]];y=klass[o[:,1]]
  return set(map(tuple,o[(x>=1)&(x<=5)&(y>=1)&(y<=5)&(x!=y)].tolist()))
 ks=sorted([p.stem.removeprefix('baseline-') for p in root.glob('baseline-*.bin')],key=float)
 if not ks or set(ks)!={p.stem.removeprefix('candidate-') for p in root.glob('candidate-*.bin')}: raise ValueError('sample set mismatch')
 rows=[]
 for k in ks:
  a=pairs('baseline-'+k+'.bin');b=pairs('candidate-'+k+'.bin')
  row={'phase':float(k),'baseline_pairs':len(a),'candidate_pairs':len(b),'new_pairs':len(b-a),'resolved_pairs':len(a-b),'baseline_cross_digit':len(cross(a)),'candidate_cross_digit':len(cross(b)),'new_cross_digit':len(cross(b-a)),'resolved_cross_digit':len(cross(a-b))}
  rows.append(row);print(row,flush=True)
 result={'fixtures_pass':True,'vertices':len(w),'faces':len(I),'source_topology_sha256':hashlib.sha256(I.tobytes()).hexdigest(),'samples':rows,'status':'HOLD' if any(r['new_pairs'] for r in rows) else 'SCOPED_NONREGRESSION'}
 out.write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':
 a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
 if len(a)!=2:raise SystemExit('INPUT_DIR OUTPUT_JSON required')
 run(Path(a[0]),Path(a[1]))
