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
# Alternative deterministic source arc-length bend, not vertex-edge projection.
# Actual PIP-to-tip source centerline and transverse palm axis; one analytic
# curvature limit from source radial thickness and a protected geodesic cut.
# Frozen criteria: no added nonadjacent pair at any exact source phase
# (wrist-only comparison), max edge strain ≤10%, forearm/non-target seam
# byte exact; local distal centroid move ≥.015 normalized source units.
GATES={'maxNewPairs':0,'maxSameComponent':0,'maxEdgeStrain':.10,'minDistalCentroidMoveNormalized':.015,'fixedWristAndForearm':True,'phases':[i/16 for i in range(1,17)],'maxDonorAngleDegrees':32,'curvatureRadialBound':.095,'targetTipMoveNormalized':.0155}
def native_cross(t,u):
 return bool(BVHTree.FromPolygons(t.tolist(),[[0,1,2]],all_triangles=True,epsilon=0).overlap(BVHTree.FromPolygons(u.tolist(),[[0,1,2]],all_triangles=True,epsilon=0)))
T=np.array([[0,0,0],[1,0,0],[0,1,0]],float);A=np.array([[.2,.2,-1],[.2,.2,1],[.7,.2,0]],float);B=np.array([[.7,.7,-1],[.7,.7,1],[.9,.7,0]],float)
assert native_cross(T,A) and not native_cross(T,B)
def smooth(t):t=np.clip(t,0,1);return t*t*(3-2*t)
def solve(side):
 h,rest,I,w,lab,skinWeights,skinIds,frames,first,W,E,G,comp=read(side,[i/16 for i in range(1,17)]);nw=len(first);scale=h['scale'];p=rest[first].astype(float)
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
 # Source PIP-to-tip centerline and transverse anatomical palm axis.
 # Choose an actual source-aligned flexion axis perpendicular to the
 # longitudinal link, not a potentially ill-conditioned adjacent-link cross.
 d=np.array(h['DIGITS'][digit]['p'],float)*scale;origin=d[1];long=d[3]-d[1];long/=np.linalg.norm(long)
 X=np.array([-1.,0.,0.]);hingeAxis=X-long*(X@long);hingeAxis/=np.linalg.norm(hingeAxis);bendAxis=np.cross(hingeAxis,long)
 axial=(p-origin)@long;radial=(p-origin)@bendAxis;transverse=(p-origin)@hingeAxis
 # Exact source interface seam cannot move. Start at the actual PIP,
 # or farther only if source cut vertices reach distal to it.
 start=max(0.,float(axial[seam].max())+.002*scale);hinge=origin+long*start
 x=axial-start;allowed=selected&(x>0);assert not np.any(allowed[seam])
 pin=~allowed
 R=float(np.max(np.abs(radial[allowed])));length=float(x[allowed].max());assert R>0 and length>0
 # Solve solely for a preset quantitative local tip displacement,
 # without contact results in the objective. Use the source radial bound
 # 9.5% (below frozen 10% edge-strain gate), and donor max32°. No sweep.
 tip=allowed&(L==ids[-1])&(x>=np.quantile(x[allowed&(L==ids[-1])],.75))
 assert tip.sum()>30
 from scipy.optimize import brentq
 def tip_delta(k):
  z=x[tip];rr=radial[tip];tt=transverse[tip];ang=k*z
  sn=np.sin(ang)[:,None];cs=np.cos(ang)[:,None]
  C=hinge+long[None,:]*sn/k+bendAxis[None,:]*(1-cs)/k
  Bb=bendAxis[None,:]*cs-long[None,:]*sn
  p1=C+Bb*rr[:,None]+hingeAxis[None,:]*tt[:,None]
  return float(np.linalg.norm((p1-p[tip]).mean(0))/scale)
 kmax=min(.095/R,np.deg2rad(32)/length)
 assert tip_delta(kmax)>=.0155
 curvature=brentq(lambda k:tip_delta(k)-.0155,1e-4,kmax,xtol=1e-12)
 maxAngle=curvature*length
 assert curvature*R<=.09500000001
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
  q=wristOnly[first].astype(float);k=curvature*smooth(phase);sx=x[allowed];rr=radial[allowed];tt=transverse[allowed]
  angle=k*sx;sn=np.sin(angle)[:,None];cs=np.cos(angle)[:,None]
  C=hinge+long[None,:]*sn/k+bendAxis[None,:]*(1-cs)/k
  B=bendAxis[None,:]*cs-long[None,:]*sn
  bent=C+B*rr[:,None]+hingeAxis[None,:]*tt[:,None]
  delta=bent-p[allowed]
  q[allowed]+=delta@M[:3,:3].T
  return q[w].astype('f4')
 assert np.array_equal(transform(rest,np.eye(4),0),rest)
 # Distal tip actual source geometry, not bone only; visible motion value
 # measured at source vertex centroid in exact fixed wrist coordinate.
 tip=allowed&(L==ids[-1])&(x>=np.quantile(x[allowed&(L==ids[-1])],.75))
 assert tip.sum()>30
 forearm=(L==0)&~allowed
 # Actual protected seam/shell counts and source topology.
 r={'side':side,'sourceSHA':h['sha'],'sourceRestSHA':h['restSha'],'vertices':h['vertices'],'faces':h['faces'],'weld':h['weld'],'scale':scale,'digit':h['DIGITS'][digit]['name'],'shellComponents':shell,'mixedComponents':mixed,'geodesicSelectedWeldVertices':int(selected.sum()),'ambiguousWeldPins':len(ambiguous),'cutSeamPins':len(seam),'allowedWeldVertices':int(allowed.sum()),'allowedSourceVertices':int(allowed[w].sum()),'protectedSourceVertices':int((~allowed)[w].sum()),'forearmWeldPins':int(forearm.sum()),'tipWeldVertices':int(tip.sum()),'hinge':hinge.tolist(),'hingeAxis':hingeAxis.tolist(),'arcStartNormalized':start/scale,'sourceRadialMaxNormalized':R/scale,'arcLengthNormalized':length/scale,'curvatureTimesRadialBound':curvature*R,'maxAnalyticBendDegrees':np.rad2deg(maxAngle),'axisAlongSourceX':float(hingeAxis[0]),'neutralPairs':pair_stats(neutralPairs),'frames':[]}
 print('SOURCE',side,{k:r[k]for k in ['digit','shellComponents','mixedComponents','allowedWeldVertices','cutSeamPins','tipWeldVertices','hingeAxis']},flush=True)
 Euse=E[allowed[E].any(1)]
 for phase,M,wristOnly,full in frames:
  assert np.array_equal(wristOnly[first][w],wristOnly)
  candidate=transform(wristOnly,M,phase)
  assert np.array_equal(candidate[~allowed[w]],wristOnly[~allowed[w]])
  a0=wristOnly[first].astype(float);a1=candidate[first].astype(float);af=full[first].astype(float)
  basePairs=pairs(wristOnly);fullPairs=pairs(full) if phase in [.25,.5,.75,1.] else None;candPairs=pairs(candidate)
  new=candPairs-basePairs;oldNew=fullPairs-basePairs if fullPairs is not None else None
  d0=np.linalg.norm(a0[Euse[:,0]]-a0[Euse[:,1]],axis=1);d1=np.linalg.norm(a1[Euse[:,0]]-a1[Euse[:,1]],axis=1)
  strain=np.abs(d1-d0)/np.maximum(d0,1e-12)
  tipMove=float(np.linalg.norm(a1[tip].mean(0)-a0[tip].mean(0))/scale);oldMove=float(np.linalg.norm(af[tip].mean(0)-a0[tip].mean(0))/scale)
  rz={'phase':phase,'wristOnlyPairs':len(basePairs),'wristIntroducedVsNeutral':len(basePairs-neutralPairs),'existingFullIntroducedVsSameWrist':pair_stats(oldNew) if oldNew is not None else None,'candidateIntroducedVsSameWrist':pair_stats(new),'candidateIntroducedVsNeutral':pair_stats(candPairs-neutralPairs),'candidateNewComparedToExistingFull':len(candPairs-fullPairs) if fullPairs is not None else None,'resolvedFromExistingFull':len(fullPairs-candPairs) if fullPairs is not None else None,'strainQuantiles':np.quantile(strain,[.5,.95,.99,1]).tolist(),'candidateTipMoveNormalized':tipMove,'existingTipMoveNormalized':oldMove,'seamExact':bool(np.array_equal(a1[seam],a0[seam])),'protectedExact':bool(np.array_equal(candidate[~allowed[w]],wristOnly[~allowed[w]])),'forearmExact':bool(np.array_equal(a1[forearm],a0[forearm]))}
  rz['gate']=bool(not new and rz['strainQuantiles'][-1]<=GATES['maxEdgeStrain'] and rz['seamExact'] and rz['protectedExact'] and rz['forearmExact'])
  r['frames'].append(rz);print('PHASE',side,phase,len(oldNew) if oldNew is not None else 'extra','→',len(new),'strain',rz['strainQuantiles'][-1],'tip',tipMove,'old',oldMove,'gate',rz['gate'],flush=True)
 r['materialMotion']=r['frames'][-1]['candidateTipMoveNormalized']>=GATES['minDistalCentroidMoveNormalized']
 r['accepted']=r['materialMotion'] and all(x['gate']for x in r['frames'])
 return r
out={'gates':GATES,'nativeControls':{'crossing':True,'overlappingAabbDisjoint':False},'hands':[],'scope':'left source arc fixed prior analytic solve, 16 independent actual source DQS phases incl four exact original checkpoints, no swept proof; native discrete contacts only'}
for side in [0]:
 out['hands'].append(solve(side));Path('dense-receipt.partial.json').write_text(json.dumps(out,indent=2))
out['status']='PASS_DISCRETE_ONLY' if all(x['accepted']for x in out['hands'])else 'HOLD';out['sweptProof']=False
Path('dense-receipt.json').write_text(json.dumps(out,indent=2));print('FINAL',out['status'],flush=True)
