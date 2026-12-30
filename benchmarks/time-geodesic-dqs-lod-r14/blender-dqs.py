import bpy,json,math
from mathutils import Matrix,Vector
from pathlib import Path
p=Path.cwd();r=[]
for rec in json.load(open('blender-samples.json')):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 arm=bpy.data.armatures.new('source-palette');ob=bpy.data.objects.new('source-palette',arm);bpy.context.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob;ob.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT')
 for i in range(17):
  b=arm.edit_bones.new(str(i));b.head=(0,0,0);b.tail=(0,1,0)
 bpy.ops.object.mode_set(mode='POSE')
 for i in range(17):
  a=rec['palette'][i*16:i*16+16];m=Matrix([[a[j*4+k]for j in range(4)]for k in range(4)]);ob.pose.bones[str(i)].matrix=m@arm.bones[str(i)].matrix_local
 bpy.ops.object.mode_set(mode='OBJECT');bpy.context.view_layer.update()
 mesh=bpy.data.meshes.new('actual-source-sample');mesh.from_pydata([x['p']for x in rec['samples']],[],[]);o=bpy.data.objects.new('sample',mesh);bpy.context.collection.objects.link(o)
 vg=[o.vertex_groups.new(name=str(i))for i in range(17)]
 for i,x in enumerate(rec['samples']):
  for j,w in zip(x['j'],x['w']):
   if w:vg[j].add([i],w,'REPLACE')
 mod=o.modifiers.new('Native Blender DQS','ARMATURE');mod.object=ob;mod.use_deform_preserve_volume=True
 bpy.context.view_layer.update();obj=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=obj.to_mesh()
 err=[(v.co-Vector(x['expected'])).length for v,x in zip(m.vertices,rec['samples'])];r.append({'source':rec['name'],'samples':len(err),'max':max(err),'rms':math.sqrt(sum(x*x for x in err)/len(err))})
 obj.to_mesh_clear()
print(r);(p/'blender-dqs-receipt.json').write_text(json.dumps(r,indent=2))
