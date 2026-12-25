import bpy,sys,math,json,hashlib
from pathlib import Path
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from math import pi,sin,cos
import numpy as np
import struct
source=Path(sys.argv[sys.argv.index('--')+1]);out=source.parent/(source.stem+'-native');out.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);s=bpy.context.scene;s.render.fps=24;bpy.ops.import_scene.gltf(filepath=str(source.resolve()));arm=[o for o in s.objects if o.type=='ARMATURE'][0];ob=[o for o in s.objects if o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers)][0]
for o in s.objects:
 if o.type=='MESH' and o!=ob:o.hide_render=True
for tr in arm.animation_data.nla_tracks:tr.mute=True
acts={a.name.split('_Neutral humanoid titan semantic rigid bind')[0]:a for a in bpy.data.actions};print('actions',list(acts),flush=True)
def select(n):
 arm.animation_data.action=acts[n]
 if hasattr(arm.animation_data,'action_slot') and hasattr(acts[n],'slots') and len(acts[n].slots):arm.animation_data.action_slot=acts[n].slots[0]
 arm.data.pose_position='POSE';s.frame_set(0)
def sample(n,t):
 select(n);f=t*s.render.fps;s.frame_set(int(f),subframe=f-int(f));bpy.context.view_layer.update()
def pts():
 dg=bpy.context.evaluated_depsgraph_get();e=ob.evaluated_get(dg);m=e.to_mesh();raw=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',raw);raw=raw.reshape(-1,3);M=np.asarray(ob.matrix_world);raw=raw@M[:3,:3].T+M[:3,3];e.to_mesh_clear();return raw
# Source rigid groups follow genuine skinning. Triangle groups only homogeneous bone weights.
gname={v.index:v.name for v in ob.vertex_groups};domin=[]
for v in ob.data.vertices:
 g=max(v.groups,key=lambda q:q.weight) if v.groups else None;domin.append(gname[g.group] if g else '')
ob.data.calc_loop_triangles();faces=np.array([list(x.vertices) for x in ob.data.loop_triangles]);dom=np.array(domin);groups={}
for b in arm.data.bones:
 mask=np.all(dom[faces]==b.name,axis=1);ff=faces[mask];ids=np.unique(ff);local=np.searchsorted(ids,ff);groups[b.name]=(ids,local)
# Meaningful non-adjacent anatomical pairs; joint neighbors can contact by construction.
P=[]
for side in ['L','R']:
 other='R' if side=='L' else 'L'
 for a in [side+'_forearm',side+'_hand']:
  for b in ['head','neck','chest','spine','hips',side+'_thigh',side+'_shin',side+'_foot',other+'_thigh',other+'_shin',other+'_foot',other+'_upper_arm',other+'_forearm',other+'_hand']:P.append(tuple(sorted((a,b))))
 for a in [side+'_thigh',side+'_shin',side+'_foot']:
  for b in [other+'_thigh',other+'_shin',other+'_foot']:P.append(tuple(sorted((a,b))))
 for a in [side+'_upper_arm']:
  for b in ['head','neck',other+'_upper_arm',other+'_forearm',other+'_hand']:P.append(tuple(sorted((a,b))))
P=sorted(set(P))
def pairs(v):
 box={b:(v[ids].min(0),v[ids].max(0)) for b,(ids,f) in groups.items() if len(ids)>0};trees={};hit={}
 for a,b in P:
  if a not in box or b not in box:continue
  aa,ab=box[a];ba,bb=box[b]
  if np.any(ab<ba) or np.any(bb<aa):continue
  for k in (a,b):
   if k not in trees:
    ids,f=groups[k];trees[k]=BVHTree.FromPolygons(v[ids].tolist(),f.tolist(),all_triangles=True,epsilon=1e-5)
  collisions=trees[a].overlap(trees[b]);
  if collisions:hit[a+'|'+b]=len(collisions)
 return hit
arm.data.pose_position='REST';bpy.context.view_layer.update();rest=pts();restlo=rest.min(0);resthi=rest.max(0);height=float(resthi[2]-restlo[2]);center=Vector((restlo+resthi)/2);restfloor=float(restlo[2]);basehits=pairs(rest);print('neutral collisions',basehits,'height',height,flush=True)
edge=np.vstack([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]]);edge=np.unique(np.sort(edge,axis=1),axis=0);lr=np.linalg.norm(rest[edge[:,0]]-rest[edge[:,1]],axis=1);quality={}
# Test each actual original source key trajectory resampled natively, 12 pose phases per action; no proxies.
for n in acts:
 select(n);T=acts[n].frame_range[1]/s.render.fps;rows=[];worst=0;worstpair={};gmin=1e9;gmax=-1e9;maxstretch=0;max_knee=0;max_both=0
 g=source.read_bytes();jj=json.loads(g[20:20+struct.unpack_from('<I',g,12)[0]]);base=28+struct.unpack_from('<I',g,12)[0];an=next(a for a in jj['animations'] if n.startswith(a['name']));ii=jj['accessors'][an['samplers'][0]['input']];bv=jj['bufferViews'][ii['bufferView']];ts=np.frombuffer(g,dtype='<f4',count=ii['count'],offset=base+bv.get('byteOffset',0)+ii.get('byteOffset',0));times=np.sort(np.unique(np.r_[ts,(ts[:-1]+ts[1:])/2]));
 for t in times:
  sample(n,t);v=pts();hit=pairs(v);new={k:max(0,c-basehits.get(k,0)) for k,c in hit.items() if c>basehits.get(k,0)};newcount=sum(new.values());
  if newcount>worst:worst=newcount;worstpair=new
  gmin=min(gmin,float(v[:,2].min()-restfloor));gmax=max(gmax,float(v[:,2].min()-restfloor));length=np.linalg.norm(v[edge[:,0]]-v[edge[:,1]],axis=1);severe=(lr>1e-5)&(length>lr*4)&(length>height*.025);maxstretch=max(maxstretch,int(severe.sum()));angles=[]
  for sd in ['L','R']:
   H,K,A=[arm.matrix_world@arm.pose.bones[sd+'_'+b].matrix.translation for b in ['thigh','shin','foot']];ang=180-math.degrees(math.acos(max(-1,min(1,(H-K).normalized().dot((A-K).normalized())))));angles.append(ang)
  max_knee=max(max_knee,max(angles));max_both=max(max_both,min(angles));rows.append({'time':float(t),'actual_mesh_floor_delta_m':float(v[:,2].min()-restfloor),'new_nonadjacent_triangle_intersections':new,'severe_stretch_edges':int(severe.sum()),'knees_deg':angles})
 quality[n]={'native_pose_samples':len(times),'duration':T,'min_mesh_floor_delta_m':gmin,'min_absolute_floor_m':gmin+restfloor,'max_mesh_floor_delta_m':gmax,'max_new_nonadjacent_triangle_intersections':worst,'worst_pairs':worstpair,'max_severe_stretch_edges':maxstretch,'max_idle_knee_deg':max_knee if 'Idle' in n else None,'max_idle_both_knee_deg':max_both if 'Idle' in n else None,'rows':rows};print('native',n,'floor',round(gmin,3),round(gmax,3),'collision',worst,worstpair,'stretch',maxstretch,'knees',round(max_both,2),flush=True)
(out/'quality.json').write_text(json.dumps({'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'native_blender':bpy.app.version_string,'bones':len(arm.data.bones),'rest_height_m':height,'rest_floor_m':restfloor,'rest_nonadjacent_pairs':basehits,'actual_actions':quality,'collision_scope':'actual source key times and all adjacent interval midpoints, triangle BVH intersection vs neutral for non-adjacent anatomical groups; not exhaustive continuous collision'},indent=1))
print("NATIVE_COLLISION_ONLY_DONE",flush=True)
