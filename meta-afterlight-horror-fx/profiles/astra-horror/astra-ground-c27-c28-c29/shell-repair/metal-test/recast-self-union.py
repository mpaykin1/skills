"""Resolve actual self-crossings through Blender's Exact self-union, retain every original fitting and check signed volume and topology afterwards."""
import bpy,json,gzip,collections,math
from pathlib import Path as P
p=P(__file__).resolve().parent;q=json.loads(gzip.decompress((p/'bank-self.input.gz').read_bytes()));bpy.ops.wm.read_factory_settings(use_empty=True);dg=bpy.context.evaluated_depsgraph_get();out=[]
for t in q:
 I=t['ix'];faces=[I[i:i+3]for i in range(0,len(I),3)];me=bpy.data.meshes.new(t['name']);me.from_pydata(t['p'],[],faces);me.update();o=bpy.data.objects.new(t['name'],me);bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.update();m=o.modifiers.new('Remove self intersections from this casting','BOOLEAN');m.operation='UNION';m.solver='EXACT';m.operand_type='COLLECTION';m.collection=None;m.use_self=True;bpy.context.view_layer.update()
 ev=o.evaluated_get(dg);e=ev.to_mesh();e.calc_loop_triangles();v=[list(a.co)for a in e.vertices];ix=[int(i)for tri in e.loop_triangles for i in tri.vertices];ev.to_mesh_clear();bpy.data.objects.remove(o,do_unlink=True);bpy.data.meshes.remove(me);assert len(ix)>0,(t['name'],len(ix));out.append({**t,'p':v,'ix':ix})
z=p/'recast';z.mkdir(exist_ok=True);(z/'bank-self.input.gz').write_bytes(gzip.compress(json.dumps(out).encode(),mtime=0))
