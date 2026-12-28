"""Independent actual planar residual contact-depth audit on exported Float32 pane geometry."""
import json,math
from pathlib import Path
G=json.load(open('/tmp/C13-pane-geometry.json'))['source']
M=json.load(open('/tmp/C13-pane-shapes.json'))[0]
P=M['verts'];F=M['faces']
def area(p):return sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(p,p[1:]+p[:1]))*.5
def cross(a,b,p):return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
def clip(p,a,b):
 out=[]
 for u,v in zip(p,p[1:]+p[:1]):
  s,t=cross(a,b,u),cross(a,b,v)
  if s>=-1e-12:out.append(u)
  if s*t<0:
   f=s/(s-t);out.append([u[0]+(v[0]-u[0])*f,u[1]+(v[1]-u[1])*f])
 return out if len(out)>=3 else []
def inter(p,q):
 if area(q)<0:q=list(reversed(q))
 for a,b in zip(q,q[1:]+q[:1]):
  p=clip(p,a,b)
  if not p:return []
 return p
def segdistance(p,a,b):
 x,y=b[0]-a[0],b[1]-a[1];D=x*x+y*y
 t=max(0.,min(1.,((p[0]-a[0])*x+(p[1]-a[1])*y)/D)) if D else 0
 return math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y)
def key(p):return tuple(round(x*1e6) for x in p)
def boundary(ts):
 d={}
 for q in ts:
  for a,b in zip(q,q[1:]+q[:1]):
   k=tuple(sorted((key(a),key(b))));n,_=d.get(k,(0,None));d[k]=(n+1,[a,b])
 return [x for n,x in d.values() if n==1]
front=[]
for f in F:
 q=[P[i] for i in f]
 if all(abs(x[2])<1e-12 for x in q):front.append([v[:2] for v in q])
idx=0;out=[];total=0;maximum=0
for s in G['supports']:
 n=s['capTriangles'];ts=[x['xy'] for x in G['oldObstacleCapTriangles'][idx:idx+n]];idx+=n
 external=boundary(ts);vol=0;depth=0;count=0
 for a in front:
  for b in ts:
   p=inter(a,b)
   if not p:continue
   ar=abs(area(p))
   if ar<1e-14:continue
   count+=1;vol+=ar
   # Actual physical object's exterior, not its triangulated internal cap diagonal.
   for q in p+[[(sum(x[k] for x in p)/len(p)) for k in range(2)]]:
    depth=max(depth,min(segdistance(q,a,b) for a,b in external))
 total+=vol;maximum=max(maximum,depth);out.append({'source':s['name'],'positiveOverlapPolys':count,'overlapAreaM2':vol,'maxDepthToActualPhysicalBoundaryM':depth,'boundarySegments':len(external)})
r={'actualFrontTriangles':len(front),'totalOverlapAreaM2':total,'maxResidualDepthM':maximum,'numericalDepthLimitM':1e-6,'sourceThicknessM':G['newThicknessM'],'rows':out,'status':'NUMERICAL_BOUNDARY_ONLY' if maximum<=1e-6 and total<=1e-7 else 'HOLD'}
Path('/tmp/C13-pane-overlap-depth.json').write_text(json.dumps(r,indent=2));print(json.dumps(r));assert r['status']=='NUMERICAL_BOUNDARY_ONLY'
