"""Compute a camera-independent subset of unchanged S03 triangles.
Only delete faces proven strictly inside another *closed* authored loft. Never use an open beam as an occluder.
Intersect each triangle by the real loft's axial slabs, then check all observed triangulated side-plane halfspaces.
The same strictly-interior safety margin is required at the ends of the loft. Coordinates are the actual Float32 GPU data.
"""
from pathlib import Path
import numpy as np, json,hashlib
D=Path(__file__).parent
src=np.fromfile(D/'atlas-fleet-baseline.f32',np.float32).reshape(-1,3,7)
v=src[:,:,:3].astype('float64');N=len(v)
mins=v.min(axis=1);maxs=v.max(axis=1);idx=np.arange(N);hidden=np.zeros(N,dtype=bool);reasons={}
close=json.loads((D/'atlas-fleet-closed.json').read_text()); eps=.0003
def clipx(pts,x,keep):
 out=[]
 for a,b in zip(pts,pts[1:]+pts[:1]):
  ia=keep*(a[0]-x)>=0;ib=keep*(b[0]-x)>=0
  if ia:out.append(a)
  if ia!=ib:out.append(a+((x-a[0])/(b[0]-a[0]))*(b-a))
 return out
def inside(verts,params):
 for x0,x1,nn,dd in params:
  if verts[:,0].max()<x0 or verts[:,0].min()>x1:continue
  pts=clipx(list(verts),x0,1);pts=clipx(pts,x1,-1) if pts else []
  if pts and (np.asarray(pts)@nn.T-dd[None,:]>-eps).any():return False
 return True
for si,obj in enumerate(close):
 start,end,rows=obj['start'],obj['end'],obj['rows'];bulk=v[start:end].reshape(-1,3);lo=bulk.min(0);hi=bulk.max(0)
 candidates=idx[(~hidden)&((idx<start)|(idx>=end))&np.all(mins>lo+eps,axis=1)&np.all(maxs<hi-eps,axis=1)];params=[]
 for j in range(len(rows)-1):
  shell=v[start+j*16:start+(j+1)*16];n=np.cross(shell[:,1]-shell[:,0],shell[:,2]-shell[:,0]);length=np.linalg.norm(n,axis=1);assert (length>1e-9).all();n/=length[:,None]
  d=(n*shell[:,0]).sum(1);a,b=rows[j:j+2];mc=np.array([(a[0]+b[0])/2,(a[1]+b[1])*.61,(a[2]+b[2])*.59]);assert (n@mc-d<-eps).all()
  params.append((float(shell[:,:,0].min()),float(shell[:,:,0].max()),n,d))
 for t in candidates:
  if inside(v[t],params):hidden[t]=1;reasons[int(t)]=si
visible=np.flatnonzero(~hidden);drop=np.flatnonzero(hidden);runs=[];j=0
while j<len(drop):
 k=j+1
 while k<len(drop) and drop[k]==drop[k-1]+1:k+=1
 runs.append([int(drop[j]),int(k-j)]);j=k
result={'source':hashlib.sha256(src.tobytes()).hexdigest(),'N':N,'culled':int(hidden.sum()),'kept':len(visible),'runs':runs,'eps':eps}
(D/'atlas-fleet-mask.json').write_text(json.dumps(result,separators=(',',':')))
print({k:v for k,v in result.items() if k!='runs'},len(runs),'runs')
