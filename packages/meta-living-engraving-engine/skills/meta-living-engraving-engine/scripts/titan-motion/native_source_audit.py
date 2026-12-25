import bpy,sys,math,json,hashlib
from pathlib import Path
from mathutils import Vector,Matrix
from math import pi,sin,cos
source=Path(sys.argv[sys.argv.index('--')+1]);family=source.parent.name;out=source.parent/'native-proof';out.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene;s.render.fps=48;bpy.ops.import_scene.gltf(filepath=str(source.resolve()));arm=[o for o in s.objects if o.type=='ARMATURE'][0];meshes=[o for o in s.objects if o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers)];assert meshes
for o in s.objects:
 if o.type=='MESH' and o not in meshes:o.hide_render=True
for tr in arm.animation_data.nla_tracks:tr.mute=True
acts={a.name.split('_Armature')[0]:a for a in bpy.data.actions};print(family,'actions',list(acts),'bones',len(arm.data.bones),flush=True)
def select(name):
 arm.animation_data.action=acts[name]
 if hasattr(arm.animation_data,'action_slot') and hasattr(acts[name],'slots') and len(acts[name].slots):arm.animation_data.action_slot=acts[name].slots[0]
 arm.data.pose_position='POSE';s.frame_set(0)
def world(n):return arm.matrix_world@arm.pose.bones[n].matrix.translation
def rest(n):return arm.matrix_world@arm.data.bones[n].head_local
def mesh_bounds():
 dg=bpy.context.evaluated_depsgraph_get();mn=Vector((1e9,1e9,1e9));mx=Vector((-1e9,-1e9,-1e9));vals=[]
 for ob in meshes:
  e=ob.evaluated_get(dg);m=e.to_mesh();pts=[ob.matrix_world@v.co for v in m.vertices];vals.extend(pts);e.to_mesh_clear()
 for p in vals:
  for i in range(3):mn[i]=min(mn[i],p[i]);mx[i]=max(mx[i],p[i])
 return mn,mx
arm.data.pose_position='REST';bpy.context.view_layer.update();mn,mx=mesh_bounds();height=mx.z-mn.z;ctr=(mn+mx)/2;floor=mn.z
if family=='human':sup={sd:['thigh_'+sd,'calf_'+sd,'foot_'+sd,'ball_'+sd] for sd in ['l','r']};root='root';hip='pelvis';head='head';hands=['hand_l','hand_r']
else:sup={sd:['back_leg_upper_'+sd,'back_leg_lower_'+sd,'back_leg_ankle_'+sd,'back_leg_toe_1_'+sd] for sd in ['l','r']};root='root';hip='hips';head='head';hands=['hand_l','hand_r']
# Frame audit: actual source actions and native joint transforms, mesh min elevation samples.
proof={};targets=[root,hip,head,*hands,*sup['l'],*sup['r']];baseline={n:list(rest(n)) for n in targets}
for name,a in acts.items():
 select(name);nr=round(a.frame_range[1]);rows=[];floor_low=1e9;floor_hi=-1e9;max_flex=0;root_xyz=[]
 for f in range(nr+1):
  s.frame_set(f);bpy.context.view_layer.update();pts={n:list(world(n)) for n in targets};row={'t':f/s.render.fps,'joints':pts};root_xyz.append(pts[root]);angles=[]
  for sd in ['l','r']:
   H,K,A,F=[world(n) for n in sup[sd]];theta=180-math.degrees(math.acos(max(-1,min(1,(H-K).normalized().dot((A-K).normalized())))));angles.append(theta)
  row['knee_flexion_deg']=angles;max_flex=max(max_flex,max(angles))
  if f%4==0 or f==nr:
   mn1,mx1=mesh_bounds();row['mesh_min_z']=mn1.z;row['mesh_max_z']=mx1.z;floor_low=min(floor_low,mn1.z);floor_hi=max(floor_hi,mn1.z)
  rows.append(row)
 proof[name]={'duration':nr/s.render.fps,'actual_48hz_pose_samples':len(rows),'max_knee_flexion_deg':max_flex,'rest_floor_z':floor,'min_mesh_floor_delta':floor_low-floor,'max_mesh_floor_delta':floor_hi-floor,'root_displacement':list(Vector(root_xyz[-1])-Vector(root_xyz[0])),'rows':rows};print('CLIP',family,name,len(rows), 'kneeflex',round(max_flex,2),'floor',round(floor_low-floor,3),round(floor_hi-floor,3),flush=True)
(out/'actual-source-trajectory.json').write_text(json.dumps({'family':family,'blender':bpy.app.version_string,'rest_height':height,'rest_floor':floor,'rest_bones':{n.name:list(arm.matrix_world@n.head_local) for n in arm.data.bones},'actual_actions':proof},indent=1))
# Center camera follows actual root location horizontally. Source reference models are officially CC0.
s.render.engine='CYCLES';s.cycles.samples=12;s.cycles.use_denoising=False;s.render.resolution_x=448;s.render.resolution_y=512;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.film_transparent=True
s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.56,.57,.59,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.65
lights=[]
for off,power,col in [((-2,-3,3),900,(1,.93,.85)),((2,-1,2),650,(.8,.9,1)),((0,3,3),700,(.9,.96,1))]:
 bpy.ops.object.light_add(type='AREA',location=ctr+Vector(off)*height);o=bpy.context.object;o.data.energy=power*height*height;o.data.size=height*2.5;o.data.color=col;lights.append((o,Vector(off)*height))
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=height*1.45;s.camera=cam
# Select comparable phases for heavy donor locomotion, impact, roar and neutral.
cases=['Walk_Large','Walk_Carry','Walk_Cautious','Walk','Idle_Subtle','Idle_A','Attack_Ground_Pound','Push','Power_Burst','Two_Handed_Overhead_Slam','Zombie Yell','Angry','Turn_Left_90','Turn_Right_90','Hit_Chest','Hit_Knockback'] if family=='human' else ['Walk','Walk RM','Idle','Attack','Roar','Hit','Death']
for n in cases:
 if n not in acts:continue
 select(n);nr=acts[n].frame_range[1];phis=[.0,.25,.5,.75,.99] if n in ('Walk_Large','Walk RM','Attack_Ground_Pound','Roar','Zombie Yell') else [.25,.55,.9]
 for i,ph in enumerate(phis):
  fr=nr*ph;s.frame_set(int(fr),subframe=fr-int(fr));bpy.context.view_layer.update();r=world(root)-rest(root);center=ctr+Vector((r.x,r.y,0));az=.65;el=.07
  cam.location=center+Vector((sin(az)*cos(el),-cos(az)*cos(el),sin(el)))*height*4;cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
  for o,v in lights:o.location=center+v;o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler()
  s.render.filepath=str((out/(n.replace(' ','_')+'-'+str(i)+'.png')).resolve());bpy.ops.render.render(write_still=True)
print('NATIVE_SOURCE_AUDIT_OK',family,flush=True)
