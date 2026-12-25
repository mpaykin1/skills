"""Actual matched neutral close-up of forged inset metal boss, not delivered scene illumination."""
import bpy,json,gzip,os,math
from pathlib import Path
from mathutils import Vector
s=bpy.context.scene;mode=os.environ['S_MODE'];s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.resolution_x=960;s.render.resolution_y=585;s.render.resolution_percentage=80;s.render.image_settings.file_format='PNG'
o=next(x for x in bpy.data.objects['ASSET chapel'].children_recursive if x.type=='MESH');d=json.loads(gzip.decompress(Path('native-data/chapel.json.gz').read_bytes()));r=max([r for r in d['weather']['records'] if r['kind']=='ornament' and r['m']=='brass' and r['pattern']=='forged-boss' and max(b-a for a,b in zip(d['parts'][r['partIndex']]['lo'],d['parts'][r['partIndex']]['hi']))<.06],key=lambda x:x['radius']);p=d['parts'][r['partIndex']];g=d['base'][p['m']];ii=g['i'] or list(range(len(g['p'])//3));a=[]
for j in ii[(p['start']+r['fi'])*3:(p['start']+r['fi'])*3+3]:
 x,y,z=g['p'][j*3:j*3+3];a.append(Vector((x,-z,y)))
C=sum(a,Vector())/3;N=(a[1]-a[0]).cross(a[2]-a[0]).normalized();side=(a[1]-a[0]).normalized();target=o.matrix_world@C;eye=o.matrix_world@(C+N*.10+side*.027);cam=s.camera;cam.location=eye;cam.rotation_euler=(target-eye).to_track_quat('-Z','Y').to_euler();cam.data.lens=68;cam.data.clip_start=.002
for ob in s.objects:
 if ob.type in ['MESH','LIGHT'] and ob!=o:ob.hide_render=True
m=bpy.data.materials.new('S neutral alloy geometry diagnostic');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.43,.43,.43,1);bs.inputs['Roughness'].default_value=.72;s.view_layers[0].material_override=m
world=bpy.data.worlds.new('S neutral world');world.use_nodes=True;world.node_tree.nodes.get('Background').inputs[0].default_value=(.18,.18,.18,1);world.node_tree.nodes.get('Background').inputs[1].default_value=.16;s.world=world
for name,offset,power,size in [('key',Vector((-.065,-.045,.087)),.16,.10),('fill',Vector((.07,.025,.012)),.045,.14)]:
 light=bpy.data.lights.new('S boss '+name,'AREA');light.energy=power;light.shape='DISK';light.size=size;L=bpy.data.objects.new(light.name,light);s.collection.objects.link(L);L.location=eye+offset;L.rotation_euler=(target-L.location).to_track_quat('-Z','Y').to_euler()
bpy.context.view_layer.update();s.render.filepath=str(Path('S-boss-'+mode+'-raw.png').resolve());bpy.ops.render.render(write_still=True);print('ACTUAL BOSS',mode,r['partIndex'],r['radius'],tuple(target),tuple(eye),flush=True)
