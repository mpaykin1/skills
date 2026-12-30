import numpy as np
from edge_projection import EdgeProjection
p=np.array([[0.,0,0],[.001,0,0],[.002,0,0],[.002,.001,0],[.0,.01,0]])
e=np.array([[0,1],[0,2],[1,2],[1,3],[2,3]])
m=np.array([True,True,True,True,False])
f=EdgeProjection(p,e,m)
rng=np.random.default_rng(7)
mx=0
for _ in range(100):
 z=p+rng.normal(0,.05,p.shape)
 out=f.project(z);assert np.array_equal(out[~m],p[~m])
 assert np.max(np.linalg.norm(out-p,axis=1))<=.006000001
 a=np.linalg.norm(p[e[:,0]]-p[e[:,1]],axis=1)
 b=np.linalg.norm(out[e[:,0]]-out[e[:,1]],axis=1)
 rel=np.max(np.abs(a-b)/a);assert rel<=.099000001;mx=max(mx,rel)
 assert np.array_equal(out,f.project(z))
for g in f.groups: assert len(np.unique(e[g]))==2*len(g)
bad=[lambda:EdgeProjection(p,np.array([[0,4]]),m),lambda:EdgeProjection(p,np.array([[0,0]]),m),lambda:EdgeProjection(p,np.array([[0,1],[0,1]]),m),lambda:EdgeProjection(p,np.array([[0,8]]),m),lambda:EdgeProjection(p,e,m,max_delta=-1),lambda:f.project(np.full(p.shape,np.nan))]
for case in bad:
 try:case()
 except ValueError:continue
 raise AssertionError("negative accepted")
print({"deterministicProposals":100,"rejected":len(bad),"maxRelativeStrain":mx})
