from visibility_cover import solve
import numpy as np
pts=np.array([[i,0,0] for i in range(13)],float)
old=np.array([[0,0,0]],float)
mask=np.ones(13,dtype=bool);mask[5]=False
r=solve(pts,old,mask,np.ones(13),radius=2,min_separation=1.5,target=.85)
assert r['initial']==3 and r['ratio']>=.85
last=old.copy()
for i,d in r['selected']:
 assert mask[i] and d>=1.5 and np.linalg.norm(last-pts[i],axis=1).min()>=1.5
 last=np.vstack([last,pts[i]])
assert r['after']==int((np.linalg.norm(pts[:,None]-last[None,:],axis=2).min(1)<=2).sum())
b=solve(pts,old,np.zeros(13,dtype=bool),np.ones(13),radius=2,min_separation=1.5,target=.85)
assert b['after']==b['initial']==3 and not b['selected']
print('PASS 6 scoped synthetic assertions; no owner geometry')
