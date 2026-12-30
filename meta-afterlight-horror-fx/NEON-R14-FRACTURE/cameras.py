"""Find actual unobstructed near camera positions for the new source panels."""
from pathlib import Path
import json,math,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=Path.cwd();B=P.parent/'neon-city-r9-climbers';S=P.parent/'neon-city-r6-visible';man=json.load(open(B/'source-world/manifest.json'));bvh=[]
for m in man:
 v=np.fromfile(B/'source-world'/f"{m['i']}.p",'<f4').reshape(-1,3);f=np.fromfile(B/'source-world'/f"{m['i']}.i",'<u4').reshape(-1,3);t=BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True,epsilon=0);bvh.append((m['name'],t,v.min(0),v.max(0)))
samples=json.load(open(S/'samples-supported.json'))['samples'];panels=json.load(open('panels.json'));anchors=json.load(open('anchors.json'));raw=np.fromfile('panels.bin',dtype=np.dtype([('p','<f4',3),('n','i1',3),('role','u1'),('c','u1',3),('pad','u1')]))
def seen(eye,target):
 dx=target-eye;L=np.linalg.norm(dx);d=dx/L;lo=np.minimum(eye,target);hi=np.maximum(eye,target)
 for name,t,mn,mx in bvh:
  if np.any(lo>mx)or np.any(hi<mn):continue
  p,n,f,dist=t.ray_cast(Vector(eye),Vector(d),max(0,L-.025))
  if p is not None:return False
 return True
rows=[]
for p in panels:
 a=anchors[p['id']];o=np.array(a['origin']);u=np.array(a['right']);n=np.array(a['normal']);target=(np.array(p['lo'])+np.array(p['hi']))*.5;vv=raw[p['offset']:p['offset']+p['vertices']].reshape(-1,3);tri=vv['p'][vv['role'][:,0]==0].mean(1);idx=np.linspace(0,len(tri)-1,min(60,len(tri))).astype(int);tri=tri[idx].astype(float)
 ss=[s for s in samples if s['hit']['instance']==a['name'] and abs(s['hit']['distance']-a['sourceDistance'])<1e-6]
 es=[np.array(s['eye'])-o for s in ss];es+=[n+u*x+np.array([0,y,0]) for x in [0,-.35,.35,-.70,.70,1.,-1.]for y in [-.2,.15,.4]]
 best=None
 for v in es:
  v=v/np.linalg.norm(v)
  if v@n<.35:continue
  for d in [3.8,5.5,7.8,11.5]:
   eye=target+v*d;score=sum(seen(eye,q)for q in tri)/len(tri)
   if best is None or (score,-d)>(best['visibleFraction'],-best['distance']):
    best={'id':p['id'],'district':p['district'],'distance':d,'visibleFraction':score,'cam':[target.tolist(),math.atan2(v[0],-v[2]),math.asin(v[1]),d], 'eye':eye.tolist()}
  if best and best['visibleFraction']>=.98 and best['distance']==3.8:break
 if best:rows.append(best);print(best['district'],best['id'],best['visibleFraction'],best['distance'],flush=True)
Path('cameras.json').write_text(json.dumps(rows,indent=2))
