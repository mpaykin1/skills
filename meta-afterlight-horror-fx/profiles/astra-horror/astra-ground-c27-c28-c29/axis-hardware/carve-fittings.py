"""Blender 4.3.2 Exact closed-solid stock machining. Run with blender -b -t 1 -P carve-fittings.py. No objects are hidden or skipped from fit proof."""
import bpy,bmesh,json,math,collections,os,time
from pathlib import Path
from mathutils import Vector
P=Path(__file__).resolve().parent;d=json.loads((P/'fixtures-stock.json').read_text());order=['rails','woods','fishplate','bolt','chair','bed-shoe'];scene=bpy.context.scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene; dep=bpy.context.evaluated_depsgraph_get()
def obj(q):
  name=q['tag']+str(q['id']); p=q['p']; ix=q['ix']; m=bpy.data.meshes.new(name)
  m.from_pydata(p,[],[ix[i:i+3] for i in range(0,len(ix),3)]);m.update()
  ob=bpy.data.objects.new(name,m);scene.collection.objects.link(ob);return ob
def overlap(A,B):return all(min(a[1],b[1])-max(a[0],b[0])>2e-6 for a,b in zip(A['bb'],B['bb']))
def vol(p,faces):
  ref=Vector(p[0]) if p else Vector((0,0,0));a=[Vector(v)-ref for v in p]
  return sum(a[x].dot(a[y].cross(a[z])) for x,y,z in faces)/6
def topo(p,ix):
  count=collections.defaultdict(lambda:[0,0]); badArea=0
  for i in range(0,len(ix),3):
   a,b,c=ix[i:i+3]
   if (Vector(p[b])-Vector(p[a])).cross(Vector(p[c])-Vector(p[a])).length<1e-13:badArea+=1
   for x,y in ((a,b),(b,c),(c,a)):
    k=(min(x,y),max(x,y));count[k][0]+=1;count[k][1]+=(1 if x<y else -1)
  return [sum(v!=[2,0] for v in count.values()),badArea]
def geom(m):
  m.calc_loop_triangles();return [list(v.co) for v in m.vertices],[j for t in m.loop_triangles for j in t.vertices]
def solid(o,cutters):
  for b in cutters:
    mod=o.modifiers.new('Machine real mating face','BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=b;mod.use_hole_tolerant=False;mod.use_self=False
  bpy.context.view_layer.update();ev=o.evaluated_get(dep);m=ev.to_mesh();p,ix=geom(m);ev.to_mesh_clear();o.modifiers.clear();return p,ix
bas={};objects={};allQ=d['rails']+d['woods']+json.loads((P/'bearings-world.json').read_text())+d['source']
for q in allQ:objects[id(q)]=obj(q)
bpy.context.view_layer.update()
# Pad the *cutting tools*, not the retained stock or the tolerance of the verifier.
# 70 micrometres of assembly/oxide clearance on mating interfaces prevents final
# Float32 world coordinates from pushing a jagged coplanar face into its neighbour.
cutObjects={}
for q in allQ:
 oo=objects[id(q)];ob=oo.copy();me=oo.data.copy();ob.data=me;scene.collection.objects.link(ob)
 faceNormals={i:[] for i in range(len(me.vertices))}
 for face in me.polygons:
  for k in face.vertices:faceNormals[k].append(face.normal.copy())
 delta=[]
 for v in me.vertices:
  ns=faceNormals[v.index];axis=v.normal.copy().normalized();proj=min((max(.12,axis.dot(n)) for n in ns),default=1.0);delta.append(axis*(.00007/proj))
 for v,shift in zip(me.vertices,delta):v.co+=shift
 me.update();cutObjects[id(q)]=ob
bpy.context.view_layer.update()
def rank(q):return {'rail':0,'wood':1,'bearing':1,'fishplate':2,'bolt':3,'chair':4,'bed-shoe':5}[q['tag']]
res=[];t0=time.time()
for j,q in enumerate(d['source']):
 target=objects[id(q)];caps=[f for f in allQ if rank(f)<rank(q) and overlap(q,f)];caps.sort(key=rank);p,ix=solid(target,[cutObjects[id(r)] for r in caps]) if caps else (q['p'],q['ix']);origV=vol(q['p'],[q['ix'][i:i+3] for i in range(0,len(q['ix']),3)]);afterV=vol(p,[ix[i:i+3] for i in range(0,len(ix),3)]);top=topo(p,ix)
 res.append(dict(id=q['id'],tag=q['tag'],p=p,ix=ix,volumeBefore=origV,volumeAfter=afterV,topology=top,cutters=[[f['tag'],f['id']] for f in caps])); 
 if j%40==0:print('carved',j,round(time.time()-t0,1),'s',flush=True)
(P/'fixtures-machined.json').write_text(json.dumps(res,separators=(',',':')));print('DONE',len(res),'bad groups:',[(q['id'],q['tag'],q['topology']) for q in res if q['topology']!=[0,0] or q['volumeAfter']<=0][:20],flush=True)
