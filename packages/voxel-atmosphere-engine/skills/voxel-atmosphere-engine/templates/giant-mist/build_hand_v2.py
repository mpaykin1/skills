import bpy, math, random, os
from mathutils import Vector, noise
from math import sin,cos,pi
from pathlib import Path
out=Path(__file__).parent
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(214)
def material(name,col,rough):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Roughness'].default_value=rough
 return m
skin=material('Ancient wet stone skin',(.047,.061,.057),.75)
claw=material('Obsidian keratin',(.025,.032,.031),.45)
# Hand hangs downward; world z is height, palm front points -Y.
fingers=[
 ('thumb',[(2.3,1.6,.7),(4.5,.2,-.15),(5.3,-.65,-1.35),(4.9,-1.55,-2.1)],[1.1,.89,.65,.32]),
 ('index',[(.25,.8,1.8),(.0,-2.05,2.65),(.32,-3.4,1.05),(.60,-3.65,-.4)],[1.15,1.13,.79,.36]),
 ('middle',[(-1.35,.55,1.2),(-2.0,-1.9,1.30),(-2.15,-3.15,-.55),(-1.75,-3.4,-2.05)],[1.08,1.02,.70,.32]),
 ('ring',[(-2.55,.85,.65),(-3.55,-1.25,.18),(-3.62,-2.4,-1.5),(-3.05,-2.65,-2.95)],[.95,.88,.64,.28]),
 ('little',[(-3.0,1.45,.35),(-4.5,-.45,-.55),(-4.6,-1.15,-1.95),(-4.1,-1.8,-2.7)],[.72,.71,.48,.20])]
parts=[]
def oval(name,loc,scale):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=loc)
 o=bpy.context.object;o.name=name;o.scale=scale
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);parts.append(o);return o
oval('palm',(0,1.45,1.0),(3.6,2.45,1.45))
oval('wrist',(.5,3.5,1.6),(1.9,2.45,1.05))
def tube(name,pts,rads,mat=None,sides=18,per=8):
 pts=list(map(Vector,pts));samples=[];r=[]
 for j in range(len(pts)-1):
  for k in range(per):
   t=k/per;samples.append(pts[j].lerp(pts[j+1],t));r.append(rads[j]*(1-t)+rads[j+1]*t)
 samples.append(pts[-1]);r.append(rads[-1]);verts=[];faces=[]
 for j,(p,rad) in enumerate(zip(samples,r)):
  t=(samples[min(j+1,len(samples)-1)]-samples[max(0,j-1)]).normalized()
  axis=Vector((0,1,0)) if abs(t.y)<.95 else Vector((1,0,0));a=t.cross(axis).normalized();b=t.cross(a).normalized()
  for k in range(sides):
   th=2*pi*k/sides;verts.append(p+(a*cos(th)+b*sin(th)*.85)*rad)
 for j in range(len(samples)-1):
  for k in range(sides):
   a=j*sides+k;b=j*sides+(k+1)%sides;faces.append((a,b,b+sides,a+sides))
 faces.append(tuple(reversed(range(sides))));faces.append(tuple(range((len(samples)-1)*sides,len(samples)*sides)))
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
 o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
 if mat:o.data.materials.append(mat)
 for p in me.polygons:p.use_smooth=True
 return o
for name,p,r in fingers:
 parts.append(tube(name,p,r))
 for j in range(2):oval(name+' knuckle',p[j+1],(r[j+1]*1.12,r[j+1]*.90,r[j+1]*1.15))
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();hand=bpy.context.object;hand.name='GIANT_HAND_SKIN'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
rem=hand.modifiers.new('Continuous anatomical skin','REMESH');rem.mode='VOXEL';rem.voxel_size=.105;rem.use_smooth_shade=True
bpy.ops.object.modifier_apply(modifier=rem.name)
sm=hand.modifiers.new('Organic transitions','SMOOTH');sm.factor=.9;sm.iterations=5;bpy.ops.object.modifier_apply(modifier=sm.name)
hand.data.materials.clear();hand.data.materials.append(skin)
# Fine surface relief follows real geometry and remains fixed in material space.
for v in hand.data.vertices:
 p=v.co.copy();n=v.normal.copy()
 ridges=sin(p.z*13+noise.noise_vector(p*1.5).x*2.7)*.027
 rough=noise.fractal(p*4.2,1.1,2.0,3)*.030
 v.co+=n*(rough+ridges)
col=hand.data.color_attributes.new(name='skinColor',type='FLOAT_COLOR',domain='POINT')
for v,c in zip(hand.data.vertices,col.data):
 p=v.co; q=noise.fractal(p*2.7,1.0,2.0,3); f=.76+.3*q+.1*sin(p.z*11+noise.noise_vector(p*1.5).x*2)
 c.color=(max(.015,.057*f),max(.02,.073*f),max(.02,.069*f),1)
bs=skin.node_tree.nodes.get('Principled BSDF');vc=skin.node_tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='skinColor';skin.node_tree.links.new(vc.outputs['Color'],bs.inputs['Base Color'])
# One articulated skeleton, three joints per digit; skin weights from segment distances.
arm=bpy.data.armatures.new('MONSTER_RIG');rig=bpy.data.objects.new('MONSTER_RIG',arm);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);hand.select_set(False);bpy.ops.object.mode_set(mode='EDIT')
bones={}
def bone(name,h,t,parent=None):
 b=arm.edit_bones.new(name);b.head=h;b.tail=t
 if parent:b.parent=arm.edit_bones[parent]
 bones[name]=(Vector(h),Vector(t));return b
bone('wrist',(.5,5,1.6),(0,2,1.1));bone('palm',(0,2,1.1),(0,-.7,1.1),'wrist')
for name,p,r in fingers:
 for j in range(3):bone(name+str(j),p[j],p[j+1],'palm' if j==0 else name+str(j-1))
bpy.ops.object.mode_set(mode='OBJECT')
groups={n:hand.vertex_groups.new(name=n) for n in bones}
def dist(p,a,b):
 t=max(0,min(1,(p-a).dot(b-a)/(b-a).length_squared));return (p-a-(b-a)*t).length
for v in hand.data.vertices:
 ds=sorted(((dist(v.co,a,b),n) for n,(a,b) in bones.items()))[:4]
 vals=[(math.exp(-(d-ds[0][0])*5.1),n) for d,n in ds];s=sum(x for x,n in vals)
 for w,n in vals:groups[n].add([v.index],w/s,'REPLACE')
mod=hand.modifiers.new('Armature','ARMATURE');mod.object=rig;hand.parent=rig
# Long hooked claws are real geometry, fully bound to their terminal bones.
for name,p,r in fingers:
 tip=Vector(p[-1]);prev=Vector(p[-2]);d=(tip-prev).normalized()
 end=tip+d*1.65+Vector((.24,-.22,-.35))
 o=tube(name+'_CLAW',[tip-d*.18,tip+d*.52,tip+d*1.12+Vector((.12,-.18,-.18)),end],[r[-1]*1.12,r[-1]*.83,r[-1]*.44,.025],claw,16,6)
 g=o.vertex_groups.new(name=name+'2');g.add(list(range(len(o.data.vertices))),1,'REPLACE')
 md=o.modifiers.new('Armature','ARMATURE');md.object=rig;o.parent=rig
scene=bpy.context.scene;scene.render.fps=30;scene.frame_start=1;scene.frame_end=241
for b in rig.pose.bones:b.rotation_mode='XYZ'
for frame in (1,31,61,91,121,151,181,211,241):
 t=(frame-1)/240*2*pi
 for j,(name,_,_) in enumerate(fingers):
  for k in range(3):
   b=rig.pose.bones[name+str(k)];b.rotation_euler=(.065*sin(t+j*.42-k*.35)+.035*(1-cos(t)),.023*sin(t+j*.5),.035*sin(t+j*.7)*(1 if j<2 else -1))
   b.keyframe_insert(data_path='rotation_euler',frame=frame)
 b=rig.pose.bones['wrist'];b.rotation_euler=(.035*sin(t),.04*sin(t),.025*sin(t+.2));b.keyframe_insert(data_path='rotation_euler',frame=frame)
if rig.animation_data and rig.animation_data.action:rig.animation_data.action.name='GIANT_REACH_BREATHE'
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'giant_hand_v2.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'giant_hand_v2.glb'),export_format='GLB',export_animations=True,export_all_vertex_colors=True)
print('GIANT_HAND_READY',len(hand.data.vertices),len(arm.bones),flush=True)
