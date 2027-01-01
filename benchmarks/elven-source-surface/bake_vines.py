import json,numpy as np, math,random,sys
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
rng=random.Random(8341)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if len(args) not in (2,3):raise SystemExit('blender -b --python bake_vines.py -- source.json output-dir [profile.json]')
source,out=args[:2];out=Path(out);out.mkdir(parents=True,exist_ok=True);profile=json.load(open(args[2])) if len(args)==3 else {}
s=json.load(open(source))
meshes=[s['newmesh']]+s['core'];verts=[];faces=[];off=0
for m in meshes:
 verts+=m['p'];a=np.array(m['i']).reshape(-1,3)+off;faces+=a.tolist();off+=len(m['p'])
T=BVHTree.FromPolygons(verts,faces,all_triangles=True)
def ray(side,y,z):
 o=Vector((side*profile.get('rayOrigin',.40),y,z));p,n,i,d=T.ray_cast(o,Vector((-side,0,0)),profile.get('rayLength',.44))
 if p is None or n.x*side<.22:return None
 return p,n.normalized(),int(i)
def unit(v,other=(0,1,0)):
 return v.normalized() if v.length>1e-8 else Vector(other)
P=[];C=[];F=[];W=[];S=[];records=[];leaves=[];lost=0
def add(p,c,w=0,phase=0):
 P.append(list(p));C.append(c);W.append(w);S.append(phase);return len(P)-1
def rhs(seed,phase,w):
 return Vector((math.sin(phase+seed)*w*w*.0017,0,math.cos(phase+seed*1.7)*w*w*.0012))
def leaf(base,n,t,seed,scale,branch):
 global lost
 rr=random.Random(seed);angle=rr.uniform(-.8,.8);b=unit(n.cross(t));direct=unit(t*math.sin(angle)+b*math.cos(angle)+n*.32)
 if rr.random()<.5:direct=unit(-direct+n*.6)
 L=rr.uniform(.019,.041)*scale;w=rr.uniform(.007,.013)*scale;tip=base+direct*L+n*.009
 mid=base.lerp(tip,.52);side=unit(direct.cross(n))
 v=[base,base.lerp(tip,.29)+side*w*.79,mid+side*w,tip,mid-side*w*.84,base.lerp(tip,.29)-side*w*.61,mid+n*.0036]
 ix=[[0,1,6],[1,2,6],[2,3,6],[3,4,6],[4,5,6],[5,0,6]]
 weights=[0,.33,.56,1,.56,.33,.56];phase=round(rr.uniform(0,6.28)*255/(2*math.pi))*(2*math.pi)/255;weights=[round(x*255)/255 for x in weights]
 # Quantize before every clearance sample; check actual leaves against complete original body.
 v=[Vector([round(float(k),5) for k in q]) for q in v]
 for a in np.linspace(0,2*math.pi,9):
  pv=[q+rhs(phase,float(a),ww) for q,ww in zip(v,weights)]
  tree=BVHTree.FromPolygons([list(x) for x in pv],ix,all_triangles=True)
  if tree.overlap(T):lost+=1;return
 start=len(P);h=rr.random();rgb=(.045+.075*h,.13+.17*h,.022+.039*h);palette=[]
 for k,q in enumerate(v):
  tint=(1.1 if k==6 else 1.0)*rr.uniform(.78,1.18);col=[min(1,x*tint) for x in rgb];add(q,col,weights[k],phase);palette.append(col)
 for f in ix:F.extend([start+k for k in f])
 leaves.append({'path':branch,'first':start,'n':len(v),'base':list(base),'length':L})
for side in [-1,1]:
 for z in profile.get('zRibs',[-.263,-.214,-.005,.045]):
  pts=[]
  for y in np.linspace(*profile.get('yRange',[.392,.898]),profile.get('samples',23)):
   hit=ray(side,float(y),z)
   if hit and (not pts or (hit[0]-pts[-1][0]).length<.080):pts.append(hit)
   elif len(pts)>=5:break
   elif hit:pts=[hit]
  if len(pts)<5:continue
  path=len(records);start=len(P);m=len(pts);N=7;centers=[];normals=[];radii=[]
  for k,(p,n,i) in enumerate(pts):
   t=k/(m-1);r=.0057*(1-.60*t)*rng.uniform(.87,1.14);c=p+n*(r*.24);centers.append(c);normals.append(n);radii.append(r)
   tangent=unit(pts[min(m-1,k+1)][0]-pts[max(0,k-1)][0]);u=unit(n-tangent*n.dot(tangent));v=unit(tangent.cross(u))
   for j in range(N):
    a=2*math.pi*j/N;rad=r*(1+.12*math.sin(j*2.7+k*.63));q=c+u*(rad*math.cos(a))+v*(rad*math.sin(a))
    light=.86+.22*rng.random();add(q,[.092*light,.073*light,.031*light])
   if k>0:
    for j in range(N):
     a=start+(k-1)*N+j;b0=start+(k-1)*N+(j+1)%N;F.extend([a,b0,a+N,b0,b0+N,a+N])
  for k in [0,m-1]:
   center=add(centers[k],[.073,.056,.026]);row=start+k*N
   for j in range(N):
    a=row+j;b0=row+(j+1)%N
    F.extend([center,b0,a] if k==0 else [center,a,b0])
  end=len(P);rootfaces=np.array(F).reshape(-1,3);sel=rootfaces[(rootfaces>=start).all(1)&(rootfaces<end).all(1)]-start
  tree=BVHTree.FromPolygons(P[start:end],sel.tolist(),all_triangles=True);over=tree.overlap(T)
  assert over,'unsupported tube'
  records.append({'side':side,'z':z,'first':start,'verts':end-start,'contactPairs':len(over),'sourceRayHits':m,'anchors':[list(x[0]) for x in pts]})
  for k in range(2,m,2):
   p=centers[k];n=normals[k];t=unit(pts[min(m-1,k+1)][0]-pts[max(0,k-1)][0]);base=p+n*(radii[k]*.96)
   # Multiple leaf lengths and orientations at real stem nodes, dense near upper ribs.
   for j in range(3 if k>m//2 else 2):
    leaf(base,n,t,9000+path*601+k*19+j,1.05 if k>m//2 else .84,path)
assert len(records)>=4 and len(leaves)>=45,(len(records),len(leaves),lost)
# Byte quantization; color converted to normalized unsigned attribute.
data={'p':[int(round(v*1e5)) for a in P for v in a],'c':[int(round(v*255)) for a in C for v in a],'i':F,'w':[int(round(v*255)) for v in W],'s':[int(round(v*255/(2*math.pi))) for v in S]}
(out/'data.json').write_text(json.dumps(data,separators=(',',':')))
rec={'sourceMeshes':len(meshes),'sourceTriangles':len(faces),'roots':records,'leafCount':len(leaves),'rejectedLeafCount':lost,'leafPhaseChecks':len(leaves)*9,'vertices':len(P),'triangles':len(F)//3,'leafRoots':leaves,'scope':'body-local attached roots and new foliage; root/source intersections intentional; leaves tested against original mesh at 9 phases only'}
(out/'bake-receipt.json').write_text(json.dumps(rec,indent=2));print({k:v for k,v in rec.items() if k not in ['roots','leafRoots']},flush=True)
