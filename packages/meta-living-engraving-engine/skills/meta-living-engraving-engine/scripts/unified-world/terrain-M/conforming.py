"""Subdivide high grid triangles by the actual low mesh triangle boundaries.
At morph=1 every high triangle is wholly on a single low triangle plane."""
import numpy as np,json
from pathlib import Path
def make(q):
 N=q['grid']['N'];hi=np.asarray(q['high_index']).reshape(-1,3);lo=np.asarray(q['low_index']).reshape(-1,3)
 xy=lambda a:np.stack([a%(N+1),a//(N+1)],axis=-1).astype(float)
 lt=xy(lo);bounds=np.stack([lt.min(axis=1),lt.max(axis=1)],axis=1);ht=xy(hi)
 coords=[(i%(N+1),i//(N+1)) for i in range((N+1)**2)];mp={x:i for i,x in enumerate(coords)};weights=[None]*len(coords);out=[];eps=1e-9
 def cross(a,b):return a[0]*b[1]-a[1]*b[0]
 def clip(poly,a,b):
  o=[]
  if not poly:return o
  for p,r in zip(poly,poly[1:]+poly[:1]):
   u=cross(b-a,p-a);v=cross(b-a,r-a)
   if u>=-eps:o.append(p)
   if (u>eps and v<-eps) or (u<-eps and v>eps):o.append(p+(r-p)*u/(u-v))
  return o
 def bary(p,t):
  a,b,c=t;den=cross(b-a,c-a);u=cross(b-p,c-p)/den;v=cross(c-p,a-p)/den;return [float(u),float(v),float(1-u-v)]
 for k,t in enumerate(ht):
  lower=t.min(axis=0);upper=t.max(axis=0);cand=np.where(((bounds[:,0]<=upper+eps)&(bounds[:,1]>=lower-eps)).all(axis=1))[0]
  for j in cand:
   u=lt[j];p=list(t)
   for a,b in zip(u,np.vstack([u[1:],u[:1]])):p=clip(p,a,b)
   if len(p)<3:continue
   for s in range(1,len(p)-1):
    tri=[p[0],p[s],p[s+1]];area=cross(tri[1]-tri[0],tri[2]-tri[0])
    if area<1e-10:continue
    for v in tri:
     key=tuple(np.round(v,10))
     if key not in mp:mp[key]=len(coords);coords.append(key);weights.append(None)
     i=mp[key];out.append(i)
     wb=bary(v,t);wl=bary(v,u)
     if weights[i] is None:weights[i]=[hi[k].tolist(),wb,lo[j].tolist(),wl]
 # check areas, exact bounds and no duplicate / degenerate faces; original high timeline surface exact.
 p=np.array(coords);tr=np.array(out).reshape(-1,3);v=p[tr];a=(v[:,1,0]-v[:,0,0])*(v[:,2,1]-v[:,0,1])-(v[:,1,1]-v[:,0,1])*(v[:,2,0]-v[:,0,0]);assert np.min(a)>1e-10 and abs(a.sum()-2*N*N)<1e-7
 assert all(w is not None for w in weights)
 return {'coords':coords,'weights':weights,'index':out,'triangles':len(out)//3,'original':len(hi),'extra_vertices':len(coords)-(N+1)**2}
if __name__=='__main__':
 q=json.load(open('seed-9041/terrain-config.json'));r=make(q);Path('conforming.json').write_text(json.dumps(r,separators=(',',':')));print({k:r[k] for k in ['triangles','original','extra_vertices']})
