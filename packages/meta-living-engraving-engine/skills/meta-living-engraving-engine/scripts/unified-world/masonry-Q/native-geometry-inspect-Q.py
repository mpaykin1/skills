"""Explicit neutral geometry diagnostic of actual old/new chapel. Not delivered scene lighting."""
import bpy,json,os,gzip
from pathlib import Path
from mathutils import Vector
s=bpy.context.scene;mode=os.environ['Q_MODE'];s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.resolution_x=960;s.render.resolution_y=585;s.render.resolution_percentage=80;s.render.image_settings.file_format='PNG';cam=s.camera
o=next(x for x in bpy.data.objects['ASSET chapel'].children_recursive if x.type=='MESH');d=json.loads(gzip.decompress(Path('native-data/chapel.json.gz').read_bytes()));r=sorted([r for r in d['weather']['records'] if d['parts'][r['partIndex']]['lo'][2]>.5 and .25<d['parts'][r['partIndex']]['lo'][1]<1.7],key=lambda x:-x['depth'])[0];p=d['parts'][r['partIndex']];center=[(a+b)*.5 for a,b in zip(p['lo'],p['hi'])];target=o.matrix_world@Vector((center[0],-center[2],center[1]));eye=o.matrix_world@Vector((center[0]+.6,-center[2]-2.1,center[1]+.34));cam.location=eye;cam.rotation_euler=(target-eye).to_track_quat('-Z','Y').to_euler();cam.data.lens=48
for a in s.objects:
 if a.type in ['MESH','LIGHT'] and a!=o:a.hide_render=True
# Identical matte material on exact mesh, highlights shape independent of any texture.
m=bpy.data.materials.new('Q geometry-only neutral clay');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.48,.45,.42,1);bs.inputs['Roughness'].default_value=.78;s.view_layers[0].material_override=m
world=bpy.data.worlds.new('Q geometry inspection grey');world.use_nodes=True;world.node_tree.nodes.get('Background').inputs[0].default_value=(.18,.18,.18,1);world.node_tree.nodes.get('Background').inputs[1].default_value=.35;s.world=world
for id,offset,power,size in [('key',Vector((-.5,-.6,1.2)),420,.8),('fill',Vector((.8,-.4,.1)),120,1.5)]:
 light=bpy.data.lights.new('Q clay '+id,'AREA');light.energy=power;light.shape='DISK';light.size=size;L=bpy.data.objects.new(light.name,light);s.collection.objects.link(L);L.location=eye+offset;L.rotation_euler=(target-L.location).to_track_quat('-Z','Y').to_euler()
bpy.context.view_layer.update();s.render.filepath=str(Path('Q-clay-'+mode+'-raw.png').resolve());bpy.ops.render.render(write_still=True)
