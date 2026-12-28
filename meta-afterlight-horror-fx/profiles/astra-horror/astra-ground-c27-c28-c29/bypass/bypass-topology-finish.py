"""Repair a numerical thin triangle using its existing third vertex to split the neighbouring long edge; never sweep a gap away via area tolerances or alter input positions."""
import json,numpy as np,collections
from pathlib import Path as P
p=P(__file__).resolve().parent/'axis-hardware';F=p/'fixtures-welded.json';Q=json.loads(F.read_text());count=[];collapses=[]
for q in Q:
 v=np.array(q['p']);fs=np.array(q['ix']).reshape(-1,3).tolist()
 for _ in range(30):
  edges=collections.defaultdict(list)
  for i,tri in enumerate(fs):
   for k in range(3):
    a,b,c=tri[k],tri[(k+1)%3],tri[(k+2)%3];edges[tuple(sorted([a,b]))].append((a,b,c,i))
  picks=[]
  for i,tri in enumerate(fs):
   a,b,c=[v[j]for j in tri];area=np.linalg.norm(np.cross(b-a,c-a))
   if area>=2.e-11:continue
   j=max(range(3),key=lambda k:np.linalg.norm(v[tri[k]]-v[tri[(k+1)%3]]));u,w,t=tri[j],tri[(j+1)%3],tri[(j+2)%3];UW=v[w]-v[u];L=np.dot(UW,UW)
   if L<1e-15:continue
   tt=np.dot(v[t]-v[u],UW)/L;ne=[x for x in edges[tuple(sorted((u,w)))]if x[3]!=i]
   if not(0<tt<1)or len(ne)!=1:continue
   wa,ub,d,idn=ne[0]
   if tuple(sorted((t,d)))in edges:continue
   aNew=[np.linalg.norm(np.cross(v[w]-v[u],v[y]-v[u]))for u,w,y in [(wa,t,d),(t,ub,d)]]
   if min(aNew)>1.2*area:picks.append((area,i,idn,wa,ub,t,d))
  if not picks:
   best=None
   for it,f3 in enumerate(fs):
    x,y,z=v[f3]
    if np.linalg.norm(np.cross(y-x,z-x))>=1.e-11:continue
    for a,b in zip(f3,np.roll(f3,-1)):
     if np.linalg.norm(v[a]-v[b])>4.e-6:continue
     la={w for f in fs if a in f for w in f if w not in (a,b)};lb={w for f in fs if b in f for w in f if w not in (a,b)}
     if len(la&lb)!=2:continue
     test=[[a if w==b else w for w in f]for f in fs];test=[f for f in test if len(set(f))==3];J=np.array(test);V=v[J];A=np.linalg.norm(np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]),axis=1);me=float(A.min())
     if best is None or me>best[0]:best=(me,test,a,b)
   if best is None:break
   _,fs,a,b=best;collapses.append((q['id'],float(np.linalg.norm(v[a]-v[b])),int(a),int(b)));continue
  area,i,j,a,b,c,d=min(picks);fs[j]=[a,c,d];fs[i]=[c,b,d];count.append((q['id'],float(area)))
 ix=np.array(fs);ps=v[ix];A=np.linalg.norm(np.cross(ps[:,1]-ps[:,0],ps[:,2]-ps[:,0]),axis=1);e=collections.defaultdict(list)
 for tri in fs:
  for k in range(3):
   a,b=tri[k],tri[(k+1)%3];e[tuple(sorted((a,b)))].append(a<b)
 q['ix']=ix.reshape(-1).tolist();q['topology']=[int(sum(len(a)!=2 or sum(a)!=1 for a in e.values())),int(np.sum(A<1e-11))]
F.write_text(json.dumps(Q,separators=(',',':')));(p/'refined-stitch.json').write_text(json.dumps({'applied':count,'subFourMicronEdgeContractions':collapses,'badAfter':[(q['id'],q['topology'])for q in Q if q['topology']!=[0,0]]},indent=2));print('refined',count,'remaining',[(q['id'],q['topology'])for q in Q if q['topology']!=[0,0]])
