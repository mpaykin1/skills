import bpy,json
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
s=bpy.context.scene;new=[o for o in s.objects if o.type=='LIGHT' and o.name.startswith('V motivated window ')];proof=json.load(open('native-V-proof.json'));s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=48;s.cycles.use_denoising=False;s.render.resolution_x=768;s.render.resolution_y=512;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';cam=s.camera;coords={}
for kind,r in proof['render_receivers'].items():
 P=Vector(r['point']);D=Vector(r['dir']);N=Vector(r['normal']);d=(P-Vector(r['source'])).length;t=N.cross(D).normalized();eye=P-D*(min(d*.64,1.25))+t*.10
 cam.location=eye;cam.rotation_euler=(P-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=44;bpy.context.view_layer.update();q=world_to_camera_view(s,cam,P);assert abs(q.x-.5)<1e-5 and abs(q.y-.5)<1e-5
 coords[kind]={'eye':list(eye),'target':list(P),'projected_receiver':[float(q.x),float(q.y)],'source':r['source'],'actual_receiver':r['receiver'],'material':r['material']}
 for mode in ['on','off']:
  for l in new:l.hide_render=not(mode=='on'and l['VwindowFamily']==r['family']and l['VwindowIndex']==r['id'])
  s.render.filepath=str(Path('V-native-target-'+kind+'-'+mode+'-raw.png').resolve());bpy.ops.render.render(write_still=True)
Path('native-targeted-V-cameras.json').write_text(json.dumps(coords,indent=2))
