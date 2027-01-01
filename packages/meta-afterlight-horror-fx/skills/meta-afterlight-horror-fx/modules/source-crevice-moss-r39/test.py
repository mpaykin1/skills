import numpy as np,json
from audit_moss import audit_moss,tri_tree
p=np.array([[0.,0,0],[1,0,0],[0,1,0],[0,0,1]])
f=np.array([[0,2,1],[0,1,3],[1,2,3],[2,0,3]])
plane=np.array([[[-1,-1,.25],[3,-1,.25],[-1,3,.25]]]);tree=tri_tree(plane)
assert audit_moss(p,f,tree)['contactPairs']>0
n=0
for q,t,bad in [(p,f[:3],None),(p,f[:,::-1],None),(p+10,f,None),(p,f,tree),(p,np.array([[0,0,1]]),None),(p,np.array([[0,1,5]]),None)]:
 try:audit_moss(q,t,tree,bad);raise AssertionError("expected reject")
 except ValueError:n+=1
print(json.dumps({'valid':1,'rejected':n}));assert n==6
