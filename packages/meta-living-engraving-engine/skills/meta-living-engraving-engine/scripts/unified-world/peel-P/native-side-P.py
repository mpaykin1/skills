"""Actual grazing before/after macro, explicitly temporary matched inspection light."""
import bpy,json
from pathlib import Path
from mathutils import Vector
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=28;s.cycles.use_denoising=False;s.render.resolution_x=960;s.render.resolution_y=585;s.render.resolution_percentage=80;s.render.image_settings.file_format='PNG';cam=s.camera
q=json.load(open('candidate-6417.json'));r=next(p for g in q['records'] if g['name']=='Living crossing 0' for p in g['plates'] if p['fi']==10);p=Vector(r['anchor']);b=Vector(r['anchorBottom']);normal=(b-p).normalized();v=[Vector(x) for x in zip(r['high']['p'][0::3],r['high']['p'][1::3],r['high']['p'][2::3])];target=sum(v,Vector())/len(v);tangent=Vector((0,0,1)).cross(normal).normalized();eye=target+normal*.86+tangent*2.08+Vector((0,0,.40));cam.location=eye;cam.rotation_euler=(target-eye).to_track_quat('-Z','Y').to_euler();cam.data.lens=42
light=bpy.data.lights.new('P inspection only grazing key','AREA');light.energy=240;light.shape='DISK';light.size=1.1;light.color=(.87,.80,1.0);o=bpy.data.objects.new(light.name,light);s.collection.objects.link(o);o.location=target+normal*1.5-tangent*.70+Vector((0,0,1.1));o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
new=[o for o in s.objects if o.type=='MESH' and o.name.startswith('P split wood ')]
for name in ['new','old']:
 if name=='old':
  for o in new:o.hide_render=True
 s.render.filepath=str(Path('P-side-'+name+'-raw.png').resolve());bpy.ops.render.render(write_still=True)
