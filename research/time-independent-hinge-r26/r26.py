"""Source-geodesic independent distal hinge across garment and armor layers.
No source binary output. Actual original DQS wrist and source topology preserved.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path.cwd()))
from source import read
import numpy as np,json
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from mathutils.bvhtree import BVHTree
from collections import Counter
# A distinct action from the failed thumb/pivot/wrist sweeps: left little
# finger and right index DIP hinge. One source-donor-limited 32° target,
# shared spatial weight across all source layers, geodesic seam taper.
# Frozen criteria: no added nonadjacent pair at any exact source phase
# (wrist-only comparison), max edge strain ≤10%, forearm/non-target seam
# byte exact; local distal centroid move ≥.015 normalized source units.
GATES={'maxNewPairs':0,'maxSameComponent':0,'maxEdgeStrain':.10,'minDistalCentroidMoveNormalized':.015,'fixedWristAndForearm':True,'phases':[.25,.5,.75,1.],'angleDegrees':32}
def native_cross(t,u):
 return bool(BVHTree.FromPolygons(t.tolist(),[[0,1,2]],all_triangles=True,epsilon=0).overlap(BVHTree.FromPolygons(u.tolist(),[[0,1,2]],all_triangles=True,epsilon=0)))
T=np.array([[0,0,0],[1,0,0],[0,1,0]],float);A=np.array([[.2,.2,-1],[.2,.2,1],[.7,.2,0]],float);B=np.array([[.7,.7,-1],[.7,.7,1],[.9,.7,0]],float)
assert native_cross(T,A) and not native_cross(T,B)
def smooth(t):t=np.clip(t,0,1);return t*t*(3-2*t)
def solve(side):
 h,rest,I,w,lab,skinWeights,skinIds,frames,first,W,E,G,comp=read(side);nw=len(first);scale=h['scale'];p=rest[first].astype(float)
 assert np.array_equal(rest[first][w],rest)
 # Source meshopt transport exact, original UV/texture/skin arrays untouched.
 L=lab[first];digit=0 if side==0 else 3;ids=[1+digit*3,2+digit*3,3+digit*3];selected=np.isin(L,ids)
 # Source-linked geodesic labels must agree across welded duplicates. Record
 # any label disagreements and pin the whole corresponding welded vertex.
 ambiguous=np.unique(w[lab!=L[w]])
 selected[ambiguous]=False
 # Source exact digit shell and mixed garment layers, not inferred anatomy.
 shell=[]
 for c in np.unique(comp[selected]):
  q=comp==c;frac=np.count_nonzero(q&selected)/np.count_nonzero(q)
  if frac>.95:shell.append(int(c))
 assert len(shell)==1
 mixed=[int(c) for c in np.unique(comp[selected]) if c not in shell]
 # Protect cut seams where selected source geodesic label joins non-target.
 cut=E[selected[E[:,0]]!=selected[E[:,1]]]
 seam=np.unique(cut);seam=seam[selected[seam]]
 pin=~selected;pin[seam]=True
 # Additional source proximal hinge plane: distal axis from actual centerline.
 d=np.array(h['DIGITS'][digit]['p'],float)*scale;hinge=d[2];long=d[3]-d[2];long/=np.linalg.norm(long)
 hingeAxis=np.cross(d[2]-d[1],d[3]-d[2]);hingeAxis/=np.linalg.norm(hingeAxis)
 if hingeAxis[0]>0:hingeAxis=-hingeAxis
 # Source-specific shared hinge scalar: exact axial coordinate for all layers.
 # The transition width .018 (original R15 distal-joint half-width) is
 # independent of contact outcome, not a deformation threshold sweep.
 x=(p-hinge)@long;half=.018*scale
 common=smooth((x+half)/(2*half));pin|=(x<=-half)
 # Geodesic shortest physical path from exact protected seam, on original
 # welded triangle graph. Same source layer support field; no global nearest
 # normal or signed volume claims on these open surfaces.
 lengths=np.linalg.norm(p[E[:,0]]-p[E[:,1]],axis=1)
 Ge=coo_matrix((np.r_[lengths,lengths],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(nw,nw)).tocsr()
 dist=dijkstra(Ge,directed=False,indices=np.flatnonzero(pin),min_only=True)
 # Disconnected selected shell with no pinned vertex is invalid.
 assert np.isfinite(dist[selected]).all()
 seamWeight=smooth(dist/(.018*scale));wt=np.minimum(common,seamWeight);wt[pin]=0
 allowed=wt>0
 assert np.all(selected[allowed]) and not np.any(allowed&pin)
 assert np.all(wt[~selected]==0)
 # Exact full-source boundary and seam. Source triangles crossing selected
 # contour are tracked; no detached rigid component.
 face=comp[W[:,0]]
 # Full source triangle pair test; exclude shared welded corners, stable IDs.
 def pairs(z):
  tree=BVHTree.FromPolygons(z.tolist(),I.tolist(),all_triangles=True,epsilon=0)
  o=np.asarray(tree.overlap(tree),dtype=np.int64)
  if not len(o):return set()
  o=o[o[:,0]<o[:,1]];a=W[o[:,0]];b=W[o[:,1]]
  o=o[~(a[:,:,None]==b[:,None,:]).any(axis=(1,2))]
  return set(map(tuple,o.tolist()))
 def pair_stats(q):
  if not q:return {'total':0,'same':0,'cross':0,'top':[]}
  a=np.array(sorted(q));x=face[a[:,0]];y=face[a[:,1]]
  c=Counter((min(int(u),int(v)),max(int(u),int(v)))for u,v in zip(x,y))
  return {'total':len(q),'same':int((x==y).sum()),'cross':int((x!=y).sum()),'top':[[list(k),v] for k,v in c.most_common(8)]}
 neutralPairs=pairs(rest)
 # Exact source neutral returns without arithmetic; no GLB or material edits.
 def transform(wristOnly,M,phase):
  if phase==0:return wristOnly.copy()
  q=wristOnly[first].astype(float);pivot=M[:3,:3]@hinge+M[:3,3];axis=M[:3,:3]@hingeAxis;axis/=np.linalg.norm(axis)
  ang=np.deg2rad(32*smooth(phase))*wt[allowed]
  v=q[allowed]-pivot;c=np.cos(ang)[:,None];s=np.sin(ang)[:,None]
  q[allowed]=pivot+v*c+np.cross(axis[None,:],v)*s+axis[None,:]*(v@axis)[:,None]*(1-c)
  return q[w].astype('f4')
 assert np.array_equal(transform(rest,np.eye(4),0),rest)
 # Distal tip actual source geometry, not bone only; visible motion value
 # measured at source vertex centroid in exact fixed wrist coordinate.
 tip=allowed&(L==ids[-1])&(x>=np.quantile(x[allowed&(L==ids[-1])],.75))
 assert tip.sum()>30
 forearm=(L==0)&~allowed
 # Actual protected seam/shell counts and source topology.
 r={'side':side,'sourceSHA':h['sha'],'sourceRestSHA':h['restSha'],'vertices':h['vertices'],'faces':h['faces'],'weld':h['weld'],'scale':scale,'digit':h['DIGITS'][digit]['name'],'shellComponents':shell,'mixedComponents':mixed,'geodesicSelectedWeldVertices':int(selected.sum()),'ambiguousWeldPins':len(ambiguous),'cutSeamPins':len(seam),'allowedWeldVertices':int(allowed.sum()),'allowedSourceVertices':int(allowed[w].sum()),'protectedSourceVertices':int((~allowed)[w].sum()),'forearmWeldPins':int(forearm.sum()),'tipWeldVertices':int(tip.sum()),'hinge':hinge.tolist(),'hingeAxis':hingeAxis.tolist(),'axisAlongSourceX':float(hingeAxis[0]),'neutralPairs':pair_stats(neutralPairs),'frames':[]}
 print('SOURCE',side,{k:r[k]for k in ['digit','shellComponents','mixedComponents','allowedWeldVertices','cutSeamPins','tipWeldVertices','hingeAxis']},flush=True)
 Euse=E[allowed[E].any(1)]
 for phase,M,wristOnly,full in frames:
  assert np.array_equal(wristOnly[first][w],wristOnly)
  candidate=transform(wristOnly,M,phase)
  assert np.array_equal(candidate[~allowed[w]],wristOnly[~allowed[w]])
  a0=wristOnly[first].astype(float);a1=candidate[first].astype(float);af=full[first].astype(float)
  basePairs=pairs(wristOnly);fullPairs=pairs(full);candPairs=pairs(candidate)
  new=candPairs-basePairs;oldNew=fullPairs-basePairs
  d0=np.linalg.norm(a0[Euse[:,0]]-a0[Euse[:,1]],axis=1);d1=np.linalg.norm(a1[Euse[:,0]]-a1[Euse[:,1]],axis=1)
  strain=np.abs(d1-d0)/np.maximum(d0,1e-12)
  tipMove=float(np.linalg.norm(a1[tip].mean(0)-a0[tip].mean(0))/scale);oldMove=float(np.linalg.norm(af[tip].mean(0)-a0[tip].mean(0))/scale)
  rz={'phase':phase,'wristOnlyPairs':len(basePairs),'wristIntroducedVsNeutral':len(basePairs-neutralPairs),'existingFullIntroducedVsSameWrist':pair_stats(oldNew),'candidateIntroducedVsSameWrist':pair_stats(new),'candidateIntroducedVsNeutral':pair_stats(candPairs-neutralPairs),'candidateNewComparedToExistingFull':len(candPairs-fullPairs),'resolvedFromExistingFull':len(fullPairs-candPairs),'strainQuantiles':np.quantile(strain,[.5,.95,.99,1]).tolist(),'candidateTipMoveNormalized':tipMove,'existingTipMoveNormalized':oldMove,'seamExact':bool(np.array_equal(a1[seam],a0[seam])),'protectedExact':bool(np.array_equal(candidate[~allowed[w]],wristOnly[~allowed[w]])),'forearmExact':bool(np.array_equal(a1[forearm],a0[forearm]))}
  rz['gate']=bool(not new and rz['strainQuantiles'][-1]<=GATES['maxEdgeStrain'] and rz['seamExact'] and rz['protectedExact'] and rz['forearmExact'])
  r['frames'].append(rz);print('PHASE',side,phase,len(oldNew),'→',len(new),'strain',rz['strainQuantiles'][-1],'tip',tipMove,'old',oldMove,'gate',rz['gate'],flush=True)
 r['materialMotion']=r['frames'][-1]['candidateTipMoveNormalized']>=GATES['minDistalCentroidMoveNormalized']
 r['accepted']=r['materialMotion'] and all(x['gate']for x in r['frames'])
 return r
out={'gates':GATES,'nativeControls':{'crossing':True,'overlappingAabbDisjoint':False},'hands':[],'scope':'actual source rest/skin transport and same source wrist pose; independent distal source hinge across geodesic layers; discrete CPU not continuous trajectory or native visible claim'}
for side in [0,1]:
 out['hands'].append(solve(side));Path('receipt.partial.json').write_text(json.dumps(out,indent=2))
out['status']='PASS_DISCRETE_ONLY' if all(x['accepted']for x in out['hands'])else 'HOLD';out['sweptProof']=False
Path('receipt.json').write_text(json.dumps(out,indent=2));print('FINAL',out['status'],flush=True)
