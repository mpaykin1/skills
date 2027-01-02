import numpy as np,json
from crevice_mask import get_concave_edges,geodesic_mask,encode
# Concave two-face corner, opposite face winding exactly checked.
p=np.array([[0,0,0],[0,0,1],[1,0,0],[0,1,0]],float)
f=np.array([[0,1,2],[1,0,3]])
a=get_concave_edges(p,f);assert len(a)==1 and set(a[0]['vertices'])=={0,1}
q=p.copy();q[3,1]=-1;assert get_concave_edges(q,f)==[]
assert get_concave_edges(p,f[:1])==[]
assert get_concave_edges(np.vstack([p,[0,2,0]]),np.vstack([f,[0,1,4]]))==[]
# Spatially separate component at the same coordinates must not be traversed.
p=np.vstack([p,p+np.array([0,0,.02])]);f=np.vstack([f,f+4]);r=geodesic_mask(p,f,[(0,1.1,1)],reach=1.1,max_triangle_edge=2);assert r[0]==255 and not r[4:].any()
r=geodesic_mask(p,f,[(0,1.1,1)],reach=1.1,max_triangle_edge=.8);assert not r.any()
fixtures=[]
for n in [1,7,8,9,64,153]:
 for seed in range(6):
  x=np.random.default_rng(seed).integers(0,256,n,dtype=np.uint8);x[::3]=0;fixtures.append({'original':x.tolist(),'encoded':encode(x)})
open('fixtures.json','w').write(json.dumps(fixtures));print(json.dumps({'geometricCases':6,'codecFixtures':len(fixtures)}))
