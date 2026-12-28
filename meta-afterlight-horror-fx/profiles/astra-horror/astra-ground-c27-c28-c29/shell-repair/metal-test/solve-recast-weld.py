"""Select actual self-intersection-free and watertight casting when possible. Each candidate is independently verified for BVH and source volume; no error is waived."""
import json,gzip,itertools,collections
from pathlib import Path as P
import bmesh
from mathutils.bvhtree import BVHTree
import numpy as np
p=P(__file__).resolve().parent
D=lambda f:json.loads(gzip.decompress(f.read_bytes()));base=D(p/'bank-self.input.gz');ru=D(p/'recast/bank-self.input.gz')
def state(q):
 ix=q['ix'];fo=[ix[j:j+3]for j in range(0,len(ix),3)];pos=np.array(q['p']);t=pos[np.array(fo)];z=t-pos[0];vol=abs(np.einsum('ij,ij->i',z[:,0],np.cross(z[:,1],z[:,2])).sum()/6);A=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1);e=collections.defaultdict(list)
 for f in fo:
  for a,b in zip(f,f[1:]+f[:1]):e[tuple(sorted((a,b)))].append(a<b)
 b=BVHTree.FromPolygons(q['p'],fo,all_triangles=True);xs=[(a,b)for a,b in b.overlap(b) if a<b and not set(fo[a]).intersection(fo[b])];return dict(badEdges=sum(len(v)!=2 or sum(v)!=1 for v in e.values()),minArea2=float(A.min()),hits=len(xs),volume=float(vol),euler=len(pos)-len(e)+len(fo))
def fix(q,eps,kind):
 m=bmesh.new();vs=[m.verts.new(v)for v in q['p']];m.verts.ensure_lookup_table()
 for j in range(0,len(q['ix']),3):
  try:m.faces.new([vs[i]for i in q['ix'][j:j+3]])
  except ValueError:pass
 bmesh.ops.remove_doubles(m,verts=list(m.verts),dist=eps);bmesh.ops.dissolve_degenerate(m,dist=eps,edges=list(m.edges))
 if kind==1:
  bmesh.ops.dissolve_limit(m,angle_limit=.00035,verts=list(m.verts),edges=list(m.edges),use_dissolve_boundaries=False,delimit=set())
 if kind==2:
  bmesh.ops.dissolve_limit(m,angle_limit=.00175,verts=list(m.verts),edges=list(m.edges),use_dissolve_boundaries=False,delimit=set())
 bmesh.ops.triangulate(m,faces=list(m.faces),quad_method='BEAUTY',ngon_method='BEAUTY');m.verts.index_update();pos=[list(v.co) for v in m.verts];ix=[v.index for f in m.faces for v in f.verts];m.free();return {**q,'p':pos,'ix':ix}
chosen=[];log={}
for orig,cast in zip(base,ru):
 os=state(orig);tryset=[];winner=None
 for source,q in [('exact-machined',orig),('self-union',cast)]:
  for eps,k in itertools.product([0.,.00000004,.0000001,.00000025,.00000050,.000001,.000002,.000004,.000008,.000016,.000032],range(3)):
   try:r=q if not eps and not k else fix(q,eps,k);s=state(r)
   except Exception:continue
   err=abs(s['volume']-os['volume']);rec=dict(source=source,eps=eps,method=k,**s,absoluteDeltaM3=err);tryset.append(rec)
   if not(s['badEdges'] or s['hits'])and s['minArea2']>1.e-11 and s['euler']==os['euler'] and err<1.e-8:
    winner=r;best=rec;break
  if winner:break
 if winner:chosen.append(winner)
 log[orig['name']]=dict(winner=best if winner else None,candidates=len(tryset),closest=sorted(tryset,key=lambda a:(a['badEdges']+a['hits'],a['absoluteDeltaM3']))[:2]);print(orig['name'],log[orig['name']]['winner'],flush=True)
(p/'machined-self-solutions.json').write_text(json.dumps(log,indent=2));(p/'machined-good.gz').write_bytes(gzip.compress(json.dumps(chosen).encode(),mtime=0))
