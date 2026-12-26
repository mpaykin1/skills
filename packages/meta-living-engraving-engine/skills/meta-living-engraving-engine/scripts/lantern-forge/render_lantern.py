import bpy,sys,math,json,hashlib
from pathlib import Path
from mathutils import Vector,Matrix
from math import sin,cos,pi
args=sys.argv[sys.argv.index('--')+1:];src=Path(args[0]);D=Path(args[1]);D.mkdir(exist_ok=True,parents=True);mode=args[2] if len(args)>2 else 'full'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=str(src.resolve()))
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH'];assert meshes
pt=[o.matrix_world@Vector(t) for o in meshes for t in o.bound_box];mn=Vector([min(p[i] for p in pt) for i in range(3)]);mx=Vector([max(p[i] for p in pt) for i in range(3)]);center=(mn+mx)/2
scale=max(mx-mn);assert scale>0
if len(args)>3:
 a=json.loads(Path(args[3]).read_text());center=Vector(a['center']);scale=a['scale']
tri=0;degen=0;finite=0
for o in meshes:
 o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles)
 for p in o.data.loop_triangles:
  a,b,c=(o.data.vertices[i].co for i in p.vertices);degen+=((b-a).cross(c-a).length_squared<1e-24)
 for p in o.data.vertices:finite+=not all(math.isfinite(v) for v in p.co)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=32 if mode=='head' else 24;s.cycles.use_denoising=False;s.cycles.seed=6801
s.render.resolution_x=1024 if mode=='head' else 780;s.render.resolution_y=1024 if mode=='head' else 1248;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.film_transparent=True
s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.56,.64,.71,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.42
socket=next((o for o in s.objects if o.name=='LIGHT_SOCKET'),None)
if socket:
 bpy.ops.object.light_add(type='POINT',location=socket.matrix_world.translation);o=bpy.context.object;o.name='Original warm lamp internal source';o.data.energy=7.5;o.data.color=(1,.38,.10);o.data.shadow_soft_size=.073
# Product studio directional/area setup, movable source lights at each matched camera angle.
lights=[]
for pos,power,color,size in [((-2.4,-3.4,2.9),190,(1,.88,.72),2.0),((2.7,-1.8,1.45),140,(.73,.84,1),1.2),((0.9,2.7,2.0),260,(1,.76,.48),1.15),((-2.1,1.1,.8),65,(.54,.76,1),1.1)]:
 bpy.ops.object.light_add(type='AREA',location=center+Vector(pos)*scale);o=bpy.context.object;o.data.energy=power*scale*scale;o.data.color=color;o.data.size=size*scale;o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler();lights.append((o,Vector(pos)*scale))
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';s.camera=cam
s.view_settings.view_transform='AgX'
if mode=='head':views=[('front',.36,.08,1.19,(0,0,0)),('side',1.64,.08,1.20,(0,0,0)),('rear',3.25,.07,1.20,(0,0,0))]
elif mode=='preview':views=[('front',.31,.035,1.12,(0,0,0))]
elif mode=='macro':views=[('front',.37,.08,.48,(0,0,.29)),('rear',3.16,.08,.48,(0,0,.29))]
else:views=[('front',.31,.035,1.12,(0,0,0)),('side',1.58,.035,1.12,(0,0,0)),('rear',3.14,.035,1.12,(0,0,0)),('head-macro',.35,.08,.43,(0,0,.28)),('base-macro',-.43,.16,.39,(0,0,-.32)),('top',.42,1.18,1.27,(0,0,0))]
stats={'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'bytes':src.stat().st_size,'triangles':tri,'degenerate':degen,'nonfinite':finite,'blender_bounds':[list(mn),list(mx)],'center':list(center),'scale':scale,'mode':mode,'actual_materials':[{ 'name':m.name,'image_maps':[n.image.name for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image]} for m in bpy.data.materials if m.users and m.node_tree]}
(D/'geometry.json').write_text(json.dumps(stats,indent=2));print('GEOMETRY',stats,flush=True)
for name,ang,ele,zoom,off in views:
 target=center+Vector(off)*scale
 cam.data.ortho_scale=scale*zoom
 cam.location=target+Vector((sin(ang)*cos(ele),-cos(ang)*cos(ele),sin(ele)))*scale*4
 cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
 q=Matrix.Rotation(ang,3,'Z')
 for o,p in lights:o.location=target+q@p;o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
 s.render.filepath=str((D/(name+'.png')).resolve());bpy.ops.render.render(write_still=True)
 print('RENDER_OK',name,flush=True)
