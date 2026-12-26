"""Original approved houses unchanged; add only actual layered window meshes."""
import bpy,json,math,hashlib,struct,gzip,numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
s=bpy.context.scene;names=['chapel','cottage','gatehouse','workshop','twin-tower','raised-gallery','corner-inn','ruined-abbey']
house={k:next(x for x in bpy.data.objects['ASSET '+k].children_recursive if x.type=='MESH') for k in names}
def array(cls,attr,n,dtype):
 a=np.empty(n,dtype);cls.foreach_get(attr,a);return a
def signature(obs):
 h=hashlib.sha256();vcount=fcount=uvcount=ccount=gcount=0
 for o in sorted(obs,key=lambda x:x.name):
  if o.type!='MESH':continue
  m=o.data;h.update(o.name.encode());h.update(struct.pack('<16f',*[x for row in o.matrix_world for x in row]));vcount+=len(m.vertices);fcount+=len(m.polygons);h.update(array(m.vertices,'co',len(m.vertices)*3,np.float32).tobytes());h.update(array(m.loops,'vertex_index',len(m.loops),np.int32).tobytes());h.update(array(m.polygons,'loop_total',len(m.polygons),np.int32).tobytes());h.update(array(m.polygons,'material_index',len(m.polygons),np.int32).tobytes())
  for l in m.uv_layers:
   h.update(l.name.encode());h.update(array(l.data,'uv',len(l.data)*2,np.float32).tobytes());uvcount+=len(l.data)*2
  for l in m.color_attributes:
   if l.data_type=='BYTE_COLOR':h.update(array(l.data,'color_srgb',len(l.data)*4,np.float32).tobytes());ccount+=len(l.data)*4
  g=m.attributes.get('woodGrain')
  if g and g.data_type=='FLOAT_VECTOR':h.update(array(g.data,'vector',len(g.data)*3,np.float32).tobytes());gcount+=len(g.data)*3
 return {'sha256':h.hexdigest(),'vertices':vcount,'faces':fcount,'uv_components':uvcount,'color_components':ccount,'grain_components':gcount}
old=list(s.objects);before=signature(old);print('BEFORE',before,flush=True)
def cv(p):return np.stack([p[...,0],-p[...,2],p[...,1]],axis=-1)
def bvh(o):
 v=[o.matrix_world@p.co for p in o.data.vertices];f=[tuple(p.vertices)for p in o.data.polygons];a=np.asarray(v);return np.stack([a.min(axis=0),a.max(axis=0)],axis=1),BVHTree.FromPolygons(v,f,all_triangles=False,epsilon=.00001)
base_bvh=[(o.name,*bvh(o))for o in old if o.type=='MESH' and len(o.data.polygons)];bounds=np.asarray([v[1]for v in base_bvh])
def mat(k):
 m=bpy.data.materials.new('U shared '+k);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=n.get('Principled BSDF');a=n.new('ShaderNodeVertexColor');a.layer_name='UColor';l.new(a.outputs['Color'],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.93
 if k=='windowGlass':
  b.inputs['Transmission Weight'].default_value=1;b.inputs['IOR'].default_value=1.45;b.inputs['Roughness'].default_value=.16
 elif k in ('windowInterior','windowLamp'):
  l.new(a.outputs['Color'],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=.88 if k=='windowInterior' else 3.5
 elif k=='windowCurtain':
  b.inputs['Roughness'].default_value=.96;b.inputs['Sheen Weight'].default_value=.17
 return m
mats={};new=[];proof={};cameras={}
for k,o in house.items():
 d=json.loads(gzip.decompress(Path('native-data/'+k+'.json.gz').read_bytes()));tot=0;contacts=[];candidates=0;last=[]
 for name,g in d['geometry'].items():
  if name not in mats:mats[name]=mat(name)
  p=cv(np.asarray(g['p'],np.float32).reshape(-1,3));normal=cv(np.asarray(g['n'],np.float32).reshape(-1,3));uv=np.asarray(g['uv'],np.float32).reshape(-1,2);color=np.asarray(g['c'],np.float32).reshape(-1,3);idx=np.asarray(g['i'],np.int32).reshape(-1,3);m=bpy.data.meshes.new('U '+k+' '+name);m.from_pydata(p.tolist(),[],idx.tolist());m.materials.append(mats[name]);m.update()
  assert len(m.polygons)==len(idx) and np.array_equal(array(m.vertices,'co',len(p)*3,np.float32),p.ravel())
  i=array(m.loops,'vertex_index',len(m.loops),np.int32);assert np.array_equal(i,idx.ravel())
  ul=m.uv_layers.new(name='UVMap');ul.data.foreach_set('uv',uv[i].ravel());assert np.array_equal(array(ul.data,'uv',len(i)*2,np.float32),uv[i].ravel())
  col=m.color_attributes.new(name='UColor',type='FLOAT_COLOR',domain='CORNER');rgba=np.column_stack((color[i],np.ones(len(i),np.float32)));col.data.foreach_set('color',rgba.ravel());assert np.array_equal(array(col.data,'color',len(i)*4,np.float32),rgba.ravel())
  if name=='windowCurtain':m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool))
  m.normals_split_custom_set(normal[i].tolist())
  ob=bpy.data.objects.new(m.name,m);s.collection.objects.link(ob);ob.parent=o;ob.matrix_parent_inverse.identity();ob.matrix_basis.identity();bpy.context.view_layer.update();assert all(abs(ob.matrix_world[r][c]-o.matrix_world[r][c])<1e-6 for r in range(4)for c in range(4))
  bb,b=bvh(ob);ca=np.where(((bounds[:,:,0]<=bb[None,:,1])&(bb[None,:,0]<=bounds[:,:,1])).all(axis=1))[0]
  for j in ca:
   if b.overlap(base_bvh[j][2]):contacts.append([name,base_bvh[j][0]])
  candidates+=len(ca);tot+=len(idx);new.append(ob);last.append((name,len(idx),len(p)))
 assert not contacts,(k,contacts)
 proof[k]={'windows':len(d['records']),'triangles':tot,'old_BVH_candidates':candidates,'contacts':contacts,'materials':last,'source_geometry_hash':d['sourceHash'],'positions_uv_color_exact':True}
 print(k,proof[k],flush=True)
 if k in ('chapel','ruined-abbey'):
  # choose outward-facing broad opening; actual source center and normal; one matched macro per family.
  r=max(d['records'],key=lambda x:x['width']*x['height']);C=Vector((r['focus'][0],-r['focus'][2],r['focus'][1]));N=Vector((r['normal'][0],-r['normal'][2],r['normal'][1]));eye=o.matrix_world@(C+N*max(.8,math.hypot(r['width'],r['height'])*1.48)+Vector((0,0,.025)));target=o.matrix_world@C;cameras[k]={'eye':list(eye),'target':list(target),'record':r}
after=signature(old);assert before==after
# Distinct window installations don't intersect different existing houses; individual layer seams are deliberate.
nb=[(o.name,*bvh(o))for o in new];checks=0;collisions=[];layerchecks=0;layercollisions=[]
for i,(n,a,b)in enumerate(nb):
 family=n.split(' ')[1]
 for n2,a2,b2 in nb[:i]:
  if family==n2.split(' ')[1]:
   layerchecks+=1
   if b.overlap(b2):layercollisions.append([n,n2])
   continue
  if ((a[:,0]<=a2[:,1])&(a[:,1]>=a2[:,0])).all():checks+=1;collisions+= [(n,n2)] if b.overlap(b2) else []
assert not collisions and not layercollisions,(collisions,layercollisions)
Path('native-U-proof.json').write_text(json.dumps({'before':before,'after':after,'all_prior_native_geometry_uv_color_grain_exact':True,'old_bvh_objects':len(base_bvh),'houses':proof,'new_objects':len(new),'shared_materials':len(mats),'new_textures':0,'new_global_lights':0,'cross_house_BVH_pairs':checks,'cross_house_collisions':collisions,'same_house_layer_pairs':layerchecks,'same_house_layer_collisions':layercollisions,'cameras':cameras},indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Window-U-native.blend').resolve()),compress=True)
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=26;s.cycles.use_denoising=False;s.render.resolution_x=960;s.render.resolution_y=585;s.render.resolution_percentage=80;s.render.image_settings.file_format='PNG';cam=s.camera
def camera(eye,target,lens):
 cam.location=eye;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens
def render(name):
 s.render.filepath=str(Path('U-native-'+name+'-raw.png').resolve());bpy.ops.render.render(write_still=True)
camera((1.7,-7,2.0),(-3.7,3.4,.25),29);render('world')
for k,c in cameras.items():
 camera(c['eye'],c['target'],49)
 # temporary matched neutral inspection area illuminates fine bars and glazing. Existing world lighting untouched.
 light=bpy.data.lights.new('U matched macro','AREA');light.energy=16;light.shape='DISK';light.size=.65;light.color=(.87,.92,1);L=bpy.data.objects.new(light.name,light);s.collection.objects.link(L);L.location=Vector(c['eye'])+Vector((.18,-.12,.16));L.rotation_euler=(Vector(c['target'])-L.location).to_track_quat('-Z','Y').to_euler()
 render(k+'-new')
 for ob in new:ob.hide_render=True
 render(k+'-old')
 for ob in new:ob.hide_render=False
 bpy.data.objects.remove(L,do_unlink=True)
