import json,collections,math,numpy as np
from pathlib import Path
p=Path(__file__).parent;q=json.loads((p/'fixtures-clean.json').read_text())
def heal(v,faces):
 pp=np.asarray(v);F=[tuple(faces[i:i+3])for i in range(0,len(faces),3)]
 for _ in range(12):
  edges=collections.defaultdict(list)
  for j,tri in enumerate(F):
   for k in range(3):
    a,b=tri[k],tri[(k+1)%3];edges[min(a,b),max(a,b)].append((a,b,j,tri[(k+2)%3]))
  holes=[t[0] for t in edges.values() if len(t)==1]
  if not holes: return [i for f in F for i in f]
  adj={b:a for a,b,_,_ in holes};l=[holes[0][0]]
  while adj[l[-1]]!=l[0]:l.append(adj[l[-1]]);assert len(l)<12
  if len(l)==3:
   a,b,c=max(((l[i],l[(i+1)%3],l[(i+2)%3])for i in range(3)),key=lambda t:np.linalg.norm(pp[t[0]]-pp[t[1]]))
   ab=pp[b]-pp[a];u=np.dot(pp[c]-pp[a],ab)/np.dot(ab,ab);err=np.linalg.norm(pp[a]+ab*u-pp[c])
   if 0<u<1 and err<5e-6:
    aa,bb,j,d=edges[min(a,b),max(a,b)][0];F[j]=(aa,c,d);F.append((c,bb,d));continue
  for i in range(1,len(l)-1):F.append((l[0],l[i],l[i+1]))
 raise RuntimeError('open loop')
for r in q:
 r['ix']=heal(r['p'],r['ix'])
(p/'fixtures-welded.json').write_text(json.dumps(q,separators=(',',':')))
