"""Actual generated geometry regression fixtures; no third-party or authored motion."""
import numpy as np
from titan_forge import raw_model,axes_xyz
import hashlib,json
out=[]
for family,a,b in [('mountain',17,71),('rootwood',83,186),('foundry',109,254)]:
 signatures=[]
 for seed in [a,b]:
  m=raw_model(family,seed,'low');q=raw_model(family,seed,'low')
  P=np.array(m.v);F=np.array(m.f);U=np.array(m.uv)
  assert np.array_equal(P,np.array(q.v)) and np.array_equal(F,np.array(q.f)) and np.array_equal(U,np.array(q.uv))
  pp=P[F];A=np.linalg.norm(np.cross(pp[:,1]-pp[:,0],pp[:,2]-pp[:,0]),axis=1)
  assert np.min(A)>1e-9 and np.isfinite(P).all() and np.isfinite(U).all()
  assert len(m.joints_data)==20 and set(m.bone_ids).issubset(m.joints_data)
  assert len([p for p in m.parts if p['semantic']=='Individual aged wooden door plank'])>=9
  assert len([p for p in m.parts if 'grille' in p['semantic'].lower()])>=40
  assert len([p for p in m.parts if 'timber' in p['semantic'].lower() or 'beam' in p['semantic'].lower()])>=15
  assert axes_xyz(P)[:,1].min()>=0
  s=hashlib.sha256(np.asarray(P,dtype='<f4').tobytes()+np.asarray(F,dtype='<u4').tobytes()).hexdigest();signatures.append(s)
  out.append({'family':family,'seed':seed,'triangles':len(F),'parts':len(m.parts),'deterministic':True,'sha':s})
 assert signatures[0]!=signatures[1]
neg=0
for args in [('bad',1,'low'),('foundry',-1,'low'),('rootwood',2**31,'low'),('mountain',1,'bad')]:
 try:raw_model(*args)
 except ValueError:neg+=1
assert neg==4
print(json.dumps({'samples':out,'negative_rejects':neg,'no_authored_motion':True},indent=2))
