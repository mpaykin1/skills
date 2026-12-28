"""Independent vertical load path: test actual undersides against final, upward stone triangles. Horizontal coincidence is not a support."""
import numpy as np,json,collections,os
from pathlib import Path as P
p=P(__file__).resolve().parent;raw=json.loads((p/'axis-physical-bed-input.json').read_text());delta={q['id']:q for q in json.loads((p/'axis-milled-floor.json').read_text())};grid=collections.defaultdict(list)
def cross(a,b):return a[...,0]*b[...,1]-a[...,1]*b[...,0]
def tri(q):return np.array(q['p'])[np.array(q['ix']).reshape(-1,3)]
for k in raw['deck']:
 a=tri(delta.get(k['id'],k));a=a[np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])[:,1]>1.e-12]
 for t in a:
  xmin,ymin,zmin=np.floor(t.min(axis=0)).astype(int);xmax,ymax,zmax=np.floor(t.max(axis=0)).astype(int)
  for x in range(xmin,xmax+1):
   for z in range(zmin,zmax+1):grid[(x,z)].append(t)
for k,a0 in list(grid.items()):
 a=np.array(a0);T=a[:,:,[0,2]];AB=T[:,1]-T[:,0];AC=T[:,2]-T[:,0];det=cross(AB,AC);grid[k]=(T[:,0],AB,AC,det,a[:,:,1])
out=[]
for q in raw['rig']:
 if q['name'] not in ['wood','machined bed-shoe']:continue
 a=tri(q);a=a[np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])[:,1]<-1.e-10];centres=[];limited=[]
 for t in a:
  for bary in [[1/3]*3,[.75,.125,.125],[.125,.75,.125],[.125,.125,.75],[.49,.02,.49],[.49,.49,.02],[.02,.49,.49]]:centres.append(np.asarray(bary)@t)
 for v in centres:
  k=tuple(np.floor(v[[0,2]]).astype(int))
  if not k in grid:continue
  A,AB,AC,det,H=grid[k];Pnt=v[[0,2]]-A;vb=cross(Pnt,AC)/det;vc=cross(AB,Pnt)/det;va=1-vb-vc;hit=(va>=-1e-8)&(vb>=-1e-8)&(vc>=-1e-8)
  Y=H[:,0]*va+H[:,1]*vb+H[:,2]*vc;near=(v[1]-Y)[hit & (Y<v[1]+2.e-6)];
  if len(near):limited.append((max(0,float(near.min())),v.tolist()))
 limited.sort(key=lambda t:t[0]);ok=[x[1]for x in limited if x[0]<1.e-4]
 area=0
 if len(ok)>2:
  from scipy.spatial import ConvexHull
  try:area=float(ConvexHull(np.array(ok)[:,[0,2]]).volume)
  except Exception:pass
 out.append(dict(id=q['id'],kind=q['name'],tested=len(centres),directWithinPoint1mm=len(ok),closestM=limited[0][0] if limited else None,physicalWitness=limited[0][1] if limited else None,contactFootprintHullM2=area,hasSupportedPatch=area>1.e-6))
bad=[x for x in out if not x['hasSupportedPatch']];res=dict(method='Seven underside barycentric samples per actual downward triangle to a real upward-facing milled bed triangle. <0.1 mm machining interface; a patch needs >=1 mm² support hull and the separate solid-intersection test. Missing/undersampled contacts remain open.',count=len(out),missing=[x['id'] for x in bad],rows=out);(p/'axis-footing-contact.json').write_text(json.dumps(res,indent=2));print('supports',len(out)-len(bad),'/',len(out),'missing',[(b['id'],b['closestM'],b['directWithinPoint1mm']) for b in bad],flush=True)
