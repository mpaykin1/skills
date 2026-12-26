import bpy,json,math
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
data=json.loads(Path('forest-variant-render.json').read_text())
wood=bpy.data.materials.new('source wood silhouette');wood.diffuse_color=(.24,.16,.10,1)
vine=bpy.data.materials.new('source aerial roots silhouette');vine.diffuse_color=(.34,.23,.13,1)
for item in data:
 n=item['num']; order={'source':0,'spire':1,'vault':2,'wind':3}[item['variant']]
 p=item['parts'][0]['p']; px=sum(p[::3])/len(p[::3]); pz=sum(p[2::3])/len(p[2::3])
 # same source scale, only presentation translation; no geometry alteration
 for part in item['parts']:
  pts=part['p']; ii=part['i']; v=[(pts[i]-px+order*19,pts[i+2]-pz,pts[i+1]+(2-n)*15) for i in range(0,len(pts),3)]
  f=[tuple(ii[i:i+3]) for i in range(0,len(ii),3)];mesh=bpy.data.meshes.new(f'{n}-{order}-{part["kind"]}');mesh.from_pydata(v,[],f);mesh.update()
  obj=bpy.data.objects.new(mesh.name,mesh);bpy.context.collection.objects.link(obj);obj.data.materials.append(wood if part['kind']=='wood' else vine)
  for polygon in mesh.polygons:polygon.use_smooth=True
# neutral studio, no original material parity asserted
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=12;scene.cycles.use_denoising=False
scene.world=bpy.data.worlds.new('World');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.45,.49,.57,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.6
def look(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.light_add(type='AREA',location=(10,-23,70)); light=bpy.context.object;light.data.energy=50000;light.data.shape='DISK';light.data.size=35;look(light,(28,0,19))
bpy.ops.object.camera_add(location=(28.5,-110,26));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=76;look(cam,(28.5,0,20));scene.camera=cam
scene.render.resolution_x=1600;scene.render.resolution_y=1000;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=90
scene.view_settings.view_transform='Standard';scene.render.filepath=str(Path('forest-variant-front.jpg').resolve());bpy.ops.render.render(write_still=True)
cam.location=(28.5,105,27);look(cam,(28.5,0,20));scene.render.filepath=str(Path('forest-variant-back.jpg').resolve());bpy.ops.render.render(write_still=True)
for obj in bpy.data.objects:
 if obj.type!='MESH':continue
 order=int(obj.name.split('-')[1]);cx=order*19
 for v in obj.data.vertices:
  x,y,z=v.co;v.co=(cx-y,x-cx,z)
 obj.data.update()
cam.location=(28.5,-110,26);look(cam,(28.5,0,20));scene.render.filepath=str(Path('forest-variant-side.jpg').resolve());bpy.ops.render.render(write_still=True)
