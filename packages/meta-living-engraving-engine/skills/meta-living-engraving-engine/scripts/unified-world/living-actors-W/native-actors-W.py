"""Exact original donor GLB rigs, original static Archivist, actual prior-world collision gate."""
import bpy,json,hashlib,math,struct,numpy as np
from pathlib import Path
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
s=bpy.context.scene;names=['mountain-17','rootwood-83','foundry-109'];src=json.load(open('handoff/W15-Titan-Exact-Motion-receipt.json'));curves=json.load(open('handoff/W15-Titan-World-RoadContact-curves.json'))['actors'];old_titans={k:next(o for o in bpy.data.objects['ASSET '+k+'-high'].children_recursive if o.type=='MESH')for k in names};old=list(s.objects)
def sig(obs):
 h=hashlib.sha256();v=f=0
 for o in sorted(obs,key=lambda x:x.name):
  if o.type!='MESH':continue
  m=o.data;h.update(o.name.encode());h.update(struct.pack('<16f',*[x for row in o.matrix_world for x in row]));a=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',a);h.update(a.tobytes());a=np.empty(len(m.loops),np.int32);m.loops.foreach_get('vertex_index',a);h.update(a.tobytes());v+=len(m.vertices);f+=len(m.polygons)
  for l in m.uv_layers:
   a=np.empty(len(l.data)*2,np.float32);l.data.foreach_get('uv',a);h.update(a.tobytes())
  for l in m.color_attributes:
   a=np.empty(len(l.data)*4,np.float32);l.data.foreach_get('color_srgb'if l.data_type=='BYTE_COLOR'else'color',a);h.update(a.tobytes())
  a=m.attributes.get('woodGrain')
  if a and a.data_type=='FLOAT_VECTOR':
   q=np.empty(len(a.data)*3,np.float32);a.data.foreach_get('vector',q);h.update(q.tobytes())
 return {'sha256':h.hexdigest(),'vertices':v,'faces':f}
protected=[o for o in old if o not in old_titans.values()];before=sig(protected);print('PROTECTED',before,flush=True)
def meshdata(o,evaluated=False):
 q=o.evaluated_get(bpy.context.evaluated_depsgraph_get())if evaluated else o;m=q.to_mesh()if evaluated else q.data;v=[q.matrix_world@x.co for x in m.vertices];f=[tuple(x.vertices)for x in m.polygons];a=np.asarray(v);bounds=np.stack([a.min(axis=0),a.max(axis=0)],axis=1);bvh=BVHTree.FromPolygons(v,f,all_triangles=False,epsilon=.00005)
 if evaluated:q.to_mesh_clear()
 return bounds,bvh,a
def overlap(a,b):return ((a[:,0]<=b[:,1])&(a[:,1]>=b[:,0])).all()
# Keep all old opaque architectural/terrain/forest solids, including fine branches as reported soft contacts.
static=[]
for o in old:
 if o.type!='MESH' or o in old_titans.values()or not len(o.data.polygons)or o.name in ['Continuous violet atmosphere','Distant atmospheric sky','M eroded terrain']:continue
 bb,bv,_=meshdata(o);static.append((o.name,bb,bv,o))
bounds=np.array([x[1]for x in static]);terrain=bpy.data.objects['M eroded terrain'];_,terrainb,_=meshdata(terrain)
def contacts(bb,bv):
 ca=np.where(((bounds[:,:,0]<=bb[None,:,1])&(bounds[:,:,1]>=bb[None,:,0])).all(axis=1))[0];hits={}
 for j in ca:
  o,_,b,_=static[j];q=bv.overlap(b)
  if q:hits[o]=len(q)
 return hits,len(ca)
base={}
for k,o in old_titans.items():
 bb,bv,_=meshdata(o);h,c=contacts(bb,bv);base[k]=h;print('BASE CONTACT',k,len(h),list(h)[:20],flush=True)
def soft(name):
 n=name.lower();return any(q in n for q in ['aerial root','vine','filament','leaf','hanging','creeper','undergrowth','tendril','root veil','root web'])
actors={};proof={}
def canon_geometry(o):
 m=o.data;v=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);v=v.reshape(-1,3)
 # Exact vertex multiset and triangle count; source decoded identical proven separately.
 t=sorted(tuple(x)for x in np.rint(v*1e5).astype(np.int64))
 return hashlib.sha256(np.asarray(t,np.int64).tobytes()).hexdigest(),len(m.polygons)
for k,o in old_titans.items():
 p=Path('handoff/accepted-titan-glbs/'+k+'-licensed-walking.glb');assert hashlib.sha256(p.read_bytes()).hexdigest()==src[k]['source_glb_sha256'];oldmat=list(o.data.materials);oldparent=o.parent;oldworld=o.matrix_world.copy();oldhash=canon_geometry(o);prev=set(s.objects);oldactions=set(bpy.data.actions);bpy.ops.import_scene.gltf(filepath=str(p.resolve()));new=set(s.objects)-prev;acts=set(bpy.data.actions)-oldactions
 arm=next(x for x in new if x.type=='ARMATURE');obj=next(x for x in new if x.type=='MESH'and len(x.data.vertices)==len(o.data.vertices));assert len(arm.data.bones)==20; donor=obj; err=max((a.co-b.co).length for a,b in zip(o.data.vertices,donor.data.vertices));assert err<2e-7,(k,err)
 # Keep original exact mesh and copy actual accepted source weights by proven same-index correspondence.
 groups={g.index:o.vertex_groups.new(name=g.name)for g in donor.vertex_groups}; batches={i:[]for i in groups}
 for v in donor.data.vertices:
  assert len(v.groups)==1 and abs(v.groups[0].weight-1)<1e-6;(batches[v.groups[0].group]).append(v.index)
 for i,ids in batches.items():
  if ids:groups[i].add(ids,1,'REPLACE')
 obj=o;obj.parent=arm;obj.matrix_parent_inverse.identity();obj.matrix_basis.identity();mod=obj.modifiers.new('Exact licensed source skin','ARMATURE');mod.object=arm;assert canon_geometry(obj)==oldhash
 action={}
 for name in ['Idle_A','Walk_Large','Walk_Cautious']:
  a=next(x for x in acts if x.name.startswith(name));action[name]=a
 arm.animation_data.use_nla=False;arm.animation_data.action=action['Idle_A'];arm.parent=oldparent;arm.matrix_parent_inverse.identity();arm.matrix_basis.identity();obj.data.materials.clear()
 for m in oldmat:obj.data.materials.append(m)
 obj.name='W rigged '+k;arm.name='W licensed armature '+k;arm['W_sourceSHA']=src[k]['source_glb_sha256']
 for x in new:
  if x==donor:bpy.data.objects.remove(x,do_unlink=True);continue
  if x not in (arm,obj):
   # glTF importer creates a hidden custom-bone display sphere; remove only unused display proxy.
   if x.type=='MESH' and len(x.data.vertices)==42:
    for pb in arm.pose.bones:
     if pb.custom_shape==x:pb.custom_shape=None
    bpy.data.objects.remove(x,do_unlink=True)
   else:raise RuntimeError(('unexpected donor node',x.name))
 bpy.context.view_layer.update()
 assert max(abs(obj.matrix_world[i][j]-oldworld[i][j])for i in range(4)for j in range(4))<1e-4
 oldname=o.name
 actors[k]={'arm':arm,'obj':obj,'actions':action,'parent':oldparent,'basez':oldparent.location.z}
 proof[k]={'source_sha':src[k]['source_glb_sha256'],'bone_count':len(arm.data.bones),'geometry_multiset_equal':True,'source_index_correspondence_max_error':err,'original_material_reused':True,'actions':{n:{'name':a.name,'range':list(a.frame_range)}for n,a in action.items()},'baseline_contacts':base[k]}
 print('RIGGED',k,proof[k]['actions'],flush=True)
def corr(k,clip,t):
 c=curves[k]['clips'][clip]['curve']
 if t<=c[0][0]:return c[0][1]
 for a,b in zip(c,c[1:]):
  if t<=b[0]:return a[1]+(b[1]-a[1])*(t-a[0])/max(1e-10,b[0]-a[0])
 return c[-1][1]
def pose(k,clip,t):
 a=actors[k];act=a['actions'][clip];a['arm'].animation_data.action=act;duration=curves[k]['clips'][clip]['duration'];f0,f1=act.frame_range;frame=f0+(f1-f0)*min(1,max(0,t/duration));i=math.floor(frame);s.frame_set(i,subframe=frame-i);a['parent'].location.z=a['basez']+corr(k,clip,t);bpy.context.view_layer.update()
 return meshdata(a['obj'],True)
# Actual posed mesh vs real old-world solids for sampled source clips, no fabricated body move.
for k,a in actors.items():
 cases={}
 for clip in ['Idle_A','Walk_Cautious','Walk_Large']:
  d=curves[k]['clips'][clip]['duration'];ts=sorted(set([i*d/12 for i in range(13)]+[min(d,curves[k]['clips'][clip]['safePrefixSeconds'])]));rr=[]
  for t in ts:
   bb,bv,v=pose(k,clip,t);h,c=contacts(bb,bv);new={n:q for n,q in h.items()if n not in base[k]};hard={n:q for n,q in new.items()if not soft(n)};rr.append({'t':t,'actual_bbox':bb.tolist(),'all_contact_count':len(h),'new_contact_names':list(new),'new_hard_contact_names':list(hard),'actual_BVH_candidates':c,'rootY':corr(k,clip,t)})
  cases[clip]=rr;print('POSE COLLISION',k,clip,'new hard',[(round(r['t'],2),r['new_hard_contact_names'])for r in rr if r['new_hard_contact_names']],'new soft',sum(len(r['new_contact_names'])-len(r['new_hard_contact_names'])for r in rr),flush=True)
 proof[k]['pose_collision']=cases
# Actual audited donor source scene checkpoint before hero import, for recovery.
for k in actors:pose(k,'Idle_A',0)
assert sig(protected)==before
Path('native-actor-collision-W.json').write_text(json.dumps({'protected_old':before,'titan':proof},indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Living-Actors-W-rig-stage.blend').resolve()),compress=True)
# Original static hero source, HQ exact.
hp=Path('handoff/TRELLIS-Cyborg-Archivist-Atlas-HQ-Wires.glb');assert hashlib.sha256(hp.read_bytes()).hexdigest()=='d15a0ae9fe96bbb013a93b77af1527f30cab0e985b0ee20272e37d38f2f1f5f3'
prev=set(s.objects);bpy.ops.import_scene.gltf(filepath=str(Path('handoff/Archivist-HQ-Decoded-Exact.glb').resolve()));new=set(s.objects)-prev;hero=[o for o in new if o.type=='MESH'];assert hero;group=bpy.data.objects.new('ASSET Archivist original',None);s.collection.objects.link(group)
for o in hero:o.parent=group;o.matrix_parent_inverse.identity()
scale=1.7798676017065687;group.scale=(scale,)*3;x=.45*math.sin(-2*.13)+5.4*math.exp(-((-2-24)/9)**2)-5.8*math.exp(-((-2-44)/8)**2)+9.7*math.exp(-((-2-66)/10)**2);y=-2;g,_,_,_=terrainb.ray_cast(Vector((x,y,40)),Vector((0,0,-1)),80);assert g
group.location=(x,y,g.z+.005-scale*(-.4998632));bpy.context.view_layer.update()
vv=np.concatenate([meshdata(o)[2]for o in hero]);low=vv[vv[:,2]<vv[:,2].min()+.30];gap=[]
for v in low:
 p,_,_,_=terrainb.ray_cast(Vector((v[0],v[1],40)),Vector((0,0,-1)),80)
 if p:gap.append(v[2]-p.z)
assert gap;correction=max(0,.015-min(gap));group.location.z+=correction;bpy.context.view_layer.update()
hero_hits=[];hero_cand=0
for o in hero:
 bb,bv,_=meshdata(o);h,c=contacts(bb,bv);hero_hits+=list(h);hero_cand+=c
assert not hero_hits,(hero_hits,correction)
hero_proof={'source_sha':hashlib.sha256(hp.read_bytes()).hexdigest(),'meshes':[(o.name,len(o.data.vertices),len(o.data.polygons))for o in hero],'body_static':True,'world_position':list(group.location),'scale':scale,'center_ground':g.z,'soleOffset':.005+correction,'min_clearance_after':min(gap)+correction,'floor_ray_samples':len(gap),'old_mesh_BVH_candidates':hero_cand,'old_mesh_contacts':hero_hits}
print('HERO',hero_proof,flush=True)
# Restore native actual Idle A start; full source actions retained for user/Claude.
for k in actors:pose(k,'Idle_A',0)
# protected old geometry exact except original layout parent transform for actors (not mesh protected).
assert sig(protected)==before
out={'protected_old':before,'protected_old_exact':True,'titan':proof,'hero':hero_proof,'actual_old_solid_meshes':len(static),'notes':'Actual 13 source pose samples per clip, base overlap sets reported. Full world runtime may select only collision-safe source intervals; no new body animation.'}
Path('native-actors-W-proof.json').write_text(json.dumps(out,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Living-Actors-W-native.blend').resolve()),compress=True)
