"""Offline CPU charts tied to actual city source triangles and protected assets."""
from pathlib import Path
import json,math,numpy as np,time,random
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=Path.cwd();B=P.parent/'neon-city-r9-climbers';S=P.parent/'neon-city-r6-visible';man=json.load(open(B/'source-world/manifest.json'))
bvh=[]
for m in man:
 v=np.fromfile(B/'source-world'/f"{m['i']}.p",'<f4').reshape(-1,3);f=np.fromfile(B/'source-world'/f"{m['i']}.i",'<u4').reshape(-1,3)
 t=BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True,epsilon=0)
 bvh.append((m['name'],t,v.min(0),v.max(0)))
print('loaded actual source',len(bvh),sum(m['triangles']for m in man),flush=True)
src=json.load(open(B/'source-instances.json'));signs=json.load(open(B/'charts2.json'))['signs'];plants=json.load(open(B/'plants-conformed.json'))['plants'];samples=json.load(open(S/'samples-supported.json'))['samples']
occupied=[]
for s in signs:occupied.append((s['source'],np.array(s['bounds'][0])-.12,np.array(s['bounds'][1])+.12,'sign'))
for p in plants:
 lo,hi=p['mid']['bounds']['min'],p['mid']['bounds']['max'];basis=np.stack([p['right'],[0,1,0],p['normal']],1);v=np.array([[x,y,z]for x in [lo[0],hi[0]]for y in [lo[1],hi[1]]for z in [lo[2],hi[2]]])@basis.T+np.array(p['origin']);occupied.append((p['name'],v.min(0)-.12,v.max(0)+.12,'plant'))
def cast(origin,n,u,x,y,owner):
 o=np.array(origin)+u*x+np.array([0,y,0])+n*.62;d=-n;e=o+d*1.35;lo=np.minimum(o,e);hi=np.maximum(o,e);best=1.35;hit=None
 for name,t,mn,mx in bvh:
  if np.any(lo>mx)or np.any(hi<mn):continue
  p,hn,f,dist=t.ray_cast(Vector(o),Vector(d),best)
  if p is not None and dist>.045 and dist<best:best=dist;hit=(name,np.array(hn),int(f),np.array(p))
 if hit is None or hit[0]!=owner or abs(float(hit[1]@n))<.69:return None
 return .62-best,hit[2]
def overlap(owner,origin,u,n,W,H):
 corners=np.array([origin+u*x+np.array([0,y,0])+n*z for x in [-W/2,W/2] for y in [-H/2,H/2] for z in [-.16,.25]])
 lo=corners.min(0);hi=corners.max(0)
 return any(name==owner and np.all(lo<=b)and np.all(hi>=a) for name,a,b,kind in occupied)
out=[];rng=random.Random(120947)
for district in range(8):
 name=src[district]['name'];ss=[s for s in samples if s['supported'] and s['hit']['instance']==name and abs(s['normal'][1])<.34 and s['hit']['position'][1]>1.6]
 # Diverse laterals and visible faces; do not put everything on one roof.
 ss.sort(key=lambda s:(s['cam']!='hero',s['hit']['distance']+.8*abs(s['hit']['position'][1]-6)))
 selected=[]
 for slot in range(3):
  found=None
  # Try larger patches across all genuine visible source anchors first, then smaller.
  for W,H in [(2.3,2.6),(1.9,2.1),(1.5,1.7),(1.15,1.4),(.85,1.1),(.65,.85)]:
   if found:break
   for idx,s in enumerate(ss):
    o0=np.array(s['hit']['position']);n=np.array([s['normal'][0],0,s['normal'][2]]);n/=np.linalg.norm(n)
    if np.dot(n,np.array(s['eye'])-o0)<0:n=-n
    u=np.array([n[2],0,-n[0]])
    for du,dy in [(0,0),(.5,0),(-.5,0),(0,.5),(0,-.5),(.45,.45),(-.45,-.45)]:
     o=o0+u*du+np.array([0,dy,0])
     if any(np.linalg.norm(o-np.array(q['origin']))<1.8 for q in selected) or overlap(name,o,u,n,W,H):continue
     a=[]
     for y in np.linspace(-H/2,H/2,9):
      for x in np.linspace(-W/2,W/2,9):
       r=cast(o,n,u,x,y,name)
       if r is None:break
       a.append(r)
      if len(a)%9:break
     if len(a)!=81:continue
     v=np.array([r[0]for r in a]);x,y=np.meshgrid(np.linspace(-W/2,W/2,9),np.linspace(-H/2,H/2,9));A=np.column_stack([x.ravel(),y.ravel(),np.ones(81)]);fit=np.linalg.lstsq(A,v,rcond=None)[0];err=v-A@fit
     if np.max(abs(err))>.085 or np.linalg.norm(fit[:2])>.65 or np.ptp(v)>.45:continue
     found={'district':district,'name':name,'id':len(out),'slot':slot,'family':(district+slot)%4,'origin':o.tolist(),'right':u.tolist(),'normal':n.tolist(),'width':W,'height':H,'fit':fit.tolist(),'maxSourceFitError':float(abs(err).max()),'sampleTriangles':[q[1]for q in a],'camera':s['cam'],'sourceDistance':s['hit']['distance']};break
    if found:break
  if not found:break
  selected.append(found);out.append(found);o=np.array(found['origin']);u=np.array(found['right']);n=np.array(found['normal']);W=found['width'];H=found['height'];vs=np.array([o+u*x+np.array([0,y,0])+n*z for x in [-W/2,W/2]for y in [-H/2,H/2]for z in [-.16,.25]]);occupied.append((name,vs.min(0)-.12,vs.max(0)+.12,'panel'))
 print('district',district,'charts',len(selected),'sizes',[(round(x['width'],2),round(x['height'],2),round(x['maxSourceFitError'],3))for x in selected],flush=True)
Path('anchors.json').write_text(json.dumps(out,indent=2));print('TOTAL',len(out),flush=True)
