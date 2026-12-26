"""Actual extracted closed original/candidate beam from native mesh, neutral geometry diagnostic; not production lighting."""
import bpy,json,gzip,os,numpy as np
from pathlib import Path
from mathutils import Vector
from collections import Counter
s=bpy.context.scene;mode=os.environ['T_MODE'];s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.resolution_x=960;s.render.resolution_y=585;s.render.resolution_percentage=80;s.render.image_settings.file_format='PNG'
o=next(x for x in bpy.data.objects['ASSET ruined-abbey'].children_recursive if x.type=='MESH');d=json.loads(gzip.decompress(Path('native-data/ruined-abbey.json.gz').read_bytes()));r=max([r for r in d['weather']['records'] if r['kind']=='timber' and r['pattern']=='grain-split'],key=lambda x:x['splitHalfLength']*x['depth']);part=d['parts' if mode=='old' else 'newParts'][r['partIndex']];g=d['base' if mode=='old' else 'new'][part['m']];P=np.asarray(g['p'],np.float32).reshape(-1,3);P=P[:,[0,2,1]];P[:,1]*=-1;I=np.asarray(g['i'] if g['i'] is not None else list(range(len(P))));tris=P[I[part['start']*3:(part['start']+part['count'])*3]].reshape(-1,3,3)
def tk(v):return tuple(sorted(tuple(x) for x in np.rint(np.asarray(v,dtype=np.float64)*1e5).astype(np.int64)))
actual=Counter(tk([o.data.vertices[i].co for i in p.vertices]) for p in o.data.polygons if o.data.materials[p.material_index].name.removeprefix('T weather ').split('.')[0]=='wood');wanted=Counter(tk(t) for t in tris);assert all(actual[k]>=v for k,v in wanted.items()),'not actual native triangles'
for a in s.objects:
 if a.type in ['MESH','LIGHT']:a.hide_render=True
m=bpy.data.meshes.new('actual extracted original beam');vertices=tris.reshape(-1,3).tolist();faces=[tuple(range(i*3,i*3+3)) for i in range(len(tris))];m.from_pydata(vertices,[],faces);m.update();ob=bpy.data.objects.new('actual extracted source timber',m);s.collection.objects.link(ob);ob.matrix_world=o.matrix_world.copy()
mat=bpy.data.materials.new('T neutral timber geometry');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.42,.40,.37,1);bs.inputs['Roughness'].default_value=.8;m.materials.append(mat)
world=bpy.data.worlds.new('T neutral diagnostic');world.use_nodes=True;world.node_tree.nodes.get('Background').inputs[0].default_value=(.18,.18,.18,1);world.node_tree.nodes.get('Background').inputs[1].default_value=.22;s.world=world
cx,cy,cz=r['focus'];nx,ny,nz=r['sourceNormal'];ax,ay,az=r['grainAxis'];C=Vector((cx,-cz,cy));N=Vector((nx,-nz,ny)).normalized();A=Vector((ax,-az,ay)).normalized();target=o.matrix_world@C;eye=o.matrix_world@(C+N*.54+A*.08);cam=s.camera;cam.location=eye;cam.rotation_euler=(target-eye).to_track_quat('-Z','Y').to_euler();cam.data.lens=48;cam.data.clip_start=.003
for label,offset,power,size in [('key',Vector((-.25,-.20,.36)),6,.40),('fill',Vector((.33,.12,.08)),1.4,.50)]:
 light=bpy.data.lights.new('T diagnostic '+label,'AREA');light.energy=power;light.shape='DISK';light.size=size;L=bpy.data.objects.new(light.name,light);s.collection.objects.link(L);L.location=eye+offset;L.rotation_euler=(target-L.location).to_track_quat('-Z','Y').to_euler()
bpy.context.view_layer.update();s.render.filepath=str(Path('T-split-'+mode+'-raw.png').resolve());bpy.ops.render.render(write_still=True);print('ACTUAL NATIVE EXTRACTED TIMBER',mode,r['partIndex'],len(tris),r['splitHalfLength'],r['splitHalfWidth'],r['depth'],tuple(target),tuple(eye),flush=True)
