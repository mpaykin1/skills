"""Check actual geometry: BVH surface crossings and, only on two watertight solids, Blender exact intersection volume. No open decorative surface can yield a fictitious enclosed volume."""
import bpy,json,collections,math
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from pathlib import Path as P
p=P(__file__).resolve().parent;data=json.loads((p/'supported-protected-props.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;dg=bpy.context.evaluated_depsgraph_get()
def wrap(q):
 ix=q['ix'];f=[ix[i:i+3]for i in range(0,len(ix),3)];mesh=bpy.data.meshes.new(q['name']);mesh.from_pydata(q['p'],[],f);mesh.update();o=bpy.data.objects.new(q['name'],mesh);sc.collection.objects.link(o);e=collections.defaultdict(list)
 for a,b,c in f:
  for i,j in [(a,b),(b,c),(c,a)]:
   if i!=j:e[tuple(sorted((i,j)))].append(i<j)
 return q,o,BVHTree.FromPolygons(q['p'],f,all_triangles=True),all(len(v)==2 and sum(v)==1 for v in e.values())
F={q['i']:wrap(q)for q in data['rig']};E={q['i']:wrap(q)for q in data['environment']};bpy.context.view_layer.update()
def inter(o,b):
 m=o.modifiers.new('Actual component volume', 'BOOLEAN');m.operation='INTERSECT';m.solver='EXACT';m.object=b;bpy.context.view_layer.update();ev=o.evaluated_get(dg);g=ev.to_mesh();g.calc_loop_triangles();v=[a.co.copy()for a in g.vertices];s=0
 if v:
  v=[a-v[0]for a in v];s=abs(sum(v[a].dot(v[b].cross(v[c]))for a,b,c in [t.vertices for t in g.loop_triangles])/6)
 ev.to_mesh_clear();o.modifiers.clear();return s
closed=0;openPairs=0;crossed=[];bad=[];opened=[];worst=0;count=0
for i,j in data['pairs']:
 q,f,b,cf=F[i];r,g,t,ce=E[j];surf=b.overlap(t);count+=1
 if surf:crossed.append(dict(rig=q['name'],environment=r['name'],count=len(surf),closed=[cf,ce]))
 if cf and ce:
  closed+=1;s=inter(f,g);worst=max(worst,s)
  if s>1.e-9:bad.append(dict(rig=q['name'],environment=r['name'],volumeM3=s))
 else:
  openPairs+=1
  if surf:opened.append(dict(rig=q['name'],environment=r['name'],triangles=len(surf)))
 if count%50==0:print('pair',count,'closed violates',len(bad),'open crossings',len(opened),flush=True)
R=dict(method='All new terrain/debris/rail/wood/fitting parts vs existing protected clock, tram, kiosk and first pier. Explicit instancing and real transformed positions; every volume-sensitive closed AABB candidate checked with Blender EXACT, open meshes BVH only. Inherited existing prop geometry is not altered.',proposedParts=data['partCount'],protectedParts=data['protectedCount'],totalBroadphaseTests=data['checked'],candidatePairs=len(data['pairs']),groups=data['groups'],closedPairs=closed,openPairs=openPairs,trueVolumeAbove1mm3=bad,maxVolumeM3=worst,openSurfaceHits=opened,surfaceCrossings=crossed)
(p/'supported-prop-physical-proof.json').write_text(json.dumps(R,indent=2));print('verified',closed,openPairs,'bad solids',len(bad),'open intersects',len(opened),'max',worst)
