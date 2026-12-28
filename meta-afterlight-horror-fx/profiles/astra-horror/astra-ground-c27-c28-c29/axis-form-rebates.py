"""Generate surgery tools from actual support envelopes. Every lower footprint is derived from the mounted physical mesh; not a broad rectangle spanning the track."""
import json,numpy as np
from collections import Counter
from pathlib import Path as P
from scipy.spatial import ConvexHull
p=P(__file__).resolve().parent
data=json.loads((p/'axis-physical-bed-input.json').read_text());deck=data['deck'];tools=[];stats=Counter()
def broad(a,b,tol=1e-6):return all(min(x[1],y[1])-max(x[0],y[0])>tol for x,y in zip(a,b))
for r in [dict(q,name='rail-foot')for q in data['feet']]+[q for q in data['rig'] if q['name'] not in ['rail']]:
 a=np.array(r['p']);xz=a[:,[0,2]];low=a[:,1].min();high=.32
 if low>.12:continue
 # Horizontal tool oversize gives working clearance along the face, not a narrower rail. The bottom remains on its measured sole.
 c=xz.mean(axis=0);rad=xz-c;m=np.linalg.norm(rad,axis=1);xz=c+rad*(1+.0025/np.maximum(.004,m).reshape(-1,1))
 original=a.copy()
 a[:,0]=xz[:,0];a[:,2]=xz[:,1]
 # Rail does not load the paving directly: its verified load path is steel → bearing hardware → sleepers/shoes. Leave a real 1.5 mm drainage allowance below the foot. The 12 μm machining allowance for supported sleeper/shoe soles is separate.
 if r['name']=='rail-foot':a=np.vstack((a,original));a[:,1]-=.0015
 else:a[:,1]-=.000012
 try:pl=xz[ConvexHull(xz).vertices];u=np.column_stack((pl[:,0],np.full(len(pl),high),pl[:,1]));points=np.unique(np.round(np.vstack((a,u)),9),axis=0);h=ConvexHull(points)
 except Exception as e:raise Exception((r['id'],str(e)))from e
 verts=sorted(set(h.simplices.ravel().tolist()));mp={v:i for i,v in enumerate(verts)};V=points[verts];f=[]
 for tri,eq in zip(h.simplices,h.equations):
  i,j,k=map(int,tri)
  if np.dot(np.cross(points[j]-points[i],points[k]-points[i]),eq[:3])<0:j,k=k,j
  f.extend([mp[i],mp[j],mp[k]])
 bb=np.stack((V.min(axis=0),V.max(axis=0)),axis=1).tolist()
 target=[q['id'] for q in deck if broad(bb,q['bb'])]
 if not target:continue
 tools.append(dict(id=r['id'],name=r['name'],p=V.tolist(),ix=f,bb=bb,targets=target));stats[r['name']]+=1
(p/'axis-milling-tools.json').write_text(json.dumps(tools,separators=(',',':')));print(dict(stats),'tools',len(tools),'pairs',sum(len(x['targets'])for x in tools),'slabs',len(set(k for x in tools for k in x['targets'])),flush=True)
