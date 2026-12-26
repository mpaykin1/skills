"""Native CPU pilot: actual authored Vesper lantern metal source, existing Meshopt low. No production mutation."""
import bpy, sys, json, pathlib, hashlib, gzip, base64, struct, math, time
import numpy as np
from mathutils import Vector
arg=sys.argv[sys.argv.index('--')+1:]
master,templates,out=map(pathlib.Path,arg[:3]);res=int(arg[3]) if len(arg)>3 else 1024
out.mkdir(parents=True,exist_ok=True)
cage=float(arg[4]) if len(arg)>4 else .007
ray=float(arg[5]) if len(arg)>5 else .035
samples=int(arg[6]) if len(arg)>6 else 16
sha=lambda b:hashlib.sha256(b).hexdigest()
raw=master.read_bytes(); rep=json.loads(templates.read_text())
rec=next(x for x in rep if x['id']=='vesper-19'); assert sha(raw)==rec['source']=='11927bf6f69608c5f85a88ac232f5ccdee12db3fa49eb9f8e7712c4594f8e3a4'
head=rec['primitives'][0]; assert head['material']==0
n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);bin=raw[28+n:]
def acc(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];off=a.get('byteOffset',0)+v.get('byteOffset',0);cnt=a['count']*{'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']];return bin[off:off+cnt*4]
def unzip(k):return gzip.decompress(base64.b64decode(head[k]))
pr=g['meshes'][0]['primitives'][0]
for k,a in [('position','POSITION'),('normal','NORMAL'),('uv','TEXCOORD_0')]:assert unzip(k)==acc(pr['attributes'][a])
pos=np.frombuffer(unzip('position'),dtype='<f4').reshape(-1,3);nor=np.frombuffer(unzip('normal'),dtype='<f4').reshape(-1,3)
high=np.frombuffer(unzip('index'),dtype='<u2').astype('<u4').reshape(-1,3);low=np.frombuffer(unzip('low'),dtype='<u2').astype('<u4').reshape(-1,3)
assert high.tobytes()==acc(pr['indices'])
assert np.max(low)<len(pos)
bpy.ops.wm.read_factory_settings(use_empty=True)
def make(name,faces):
 use=np.unique(faces); remap=np.full(len(pos),-1,dtype=np.int32);remap[use]=np.arange(len(use))
 pp=pos[use][:,[0,2,1]].copy();pp[:,1]*=-1
 nn=nor[use][:,[0,2,1]].copy();nn[:,1]*=-1
 m=bpy.data.meshes.new(name);m.from_pydata(pp.tolist(),[],remap[faces].tolist());m.update()
 for p in m.polygons:p.use_smooth=True
 m.normals_split_custom_set_from_vertices(nn.tolist())
 ob=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(ob);return ob
H=make('original_source_HQ',high);L=make('actual_meshopt_LOD',low)
def make_mat(name):
 m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.315,.27,.21,1);p.inputs['Metallic'].default_value=.45;p.inputs['Roughness'].default_value=.43
 return m
mh=make_mat('neutral geometry source');ml=make_mat('neutral geometry candidate')
H.data.materials.append(mh);L.data.materials.append(ml)
# Experimental new unique UV, not an alteration to the original source UV/material.
bpy.ops.object.select_all(action='DESELECT');L.select_set(True);bpy.context.view_layer.objects.active=L
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.012);bpy.ops.object.mode_set(mode='OBJECT')
assert len(L.data.uv_layers)>0
im=bpy.data.images.new('actual tangent normal bake',width=res,height=res,alpha=False,float_buffer=False);im.colorspace_settings.name='Non-Color'
tex=ml.node_tree.nodes.new('ShaderNodeTexImage');tex.image=im;ml.node_tree.nodes.active=tex
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=8;scene.cycles.use_denoising=False
scene.render.bake.use_selected_to_active=True;scene.render.bake.cage_extrusion=cage;scene.render.bake.max_ray_distance=ray;scene.render.bake.margin=8
H.select_set(True);bpy.context.view_layer.objects.active=L
t=time.time();bpy.ops.object.bake(type='NORMAL');bake_time=time.time()-t
im.filepath_raw=str(out/'normal-bake.png');im.file_format='PNG';im.save()
px=np.empty(res*res*4,dtype=np.float32);im.pixels.foreach_get(px);px=px.reshape(-1,4)
# Distinct normal values prove bake performed, not merely a flat image.
normal=np.array([.5,.5,1],dtype=np.float32);changed=np.linalg.norm(px[:,:3]-normal,axis=1)>.08
render_bake=ml.node_tree.nodes.new('ShaderNodeNormalMap');render_bake.inputs['Strength'].default_value=1
ml.node_tree.links.new(tex.outputs['Color'],render_bake.inputs['Color'])
P=ml.node_tree.nodes.get('Principled BSDF')
# camera framing and same material parameters: no claiming PBR parity with original.
bb=np.asarray([H.matrix_world@Vector(v) for v in H.bound_box]);center=Vector((bb.min(axis=0)+bb.max(axis=0))/2);size=float(max(bb.max(axis=0)-bb.min(axis=0)))
scene.world=bpy.data.worlds.new('studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.42,.48,.55,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.6
def look(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
for d,en in [((3,-4,4),1000),((-3,-2,1),550),((1,3,2),800)]:
 bpy.ops.object.light_add(type='AREA',location=center+Vector(d)*size);a=bpy.context.object;a.data.energy=en*size**2;a.data.size=size*2;look(a,center)
bpy.ops.object.camera_add(location=center+Vector((0,-4,1))*size);cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=size*1.25;scene.camera=cam
scene.render.resolution_x=360;scene.render.resolution_y=420;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=True;scene.view_settings.view_transform='Standard';scene.cycles.samples=samples
for i,d in enumerate([(0,-4,.5),(4,-2,1),(0,4,.7)]):
 cam.location=center+Vector(d)*size;look(cam,center)
 for mode in ['high','low-flat','low-baked']:
  H.hide_render=mode!='high';L.hide_render=mode=='high'
  for link in list(P.inputs['Normal'].links):ml.node_tree.links.remove(link)
  if mode=='low-baked':ml.node_tree.links.new(render_bake.outputs['Normal'],P.inputs['Normal'])
  scene.render.filepath=str(out/f'{i}-{mode}.png');bpy.ops.render.render(write_still=True)
# No source asset export or overwrite.
report={'source':master.name,'sha256':sha(raw),'source_component':'metal material 0 only','high_triangles':len(high),'low_triangles':len(low),'high_vertices':len(H.data.vertices),'low_vertices':len(L.data.vertices),'source_attributes_exact':True,'normal_resolution':res,'normal_sha256':sha((out/'normal-bake.png').read_bytes()),'normal_png_bytes':(out/'normal-bake.png').stat().st_size,'changed_pixel_fraction_all':float(changed.mean()),'bake_seconds':bake_time,'views':3,'cage_extrusion':cage,'ray_distance':ray,'render_samples':samples,'scope':'geometry shading diagnostic only; no source PBR/other components/animation/world or phone acceptance'}
(out/'native-proof.json').write_text(json.dumps(report,indent=2));print('NATIVE_PROOF',json.dumps(report))
