"""Independent actual-solid broadphase, then Blender EXACT INTERSECT on the original physical rig and selected actual bed meshes. The checker has no milling logic."""
from pathlib import Path as P
import bpy,json,collections,math,time
p=P(__file__).resolve().parent
data=json.loads((p/'axis-physical-bed-input.json').read_text());delta={q['id']:q for q in json.loads((p/'axis-milled-floor.json').read_text())}
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;dg=bpy.context.evaluated_depsgraph_get()
from mathutils import Vector
def make(q,s):
 m=bpy.data.meshes.new(s);t=q['ix'];m.from_pydata(q['p'],[],[t[i:i+3]for i in range(0,len(t),3)]);m.update();o=bpy.data.objects.new(s,m);sc.collection.objects.link(o);return o
bed={q['id']:make(delta.get(q['id'],q),'milled'+str(q['id'])) for q in data['deck']};rig=[make(q,q['name']+str(i))for i,q in enumerate(data['rig'])];bpy.context.view_layer.update()
def broad(a,b):return all(min(x[1],y[1])-max(x[0],y[0])>2e-7 for x,y in zip(a,b))
def inter(o,target):
 m=o.modifiers.new('independent physical test','BOOLEAN');m.operation='INTERSECT';m.solver='EXACT';m.object=target;bpy.context.view_layer.update();ev=o.evaluated_get(dg);mm=ev.to_mesh();mm.calc_loop_triangles();v=[w.co.copy()for w in mm.vertices];vol=0
 if v:
  v=[w-v[0]for w in v];vol=sum(v[a].dot(v[b].cross(v[c])) for a,b,c in [t.vertices for t in mm.loop_triangles])/6
 ev.to_mesh_clear();o.modifiers.clear();return abs(vol)
viol=[];worst=0;pairs=0;types=collections.Counter();maxby={};pre=[]
for q,m in zip(data['rig'],rig):
 for b in data['deck']:
  if not broad(q['bb'],b['bb']):continue
  if len(pre)<5 and q['name']=='wood' and b['id'] in delta:
   o=make(b,'uncut');v0=inter(m,o);bpy.data.objects.remove(o,do_unlink=True)
   if v0>1e-6:pre.append((q['id'],b['id'],v0))
  v=inter(m,bed[b['id']]);pairs+=1;worst=max(worst,v);types[q['name']]+=1;maxby[q['name']]=max(maxby.get(q['name'],0),v)
  if v>1.e-9:viol.append((q['id'],b['id'],v))
 if pairs and pairs%100==0:print(pairs,len(viol),flush=True)
out=dict(method='Independent Blender 4.3.2 exact triangle/polyhedron INTERSECT. All enclosed floor and foundation solids against every actual mounted part, all 3D broadphase candidates, reports every >1 cubic millimetre. Previous occupied fixtures are retained as sensitivity controls.',rig=len(rig),floor=len(bed),broadphasePairs=pairs,types=dict(types),maxM3byType=maxby,negativeBefore=pre,violationsOver1mm3=viol,worstM3=worst)
(p/'axis-real-bed-boolean.json').write_text(json.dumps(out,indent=2));print(pairs,'max M3',worst,'not accepted',len(viol),flush=True)
