"""Actual eight-house directional timber erosion, unchanged old exterior solids and collision gate.
Uses exact original JS triangle data, validates against actual pre-existing native mesh."""
import bpy,json,math,hashlib,struct,gzip
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np
s=bpy.context.scene;names=['chapel','cottage','gatehouse','workshop','twin-tower','raised-gallery','corner-inn','ruined-abbey']
house_objs={k:next(x for x in bpy.data.objects['ASSET '+k].children_recursive if x.type=='MESH') for k in names};old_meshes={k:o.data for k,o in house_objs.items()}
def snapshot():
 h=hashlib.sha256();objects=0;verts=0;faces=0
 for o in sorted(s.objects,key=lambda x:x.name):
  if o.type!='MESH' or o in house_objs.values():continue
  h.update(o.name.encode());h.update(struct.pack('<16f',*[x for row in o.matrix_world for x in row]));v=np.empty(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',v);h.update(v.tobytes());i=np.empty(len(o.data.loops),np.int32);o.data.loops.foreach_get('vertex_index',i);h.update(i.tobytes());pol=np.empty(len(o.data.polygons),np.int32);o.data.polygons.foreach_get('loop_total',pol);h.update(pol.tobytes());objects+=1;verts+=len(o.data.vertices);faces+=len(o.data.polygons)
 return {'sha256':h.hexdigest(),'objects':objects,'vertices':verts,'faces':faces}
old_snapshot=snapshot()
def cv(p):return np.stack([p[...,0],-p[...,2],p[...,1]],axis=-1)
def src_tris(d):
 p=cv(np.array(d['p'],dtype=np.float32).reshape(-1,3));i=np.asarray(d['i'] if d['i'] is not None else np.arange(len(p))).reshape(-1,3);assert np.max(i)<len(p);return p[i]
def canon(t):
 # Canonical exact Float32 position tuples ignoring native triangle vertex ordering.
 t=np.round(np.asarray(t,dtype=np.float64)*1e5).astype(np.int64);out=[]
 for a in t:out.append(tuple(sorted(tuple(x) for x in a)))
 return sorted(out)
def matkey(m):return m.name.removeprefix('T weather ').removeprefix('S weather ').removeprefix('R weather ').removeprefix('Q weather ').split('.')[0]
def mesh_tris(o):
 g={};m=o.data
 for p in m.polygons:
  k=matkey(m.materials[p.material_index]);g.setdefault(k,[]).append([tuple(m.vertices[v].co) for v in p.vertices])
 return g
def bounds(v):
 a=np.asarray(v);return np.stack([a.min(axis=0),a.max(axis=0)],axis=1)
def bvh(o,mesh=None):
 m=mesh or o.data;v=[o.matrix_world@p.co for p in m.vertices];f=[tuple(x.vertices) for x in m.polygons];return bounds(v),BVHTree.FromPolygons(v,f,all_triangles=False,epsilon=.00010)
old_bvh=[]
for o in s.objects:
 if o.type=='MESH' and len(o.data.polygons):
  bb,b=bvh(o);old_bvh.append((o.name,bb,b,o))
B=np.array([x[1] for x in old_bvh]);idx={x[0]:i for i,x in enumerate(old_bvh)}
print('OLD',len(old_bvh),old_snapshot,flush=True)
# Exactly one shared procedural packed texture, same original JS bytes.
raw=np.fromfile('masonry-Q/atlas-Q.bin',dtype=np.uint8);assert len(raw)==128*128*4;im=bpy.data.images['Q shared original stone weather atlas'];assert tuple(im.size)==(128,128) and im.packed_file;assert sum(x.name.startswith('Q shared original stone weather atlas') for x in bpy.data.images)==1;px=np.empty(len(raw),np.float32);im.pixels.foreach_get(px);assert np.max(np.abs(px-raw.astype(np.float32)/255))<.0041
matmap={}
def weather_mat(mat):
 if mat.name in matmap:return matmap[mat.name]
 m=mat.copy();m.name='T weather '+mat.name;n=m.node_tree.nodes;l=m.node_tree.links;bs=next(x for x in n if x.type=='BSDF_PRINCIPLED')
 geom=n.new('ShaderNodeNewGeometry');pos=geom.outputs['Position'];noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=.31;noise.inputs['Detail'].default_value=2;l.new(pos,noise.inputs['Vector']);warp=n.new('ShaderNodeVectorMath');warp.operation='SUBTRACT';warp.inputs[1].default_value=(.5,.5,.5);l.new(noise.outputs['Color'],warp.inputs[0]);scale=n.new('ShaderNodeVectorMath');scale.operation='SCALE';scale.inputs['Scale'].default_value=.73;l.new(warp.outputs[0],scale.inputs[0]);add=n.new('ShaderNodeVectorMath');add.operation='ADD';l.new(pos,add.inputs[0]);l.new(scale.outputs[0],add.inputs[1])
 def tex(s):
  mul=n.new('ShaderNodeVectorMath');mul.operation='SCALE';mul.inputs['Scale'].default_value=s;l.new(add.outputs[0],mul.inputs[0]);t=n.new('ShaderNodeTexImage');t.image=im;t.projection='BOX';t.projection_blend=.35;t.extension='REPEAT';l.new(mul.outputs[0],t.inputs['Vector']);return t.outputs['Color']
 a,b=tex(.42),tex(1.173);mix=n.new('ShaderNodeMixRGB');mix.inputs[0].default_value=.48;l.new(a,mix.inputs[1]);l.new(b,mix.inputs[2]);sep=n.new('ShaderNodeSeparateColor');l.new(mix.outputs[0],sep.inputs[0])
 # Directional grain attribute from actual source solid covariance axis; preserve existing wood albedo and Color.
 attr=n.new('ShaderNodeAttribute');attr.attribute_name='woodGrain';G=attr.outputs['Vector']
 def grain_noise(scale,detail):
  t=n.new('ShaderNodeVectorMath');t.operation='MULTIPLY';t.inputs[1].default_value=scale;l.new(G,t.inputs[0]);x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=1;x.inputs['Detail'].default_value=detail;x.inputs['Roughness'].default_value=.72;l.new(t.outputs[0],x.inputs['Vector']);return x.outputs['Fac']
 broad=grain_noise((18,17,1.35),2);fine=grain_noise((85,79,3.4),2);check=grain_noise((181,173,8.2),1)
 grainRamp=n.new('ShaderNodeValToRGB');grainRamp.color_ramp.elements[0].color=(.36,.25,.17,1);grainRamp.color_ramp.elements[1].color=(1.09,.99,.87,1);grainRamp.color_ramp.elements.new(.45).color=(.68,.53,.39,1);l.new(broad,grainRamp.inputs[0]);cl=n.new('ShaderNodeMixRGB');cl.blend_type='MULTIPLY';cl.inputs[0].default_value=.88;old=bs.inputs['Base Color'].links[0].from_socket if bs.inputs['Base Color'].links else None
 if old:l.new(old,cl.inputs[1])
 else:cl.inputs[1].default_value=bs.inputs['Base Color'].default_value
 l.new(grainRamp.outputs[0],cl.inputs[2]);fibre=n.new('ShaderNodeValToRGB');fibre.color_ramp.elements[0].position=.46;fibre.color_ramp.elements[0].color=(1,1,1,1);fibre.color_ramp.elements[1].position=.81;fibre.color_ramp.elements[1].color=(.30,.24,.17,1);l.new(fine,fibre.inputs[0]);mul=n.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=.68;l.new(cl.outputs[0],mul.inputs[1]);l.new(fibre.outputs[0],mul.inputs[2]);mask=n.new('ShaderNodeValToRGB');mask.color_ramp.elements[0].position=.38;mask.color_ramp.elements[0].color=(0,0,0,1);mask.color_ramp.elements[1].position=.79;mask.color_ramp.elements[1].color=(.65,.65,.65,1);l.new(sep.outputs['Red'],mask.inputs[0]);aged=n.new('ShaderNodeMixRGB');aged.inputs[2].default_value=(.16,.125,.087,1);l.new(mask.outputs[0],aged.inputs[0]);l.new(mul.outputs[0],aged.inputs[1]);l.new(aged.outputs[0],bs.inputs['Base Color'])
 wet=n.new('ShaderNodeMapRange');wet.clamp=True;wet.inputs['From Min'].default_value=.36;wet.inputs['From Max'].default_value=.8;wet.inputs['To Min'].default_value=.93;wet.inputs['To Max'].default_value=.54;l.new(sep.outputs['Green'],wet.inputs['Value']);l.new(wet.outputs[0],bs.inputs['Roughness']);
 # Real directional micro-normal response on same grain, original normal texture stays connected below.
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18;bump.inputs['Distance'].default_value=.006;l.new(check,bump.inputs['Height']);oldN=bs.inputs['Normal'].links[0].from_socket if bs.inputs['Normal'].links else None
 if oldN:l.new(oldN,bump.inputs['Normal'])
 l.new(bump.outputs[0],bs.inputs['Normal'])
 matmap[mat.name]=m;return m
proof={};new_bvh={}
for name,o in house_objs.items():
 d=json.loads(gzip.decompress(Path('native-data/'+name+'.json.gz').read_bytes()));orig=o.data;actual=mesh_tris(o)
 assert set(actual)==set(d['base']),(name,set(actual),set(d['base']))
 for k,v in d['base'].items():
  x=canon(src_tris(v));y=canon(actual[k]);assert x==y,(name,k,len(x),len(y),sum(a!=b for a,b in zip(x,y)))
 changed={x['m'] for x in d['weather']['records']};assert changed
 slots={matkey(m):i for i,m in enumerate(orig.materials)};verts=[];faces=[];mids=[];uvs=[];normal=[];smooth=[];remap={};colors=[];grain=[];protected_color_loops=0;interpolated_color_loops=0
 oldcolor=orig.color_attributes.get('Color');assert oldcolor and oldcolor.domain=='CORNER' and oldcolor.data_type=='BYTE_COLOR'
 ca=np.empty(len(orig.loops)*4,np.float32);oldcolor.data.foreach_get('color_srgb',ca);ca=ca.reshape(-1,4)
 # Re-associate the original source triangle order and actual imported corner colors exactly.
 bymat={}
 for poly in orig.polygons:bymat.setdefault(matkey(orig.materials[poly.material_index]),[]).append(poly)
 srcColors={}
 for k in changed:
  t=src_tris(d['base'][k]);oldpol=bymat[k];assert len(t)==len(oldpol);col=[]
  def tk(a):return tuple(sorted(tuple(v) for v in np.rint(np.asarray(a,dtype=float)*1e5).astype(np.int64)))
  mapold={}
  for poly in oldpol:mapold.setdefault(tk([orig.vertices[i].co for i in poly.vertices]),[]).append(poly)
  orderExact=all(tk(tt)==tk([orig.vertices[i].co for i in poly.vertices]) for tt,poly in zip(t,oldpol))
  from collections import deque
  mapold={k:deque(v) for k,v in mapold.items()}
  for j,tt in enumerate(t):
   poly=oldpol[j] if orderExact else mapold[tk(tt)].popleft();op=np.array([orig.vertices[i].co for i in poly.vertices]);oc=ca[list(poly.loop_indices)];q=[]
   for v in tt:
    i=int(np.argmin(np.linalg.norm(op-v,axis=1)));assert np.linalg.norm(op[i]-v)<2e-5;q.append(oc[i])
   col.append(q)
  srcColors[k]=(t,np.array(col))

 olduv=orig.uv_layers.active.data;oldnorm=orig.corner_normals
 for p in orig.polygons:
  k=matkey(orig.materials[p.material_index])
  if k in changed:continue
  face=[]
  for j,vi in enumerate(p.vertices):
   if vi not in remap:remap[vi]=len(verts);verts.append(tuple(orig.vertices[vi].co))
   face.append(remap[vi]);li=p.loop_indices[j];uvs.append(tuple(olduv[li].uv));normal.append(tuple(oldnorm[li].vector));colors.append(ca[li].tolist());grain.append([0,0,0]);protected_color_loops+=1
  faces.append(tuple(face));mids.append(p.material_index);smooth.append(p.use_smooth)
 for k in sorted(changed):
  w=d['new'][k];p=cv(np.asarray(w['p'],dtype=np.float32).reshape(-1,3));n=cv(np.asarray(w['n'],dtype=np.float32).reshape(-1,3));u=np.asarray(w['uv'],dtype=np.float32).reshape(-1,2);u[:,1]=1-u[:,1];G=np.asarray(w['grain'],dtype=np.float32).reshape(-1,3);assert len(G)==len(p);i=np.asarray(w['i'] if w['i'] is not None else np.arange(len(p))).reshape(-1,3);base=len(verts);verts.extend(p.tolist())
  bypart={r['partIndex']:r for r in d['weather']['records']};support=np.full(len(i),-1,np.int64);changedface=np.zeros(len(i),bool)
  for j,(op,np0) in enumerate(zip(d['parts'],d['newParts'])):
   if op['m']!=k:continue
   record=bypart.get(j)
   for z in range(np0['count']):
    f=np0['start']+z
    if record:
     a=record['fi'];rep=record['replacementCount'];support[f]=op['start']+(z if z<a else a if z<a+rep else z-rep+1);changedface[f]=True
    else:support[f]=op['start']+z
  assert np.min(support)>=0
  T,C=srcColors[k]
  for j,f in enumerate(i):
   faces.append(tuple(base+x for x in f));mids.append(slots[k]);smooth.append(True);uvs.extend(u[f].tolist());normal.extend(n[f].tolist());grain.extend(G[f].tolist())
   tt=T[support[j]];cc=C[support[j]];A,Bv,C0=tt;U=Bv-A;V=C0-A;uu=float(U@U);uv=float(U@V);vv=float(V@V);den=uu*vv-uv*uv
   for v in p[f]:
    ds=np.linalg.norm(tt-v,axis=1);ii=int(np.argmin(ds))
    if ds[ii]<2e-6:colors.append(cc[ii].tolist());protected_color_loops+=1
    else:
     assert changedface[j];D=v-A;du=float(D@U);dv=float(D@V);b0=(du*vv-dv*uv)/den;c0=(dv*uu-du*uv)/den;weights=np.clip([1-b0-c0,b0,c0],0,1);weights/=weights.sum();colors.append((weights@cc).tolist());interpolated_color_loops+=1

 m=bpy.data.meshes.new('T grain-split weathered timber '+name);m.from_pydata(verts,[],faces);m.update()
 for a in orig.materials:m.materials.append(weather_mat(a) if matkey(a)=='wood' else a)
 m.polygons.foreach_set('material_index',mids);m.polygons.foreach_set('use_smooth',smooth)
 uv=m.uv_layers.new(name=orig.uv_layers.active.name);uv.data.foreach_set('uv',np.asarray(uvs,dtype=np.float32).ravel());m.normals_split_custom_set(normal);color=m.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER');color.data.foreach_set('color_srgb',np.asarray(colors,dtype=np.float32).ravel());m.color_attributes.active_color=color;cc=np.empty(len(m.loops)*4,np.float32);color.data.foreach_get('color_srgb',cc);assert np.max(np.abs(cc.reshape(-1,4)-np.asarray(colors,dtype=np.float32)))<=.0021
 grainAttr=m.attributes.new(name='woodGrain',type='FLOAT_VECTOR',domain='CORNER');grainAttr.data.foreach_set('vector',np.asarray(grain,dtype=np.float32).ravel());gg=np.empty(len(m.loops)*3,np.float32);grainAttr.data.foreach_get('vector',gg);grain_error=float(np.max(np.abs(gg.reshape(-1,3)-np.asarray(grain,dtype=np.float32))));assert grain_error==0
 o.data=m
 actual_new=mesh_tris(o)
 for k,v in d['new'].items():assert canon(src_tris(v))==canon(actual_new[k]),(name,k,'new')
 bb,nb=bvh(o);new_bvh[name]=(bb,nb);k=idx[o.name];oldbox,oldb=old_bvh[k][1:3];cand=np.where(((B[:,:,0]<=bb[None,:,1]+.0002)&(bb[None,:,0]<=B[:,:,1]+.0002)).all(axis=1))[0];tested=0;oldhit=0;newhit=0;introduced=[]
 for j in cand:
  if k==j:continue
  tested+=1;prior=bool(oldb.overlap(old_bvh[j][2]));now=bool(nb.overlap(old_bvh[j][2]));oldhit+=prior;newhit+=now
  if now and not prior:introduced.append(old_bvh[j][0])
 assert not introduced,(name,introduced)
 proof[name]={'old_triangles':len(orig.polygons),'new_triangles':len(m.polygons),'weathered_parts':d['weather']['count'],'changed_materials':sorted(changed),'source_before_native_triangles_exact':True,'source_after_native_triangles_exact':True,'actual_external_BVH_pairs':tested,'existing_contact_pairs':oldhit,'post_contact_pairs':newhit,'new_external_intersections':introduced,'preserved_or_exact_corner_colors':protected_color_loops,'new_interpolated_corner_colors':interpolated_color_loops,'native_color_attribute_restored':True,'native_grain_coordinates':int(sum(len(d['new'][k]['grain']) for k in changed)),'native_grain_max_error':grain_error,'transform':[[float(x) for x in row] for row in o.matrix_world]}
 print(name,proof[name],flush=True)
assert old_snapshot==snapshot()
# New-vs-new hard buildings using actual mesh BVH; compare with the prior original pair result.
pairs=0;newpairs=[]
for i,name in enumerate(names):
 for name2 in names[:i]:
  a,aa=new_bvh[name];b,bb=new_bvh[name2];pairs+=1
  prior=bool(old_bvh[idx[house_objs[name].name]][2].overlap(old_bvh[idx[house_objs[name2].name]][2]));now=bool(aa.overlap(bb))
  if now and not prior:newpairs.append([name,name2])
assert not newpairs
q=json.load(open('terrain-M/seed-9041/terrain-config.json'));t=old_bvh[idx['M eroded terrain']][2];contacts=[]
for name,lo,hi in q['boxes']:
 vals=[]
 for x,y in [((lo[0]+hi[0])/2,(lo[1]+hi[1])/2),(lo[0]+.18,lo[1]+.18),(hi[0]-.18,lo[1]+.18),(lo[0]+.18,hi[1]-.18),(hi[0]-.18,hi[1]-.18)]:
  p,_,_,_=t.ray_cast(Vector((x,y,15)),Vector((0,0,-1)),30);assert p;vals.append(p.z-lo[2])
 assert min(vals)>-.04 and max(vals)<.12;contacts.append([name,min(vals),max(vals)])
Path('native-T-proof.json').write_text(json.dumps({'old_nonhouse_geometry_exact':old_snapshot,'actual_all_old_BVH_objects':len(old_bvh),'houses':proof,'new_house_pairs':pairs,'introduced_house_pairs':newpairs,'actual_ground_rays':contacts,'native_shared_atlas_images':1,'atlas_raw_sha256':hashlib.sha256(raw.tobytes()).hexdigest()},indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Wood-T-native.blend').resolve()),compress=True)
# Genuine actual native A/B, temporary matched inspection light only macro.
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.resolution_x=960;s.render.resolution_y=585;s.render.resolution_percentage=80;s.render.image_settings.file_format='PNG';cam=s.camera
def camera(eye,target,lens):
 cam.location=eye;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens
def render(name):
 s.render.filepath=str(Path('T-native-'+name+'-raw.png').resolve());bpy.ops.render.render(write_still=True)
camera((1.7,-7,2.0),(-3.7,3.4,.25),29);render('world')
# Actual same-camera matched split door timber and beam macro, true source face normal and focus.
D={}
for kind,label in [('doors','door'),('timber','beam')]:
 name='chapel' if kind=='doors' else 'ruined-abbey';o=house_objs[name];d=json.loads(gzip.decompress(Path('native-data/'+name+'.json.gz').read_bytes()))
 records=[r for r in d['weather']['records'] if (r['kind']=='doors' if kind=='doors' else r['kind'] in ['timber','frame'])]
 if not records:records=[r for r in d['weather']['records'] if r['kind'] in ['doors','timber','frame']]
 assert records,(kind,d['weather']['records']);front=[r for r in records if r['sourceNormal'][2]>.7 and r['pattern']=='grain-split'] if kind=='timber' else [];r=sorted(front,key=lambda x:-d['parts'][x['partIndex']]['hi'][2])[0] if front else sorted(records,key=lambda x:(x['pattern']!='grain-split',-x['splitHalfLength']))[0];p=d['parts'][r['partIndex']];cx,cy,cz=r['focus'];nx,ny,nz=r['sourceNormal'];C=Vector((cx,-cz,cy));N=Vector((nx,-nz,ny)).normalized();A=Vector((r['grainAxis'][0],-r['grainAxis'][2],r['grainAxis'][1])).normalized();sx,sy,sz=[b-a for a,b in zip(p['lo'],p['hi'])];target=o.matrix_world@C;eye=o.matrix_world@(C+N*max(.25,min(.78,math.hypot(sx,sy,sz)*.53))+A*.06);D[label]=(eye,target,r['partIndex'])
 def local_render(tag):
  camera(eye,target,48);light=bpy.data.lights.new('T matched timber inspection '+tag,'AREA');light.energy=22;light.shape='DISK';light.size=.50;light.color=(.95,.91,.84);L=bpy.data.objects.new(light.name,light);s.collection.objects.link(L);L.location=eye+Vector((.22,-.16,.18));L.rotation_euler=(target-L.location).to_track_quat('-Z','Y').to_euler();render(tag);bpy.data.objects.remove(L,do_unlink=True)
 local_render(label+'-new')
for k,ob in house_objs.items():ob.data=old_meshes[k]
for label,(eye,target,j) in D.items():
 camera(eye,target,48);light=bpy.data.lights.new('T matched timber inspection '+label,'AREA');light.energy=22;light.shape='DISK';light.size=.50;light.color=(.95,.91,.84);L=bpy.data.objects.new(light.name,light);s.collection.objects.link(L);L.location=eye+Vector((.22,-.16,.18));L.rotation_euler=(target-L.location).to_track_quat('-Z','Y').to_euler();render(label+'-old');bpy.data.objects.remove(L,do_unlink=True)
Path('native-T-macro-cameras.json').write_text(json.dumps({k:{'eye':list(e),'target':list(t),'source_part':j} for k,(e,t,j) in D.items()},indent=2))
