import bpy,sys,json,hashlib,math
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
args=sys.argv[sys.argv.index('--')+1:];src=Path(args[0]);out=Path(args[1]);out.mkdir(exist_ok=True,parents=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(src.resolve()))
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH'];assert meshes
verts=sum(len(o.data.vertices) for o in meshes);tri=bad=degen=0
for o in meshes:
 o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles)
 for v in o.data.vertices:bad+=not all(math.isfinite(f) for f in v.co)
 for f in o.data.loop_triangles:
  a,b,c=(o.data.vertices[i].co for i in f.vertices);degen+=((b-a).cross(c-a).length_squared<1e-24)
pts=[o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box];mn=Vector([min(p[i] for p in pts) for i in range(3)]);mx=Vector([max(p[i] for p in pts) for i in range(3)])
if len(args)>2 and args[2] != '-': base=json.loads(Path(args[2]).read_text());center=Vector(base['center']);scale=base['scale']
else: center=(mn+mx)/2;scale=max(mx-mn)
assert scale>0 and verts>100 and tri>100 and bad==0
materials=[]
for m in bpy.data.materials:
 if m.users and m.node_tree:
  for n in m.node_tree.nodes:
   if n.type=='TEX_IMAGE' and n.image:materials.append({'name':m.name,'texture':n.image.name,'size':list(n.image.size)})
stats={'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'bytes':src.stat().st_size,'meshes':len(meshes),'vertices':verts,'triangles':tri,'nonfinite':bad,'degenerate_triangles':degen,'center':list(center),'scale':scale,'bounds_min':list(mn),'bounds_max':list(mx),'textures':materials,'uv_meshes':sum(bool(o.data.uv_layers) for o in meshes)}
(out/'geometry.json').write_text(json.dumps(stats,indent=2));print('GEOMETRY',stats,flush=True)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.use_denoising=False;s.cycles.seed=6617
s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.film_transparent=True
s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.56,.57,.59,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.6
lights=[]
for off,power,col in [((-2,-3,3),1050,(1,.93,.85)),((2,-1,2),900,(.80,.90,1)),((0,3,3),850,(.90,.96,1))]:
 bpy.ops.object.light_add(type='AREA',location=center+Vector(off)*scale);o=bpy.context.object;o.data.energy=power*scale*scale;o.data.size=scale*2.5;o.data.color=col;o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler();lights.append((o,Vector(off)*scale))
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';s.camera=cam
# Camera-relative light rig ensures readable back and both sides with identical transform in A/B.
from mathutils import Matrix
views=[('front',.0,.08,1.24,(0,0,0)),('front-quarter',.50,.11,1.24,(0,0,0)),('right',1.57,.08,1.24,(0,0,0)),('back',pi,.08,1.24,(0,0,0)),('left',4.71,.08,1.24,(0,0,0)),('head-shoulders',.22,.12,.49,(0,0,.28)),('temple-macro',0,.045,.50,(0,0,-.02)),('rear-root-macro',pi-.42,.11,.64,(0,0,-.14)),('top',-.45,1.18,1.32,(0,0,0))]
if len(args)>3 and args[3]=='preview':views=views[:2]
if len(args)>3 and args[3]=='far':
 s.cycles.samples=12;s.render.resolution_x=s.render.resolution_y=384;views=[('front',0,.08,2.25,(0,0,0)),('quarter',.55,.08,2.25,(0,0,0)),('back',pi,.08,2.25,(0,0,0))]
for name,a,e,zoom,off in views:
 target=center+Vector(off)*scale
 cam.data.ortho_scale=scale*zoom;cam.location=target+Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))*scale*4;cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
 q=Matrix.Rotation(a,3,'Z')
 for o,v in lights:o.location=center+q@v;o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
 s.render.filepath=str((out/(name+'.png')).resolve());bpy.ops.render.render(write_still=True)
print('AUDIT_OK',flush=True)
