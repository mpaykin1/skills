import bpy, math, json, os, hashlib, time,sys
from pathlib import Path
from mathutils import Vector
OUT=Path(os.environ.get('CANOPY_OUT','/kaggle/working'));rec=json.load(open(OUT/'canopy-geometry.json'));bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=96;scene.cycles.use_denoising=True
scene.cycles.max_bounces=6;scene.cycles.volume_bounces=2;scene.cycles.volume_step_rate=.75;scene.cycles.preview_samples=12
gpu=os.environ.get('CANOPY_GPU','1')=='1'
prefs=bpy.context.preferences.addons['cycles'].preferences
if gpu:
 prefs.compute_device_type='CUDA';prefs.get_devices()
 for d in prefs.devices:d.use=(d.type=='CUDA')
 devices=[(d.name,d.type,d.use) for d in prefs.devices]
 assert any(d[1]=='CUDA' and d[2] for d in devices),devices
 scene.cycles.device='GPU'
else:devices=[('local CPU preview','CPU',True)];scene.cycles.device='CPU'
print('ACTUAL CYCLES DEVICE',scene.cycles.device,devices,flush=True)
def material(name,base,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;p=n.get('Principled BSDF');p.inputs['Base Color'].default_value=(*base,1);p.inputs['Roughness'].default_value=rough
 tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=9.0;tex.inputs['Detail'].default_value=5
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.55;bump.inputs['Distance'].default_value=.14;m.node_tree.links.new(tex.outputs['Fac'],bump.inputs['Height']);m.node_tree.links.new(bump.outputs['Normal'],p.inputs['Normal'])
 ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*(v*.22 for v in base),1);ramp.color_ramp.elements[1].color=(*(v*1.5 for v in base),1);m.node_tree.links.new(tex.outputs['Fac'],ramp.inputs[0]);m.node_tree.links.new(ramp.outputs[0],p.inputs['Base Color'])
 return m
mats={'wood':material('Black bark: fibrous patina',(.036,.021,.038),.81),'vine':material('Purple-black living filaments',(.025,.013,.032),.74),'ground':material('Pine soil and moss',(.045,.035,.050),.87)}
for g in rec['groups']:
 p=g['p'];i=g['i'];mesh=bpy.data.meshes.new(g['name']);mesh.from_pydata(list(zip(p[0::3],p[1::3],p[2::3])),[],list(zip(i[0::3],i[1::3],i[2::3])));mesh.update()
 obj=bpy.data.objects.new(g['name'],mesh);scene.collection.objects.link(obj);obj.data.materials.append(mats[g['kind']]);mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
# actual bounded anisotropic volume
bpy.ops.mesh.primitive_cube_add(size=2,location=(0,10,6));fog=bpy.context.object;fog.name='Participating violet atmosphere';fog.scale=(20,27,10)
m=bpy.data.materials.new('Volume scattering, violet particles');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();o=nt.nodes.new('ShaderNodeOutputMaterial');v=nt.nodes.new('ShaderNodeVolumeScatter');v.inputs['Color'].default_value=(.48,.31,1,1);v.inputs['Density'].default_value=.018;v.inputs['Anisotropy'].default_value=.44;nt.links.new(v.outputs[0],o.inputs['Volume']);fog.data.materials.append(m)
world=bpy.data.worlds.new('Midnight sky');world.use_nodes=True;world.node_tree.nodes.get('Background').inputs[0].default_value=(.035,.016,.14,1);world.node_tree.nodes.get('Background').inputs[1].default_value=.025;scene.world=world
def area(name,xyz,col,power,size,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=col;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=xyz;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Lavender opening left',(-5.4,23,5.7),(.45,.29,1),7600,7.0,(-4,-4,4));area('Blue white opening right',(5.3,21,5.1),(.66,.65,1),9800,6,(2,-6,2));area('Purple sky halo',(1,27,9),(.36,.12,1),5000,10,(0,-5,3));area('Soft top rim',(-4,9,11),(.41,.22,1),460,5,(0,6,3));area('Weak warm fissure',(2,0,8),(.95,.65,.36),70,2,(0,7,4))
# faint distant luminous mist source, not a foreground flat picture
# plane area lights are physically invisible to camera; world creates low base. Use actual distant lit wall as indirect background
bpy.ops.mesh.primitive_plane_add(size=2,location=(0,32,7));wall=bpy.context.object;wall.name='Distant mist curtain';wall.rotation_euler=(math.pi/2,0,0);wall.scale=(17,9,1)
em=bpy.data.materials.new('Distant sky scattering');em.use_nodes=True;nodes=em.node_tree.nodes;nodes.clear();o=nodes.new('ShaderNodeOutputMaterial');e=nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(.16,.055,.85,1);e.inputs[1].default_value=1.9;em.node_tree.links.new(e.outputs[0],o.inputs['Surface']);wall.data.materials.append(em)
scene.view_settings.view_transform='Standard'
scene.view_settings.exposure=-.7
cam_data=bpy.data.cameras.new('Low canopy tracking');cam=bpy.data.objects.new('Low canopy tracking',cam_data);scene.collection.objects.link(cam);scene.camera=cam;cam_data.lens=22;cam_data.clip_end=130
scene.render.resolution_x=1100;scene.render.resolution_y=630;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
if not gpu:scene.render.resolution_percentage=50;scene.cycles.samples=8;scene.render.threads_mode='FIXED';scene.render.threads=4
frames=[]
for j,(xyz,target) in enumerate(zip(rec['lighting']['cameras'],rec['lighting']['targets'])):
 cam.location=xyz;cam.rotation_euler=(Vector((target[0], target[1], target[2]+1.2))-cam.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=str(OUT/f'Canopy-GPU-{j}.png');st=time.time();bpy.ops.render.render(write_still=True);elapsed=time.time()-st
 frames.append({'file':f'Canopy-GPU-{j}.png','seconds':elapsed,'sha256':hashlib.sha256(Path(scene.render.filepath).read_bytes()).hexdigest(),'camera':xyz,'target':[target[0],target[1],target[2]+1.2]})
 if not gpu:break
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Canopy-Original.blend'))
receipt={'gpu':gpu,'cycles_device':scene.cycles.device,'devices':devices,'blender_version':bpy.app.version_string,'stats':rec['stats'],'frames':frames,'geometry_sha256':hashlib.sha256((OUT/'canopy-geometry.json').read_bytes()).hexdigest(),'blend_sha256':hashlib.sha256((OUT/'Canopy-Original.blend').read_bytes()).hexdigest()}
(OUT/'gpu-receipt.json').write_text(json.dumps(receipt,indent=2));print('DONE',json.dumps(receipt),flush=True)
