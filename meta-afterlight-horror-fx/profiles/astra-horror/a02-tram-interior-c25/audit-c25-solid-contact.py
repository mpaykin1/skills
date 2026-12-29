"""Actual source mesh contact and convex-envelope collision proof; NumPy/SciPy CPU."""
import json,numpy as np,itertools
from scipy.spatial import ConvexHull
from pathlib import Path
EPS=2e-6
j=json.load(open('actual-c25-part-map.json'));T=np.fromfile('actual-c25-triangles.f64','<f8').reshape(-1,3,3);V=np.fromfile('actual-c25-new-vertices.f64','<f8').reshape(-1,28,3)
def tris(r):return T[r['start']:r['start']+r['triangles']]
A=[r for r in j['rows'] if r['source']=='new'];O=[r for r in j['rows'] if r['source']=='old'];lookup={r['id']:r for r in j['rows']}
def manifold(r):
 q=tris(r);v,idx=np.unique(np.round(q.reshape(-1,3),8),axis=0,return_inverse=True);i=idx.reshape(-1,3);edge=np.sort(np.stack([i.reshape(-1),np.roll(i,-1,axis=1).reshape(-1)],1),1);_,c=np.unique(edge,axis=0,return_counts=True)
 local=q-q[0,0];area=np.linalg.norm(np.cross(local[:,1]-local[:,0],local[:,2]-local[:,0]),axis=1);signed=np.einsum('ij,ij->i',local[:,0],np.cross(local[:,1],local[:,2])).sum()/6
 return {'id':r['id'],'triangles':len(q),'weldedVertices':len(v),'openEdges':int((c==1).sum()),'nonManifoldEdges':int((c!=2).sum()),'degenerateFaces':int((area<1e-12).sum()),'signedVolume':float(signed)}
def clip_triangle(tri,planes,tol=1e-9):
 p=list(tri)
 for eq in planes:
  if not p:return []
  n,d=eq[:3],eq[3];q=[]
  for a,b in zip(p,p[1:]+p[:1]):
   da=np.dot(n,a)+d;db=np.dot(n,b)+d;ia=da<=tol;ib=db<=tol
   if ia:q.append(a)
   if ia!=ib:q.append((da*b-db*a)/(da-db))
  p=q
 return p
def ray_parity(p,ts,d):
 d=np.array(d,float);d/=np.linalg.norm(d);e1=ts[:,1]-ts[:,0];e2=ts[:,2]-ts[:,0];h=np.cross(np.broadcast_to(d,e2.shape),e2);det=np.einsum('ij,ij->i',e1,h);good=abs(det)>1e-12
 f=np.zeros_like(det);f[good]=1/det[good];s=p-ts[:,0];u=f*np.einsum('ij,ij->i',s,h);q=np.cross(s,e1);v=f*(q@d);t=f*np.einsum('ij,ij->i',e2,q)
 r=np.sort(t[good&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(t>1e-7)]);ifdup=np.r_[True,np.diff(r)>1e-7] if len(r) else []
 return int(np.sum(ifdup))%2
parts=[manifold(r) for r in A];assert all(q['openEdges']==0 and q['nonManifoldEdges']==0 and q['degenerateFaces']==0 and q['signedVolume']>0 for q in parts)
contact=[]
unrelated=[];collisions=[];coveredPairs=0;hulls=[]
for k,a in enumerate(A):
 v=V[k];t=tris(a);source=j['contacts'][k];br=lookup[source['bracket']];be=lookup[source['beam']];n=np.asarray(source['normal']);c=np.asarray(source['center']);r=np.asarray(source['rim']);s=source['side'];face=source['face']
 brMax=float(np.max((tris(br)-c)@n));newMin=float(np.min((v-c)@n));oldBeamMin=float(np.min(s*(tris(be)[:,:,0]-face)));newBeamMax=float(np.max(s*(v[:,0]-face)));rimErr=float(np.max(abs(v[:7]-r)));footErr=float(np.max(abs(v[-7:,0]-face)))
 assert brMax<EPS and newMin>-EPS and oldBeamMin>-EPS and newBeamMax<EPS and rimErr<EPS and footErr<EPS
 contact.append({'part':a['id'],'oldBracket':br['id'],'oldBeam':be['id'],'sourceRimFloat32MaxError':rimErr,'sourceBrPlaneMaxM':brMax,'newBrPlaneMinM':newMin,'sourceBeamFaceMinM':oldBeamMin,'newBeamFaceMaxM':newBeamMax,'footFaceErrorM':footErr})
 # Conserve actual source surface; use an outer convex hull (larger than the new
 # loft), stronger than testing just its individual rendered triangles.
 hull=ConvexHull(v);hulls.append(hull)
 for b in O:
  if b['id'] in [br['id'],be['id']]:continue
  ts=tris(b);lo=np.asarray(a['min']);hi=np.asarray(a['max']);ov=np.minimum(hi,b['max'])-np.maximum(lo,b['min'])
  coveredPairs+=1
  if ov.min()<-EPS:continue
  keep=np.all(ts.max(1)>=lo-EPS,axis=1)&np.all(ts.min(1)<=hi+EPS,axis=1);ix=np.flatnonzero(keep);hits=[]
  for u in ix:
   if clip_triangle(ts[u],hull.equations):hits.append(int(u))
  ctr=v.mean(0);parities=[ray_parity(ctr,ts,d) for d in [[.87,.32,.41],[.17,.91,.26],[-.5,.13,.86]]]
  row={'part':a['id'],'source':b['id'],'name':b['name'],'broadOverlapAxisM':ov.tolist(),'actualTriangleAABBTests':len(ix),'conservativeHullIntersections':hits,'actualSourceCenterRayParity':parities}
  unrelated.append(row)
  if hits or all(parities):collisions.append(row)
assert not collisions,collisions
gaps=[]
for a,b in itertools.combinations(A,2):
 ov=np.minimum(a['max'],b['max'])-np.maximum(a['min'],b['min']);assert ov.min()<0;gaps.append(float(-ov.min()))
proof={'scope':'actual original bracket rim and actual belt face, actual nearby source triangles including roof skin/bow and candidate conservative convex envelopes, not full inherited tram collision or engineering','newClosedParts':parts,'sourceOldContacts':contact,'sourceOldContactCount':2*len(A),'actualNearbySourceMeshes':len(O),'allUnrelatedOldPairs':coveredPairs,'unrelatedBroadPhaseNarrowChecks':unrelated,'unintendedHullOrContainmentHits':len(collisions),'newNewAABBPairCount':len(gaps),'newNewMinAABBGapM':min(gaps),'allQualified':True}
Path('actual-c25-solid-contact-proof.json').write_text(json.dumps(proof,indent=2));print('closed',len(parts),'contacts',len(contact)*2,'old unrelated pairs',coveredPairs,'actual narrow pairs',len(unrelated),'triangle tests',sum(q['actualTriangleAABBTests'] for q in unrelated),'hits',len(collisions),'min new-new gap',min(gaps))
