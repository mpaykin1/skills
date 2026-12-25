"""Independent 3 transition states per accepted plate; native actual old 710-mesh BVH.
High and low endpoints previously certified, this samples the geometric morph sweep."""
import bpy,json,numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
s=bpy.context.scene
def V(q):return [Vector(x) for x in zip(q[0::3],q[1::3],q[2::3])]
def F(q):return list(zip(q[0::3],q[1::3],q[2::3]))
def bounds(v):a=np.asarray(v);return np.stack([a.min(axis=0),a.max(axis=0)],axis=1)
def bvh(v,f):return BVHTree.FromPolygons(v,f,all_triangles=False,epsilon=.00012)
old=[]
for o in s.objects:
 if o.type!='MESH' or not len(o.data.polygons):continue
 v=[o.matrix_world@x.co for x in o.data.vertices];f=[tuple(x.vertices) for x in o.data.polygons];old.append((bounds(v),bvh(v,f)))
B=np.array([x[0] for x in old]);proof={}
for seed in [6417,1923,8501]:
 a=json.load(open(f'accepted-{seed}.json'));allow={g['name']:set(g['faces']) for g in a['groups']};q=json.load(open(f'candidate-{seed}.json'));tests=0;pair=0;hits=[];meshes=[[],[],[]];boxes=[[],[],[]];ids=[]
 for g in q['records']:
  for r in g['plates']:
   if r['fi'] not in allow[g['name']]:continue
   p=np.asarray(r['high']['p']);l=np.asarray(r['high']['lowP']);f=F(r['high']['i']);ids.append([g['name'],r['fi']])
   for j,t in enumerate([.25,.5,.75]):
    v=V(list(p*(1-t)+l*t));box=bounds(v);tex=bvh(v,f);cand=np.where(((B[:,:,0]<=box[None,:,1]+.0002)&(box[None,:,0]<=B[:,:,1]+.0002)).all(axis=1))[0]
    for i in cand:
     tests+=1
     if tex.overlap(old[i][1]):hits.append([g['name'],r['fi'],t,'old',int(i)]);break
    if boxes[j]:
     X=np.asarray(boxes[j]);cand=np.where(((X[:,:,0]<=box[None,:,1]+.0002)&(box[None,:,0]<=X[:,:,1]+.0002)).all(axis=1))[0]
     for i in cand:
      pair+=1
      if tex.overlap(meshes[j][i]):hits.append([g['name'],r['fi'],t,'plate',int(i)])
    meshes[j].append(tex);boxes[j].append(box)
 proof[str(seed)]={'states_per_plate':3,'plates':len(ids),'actual_old_mesh_BVH_checks':tests,'actual_same_phase_plate_BVH_checks':pair,'intersections':hits};print(seed,proof[str(seed)],flush=True)
Path('morph-clearance-P.json').write_text(json.dumps(proof,indent=2));assert all(not x['intersections'] for x in proof.values())
