import bpy,json
from pathlib import Path
from mathutils import Vector
s=bpy.context.scene;new=[o for o in s.objects if o.type=='LIGHT' and o.name.startswith('V motivated window ')];assert len(new)==47
proof=json.load(open('native-V-proof.json'));chosen=proof['render_receivers'];s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=40;s.cycles.use_denoising=False;s.render.resolution_x=960;s.render.resolution_y=585;s.render.resolution_percentage=80;s.render.image_settings.file_format='PNG';cam=s.camera
def camera(eye,target,lens):
 cam.location=eye;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens
def render(name):
 s.render.filepath=str(Path('V-native-'+name+'-raw.png').resolve());bpy.ops.render.render(write_still=True)
camera((1.7,-7,2.0),(-3.7,3.4,.25),29);render('world')
camrec={}
for kind,r in chosen.items():
 P=Vector(r['point']);N=Vector(r['normal']);O=Vector(r['source']);D=Vector(r['dir']);tangent=N.cross(D).normalized();eye=P+N*(1.65 if kind=='ground' else 1.5)+tangent*.60+Vector((0,0,.45));target=P if kind=='ground' else P*.70+O*.30
 if (eye-target).length<.1:eye=P+N+Vector((.25,.25,.45))
 camera(eye,target,38);camrec[kind]={'eye':list(eye),'target':list(target),'source':r['source'],'receiver':r['receiver'],'record':r}
 for l in new:l.hide_render=not(l['VwindowFamily']==r['family']and l['VwindowIndex']==r['id'])
 render(kind+'-on')
 for l in new:l.hide_render=True
 render(kind+'-off')
 for l in new:l.hide_render=False
Path('native-V-cameras.json').write_text(json.dumps(camrec,indent=2))
