"""Native actual world frame and matched geometry A/B macro with explicit inspection key."""
import bpy,json
from pathlib import Path
from mathutils import Vector
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=28;s.cycles.use_denoising=False;s.render.resolution_x=960;s.render.resolution_y=585;s.render.resolution_percentage=80;s.render.image_settings.file_format='PNG';cam=s.camera
def camera(p,t,lens):
 cam.location=p;cam.rotation_euler=(Vector(t)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens
def render(name):
 s.render.filepath=str(Path('P-native-'+name+'-raw.png').resolve());bpy.ops.render.render(write_still=True)
camera((1.7,-7,2.0),(-3.7,3.4,.25),29);render('world')
# Visible accepted plate on Living crossing 0, close to current continuous-world route;
# matched inspection light is explicit QA only, never saved into native production world.
q=json.load(open('candidate-6417.json'));r=next(p for g in q['records'] if g['name']=='Living crossing 0' for p in g['plates'] if p['fi']==10);p=Vector(r['anchor']);b=Vector(r['anchorBottom']);normal=(b-p).normalized();v=[Vector(x) for x in zip(r['high']['p'][0::3],r['high']['p'][1::3],r['high']['p'][2::3])];target=sum(v,Vector())/len(v);tangent=Vector((0,0,1)).cross(normal).normalized();eye=target+normal*2.45+tangent*1.20+Vector((0,0,.55));camera(eye,target,43)
light=bpy.data.lights.new('P inspection only matched key','AREA');light.energy=200;light.shape='DISK';light.size=2.0;light.color=(.82,.77,1.0);o=bpy.data.objects.new(light.name,light);s.collection.objects.link(o);o.location=eye+Vector((0,-.4,1.0));o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
new=[o for o in s.objects if o.type=='MESH' and o.name.startswith('P split wood ')];assert new
render('macro-new')
for o in new:o.hide_render=True
render('macro-old')
