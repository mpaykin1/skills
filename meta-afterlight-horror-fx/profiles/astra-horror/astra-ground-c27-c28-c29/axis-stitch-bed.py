"""Repair generated numeric T-junctions without capping holes: split the long edge on its existing boundary point. Remove only exact opposite duplicate internal triangles."""
import numpy as np
from collections import defaultdict
def boundary_repair(q):
 v=np.array(q['p']);A=np.array(q['ix']).reshape(-1,3).tolist();by=defaultdict(list);delset=set();n2=0;st=[]
 for it,t in enumerate(A):by[tuple(sorted(t))].append(it)
 for it in by.values():
  if len(it)!=2:continue
  s,t=[A[i] for i in it];k=t.index(s[0])
  if t[(k+1)%3]==s[-1]:delset.update(it);n2+=1
 A=[t for i,t in enumerate(A)if i not in delset]
 for loop in range(4):
  edges=defaultdict(list)
  for i,t in enumerate(A):
   for j in range(3):
    x,y=t[j],t[(j+1)%3];edges[tuple(sorted((x,y)))].append((x,y,t[(j+2)%3],i))
  openE=[c[0]for c in edges.values()if len(c)==1];ep={x for a,b,_,_ in openE for x in (a,b)};best=None
  for a,b,d,idx in openE:
   ab=v[b]-v[a];l2=np.dot(ab,ab)
   if l2<1.e-12:continue
   for c in ep-{a,b,d}:
    if len(edges[tuple(sorted((a,c)))])!=1 or len(edges[tuple(sorted((c,b)))])!=1:continue
    t=np.dot(v[c]-v[a],ab)/l2
    if not(.001<t<.999):continue
    mm=np.linalg.norm(v[c]-(v[a]+t*ab))
    if mm<2.e-6 and (best is None or mm<best[0]):best=(mm,a,b,c,d,idx)
  if best is None:break
  mm,a,b,c,d,i=best;A[i]=[a,c,d];A.append([c,b,d]);st.append(float(mm))
 q['ix']=[x for t in A for x in t];return dict(oppositeDoubleFaces=n2,existingSourceEdgeSplits=len(st),joinErrorsM=st)
