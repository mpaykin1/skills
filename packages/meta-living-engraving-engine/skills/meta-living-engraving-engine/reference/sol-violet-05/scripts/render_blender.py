import bpy,json,gzip,math,os,sys
from mathutils import Vector
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
variant=os.getenv('FOREST_VARIANT','hq');data=json.load(gzip.open(root+'/evidence/geometry'+('-compact' if variant=='compact' else '')+'.json.gz'))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene;s.render.engine='BLENDER_WORKBENCH';s.display.shading.light='STUDIO';s.display.shading.studio_light='paint.sl';s.display.shading.color_type='MATERIAL';s.display.shading.show_cavity=True;s.display.shading.cavity_type='BOTH';s.display.shading.curvature_ridge_factor=1.5;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.film_transparent=True;s.world.color=(.025,.042,.042)
colors={'wood':(.23,.15,.083,1),'vines':(.12,.19,.09,1),'leaves':(.17,.29,.11,1)}
for name,c in colors.items():
 mat=bpy.data.materials.new(name);mat.diffuse_color=c
for mi,model in enumerate(data['models']):
 for kind in colors:
  src=model[kind];v=src['positions'];vertices=[(v[i],-v[i+2],v[i+1]) for i in range(0,len(v),3)];tri=src['indices'];faces=[tri[i:i+3] for i in range(0,len(tri),3)];mesh=bpy.data.meshes.new(f'{kind}-{mi}');mesh.from_pydata(vertices,[],faces);mesh.update();obj=bpy.data.objects.new(f'{kind}-{mi}',mesh);bpy.context.collection.objects.link(obj);obj.location=(model['position'][0],-model['position'][2],model['position'][1]);obj.data.materials.append(bpy.data.materials[kind]);obj['base']=v;obj['flex']=src['flex'];obj['seed']=model['stats']['seed'];obj['kind']=kind
# terrain only, no baked still or backdrop forest
bpy.ops.mesh.primitive_plane_add(size=100);soil=bpy.context.object;soil.name='ground';mat=bpy.data.materials.new('soil');mat.diffuse_color=(.13,.18,.14,1);soil.data.materials.append(mat);soil.location.z=-.08
bpy.ops.object.camera_add();cam=bpy.context.object;s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=32
views=[(0,30,18),(30,0,18),(0,-30,18),(-30,0,18),(0,0,42),(0,0,-30)]
def render(label,location,t):
 for obj in bpy.data.objects:
  if 'base' not in obj:continue
  base=obj['base'];flex=obj['flex'];seed=obj['seed'];mesh=obj.data
  for i,vert in enumerate(mesh.vertices):
   x,y,z=base[3*i:3*i+3];f=flex[i];vert.co=(x+.09*f*math.sin(t*.76+seed*.17+y*.25),-(z+.045*f*math.cos(t*.62+seed*.11+y*.31)),y)
  mesh.update()
 soil.hide_render=(label=='view-5');cam.location=location;direction=Vector((0,0,7))-cam.location;cam.rotation_euler=direction.to_track_quat('-Z','Y').to_euler();s.render.filepath=root+'/evidence/'+('compact-' if variant=='compact' else '')+label+'.png';bpy.ops.render.render(write_still=True)
for i,p in enumerate(views):render('view-'+str(i),p,0)
for i,t in enumerate((0,1.5,3.0,4.5)):render('motion-'+str(i),(25,-22,17),t)
for i,scale in enumerate((22,48)):
 cam.data.ortho_scale=scale;render('lod-'+str(i),(0,30,18),0)
