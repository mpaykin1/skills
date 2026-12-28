"""Fabricate supplementary seat castings where the physical two-sided shoe/rail gap is real. Every base/cap follows measured, nonparallel source triangles."""
import json, numpy as np, math,collections,os
from pathlib import Path as P
p=P(__file__).resolve().parent;raw=json.loads((p/'axis-physical-bed-input.json').read_text());delta={q['id']:q for q in json.loads((p/'axis-milled-floor.json').read_text())}
S=(p/'axis-footprint-check.py').read_text();beg=S.index('def tri(q):');end=S.index('rows=[]',beg);exec(S[beg:end])
def prepared(t):
 try:return prep(t)
 except np.linalg.LinAlgError:return None
feet=[]
for f in raw['feet']:
 v=np.array(f['p']);sid=f['id']
 for tri0 in [v[[1,0,2]],v[[2,0,3]]]:
  q=prepared(tri0)
  if q:feet.append((sid,q))
beds=[]
for s in raw['deck']:
 t=tri(delta.get(s['id'],s));t=t[np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])[:,1]>1e-10]
 for k in t:
  q=prepared(k)
  if q:beds.append((s['id'],q))
def restrict(poly,eq):
 for e in eq:
  poly=clip(poly,e)
  if len(poly)<3:return []
 return poly
def casting(poly,hb,ht,id,desc):
 n=len(poly);P=[];tri=[]
 for H,sg in [(hb,1),(ht,-1)]:
  for v in poly:P.append([float(v[0]),float(v@H[:2]+H[2])+sg*2.e-6,float(v[1])])
 for k in range(1,n-1):tri.extend([0,k,k+1,n,n+k+1,n+k])
 for i in range(n):j=(i+1)%n;tri.extend([i,n+i,n+j,i,n+j,j])
 return dict(id=id,name='tapered cast chair packing',p=P,ix=tri,sourceTriangles=desc,bb=[[min(v[k]for v in P),max(v[k]for v in P)]for k in range(3)])
def polycut(arr,bounds):
 for e in bounds:
  arr=clip(arr,e)
  if len(arr)<3:return []
 return arr
clear=json.loads((p/'axis-support-shoe-rail.json').read_text());bad={q['id'] for q in clear['rows'] if not q['passLocalArea']}
alts={};notFound=[]
for s in raw['rig']:
 if s['id']not in bad:continue
 t=tri(s);t=t[np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])[:,1]>1e-12];support=[(s['id'],k)for tt in t if (k:=prepared(tt))]+beds
 b=np.array(s['bb']);ctr=b.mean(axis=1)[[0,2]];radius=.24;bounds=[[1,0,-ctr[0]+radius],[-1,0,ctr[0]+radius],[0,1,-ctr[1]+radius],[0,-1,ctr[1]+radius]]
 F=[(sid,q)for sid,q in feet if not (np.any(q[2]>ctr+radius) or np.any(q[3]<ctr-radius))];S=[(gid,g)for gid,g in support if not(np.any(g[2]>ctr+radius)or np.any(g[3]<ctr-radius))];cand=[]
 for fid,(a,h,lo,hi,eq) in F:
  for gid,(g,H,L,U,E) in S:
   if np.any(L>hi) or np.any(U<lo):continue
   gap=h-H;poly=polycut(list(a),[*E,*bounds,gap-[0,0,.00026],[0,0,.160]-gap])
   if len(poly)<3:continue
   poly=np.array(poly);c=poly.mean(axis=0);pol=c+(poly-c)*.78
   pol=polycut(list(pol),[[1,0,-c[0]+.047],[-1,0,c[0]+.047],[0,1,-c[1]+.065],[0,-1,c[1]+.065]])
   if len(pol)<3:continue
   A=area(pol);Hgt=float(c@gap[:2]+gap[2])
   if A<.00018 or Hgt<=0:continue
   if len(pol)>12:continue
   # Prefer an actual sole-to-shoe seat, wide patch, close to the tread axis.
   dist=float(np.linalg.norm(c-ctr));score=4*(s['id']==gid)+min(A/.003,1.7)-2.9*dist-.6*Hgt
   q=casting(pol,H,h,s['id'],dict(foot=fid,base=gid,largestPlanarPatchM2=A,centreDistanceM=dist,meanThicknessM=Hgt,capAndBaseAllowanceM=.000002));cand.append((score,q))
 cand.sort(key=lambda a:-a[0]);alts[s['id']]=[q for _,q in cand[:36]]
 if not cand:notFound.append(s['id'])
(p/'axis-packing-choices.json').write_text(json.dumps(alts,separators=(',',':')));print('missing-source-support',len(bad),'stations with fabricated candidates',len(alts)-len(notFound),'choices',sum(map(len,alts.values())),'without',notFound,flush=True)
