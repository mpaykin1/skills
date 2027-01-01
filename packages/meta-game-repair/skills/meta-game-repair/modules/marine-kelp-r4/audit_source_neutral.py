"""Validate an original source's attached frond geometry with caller-supplied data.
Run using Blender mathutils. Source asset, holdfasts, geometry and transforms are caller-owned."""
import math
from collections import Counter
from mathutils.bvhtree import BVHTree
def verify(vertices,faces,source_pts,source_tris,groups,weight_byte,seed_byte):
 source=BVHTree.FromPolygons(source_pts,source_tris,all_triangles=True)
 def tree(ids,phase):
  lo,hi=ids;tri=[tuple(k-lo for k in t) for t in faces if all(lo<=k<hi for k in t)]
  p=[]
  for k in range(lo,hi):
   x,y,z=vertices[k];w=(weight_byte[k]/255)**2;s=seed_byte[k]/255*2*math.pi
   p.append((x+math.sin(phase+s)*w*.005,y+math.sin(phase+s*1.3)*w*.0015,z+math.cos(phase+s*1.7)*w*.007))
  if not tri:raise ValueError("empty component")
  return BVHTree.FromPolygons(p,tri,all_triangles=True),tri
 checks=0
 for root,fronds in groups:
  rt,tri=tree(root,0);counts=Counter(tuple(sorted((a,b)))for t in tri for a,b in zip(t,[t[1],t[2],t[0]]))
  if not all(x==2 for x in counts.values()) or not rt.overlap(source):raise ValueError("invalid holdfast")
  if any(weight_byte[k] for k in range(*root)):raise ValueError("moving holdfast")
  for frond in fronds:
   for k in range(9):
    ft,_=tree(frond,k/8*2*math.pi)
    if ft.overlap(source) or not ft.overlap(rt):raise ValueError("frond intersects body or loses contact")
    checks+=1
 return checks
