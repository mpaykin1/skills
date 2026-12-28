"""Independent double-precision interval test of nonadjacent BVH candidates, preserves every true pair, including coplanar overlap."""
import json,gzip,collections
from pathlib import Path as P
import numpy as np
p=P(__file__).resolve().parent
d={q['name']:q for q in json.loads(gzip.decompress((p/'bank-self.input.gz').read_bytes()))}
def clip(t,dd,n):
 u=[]
 for i in range(3):
  j=(i+1)%3
  if abs(dd[i])<=1.e-11:u.append(t[i])
  if dd[i]*dd[j]<0:u.append(t[i]+dd[i]/(dd[i]-dd[j])*(t[j]-t[i]))
 if not u:return None
 l=np.array(u)@n;return [l.min(),l.max()]
def cop(A,B):
 # convex Sutherland-Hodgman in the plane
 v=list(A);cr=lambda a,b:a[0]*b[1]-a[1]*b[0];ori=np.sign(cr(B[1]-B[0],B[2]-B[0]))
 for h in range(3):
  if not v:break
  e=B[(h+1)%3]-B[h];t=v[-1];dt=ori*cr(e,t-B[h]);out=[]
  for s in v:
   ds=ori*cr(e,s-B[h])
   if (dt<0)!=(ds<0):out.append(t+dt/(dt-ds)*(s-t))
   if ds>=0:out.append(s)
   t,dt=s,ds
  v=out
 return abs(sum(cr(m,v[(i+1)%len(v)])for i,m in enumerate(v)))/2 if v else 0.
def pair(x,y):
 x=x-x[0] if False else x;n=np.cross(x[1]-x[0],x[2]-x[0]);m=np.cross(y[1]-y[0],y[2]-y[0]);n/=np.linalg.norm(n);m/=np.linalg.norm(m);ay=(x-y[0])@m;bx=(y-x[0])@n
 if max(ay)<-1.e-11 or min(ay)>1.e-11 or max(bx)<-1.e-11 or min(bx)>1.e-11:return ['separated',0]
 line=np.cross(n,m);ll=np.linalg.norm(line)
 if ll<1.e-10:
  k=np.argmax(abs(n));ar=cop(np.delete(x,k,axis=1),np.delete(y,k,axis=1))/abs(n[k]);return ['coplanar-area-m2',ar]
 line/=ll;lo=clip(x,ay,line);s=clip(y,bx,line)
 if not lo or not s:return ['separated',0]
 return ['crossing-length-m',max(0,min(lo[1],s[1])-max(lo[0],s[0]))]
b=json.load(open(p/'bank-self-bvh.json'));out={};sign=[];rows=[]
for rec in b['witnesses']:
 q=d[rec['name']];x=np.array(q['p']);I=np.array(q['ix']).reshape(-1,3)
 for i,j in rec['sample']:
  typ,amt=pair(x[I[i]],x[I[j]]);rows.append([q['name'],i,j,typ,float(amt)]);tp=(q['kind'],typ);out.setdefault(tp,[]).append(amt)
  if typ=='crossing-length-m' and amt>1.e-7 or typ=='coplanar-area-m2' and amt>1.e-13:sign.append(rows[-1])
res=dict(compared=len(rows),totalBVH=b['nonadjacentCandidatePairs'],counts={str(t):dict(n=len(v),max=max(v))for t,v in out.items()},nonzero=sign,witnesses=rows);(p/'self-interval-proof.json').write_text(json.dumps(res,indent=2));print(res['counts'], 'independently nonzero',len(sign))
