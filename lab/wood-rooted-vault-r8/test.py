import numpy as np,json
from rooted_vault import bezier,curvature_radii,contact_moss
P=np.array([[0,0,0],[1,0,0],[1,1,0],[2,1,0]],float);c=np.array([bezier(P,t)for t in np.linspace(0,1,25)]);assert np.array_equal(c[0],P[0])and np.array_equal(c[-1],P[-1])
r=curvature_radii(c,np.full(25,.2));assert np.all(r<=.2)and np.all(r>0)
p=np.array([[0,0,0],[.1,0,0],[0,.1,0],[0,0,.01],[.1,0,.01],[0,.1,.01]],float);f=np.array([[0,1,2],[3,4,5]])
m,d=contact_moss(p,f,[0],.15);assert m[0]==255 and m[1]>0 and m[2]>0 and not m[3:].any()
m,d=contact_moss(p,f,[0],.05);assert m[0]==255 and not m[1:].any()
rej=0
for fn in [lambda:bezier(P,-1),lambda:curvature_radii(np.zeros((3,3)),np.ones(3)),lambda:contact_moss(p,f,[-1],1),lambda:contact_moss(p,f,[0],0)]:
 try:fn()
 except ValueError:rej+=1
assert rej==4
print(json.dumps({'bezierEndpoints':2,'curvatureSamples':25,'graphCases':2,'rejects':rej}))
