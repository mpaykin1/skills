#!/usr/bin/env python3
"""Private exact source geometry one-bounce diffuse bake. No geometry creation."""
import hashlib,json,sys,time,zlib,base64
import numpy as np
from scipy.spatial import cKDTree
from pathlib import Path
p=Path(sys.argv[1]);j=json.loads((p/'source-config.json').read_text())
a=np.fromfile(p/'source-mesh.bin',np.float32).reshape(-1,7);ids=np.fromfile(p/'source-index.bin',np.uint32).reshape(-1,3)
v=a[:,:3].astype(float)-j['localAnchor'];n=a[:,3:6].astype(float);n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-20);m=a[:,6].astype(int)
q=v[ids];c=q.mean(1);e1=q[:,1]-q[:,0];e2=q[:,2]-q[:,0];cross=np.cross(e1,e2);ar=np.linalg.norm(cross,axis=1)*.5;N=cross/(2*ar[:,None]+1e-20);M=m[ids[:,0]]
lo=q.min(1);hi=q.max(1);triIndex=np.arange(len(q));nn=n[ids].mean(1);nn/=np.maximum(np.linalg.norm(nn,axis=1)[:,None],1e-20)
assert np.min(np.sum(nn*N,axis=1))>.98
def occluded(a,b,exclude):
 d=b-a;L=np.linalg.norm(d);d=d/L
 low=np.minimum(a,b)-1e-5;high=np.maximum(a,b)+1e-5
 k=np.flatnonzero(np.all(hi>=low,axis=1)&np.all(lo<=high,axis=1)&(~np.isin(triIndex,exclude)))
 pvec=np.cross(d,e2[k]);det=np.einsum('ij,ij->i',e1[k],pvec)
 ok=np.abs(det)>1e-9;k=k[ok];pvec=pvec[ok];det=det[ok]
 if not len(k):return False
 tvec=a-q[k,0];u=np.einsum('ij,ij->i',tvec,pvec)/det;v0=np.cross(tvec,e1[k]);w=np.einsum('j,ij->i',d,v0)/det;dist=np.einsum('ij,ij->i',e2[k],v0)/det
 return bool(np.any((u>=-1e-6)&(w>=-1e-6)&(u+w<=1.000001)&(dist>0.004)&(dist<L-.004)))
# Supply exact material roles/palettes and conservative diffuse reflectance
# from the authorized input shader; do not guess or boost them.
glow={int(k):np.asarray(v) for k,v in j['emissiveRadianceRGB'].items()}
albedo={int(k):np.asarray(v) for k,v in j['reflectorDiffuseAlbedoRGB'].items()}
modulation=float(j['sourceMeanEmissiveModulation']);assert 0<=modulation<=1.5
assert all(np.all((v>=0)&np.isfinite(v)) for v in glow.values())
assert all(np.all((v>=0)&(v<=1)) for v in albedo.values())
emit=np.where(np.isin(M,list(glow))&(ar>.01)&(np.abs(N[:,1])<.2))[0]
patch=np.where(np.isin(M,list(albedo))&(N[:,1]>.7)&(ar>.002))[0]
tree=cKDTree(c[patch]);received={};tested=blocked=0
for ei in emit:
 for pi in patch[tree.query_ball_point(c[ei],2.1)]:
  d=c[pi]-c[ei];L=np.linalg.norm(d);D=d/L;ce=N[ei]@D;cp=N[pi]@(-D)
  if L<.06 or ce<.08 or cp<.08:continue
  tested+=1
  if occluded(c[ei]+N[ei]*.008,c[pi]+N[pi]*.008,[ei,pi]):blocked+=1;continue
  weight=ce*cp*ar[ei]/(np.pi*L*L+ar[ei])
  received.setdefault(int(pi),[]).append((int(ei),float(weight)))
print('first',tested,blocked,sum(map(len,received.values())),len(received),flush=True)
patchLight={};maxIncoming=0.;maxRadiance=0.
for pi,paths in received.items():
 weights=sum(w for _,w in paths);maxIncoming=max(maxIncoming,weights)
 # Never aggregate above the unit hemispherical bound.
 rad=sum(np.asarray(glow[int(M[ei])])*modulation*w for ei,w in paths)/max(1.,weights)
 patchLight[pi]=rad*albedo[int(M[pi])]
 maxRadiance=max(maxRadiance,float(patchLight[pi].max()))
# Receiver vertices on original nonemissive surface materials only.
# Build actual incident-triangle lists and local KD tree.
recv=np.where(np.isin(m,j['receiverMaterials']))[0];rtree=cKDTree(v[recv]);inc=[[] for _ in range(len(v))]
for ti,tri in enumerate(ids):
 for vi in tri:inc[vi].append(ti)
coeff=np.zeros((len(v),3)); perVertex=[{} for _ in range(len(v))];rayTest=rayBlocked=rayClear=0;maxSecondDist=0.;maxSecondFactor=0.
for k,(pi,rad) in enumerate(patchLight.items()):
 for vi in recv[rtree.query_ball_point(c[pi],1.65)]:
  d=v[vi]-c[pi];L=np.linalg.norm(d)
  if L<.055:continue
  D=d/L;ce=N[pi]@D;cp=n[vi]@(-D)
  if ce<.08 or cp<.08:continue
  weight=ce*cp*ar[pi]/(np.pi*L*L+ar[pi]);power=rad*weight
  if power.max()<.000025:continue
  rayTest+=1
  if occluded(c[pi]+N[pi]*.008,v[vi]+n[vi]*.008,[pi,*inc[vi]]):rayBlocked+=1;continue
  rayClear+=1;perVertex[vi][pi]=power;maxSecondDist=max(maxSecondDist,L);maxSecondFactor=max(maxSecondFactor,weight)
 print('progress',k,len(patchLight),rayTest,rayClear,flush=True) if k%60==0 else None
# Forbid vertex interpolation through a partially shadowed adjacent actual face.
# A per-patch contribution survives only if all three vertices and center of
# every incident triangle are visible through the same pair of source faces.
# Iteratively remove invalid shared-corner contributions; no fabricated cut.
centerTest=centerBlocked=pruned=0
for ti,tri in enumerate(ids):
 keys=set().union(*(perVertex[vi].keys() for vi in tri))
 for pi in keys:
  if any(pi not in perVertex[vi] for vi in tri):
   for vi in tri:
    if perVertex[vi].pop(pi,None) is not None:pruned+=1
   continue
  d=c[ti]-c[pi];L=np.linalg.norm(d);D=d/max(L,1e-20)
  centerTest+=1
  if not (L>=.055 and N[pi]@D>.08 and N[ti]@(-D)>.08 and not occluded(c[pi]+N[pi]*.008,c[ti]+N[ti]*.008,[pi,ti])):
   centerBlocked+=1
   for vi in tri:
    if perVertex[vi].pop(pi,None) is not None:pruned+=1
# Reconcile shared corners to full support: all three vertices or none.
changed=True
while changed:
 changed=False
 for tri in ids:
  keys=set().union(*(perVertex[vi].keys() for vi in tri))
  for pi in keys:
   if any(pi not in perVertex[vi] for vi in tri):
    for vi in tri:
     if perVertex[vi].pop(pi,None) is not None:pruned+=1;changed=True
for vi,paths in enumerate(perVertex):
 if paths:coeff[vi]=sum(paths.values())
print('second',rayTest,rayBlocked,rayClear,'center',centerTest,centerBlocked,'pruned',pruned,flush=True)

# Separately bake directly illuminated actual sill/frame faces so the original
# physical path can be audited independently from the reflected component.
directPaths=[{} for _ in range(len(v))];dTest=dBlock=dClear=dCenter=dCenterBlock=dPruned=0
for pi,paths in received.items():
 for ei,_ in paths:
  for vi in ids[pi]:
   if ei in directPaths[vi]:continue
   L=np.linalg.norm(v[vi]-c[ei]);D=(v[vi]-c[ei])/max(L,1e-20);ce=N[ei]@D;cp=n[vi]@(-D)
   if L<.055 or ce<.08 or cp<.08:continue
   dTest+=1
   if occluded(c[ei]+N[ei]*.008,v[vi]+n[vi]*.008,[ei,*inc[vi]]):dBlock+=1;continue
   w=ce*cp*ar[ei]/(np.pi*L*L+ar[ei])
   directPaths[vi][ei]=w;dClear+=1
for ti,tri in enumerate(ids):
 keys=set().union(*(directPaths[vi].keys() for vi in tri))
 for ei in keys:
  if any(ei not in directPaths[vi] for vi in tri):
   for vi in tri:
    if directPaths[vi].pop(ei,None) is not None:dPruned+=1
   continue
  d=c[ti]-c[ei];L=np.linalg.norm(d);D=d/max(L,1e-20);dCenter+=1
  if not (L>=.055 and N[ei]@D>.08 and N[ti]@(-D)>.08 and not occluded(c[ei]+N[ei]*.008,c[ti]+N[ti]*.008,[ei,ti])):
   dCenterBlock+=1
   for vi in tri:
    if directPaths[vi].pop(ei,None) is not None:dPruned+=1
changed=True
while changed:
 changed=False
 for tri in ids:
  keys=set().union(*(directPaths[vi].keys() for vi in tri))
  for ei in keys:
   if any(ei not in directPaths[vi] for vi in tri):
    for vi in tri:
     if directPaths[vi].pop(ei,None) is not None:dPruned+=1;changed=True
direct=np.zeros_like(coeff)
for vi,paths in enumerate(directPaths):
 if paths:direct[vi]=sum(np.asarray(glow[int(M[ei])])*modulation*w for ei,w in paths.items())/max(1.,sum(paths.values()))
dnz=direct.max(1)>0
print('direct',dTest,dBlock,dClear,dCenter,dCenterBlock,dPruned,int(dnz.sum()),direct.max(0),flush=True)

nz=coeff.max(1)>0;print('retained',int(nz.sum()),'max',coeff.max(0),'quantiles',np.quantile(coeff[nz].max(1),[0,.25,.5,.9,1]).tolist() if nz.any() else [],flush=True)
for x in np.unique(m[nz]):print('material',x,int(sum(nz&(m==x))),coeff[nz&(m==x)].max(0),flush=True)
report=dict(directRayTests=dTest,directBlocked=dBlock,directClear=dClear,directCenterTests=dCenter,directCenterBlocked=dCenterBlock,directPruned=dPruned,directRetainedVertexCount=int(dnz.sum()),directRetainedTriangleCount=int(np.count_nonzero(np.all(dnz[ids],axis=1))),directMaxIrradiance=float(direct.max()),status='CPU_EXACT_LOCAL_DIFFUSE_BOUNCE',sourceHouseTriangles=len(q),sourceUniqueVertices=len(v),emittingTriangles=len(emit),candidateReflectors=len(patch),firstLegTests=tested,firstLegBlocked=blocked,firstLegClear=sum(map(len,received.values())),litReflectorTriangles=len(received),maxIncidentFormSum=maxIncoming,maxReflectorRadiance=maxRadiance,secondLegTests=rayTest,secondLegBlocked=rayBlocked,secondLegClear=rayClear,receiverCenterTests=centerTest,receiverCenterBlocked=centerBlocked,prunedVertexPatchContributions=pruned,retainedVertexCount=int(nz.sum()),retainedTriangleCount=int(np.count_nonzero(np.all(nz[ids],axis=1))),retainedMaxIrradiance=float(coeff.max()),maxSecondDistanceMeters=maxSecondDist,maxSecondFormFactor=maxSecondFactor,scope='Actual source triangle rays, original emissive palette mean, conservative diffuse albedo, two physical legs with local centroid/corner visibility. No global or new geometry.')
(p/'bake-preview.json').write_text(json.dumps(report,indent=2)+'\n');np.save(p/'coeff.npy',coeff.astype(np.float32));np.save(p/'direct.npy',direct.astype(np.float32))
