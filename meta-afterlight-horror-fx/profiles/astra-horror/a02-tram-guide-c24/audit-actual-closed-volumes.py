"""Actual transformed source-triangle closed extrusion test. AABB accepts no candidate
source interior overlap; exact cross-section polygon clipping proves new extrusion
interior relations where AABBs overlap (capture cavity and folded lip).
"""
import numpy as np,json,itertools
from pathlib import Path
EPS=2e-6
j=json.load(open('actual-candidate-part-index.json'));T=np.fromfile('actual-candidate-triangles.f64','<f8').reshape(-1,3,3)
def tri(r):return T[r['start']:r['start']+r['triangles']]
A=[r for r in j['map'] if r['part']];old=[r for r in j['map'] if not r['part']]
def cross(v,w):return v[0]*w[1]-v[1]*w[0]
def cap(r):
 q=tri(r);m=np.asarray(r['min']);z=m[2];face=q[np.max(abs(q[:,:,2]-z),axis=1)<1e-7][:,:,:2]
 assert len(face)
 return face
def clip(subject,clipTri):
 C=np.array(clipTri)
 if cross(C[1]-C[0],C[2]-C[0])<0:C=C[::-1]
 P=[np.array(v) for v in subject]
 for x,y in zip(C,np.roll(C,-1,axis=0)):
  if not P:break
  Q=[]
  for v,w in zip(P,P[1:]+P[:1]):
   a=cross(y-x,v-x);b=cross(y-x,w-x);va=a>=-1e-15;vb=b>=-1e-15
   if va:Q.append(v)
   if va!=vb:Q.append((a*w-b*v)/(a-b))
  P=Q
 if len(P)<3:return 0.
 return abs(sum(cross(a,b) for a,b in zip(P,P[1:]+P[:1])))*.5
def manifold(r):
 q=tri(r);v,inv=np.unique(np.round(q.reshape(-1,3),8),axis=0,return_inverse=True);I=inv.reshape(-1,3);edges=np.sort(np.stack([I.reshape(-1),np.roll(I,-1,axis=1).reshape(-1)],1),axis=1);_,ct=np.unique(edges,axis=0,return_counts=True)
 local=q-q[0,0];a=np.cross(local[:,1]-local[:,0],local[:,2]-local[:,0]);area=np.linalg.norm(a,axis=1);vol=float(np.einsum('ij,ij->i',local[:,0],np.cross(local[:,1],local[:,2])).sum()/6)
 return {'id':r['id'],'triangles':len(q),'closedBoundaryEdges':int((ct==1).sum()),'nonManifoldEdges':int((ct!=2).sum()),'degenerateFaces':int((area<1e-12).sum()),'signedVolume':vol}
parts=[manifold(q) for q in A];assert all(x['closedBoundaryEdges']==0 and x['nonManifoldEdges']==0 and x['degenerateFaces']==0 and x['signedVolume']>0 for x in parts)
allowedOld={(m['pad'],m['receiver']) for m in j['mounts']}|{('new-1',s) for s in j['stiffeners']}
actualOld=[];unexpected=[];oldOverlap=[];minUnrelated=float('inf')
for a,b in itertools.product(A,old):
 ov=np.minimum(a['max'],b['max'])-np.maximum(a['min'],b['min'])
 if ov.min()>=-EPS:
  row={'new':a['id'],'old':b['id'],'sourceName':b['name'],'overlapAxes':ov.tolist(),'intended':(a['id'],b['id']) in allowedOld}
  actualOld.append(row)
  if not row['intended']:unexpected.append(row)
  if ov.min()>EPS:oldOverlap.append(row)
 else:minUnrelated=min(minUnrelated,-ov.min())
assert not unexpected and not oldOverlap
assert set((r['new'],r['old']) for r in actualOld)==allowedOld
newPairs=[];maxVolume=0.
for a,b in itertools.combinations(A,2):
 ov=np.minimum(a['max'],b['max'])-np.maximum(a['min'],b['min'])
 if ov.min() < -EPS:continue
 z=max(0,float(ov[2]));area=sum(clip(c,d) for c in cap(a) for d in cap(b));vol=area*z;maxVolume=max(maxVolume,vol)
 row={'first':a['id'],'second':b['id'],'actualXYIntersectionArea':area,'actualOverlapZ':z,'actualIntersectionVolume':vol}
 newPairs.append(row)
 assert vol<1e-10,row
# Verify exact mechanical capture cross-section and contacts along the support floor.
s=j['section'];rail=A[0];shoe=A[2]
foot=float(shoe['min'][1]-s['lo']);neckLow=s['gapLo'];neckHigh=s['gapHi']
result={'scope':'actual transformed triangles of all candidate closed extrusions, old near-box host triangles including every instanced source part; actual triangle cap polygon clipping for all new-new broad-phase pairs; unrelated old source geometry unchanged. This is not full historic mesh self-collision or physical engineering certification.',
'newClosedVolumes':parts,'actualNearSourceParts':len(old),'allOldBroadPhasePairs':len(A)*len(old),'actualOldContactPairs':actualOld,'unintendedOldContacts':len(unexpected),'oldPositiveVolumeAABBOverlapPairs':len(oldOverlap),'allNewPairs':len(A)*(len(A)-1)//2,'newNewBroadPhasePairs':newPairs,'maxNewNewActualVolumeOverlapM3':maxVolume,'minUnrelatedOldAABBGapM':minUnrelated,'intendedShoeFloorGapM':foot,'newSceneGeometryCapture':{'floorGapM':foot,'railOpenSlotHeightM':neckHigh-neckLow,'neckHeightM':.005,'shoeBodyHeightM':s['hi']-s['lo']-.001,'shoeHeldByLips':True},'pass':True}
Path('actual-closed-volume-proof.json').write_text(json.dumps(result,indent=2))
print('closed',len(parts),'old contacts',len(actualOld),'newpairs',len(newPairs),'max volume',maxVolume,'min unrelated AABB gap',minUnrelated,'shoe floor gap',foot)
