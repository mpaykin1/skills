import bpy,sys,json,math,hashlib,struct
from pathlib import Path
from mathutils import Matrix
P=Path(__file__).resolve().parent;sys.path.insert(0,str(P));import vehicles,rolling
from mesh import to_blender
bpy.ops.wm.read_factory_settings(use_empty=True)
specs=json.loads((P/'cars.json').read_text());rows=[]
def check(model,name):
 obj,slots=model.build(name);m=obj.data;m.calc_loop_triangles();bounds=[[min(p[k]for p in model.v)for k in range(3)],[max(p[k]for p in model.v)for k in range(3)]]
 assert all(math.isfinite(x) for p in model.v for x in p)
 assert all(0<=i<len(model.v)for f in model.f for i in f)
 assert len(m.uv_layers.active.data)==len(m.loops) and len(m.loop_triangles)>0
 sha=hashlib.sha256()
 for v in model.v:sha.update(struct.pack('<3d',*v))
 for face in model.f:sha.update(struct.pack('<I',len(face)));sha.update(struct.pack('<'+'I'*len(face),*face))
 for v in model.uv:
  for x,y in v:sha.update(struct.pack('<2d',x,y))
 count=0;areas=[]
 for tri in m.loop_triangles:
  vs=[m.vertices[i].co.copy() for i in tri.vertices]
  area=(vs[1]-vs[0]).cross(vs[2]-vs[0]).length*.5;areas.append(area);count+=area<=1e-12
 r={'verts':len(m.vertices),'polygons':len(m.polygons),'triangles':len(m.loop_triangles),'uvCorners':len(m.loops),'materials':len(slots),'bounds':bounds,'degenerateTriangles':count,'sourceExporterThreshold':5e-11,'sourceExportedTriangles':sum(t.area>=5e-11 for t in m.loop_triangles),'sourceExporterPruned':sum(t.area<5e-11 for t in m.loop_triangles),'smallestPositiveArea':min((x for x in areas if x>1e-12),default=0),'sourceArraySHA':sha.hexdigest()}
 return r,obj
for i,spec in enumerate(specs):
 name=spec['id'];shell=vehicles.body(spec,i)
 # Native original Blender source construction, not display/render proof.
 parts={'body':shell,'wipers':shell.wipers,'wheel':vehicles.wheel(spec),'brake':vehicles.caliper(spec),'wheel_far':rolling.silhouette(spec),'brake_lite':rolling.caliper(spec,True)}
 rr={};objs={}
 for k,part in parts.items():
  rr[k],objs[k]=check(part,name+'_'+k)
 wheel=rr['wheel']['bounds'];r=spec['radius'];rr['wheelGroundClearance']=wheel[0][1]+r
 # Actual source four wheel placement convention, each wheel reused not four duplicate geometry copies.
 centers=[[side*spec['track']*.5,r,axle*spec['wheelbase']*.5]for side in [-1,1]for axle in [-1,1]]
 rr['wheelCenters']=centers;rr['observedWheelBounds']=[min(c[0]+wheel[0][0]for c in centers),max(c[0]+wheel[1][0]for c in centers)]
 if i==0:
  repeat,_=check(vehicles.body(spec,i),'repeat-proof');assert repeat['sourceArraySHA']==rr['body']['sourceArraySHA'];rr['repeatExactBodyArrays']=True;bpy.data.objects.remove(_,do_unlink=True)
  # Private exact structural source scene: preserve original meshes and wheel/brake/wiper separate.
  for k,obj in list(objs.items()):
   if k in ['wheel_far','brake_lite']:bpy.data.objects.remove(obj,do_unlink=True)
  for k in ['wheel','brake']:
   obj=objs[k];obj.location=to_blender(centers[0]);obj.rotation_euler.z=math.pi
   for center in centers[1:]:
    cp=obj.copy();cp.data=obj.data;cp.location=to_blender(center);cp.rotation_euler.z=math.pi if center[0]<0 else 0;bpy.context.collection.objects.link(cp)
  if '--no-export' not in sys.argv:bpy.ops.wm.save_as_mainfile(filepath=str(P/'OriginalVehicle-CPU.blend'))
  # GLB structural derivative. No source artwork atlas, no licensed 3rd-party assets, no motion authored.
  if '--no-export' not in sys.argv:bpy.ops.export_scene.gltf(filepath=str(P/'OriginalVehicle-CPU.glb'),export_format='GLB',export_materials='EXPORT')
 for obj in list(bpy.data.objects):bpy.data.objects.remove(obj,do_unlink=True)
 rows.append({'id':name,'sourceOriginal':True,'parts':rr})
 print('model',name,'triangles',[(k,v['triangles'],v['degenerateTriangles'])for k,v in rr.items()if isinstance(v,dict)and 'triangles'in v], 'wheelGround',rr['wheelGroundClearance'],flush=True)
(P/'vehicle-source-cpu-receipt.json').write_text(json.dumps({'source':'Initial Midnight MIT original procedural mesh code','blender':bpy.app.version_string,'families':rows,'scope':'CPU geometry; original source art atlas/material shader, actual runtime motion, collision and physical-device native visual not verified; no new art claim'},indent=2))
