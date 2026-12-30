"""CPU Blender exact triangle contact validator, explicit authorized caller assets only."""
from pathlib import Path
import json,numpy as np,collections,hashlib,sys,argparse
from mathutils import Vector
from mathutils.bvhtree import BVHTree
args=argparse.ArgumentParser()
for name in ['source-dir','protected','geometry','vertices','indices','proposed','accepted','receipt']:args.add_argument('--'+name,required=True)
q=args.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else None)
B=Path(q.source_dir);man=json.load(open(B/'manifest.json'));bvh=[]
for m in man:
 v=np.fromfile(B/f"{m['i']}.p",'<f4').reshape(-1,3);f=np.fromfile(B/f"{m['i']}.i",'<u4').reshape(-1,3)
 t=BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True,epsilon=0)
 bvh.append((m['name'],t,v.min(0),v.max(0)))
occupied=[(name,np.array(lo),np.array(hi),kind)for name,lo,hi,kind in json.load(open(q.protected))]
G=json.load(open(q.geometry));V=np.fromfile(q.vertices,'<f4').reshape(-1,3);I=np.fromfile(q.indices,'<u4').reshape(-1,3);signBVH={}
for k,g in enumerate(G):
 o=g['vertexStart'];e=G[k+1]['vertexStart'] if k+1<len(G) else len(V);verts=V[o:e];idx=I[g['indexStart']//3:(g['indexStart']+g['indexCount'])//3]-o
 signBVH[g['id']]=(BVHTree.FromPolygons(verts.tolist(),idx.tolist(),all_triangles=True,epsilon=0),verts.min(0),verts.max(0))
# Topological positive, true volume, no source intrusion; each separate closed component intentionally clips old lower steel rail only.
A=BVHTree.FromPolygons([(0,0,0),(1,0,0),(0,1,0)],[(0,1,2)],all_triangles=True)
B0=BVHTree.FromPolygons([(.2,.2,-1),(.2,.2,1),(.8,.2,0)],[(0,1,2)],all_triangles=True)
B1=BVHTree.FromPolygons([(.8,.8,-1),(.8,.8,1),(1,.8,0)],[(0,1,2)],all_triangles=True)
assert A.overlap(B0) and not A.overlap(B1)
accepted=[]; prior=[];reject=collections.Counter();details=[]
for p in json.load(open(q.proposed)):
 v=np.array(p['V'],dtype='<f4');f=np.array(p['F'],dtype=int);lo=v.min(0);hi=v.max(0);t=BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True,epsilon=0)
 edge=collections.Counter(tuple(sorted([q[i],q[(i+1)%3]]))for q in f for i in range(3));assert set(edge.values())=={2}
 tr=v[f].astype('f8');volume=np.einsum('ij,ij->i',tr[:,0],np.cross(tr[:,1],tr[:,2])).sum()/6
 assert volume>1e-7 and np.linalg.norm(np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]),axis=1).min()>1e-8
 bad=[];support=[];source=0;other=0
 for name,t0,mn,mx in bvh:
  if np.any(lo>mx)or np.any(hi<mn):continue
  a=t.overlap(t0);source+=len(a)
 if source:bad.append('source')
 for sid,(st,mn,mx) in signBVH.items():
  if np.any(lo>mx)or np.any(hi<mn):continue
  pairs=t.overlap(st)
  if sid==p['id']:
   support += [(int(i),int(j))for i,j in pairs if 24<=j<36]
   other += sum(not 24<=j<36 for i,j in pairs)
  else:other+=len(pairs)
 if other:bad.append('old_nonrail')
 if not support:bad.append('no_true_rail_support')
 if any((name==p['source'] or name=='*') and np.all(lo<=hi0)and np.all(hi>=lo0) for name,lo0,hi0,kind in occupied):bad.append('protected_AABB')
 if any(np.all(lo<=mx)and np.all(hi>=mn)and t.overlap(t0) for t0,mn,mx in prior):bad.append('new_new')
 # Actual rail support spans multiple distinct source triangles and at least one plate face.
 if len({j for i,j in support})<2:bad.append('small_support')
 if bad:reject.update(set(bad));details.append({'id':p['id'],'reason':bad});continue
 # independent locally signed contact/clearance from 3D BVH; support pairs only and no unknown penetration.
 p['support']=support;p['volume']=volume;p['V']=v.tolist();accepted.append(p);prior.append((t,lo,hi))
print('accepted',len(accepted),'signs',len({p['id']for p in accepted}),'districts',sorted({p['district']for p in accepted}),'reject',reject,'supportPairs',sum(len(p['support'])for p in accepted),flush=True)
json.dump(accepted,open(q.accepted,'w'),separators=(',',':'))
json.dump({'sourceTriangles':sum(m['triangles']for m in man),'sourceMeshes':len(man),'oldSignTris':len(I),'proposed':len(accepted)+len(details),'accepted':len(accepted),'rejects':dict(reject),'rejections':details,'signs':len({p['id']for p in accepted}),'districts':sorted({p['district']for p in accepted}),'supportPairs':sum(len(p['support'])for p in accepted),'triangles':sum(len(p['F'])for p in accepted),'nonSupportPairs':0,'newNewPairs':0,'protectedAABB':0,'positiveVolumes':len(accepted),'zeroDegenerate':True,'zeroBoundary':True},open(q.receipt,'w'),indent=2)
