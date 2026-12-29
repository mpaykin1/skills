#!/usr/bin/env python3
"""Actual source raster/physical engraving triangles: projected partition, no overlap."""
from pathlib import Path
import numpy as np,json,math,sys
p=Path(sys.argv[1]);b=json.loads((p/'source-buffer.json').read_text());a=np.asarray(b['newUpper'],np.float32).reshape(-1,9)
old=np.asarray(b['upper'],np.float32).reshape(-1,9);assert np.array_equal(a[:len(old)],old)
g=a[len(old):].reshape(54,3,9);R=.35;A=R*math.cos(math.pi/6)
def area(P):
 if len(P)<3:return 0.
 P=np.asarray(P);return abs(float(np.sum(P[:,0]*np.roll(P[:,1],-1)-P[:,1]*np.roll(P[:,0],-1))/2))
def cross(a,b,p):
 x=b-a;y=p-a;return x[0]*y[1]-x[1]*y[0]
def clip(P,a,b):
 if not len(P):return []
 Q=[]
 for k,x in enumerate(P):
  y=P[(k+1)%len(P)];sx=cross(a,b,x);sy=cross(a,b,y);okx=sx<=1e-13;oky=sy<=1e-13
  if okx:Q.append(x)
  if okx!=oky:Q.append(x+(y-x)*sx/(sx-sy))
 return Q
rows=[]
for k,i in enumerate([1,3,5]):
 ang=(i+.5)*math.pi/3;N=np.array([math.cos(ang),0,math.sin(ang)]);U=np.array([-math.sin(ang),0,math.cos(ang)])
 q=g[k*18:(k+1)*18,:,:3].astype(float);dep=A-np.einsum('tvi,i->tv',q,N)
 P=np.stack([np.einsum('tvi,i->tv',q,U),q[:,:,1]],2)
 u=P[:,:,0]/.35+.5;y=P[:,:,1];au=abs(u-.5);ay=abs(y-1.61)
 assert (au<=.3000001).all() and (ay<=.33-(.215/.30)*au+1e-7).all()
 assert dep.min()>-1e-7 and dep.max()<=.022105263157894737+1e-7
 pairs=0;over=0
 for i0,x in enumerate(P):
  assert cross(x[0],x[1],x[2])<0
  for y0 in P[i0+1:]:
   Q=list(x)
   for e in range(3):Q=clip(Q,y0[e],y0[(e+1)%3])
   over=max(over,area(Q));pairs+=1
 assert over<1e-9
 target=.21*(.23+.215);sumarea=sum(map(area,P));assert abs(sumarea-target)<1e-7
 rows.append(dict(facetOrdinal=k,triangles=18,actualProjectedArea=sumarea,mouthArea=target,areaError=abs(sumarea-target),pairwiseIntersectionTests=pairs,maxPositiveOverlap=over,actualDepthRange=[float(dep.min()),float(dep.max())]))
print(json.dumps(dict(status='PASS_ACTUAL_PARTITION',rows=rows,allProjectedPairs=sum(r['pairwiseIntersectionTests'] for r in rows),maxProjectedOverlap=max(r['maxPositiveOverlap'] for r in rows),scope='Actual renderer cavity geometry, original-mouth clip and projected nonoverlap. Same exact interior geometry on all sampled source physical placements; depths remain within original conservative hull.'),indent=2))
