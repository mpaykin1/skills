"""Source-neutral closed cushion and source contact check for actual caller-provided fixtures."""
import numpy as np
from collections import Counter
from mathutils.bvhtree import BVHTree
def tri_tree(tri):
 if not len(tri):return None
 return BVHTree.FromPolygons(tri.reshape(-1,3).tolist(),np.arange(len(tri)*3).reshape(-1,3).tolist(),all_triangles=True)
def audit_moss(positions,faces,fixture,forbidden=None):
 p=np.asarray(positions,np.float64);f=np.asarray(faces)
 if p.ndim!=2 or p.shape[1]!=3 or f.ndim!=2 or f.shape[1]!=3 or not np.isfinite(p).all() or not np.issubdtype(f.dtype,np.integer) or f.min()<0 or f.max()>=len(p):raise ValueError("invalid mesh")
 if any(len(set(row))!=3 for row in f):raise ValueError("degenerate triangle")
 z=p[f];vol=float(np.einsum('ij,ij->i',z[:,0],np.cross(z[:,1],z[:,2])).sum()/6);edges=Counter(tuple(sorted((a,b)))for t in f for a,b in zip(t,np.roll(t,-1)))
 if not all(v==2 for v in edges.values()) or not vol>0:raise ValueError("not closed positive volume")
 a=tri_tree(z);contact=len(a.overlap(fixture))
 if contact<=0 or (forbidden is not None and a.overlap(forbidden)):raise ValueError("unsupported or forbidden contact")
 return {"contactPairs":contact,"volume":vol,"triangles":len(f)}
