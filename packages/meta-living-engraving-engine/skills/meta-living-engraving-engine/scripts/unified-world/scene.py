"""Original continuous city/forest/titan composition; all models from prior owner-authorized assets."""
import bpy, math,os,json,hashlib,time,random
from pathlib import Path
from mathutils import Vector
P=Path(os.environ.get('FUSION_DIR',Path(__file__).parent));A=P/'assets';OUT=P/'renders';OUT.mkdir(exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(P/'Canopy-Original.blend'))
s=bpy.context.scene; rng=random.Random(4512);s.cycles.device='GPU' if os.environ.get('FUSION_GPU')=='1' else 'CPU';s.cycles.samples=96 if s.cycles.device=='GPU' else 16;s.cycles.use_denoising=s.cycles.device=='GPU';s.cycles.max_bounces=6;s.cycles.volume_bounces=2
if s.cycles.device=='GPU':
 prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='CUDA';prefs.get_devices()
 for d in prefs.devices:d.use=d.type=='CUDA'
 assert any(d.type=='CUDA' and d.use for d in prefs.devices)
 print('ACTUAL DEVICES',[(d.name,d.type,d.use) for d in prefs.devices])
else:s.render.threads_mode='FIXED';s.render.threads=8
# Enlarge common canopy and ground: exact meshes retained, different world transform. Tree pairs share same transform.
for obj in list(s.objects):
 if obj.name.startswith(('Gnarled tree','Aerial roots','Undulating forest floor')):
  obj.scale=(2.65,2.25,1.48)
  if obj.name.startswith(('Gnarled tree','Aerial roots')):
   n=int(obj.name.rsplit(' ',1)[-1]);left=n in [0,2,4,6,8,10];obj.location.x+=(-1 if left else 1)*(7.5 if n in [0,1,2,3,4,5,10,11] else 3.0)
 elif obj.type=='LIGHT' or obj.type=='CAMERA' or 'Participating' in obj.name or 'Distant mist' in obj.name:
  bpy.data.objects.remove(obj,do_unlink=True)
bpy.context.view_layer.update()
def mat(name,col,rough=.85,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;p=n.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=10;noise.inputs['Detail'].default_value=4;b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.48;b.inputs['Distance'].default_value=.10;m.node_tree.links.new(noise.outputs['Fac'],b.inputs['Height']);m.node_tree.links.new(b.outputs['Normal'],p.inputs['Normal'])
 return m
def area(name,xyz,col,power,size,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=col;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=xyz;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def point(name,xyz,col,energy,radius):
 d=bpy.data.lights.new(name,'POINT');d.energy=energy;d.color=col;d.shadow_soft_size=radius;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=xyz
def box(obj):
 pts=[obj.matrix_world@Vector(c) for c in obj.bound_box];return [[min(p[i] for p in pts) for i in range(3)],[max(p[i] for p in pts) for i in range(3)]]
# preserve dark forest, recast physically participating violet fog across expanded continuous scene.
bpy.ops.mesh.primitive_cube_add(size=2,location=(0,29,15));fog=bpy.context.object;fog.name='Continuous violet atmosphere';fog.scale=(52,70,27)
m=bpy.data.materials.new('Violet atmosphere physical scatter');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();o=nt.nodes.new('ShaderNodeOutputMaterial');v=nt.nodes.new('ShaderNodeVolumeScatter');v.inputs['Color'].default_value=(.48,.31,1,1);v.inputs['Density'].default_value=.0095;v.inputs['Anisotropy'].default_value=.41;nt.links.new(v.outputs[0],o.inputs['Volume']);fog.data.materials.append(m)
# Motivated warm lights at real apertures and blue-violet moon/cloud openings
area('Lavender clearing behind giants',(-16,57,15),(.45,.30,1),58000,21,(-8,0,5));area('White violet opening',(17,54,11),(.68,.52,1),72000,18,(8,0,6));area('Far violet sky',(0,78,25),(.31,.12,1),52000,27,(0,0,9));area('Moon rim',(-14,13,25),(.39,.48,1),6500,15,(0,10,6));area('Subtle foreground moon',(0,-17,16),(.52,.52,1),7500,18,(0,11,2));area('Titan face reveal',(-3,5,18),(.50,.58,1),5800,10,(-5,25,13));area('Wood titan face reveal',(9,27,18),(.55,.43,1),4300,8,(6,44,13))
bpy.ops.mesh.primitive_plane_add(size=2,location=(0,81,18));wall=bpy.context.object;wall.name='Distant atmospheric sky';wall.rotation_euler=(math.pi/2,0,0);wall.scale=(52,25,1)
em=bpy.data.materials.new('Distant sky violet');em.use_nodes=True;nt=em.node_tree;nt.nodes.clear();o=nt.nodes.new('ShaderNodeOutputMaterial');e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(.14,.045,.66,1);e.inputs[1].default_value=1.3;nt.links.new(e.outputs[0],o.inputs[0]);wall.data.materials.append(em)
# road is actual continuous, irregular mesh on existing undulating earth; height sampled from preserved ground.
def ground(x,y):
 X=x/2.65;Y=y/2.25
 return 1.48*(.095*math.sin(X*.64+Y*.48)+.12*math.cos(Y*.75)+.065*math.sin(X*1.65-Y*.9))
def roadx(y):return .45*math.sin(y*.13)+5.4*math.exp(-((y-24)/9)**2)-5.8*math.exp(-((y-44)/8)**2)+5.2*math.exp(-((y-66)/10)**2)
road=mat('Worn stony forest lane',(.066,.046,.07))
verts=[];faces=[]
for j in range(260):
 y=-21+j*.34;x=roadx(y);w=2.1+.22*math.sin(y*.29)+.15*math.sin(y*1.8)
 for i in range(7):
  a=x+(i/3-1)*w+(.08*math.sin(y*1.7+i*1.2) if i in [0,6] else 0)
  verts.append((a,y,ground(a,y)+.055+.012*math.sin(y*4+i)))
for j in range(259):
 for i in range(6):
  a=j*7+i;faces.append((a,a+1,a+8,a+7))
me=bpy.data.meshes.new('Continuous irregular lane');me.from_pydata(verts,[],faces);o=bpy.data.objects.new('Connected lane',me);s.collection.objects.link(o);o.data.materials.append(road)
# actual prior assets imported as independent parent groups; normalize only by world transform.
spec=[('chapel',-8.6,1.8,5.5,8),('cottage',8.0,2.1,4.6,-16),('workshop',-11.4,11.0,6.2,14),('corner-inn',12.5,12.8,6.4,-13),('raised-gallery',-17.0,24.3,8.7,12),('gatehouse',15.4,25.5,8.4,-8),('ruined-abbey',-16.5,38.9,10.8,10),('twin-tower',18,42.4,11.5,-13),('mountain-17-high',-5.0,25.0,21.5,4),('rootwood-83-high',6.5,44.5,23.7,-16),('foundry-109-high',-5.2,66,26.0,17)]
records=[];roots={}
for name,x,y,height,angle in spec:
 f=A/(name+'.glb');before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(f));objs=[o for o in bpy.data.objects if o not in before];meshes=[o for o in objs if o.type=='MESH'];assert meshes,name
 bpy.context.view_layer.update();pts=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box];lo=[min(q[i] for q in pts) for i in range(3)];hi=[max(q[i] for q in pts) for i in range(3)];scale=height/(hi[2]-lo[2]);center=Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]));par=bpy.data.objects.new('ASSET '+name,None);s.collection.objects.link(par);roots[name]=par
 for o in objs:
  if o.parent not in objs:o.parent=par
 par.scale=(scale,scale,scale);par.rotation_euler[2]=math.radians(angle)
 offset=par.rotation_euler.to_matrix()@(center*scale)
 par.location=Vector((x,y,ground(x,y)-.04))-offset;bpy.context.view_layer.update()
 pts=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box];lb=[min(q[i] for q in pts) for i in range(3)];ub=[max(q[i] for q in pts) for i in range(3)]
 triangles=sum(sum(max(1,len(p.vertices)-2) for p in o.data.polygons) for o in meshes)
 rec={'name':name,'source_sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'triangles':triangles,'height':height,'location':[x,y],'bounds':[lb,ub],'mesh_objects':len(meshes),'transform':{'scale':scale,'rotation':angle,'center':list(center)}};records.append(rec)
 # real warm point lights in real stone walls, rather than fake surface windows
 if 'high' not in name:
  z=ground(x,y);point('Warm interior '+name,(x,y,z+min(height*.39,2.8)),(1,.48,.14),185 if height<7 else 290,.48)
  point('Warm door spill '+name,(x,y-(ub[1]-lb[1])*.48,z+1.15),(1,.52,.19),105,.38)
 else:area('Titan moon rim '+name,(x-3,y+5,ground(x,y)+height*.83),(.50,.40,1),980,4,(x,y,ground(x,y)+height*.44))
 print('IMPORTED',name,triangles,lb,ub,flush=True)
# add small real lane lanterns with metal frames and transparent warm core, only along shared lane.
iron=mat('Weathered iron lane lamps',(.065,.048,.04),.54,.62)
warm=bpy.data.materials.new('Emissive warm lantern cores');warm.use_nodes=True;nt=warm.node_tree;pr=nt.nodes.get('Principled BSDF');pr.inputs['Base Color'].default_value=(.7,.3,.08,1);pr.inputs['Emission Color'].default_value=(1,.43,.10,1);pr.inputs['Emission Strength'].default_value=4
for y,sign in [(0,-1),(7,1),(16,-1),(25,1),(33,-1),(43,1)]:
 x=roadx(y)+sign*2.55;z=ground(x,y)
 bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=.075,depth=1.65,location=(x,y,z+.825));bpy.context.object.data.materials.append(iron)
 bpy.ops.mesh.primitive_cube_add(size=.24,location=(x,y,z+1.75));bpy.context.object.data.materials.append(warm)
 for z0 in [1.56,1.94]:
  bpy.ops.mesh.primitive_cube_add(size=.27,location=(x,y,z+z0));bpy.context.object.scale.z=.16;bpy.context.object.data.materials.append(iron)
 point('Road lantern',(x,y,z+1.76),(1,.45,.13),25,.14)
# camera viewpoints, one coherent transformed scene.
s.world.node_tree.nodes.get('Background').inputs[1].default_value=.025;s.view_settings.view_transform='Standard';s.view_settings.exposure=-.7
camd=bpy.data.cameras.new('Unified cinematic camera');cam=bpy.data.objects.new('Unified cinematic camera',camd);s.collection.objects.link(cam);s.camera=cam;camd.lens=26;camd.clip_end=175
cameras=[([0,-12.5,4.0],[-2.0,25,10.9],24),([4.8,6.0,4.9],[-3.5,26.2,10.9],22),([-3.5,28.5,5.7],[3.0,47,14.5],23),([0,-23,27],[0,37,10.5],28)]
s.render.resolution_x=1280;s.render.resolution_y=780;s.render.resolution_percentage=100 if s.cycles.device=='GPU' else 75;s.render.image_settings.file_format='PNG'
bpy.context.view_layer.update()
(P/'world-layout.json').write_text(json.dumps({'records':records,'cameras':cameras,'forest_scale':[2.65,2.25,1.48],'static_titans':True},indent=2))
# save complete 3D scene only once, exact actual source
cam.location=cameras[0][0];cam.rotation_euler=(Vector(cameras[0][1])-cam.location).to_track_quat('-Z','Y').to_euler();camd.lens=cameras[0][2];bpy.ops.wm.save_as_mainfile(filepath=str(P/'Unified-Violet-World.blend'),compress=True)
frames=[]
for j,(xyz,target,lens) in enumerate(cameras):
 cam.location=xyz;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();camd.lens=lens;s.render.filepath=str(OUT/f'Unified-{j}.png');t=time.time();bpy.ops.render.render(write_still=True);frames.append({'file':f'Unified-{j}.png','seconds':time.time()-t,'sha256':hashlib.sha256(Path(s.render.filepath).read_bytes()).hexdigest(),'camera':xyz,'target':target});print('FRAME DONE',frames[-1],flush=True)
 if os.environ.get('FUSION_PREVIEW')=='1':break
(P/'render-receipt.json').write_text(json.dumps({'device':s.cycles.device,'frames':frames,'records':records,'blend_sha256':hashlib.sha256((P/'Unified-Violet-World.blend').read_bytes()).hexdigest()},indent=2))
