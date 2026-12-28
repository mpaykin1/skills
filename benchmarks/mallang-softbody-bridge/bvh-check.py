from pathlib import Path
import numpy as np,runpy,json
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parent
m=runpy.run_path(str(root/'softbody-kernel.py'));c2,gate,press,cap=[m[k] for k in ('c2','gate','press','smoothcap')]
v=np.fromfile(root/'private-pos.bin','<f4').reshape(-1,3);ind=np.fromfile(root/'private-index.bin','<u4').reshape(-1,3);p,inv=np.unique(v,axis=0,return_inverse=True);f=inv[ind];x,y,z=p.T
region=(x>.028)&(y>.583)&(y<.675)&(abs(z)<.061);w=c2(np.sqrt(((y-.629)/.044)**2+(z/.058)**2))*c2(np.clip((.044-x)/.016,0,1))*gate(region)
active=np.flatnonzero(w[f].max(1)>0);fixed=np.flatnonzero(w[f].max(1)==0)
def tree(q,fac):return BVHTree.FromPolygons(q.tolist(),f[fac].tolist(),all_triangles=True)
def filterpairs(A,B,I,swap):
 a=np.asarray(I,dtype=int)
 if not a.size:return np.array([],np.int64)
 u=A[a[:,0]];v=B[a[:,1]]
 if swap:
  ok=u<v;u=u[ok];v=v[ok]
 keep=np.ones(len(u),bool)
 for i in range(3):
  for j in range(3):keep&=f[u,i]!=f[v,j]
 u=u[keep];v=v[keep];return np.unique(np.minimum(u,v).astype(np.int64)*len(f)+np.maximum(u,v))
# only stationary source geometry in fixed tree; pair baseline preserved.
stat=tree(p,fixed);base=None;rows=[]
for n in [0,15,30,45,60,75,89,104,119,134,149,164,179]:
 env=0 if n in [0,179] else np.sin(np.pi*n/179)**4
 d=np.zeros_like(p);d[:,0]=-press(np.float32(.0021*env),np.float32(.00155))*w;d[:,2]=np.float32(.00013*env*np.sin(n*.12))*w
 q=p+cap(d,np.where(w>0,np.float32(.0018),0).astype('f'))
 a=tree(q,active);aa=filterpairs(active,active,a.overlap(a),True);ab=filterpairs(active,fixed,a.overlap(stat),False);pairs=np.union1d(aa,ab)
 if base is None:base=pairs
 new=np.setdiff1d(pairs,base);rows.append({'phase':n,'activeSelfPairs':len(aa),'activeFixedPairs':len(ab),'newPairsVsRest':len(new),'removedPairs':len(np.setdiff1d(base,pairs))});print(n,len(new),flush=True)
out={'scope':'actual Blender BVH on welded source, moving vs moving/static nonneighbor triangle pairs, exclude all topology neighbors; 13 sampled phases, baseline relative, no continuous guarantee or static/static audit','weldedVertices':len(p),'activeFaces':len(active),'fixedFaces':len(fixed),'sourceNonneighborPairs':len(base),'phases':rows,'newPairs':sum(r['newPairsVsRest'] for r in rows)}
(root/'bvh-receipt.json').write_text(json.dumps(out,indent=2));assert out['newPairs']==0
