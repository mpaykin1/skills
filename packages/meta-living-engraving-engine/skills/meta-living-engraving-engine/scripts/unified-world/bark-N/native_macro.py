"""Explicit optional inspection lamp only for matching bark macro, not part of delivered scene."""
import bpy
from pathlib import Path
from mathutils import Vector
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=28;s.cycles.use_denoising=False;s.render.resolution_x=960;s.render.resolution_y=585;s.render.resolution_percentage=80;s.render.image_settings.file_format='PNG'
cam=s.camera;cam.location=(-16.7,-14.8,2.65);p=Vector((-19.7,-12.05,2.0));cam.rotation_euler=(p-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=34
light=bpy.data.lights.new('QA inspection only - matched diffuse key','AREA');light.energy=120;light.shape='DISK';light.size=2.3;light.color=(.82,.77,1.0);o=bpy.data.objects.new(light.name,light);s.collection.objects.link(o);o.location=(-16.8,-15.3,4.6);o.rotation_euler=(p-o.location).to_track_quat('-Z','Y').to_euler()
# no render-saving alteration to canonical .blend; inspect lighting A/B only.
m=next(x for x in bpy.data.materials if x.name.startswith('N twisted bark'));old=bpy.data.materials['Black bark: fibrous patina'];wood=[o for o in s.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==m];assert len(wood)==30
for name in ['new','old']:
 if name=='old':
  for o in wood:o.data.materials[0]=old
 s.render.filepath=str(Path('N-inspect-'+name+'-raw.png').resolve());bpy.ops.render.render(write_still=True)
