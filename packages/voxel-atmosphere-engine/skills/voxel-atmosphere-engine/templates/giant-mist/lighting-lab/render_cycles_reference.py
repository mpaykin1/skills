"""Offline material/light diagnostic using Blender Cycles, not a volumetric reference."""
import bpy, math, json, sys
from pathlib import Path
from mathutils import Vector
p=Path(__file__).parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
out=Path(args[0]).resolve() if args else p/'cycles_reference.png'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def mat(name,color,rough=1):
 m=bpy.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough
 return m
def mesh(name,v,f,m):
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
 o=bpy.data.objects.new(name,me);scene.collection.objects.link(o);me.materials.append(m)
 for poly in me.polygons:poly.use_smooth=True
 return o
bpy.ops.import_scene.gltf(filepath=str(p/'giant_hand_v2.glb'))
objs=list(bpy.context.selected_objects)
root=bpy.data.objects.new('Original hand group',None);scene.collection.objects.link(root)
for o in objs:
 if o.parent is None:o.parent=root
root.scale=(1.25,)*3;root.location=(.35,4,13)
# Use original action at a declared frame; not a full phase-matched atmosphere render.
scene.frame_set(37)
data=json.loads((p/'monk_mesh_v27.json').read_text(encoding='utf8'))
v=[(x,-z,y) for x,y,z in zip(data['position'][0::3],data['position'][1::3],data['position'][2::3])]
f=[tuple(data['index'][i:i+3]) for i in range(0,len(data['index']),3)]
def h(x,z):return .22*math.sin(x*.31+z*.18)+.16*math.cos(z*.49)+.08*math.sin(x*1.28+z*.84)+max(0,abs(x)-7)*.085
monk=mesh('Original robe',v,f,mat('Charcoal',(.018,.036,.037)))
monk.scale=(1.33,)*3;monk.location=(.6,12,h(.6,-12)-.22)
N=80
v=[(-75+i*150/N,-(-75+j*150/N),h(-75+i*150/N,-75+j*150/N)-.32) for j in range(N+1) for i in range(N+1)]
f=[(j*(N+1)+i,(j+1)*(N+1)+i,(j+1)*(N+1)+i+1,j*(N+1)+i+1) for j in range(N) for i in range(N)]
mesh('Terrain',v,f,mat('Dark stone',(.009,.018,.024)))
def light(name,where,color,strength):
 data=bpy.data.lights.new(name,'SUN');data.color=color;data.energy=strength;data.angle=.13
 o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=where;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
light('Moon',(-9,16,22),(.65,.90,.85),2)
light('Rim',(10,-4,7),(.51,.67,.73),1.25)
world=bpy.data.worlds.new('Diagnostic world');scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.43,.41,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.45
cam=bpy.data.cameras.new('Camera');o=bpy.data.objects.new('Camera',cam);scene.collection.objects.link(o);scene.camera=o
o.location=(0,-34,2.5);o.rotation_euler=(Vector((.15,5,10))-o.location).to_track_quat('-Z','Y').to_euler()
cam.sensor_fit='VERTICAL';cam.lens=cam.sensor_height/(2*math.tan(math.radians(22)))
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=8;scene.cycles.use_denoising=True
scene.render.resolution_x=256;scene.render.resolution_y=460;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.render.image_settings.file_format='PNG';scene.render.filepath=str(out)
bpy.ops.render.render(write_still=True)
print('CYCLES_REFERENCE_READY',out,flush=True)
