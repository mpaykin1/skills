import bpy,bmesh,json,os,math
from mathutils import Vector
from pathlib import Path
P=Path.cwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(P/'RootSweep.glb'))
objs=[o for o in bpy.context.scene.objects if o.type=='MESH'];assert len(objs)==1
o=objs[0];mesh=o.data;bm=bmesh.new();bm.from_mesh(mesh)
before=len(bm.verts)
bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-7);bm.normal_update()
R={'imported_meshes':len(objs),'verts_before_weld':before,'verts_after_weld':len(bm.verts),'edges':len(bm.edges),'faces':len(bm.faces),'nonmanifold':sum(not e.is_manifold for e in bm.edges),'degenerate':sum(f.calc_area()<1e-10 for f in bm.faces),'volume':bm.calc_volume(signed=True)}
assert R['nonmanifold']==R['degenerate']==0 and R['volume']>0 and R['verts_after_weld']-R['edges']+R['faces']==2
bm.free()
(P/"blender-check.json").write_text(json.dumps(R,indent=2));print("CHECK",R,flush=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=20;scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=2
scene.render.resolution_x=480;scene.render.resolution_y=480;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new("world");scene.world.color=(.16,.18,.22)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.002));ground=bpy.context.object
m=bpy.data.materials.new('base');m.diffuse_color=(.08,.085,.095,1);ground.data.materials.append(m)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for name,loc,power,sz in [('key',(2,-3,4),400,3),('fill',(-2,1.3,2.8),180,2)]:
 light=bpy.data.lights.new(name,'AREA');light.energy=power;light.shape='DISK';light.size=sz;obj=bpy.data.objects.new(name,light);bpy.context.collection.objects.link(obj);obj.location=loc;aim(obj,(.3,-.2,.55))
cam=bpy.data.cameras.new('camera');co=bpy.data.objects.new('camera',cam);bpy.context.collection.objects.link(co);co.location=(2.1,1.55,2.5);aim(co,(.37,.55,.19));cam.type='ORTHO';cam.ortho_scale=1.75;scene.camera=co
# glTF is imported Z-up by Blender; mesh source's +Y became +Z. Aim and plane accordingly.
co.location=(2.2,-2.6,1.6);aim(co,(.37,-.19,.57));scene.render.filepath=str(P/'RootSweep.png')
scene.view_settings.view_transform='AgX';bpy.ops.render.render(write_still=True)
R['preview']='CPU Cycles 480x480 20 samples no denoise';(P/'blender-check.json').write_text(json.dumps(R,indent=2));print('CHECK',R)
