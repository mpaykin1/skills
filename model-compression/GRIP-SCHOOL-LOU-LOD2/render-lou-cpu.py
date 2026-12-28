import bpy,sys,os,math,time,json
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent; tags=['HQ','LOD1','LOD2'];duration={'idle_stand':5.6,'bell_pull':1.95,'talk':3.6,'lean_out_look':3.25,'punch_ticket':2.5,'push_turntable':1.6}
# Only source original animation clips; no generated motion. A fixed deterministic light/camera is merely an audit stand.
poses=[('neutral','idle_stand',0,'front'),('rear','idle_stand',0,'rear'),('profile','idle_stand',0,'side'),('near','idle_stand',0,'macro')]+[(c,c,d*.5,'front') for c,d in duration.items()]+[('near-ticket','punch_ticket',1.25,'macro')]
for tag in tags:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(root/(tag+'-decoded')/'cpu-audit-decoded.glb'))
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.cycles.seed=137;scene.cycles.use_adaptive_sampling=False;scene.render.threads_mode='FIXED';scene.render.threads=2;scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.color_depth='8';scene.view_settings.view_transform='AgX';scene.view_settings.look='None';scene.render.resolution_percentage=100;scene.render.use_persistent_data=True
 scene.world=bpy.data.worlds.new('Audit neutral ambient');scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.22,.22,.22,1);scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.5
 # do not render Blender generated bone widget; real geometry only.
 for o in bpy.data.objects:
  if o.name=='Icosphere':o.hide_render=True
 def area(name,loc,target,power,size,color):
  dat=bpy.data.lights.new(name,'AREA');dat.energy=power;dat.shape='DISK';dat.size=size;dat.color=color;o=bpy.data.objects.new(name,dat);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 area('Key',(-2.3,3.0,3.0),(0,0,.9),280,4,(1,.92,.82));area('Fill',(2.4,1.6,1.8),(0,0,.9),110,3,(.83,.9,1));area('Rim',(0,-2.7,2.8),(0,0,1),220,2.5,(.9,.95,1))
 cd=bpy.data.cameras.new('Audit camera');cam=bpy.data.objects.new('Audit camera',cd);scene.collection.objects.link(cam);scene.camera=cam;cd.type='ORTHO';cd.clip_start=.03;cd.clip_end=30
 def camfor(which):
  if which=='rear':loc=(-.9,-3.8,1.29);target=(0,0,.9);scale=2.28;res=288
  elif which=='side':loc=(3.8,0,1.29);target=(0,0,.9);scale=2.28;res=288
  elif which=='macro':loc=(.16,3.8,1.68);target=(0,.02,1.59);scale=.62;res=384
  else:loc=(.9,3.8,1.29);target=(0,0,.9);scale=2.28;res=288
  cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.resolution_x=res;scene.render.resolution_y=res
 collectors=[]
 for o in bpy.data.objects:
  if o.animation_data and len(o.animation_data.nla_tracks):collectors.append(o.animation_data)
  if o.type=='MESH' and o.data.shape_keys and o.data.shape_keys.animation_data:collectors.append(o.data.shape_keys.animation_data)
 def setclip(name,t):
  for ad in collectors:
   for tr in ad.nla_tracks:tr.mute=True
   tracks=[x for x in ad.nla_tracks if x.name==name]
   if len(tracks)!=1:raise RuntimeError('no unique '+name)
   ad.action=tracks[0].strips[0].action
  f=t*scene.render.fps;scene.frame_set(math.floor(f),subframe=f-math.floor(f));bpy.context.view_layer.update()
 out=root/(tag+'-cpu-frames-r2');out.mkdir(exist_ok=False);rr=[]
 for pose,clip,t,view in poses:
  setclip(clip,t);camfor(view);deps=bpy.context.evaluated_depsgraph_get(); rig=next(o for o in bpy.data.objects if o.type=='ARMATURE');bone_m={b.name:[float(x) for row in b.matrix for x in row] for b in rig.evaluated_get(deps).pose.bones};shape={o.name:{x.name:float(x.value) for x in o.data.shape_keys.key_blocks if x.name!='Basis'} for o in bpy.data.objects if o.type=='MESH' and o.data.shape_keys};
  bbox=[[],[],[]]
  for o in bpy.data.objects:
   if o.type!='MESH' or o.hide_render:continue
   oo=o.evaluated_get(deps);m=oo.to_mesh()
   for v in m.vertices:
    p=oo.matrix_world@v.co
    for k in range(3):bbox[k].append(float(p[k]))
   oo.to_mesh_clear()
  st=time.time();scene.render.filepath=str(out/(pose+'.png'));bpy.ops.render.render(write_still=True);receipt={'name':pose,'clip':clip,'seconds':t,'view':view,'elapsed':time.time()-st,'bbox':[[min(x),max(x)] for x in bbox],'bones':bone_m,'shapeWeights':shape};rr.append(receipt);print('AUDIT',tag,pose,receipt['elapsed'],receipt['bbox'],flush=True)
 with (out/'receipt.json').open('x') as f:json.dump(rr,f,separators=(',',':'))
