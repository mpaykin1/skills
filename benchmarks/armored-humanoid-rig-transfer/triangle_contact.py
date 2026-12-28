import numpy as np
# IEEE double epsilon guard for source float32 packing and Blender BVH candidate:
# classification retains coplanar contacts separately from proper crossing.
def _area(p):
 return sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p)))*.5 if len(p)>=3 else 0.
def _cross(u,v):return u[0]*v[1]-u[1]*v[0]
def _coplanar(A,B,n,tol):
 k=int(np.argmax(abs(n)));S=np.delete(A,k,1);Q=np.delete(B,k,1);P=[x.copy()for x in S]
 if _area(Q)<0:Q=Q[::-1]
 for i in range(3):
  j=(i+1)%3;a=Q[i];b=Q[j];old=P;P=[]
  if not old:break
  prev=old[-1];d0=_cross(b-a,prev-a)
  for x in old:
   d=_cross(b-a,x-a)
   if (d>=0)!=(d0>=0):
    t=d0/(d0-d);P.append(prev+(x-prev)*t)
   if d>=0:P.append(x)
   prev=x;d0=d
 area=abs(_area(P))/max(abs(n[k]),1e-30)
 return ('coplanarAreaOverlap' if area>tol*tol else 'coplanarTouchOrSeparated',float(area))
def crossing(A,B,tol=1e-8):
 A=np.asarray(A,'float64');B=np.asarray(B,'float64')
 if A.shape!=(3,3) or B.shape!=(3,3) or not np.all(np.isfinite(A)) or not np.all(np.isfinite(B)) or tol<=0:raise ValueError('Invalid triangle')
 n=np.cross(A[1]-A[0],A[2]-A[0]);m=np.cross(B[1]-B[0],B[2]-B[0]);na=np.linalg.norm(n);ma=np.linalg.norm(m)
 if min(na,ma)<1e-16:return ('degenerate',0.0)
 n/=na;m/=ma;a=(A-B[0])@m;b=(B-A[0])@n
 if a.min()>tol or a.max()<-tol or b.min()>tol or b.max()<-tol:return ('separated',0)
 mid=np.cross(n,m);mgn=np.linalg.norm(mid)
 if mgn<1e-9:
  if max(abs(a).max(),abs(b).max())>tol:return ('separated',0)
  return _coplanar(A,B,n,tol)
 mid/=mgn
 def cut(x,s):
  p=[]
  for i,j in ((0,1),(1,2),(2,0)):
   if s[i]*s[j]<0:p.append(x[i]+(x[j]-x[i])*s[i]/(s[i]-s[j]))
   elif abs(s[i])<tol:p.append(x[i])
  return None if not p else np.array(p)@mid
 h=cut(A,a);k=cut(B,b)
 if h is None or k is None:return ('near',0)
 ln=min(h.max(),k.max())-max(h.min(),k.min())
 if ln<=tol:return ('touchOrSeparated',float(ln))
 deepest=min(a.max(),-a.min(),b.max(),-b.min())
 return ('crossing' if deepest>tol else 'edgeTouch',float(ln),float(deepest))
