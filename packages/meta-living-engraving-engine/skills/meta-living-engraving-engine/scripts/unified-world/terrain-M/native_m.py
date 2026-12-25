import bpy,math,json,sys,os
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0,str(Path(__file__).parent))
from enrich import surface,roadx
q=json.load(open('seed-9041/terrain-config.json'));g=q['grid'];n=g['N'];nx=n*g['NX'];ny=n*g['NY'];H=q['height_samples'];dx=g['SX']/n;dy=g['SY']/n;s=bpy.context.scene
def mesh(name,p,f,mat,smooth=True):
 m=bpy.data.meshes.new(name);m.from_pydata(p,[],f);m.update();o=bpy.data.objects.new(name,m);s.collection.objects.link(o);m.materials.append(mat)
 if smooth:m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
 return o
old=bpy.data.objects['Eroded living terrain'];mat=old.data.materials[0];bpy.data.objects.remove(old,do_unlink=True)
p=[(g['X0']+i*dx,g['Y0']+j*dy,H[j*(nx+1)+i]) for j in range(ny+1) for i in range(nx+1)];f=[]
for j in range(ny):
 for i in range(nx):
  a=j*(nx+1)+i;b=a+1;c=b+nx+1;d=a+nx+1;f.extend([(a,b,c),(a,c,d)])
terrain=mesh('M eroded terrain',p,f,mat);tb=BVHTree.FromPolygons([Vector(x) for x in p],f,all_triangles=True)
road=bpy.data.objects['Connected lane'];rmat=road.data.materials[0];bpy.data.objects.remove(road,do_unlink=True);p=[];f=[]
for j in range(440):
 y=-21+j*.2;x=roadx(y);w=1.62+.26*math.sin(y*.29)+.19*math.sin(y*1.8)+.14*math.sin(y*3.73)
 for i in range(11):
  a=x+(i/5-1)*w+(.20*math.sin(y*1.7+i*1.2)+.08*math.sin(y*4.7) if i in [0,10] else 0);p.append((a,y,surface(q,a,y)+.045+.009*math.sin(y*4+i)))
for j in range(439):
 for i in range(10):
  a=j*11+i;f.extend([(a,a+1,a+12),(a,a+12,a+11)])
# No second road surface: blend the material on the actual terrain with a continuous interpolated vertex mask.
a=terrain.data.attributes.new('trail_mask','FLOAT','POINT')
for i,v in enumerate(terrain.data.vertices):
 x,y,z=v.co;d=abs(x-roadx(y));edge=1.7+.27*math.sin(y*.29)+.16*math.sin(y*1.37);t=max(0,min(1,(d-edge+.48)/1.30));a.data[i].value=(1-t*t*(3-2*t))*.8
nodes=mat.node_tree.nodes;links=mat.node_tree.links;principled=nodes.get('Principled BSDF');orig=principled.inputs['Base Color'].links[0].from_socket
at=nodes.new('ShaderNodeAttribute');at.attribute_name='trail_mask';mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MIX';mix.inputs[2].default_value=(.084,.064,.073,1);links.new(at.outputs['Fac'],mix.inputs[0]);links.new(orig,mix.inputs[1]);links.new(mix.outputs[0],principled.inputs['Base Color'])
for o in s.objects:
 if o.type=='LIGHT' and o.name.startswith('Road lantern'):o.location.z=surface(q,o.location.x,o.location.y)+1.76
 if o.type=='MESH' and o.data.materials and ('lane lamps' in o.data.materials[0].name or 'lantern cores' in o.data.materials[0].name):
  # unchanged lamp shape, new local earth level; relative height preserved from old mesh by actual old scene lamp offset
  o.location.z=surface(q,o.location.x,o.location.y)+(1.75 if 'lantern cores' in o.data.materials[0].name else .825)
rockmat=mat.copy();rockmat.name='Angular slate and eroded stone';ramp=next((x for x in rockmat.node_tree.nodes if x.type=='VALTORGB'),None)
if ramp:
 for e,c in zip(ramp.color_ramp.elements,[(.047,.033,.055,1),(.105,.082,.092,1),(.19,.155,.18,1)]):e.color=c
protos=[]
for j,a in enumerate(q['rock_shapes']):
 N=a['n'];R=a['rings'];p=[(0,0,a['profile'])];f=[]
 for k in range(1,R):
  th=math.pi*k/R
  for i in range(N):
   t=math.tau*i/N;r=1+a['rough']*(math.sin(3*t+a['phase'])*math.sin(th)+.45*math.cos(5*t-th*2+a['phase']));p.append((r*math.sin(th)*math.cos(t),-r*math.sin(th)*math.sin(t),r*math.cos(th)*a['profile']))
 bottom=len(p);p.append((0,0,-a['profile']))
 for i in range(N):
  j=(i+1)%N;f.append((0,1+j,1+i))
  for k in range(R-2):
   a0=1+k*N+i;b=1+k*N+j;c=b+N;d=a0+N;f.extend([(a0,b,d),(b,c,d)])
  f.append((bottom,1+(R-2)*N+i,1+(R-2)*N+j))
 o=mesh('M rock prototype '+str(j),p,f,rockmat);protos.append(o.data);bpy.data.objects.remove(o,do_unlink=True)
new=[]
for j,a in enumerate(q['rocks']):
 o=bpy.data.objects.new('M stone '+str(j),protos[a['shape']]);s.collection.objects.link(o);o.location=a['p'];o.scale=a['scale'];o.rotation_euler.z=-a['angle'];new.append(o)
wood=bpy.data.objects['Gnarled tree 0'].data.materials[0];p=[];f=[]
for path in q['roots']:
 base=len(p)
 for j,(x,y,z,r) in enumerate(path):
  a=path[max(j-1,0)];b=path[min(j+1,len(path)-1)];direction=Vector((b[0]-a[0],b[1]-a[1],b[2]-a[2])).normalized();u=direction.cross(Vector((0,0,1))).normalized();v=direction.cross(u)
  for i in range(8):
   t=i*math.pi/4;w=r*(1+.13*math.sin(3*t+j));p.append(Vector((x,y,z))+w*(u*math.cos(t)+v*math.sin(t)))
 for j in range(len(path)-1):
  for i in range(8):
   a=base+j*8+i;b=base+j*8+(i+1)%8;c=b+8;d=a+8;f.extend([(a,b,c),(a,c,d)])
new.append(mesh('M exposed roots',p,f,wood))
leaf=mesh('M leaf prototype',[(-1,0,0),(0,.36,.24),(1,0,0),(0,-.35,.16)],[(0,1,2),(0,2,3)],wood);lm=leaf.data;bpy.data.objects.remove(leaf,do_unlink=True)
for j,a in enumerate(q['litter']):
 o=bpy.data.objects.new('M leaf '+str(j),lm);s.collection.objects.link(o);o.location=a['p'];o.scale=(a['scale'],a['scale'],a['scale']*.6);o.rotation_euler.z=-a['angle']
bpy.context.view_layer.update()
def md(objs):
 v=[];f=[]
 for o in objs:
  if o.type!='MESH':continue
  a=len(v);v.extend([o.matrix_world@p.co for p in o.data.vertices]);f.extend([[a+x for x in q.vertices] for q in o.data.polygons])
 return v,f
def box(v):return [[min(x[i] for x in v) for i in range(3)],[max(x[i] for x in v) for i in range(3)]]
def aabb(a,b):return all(a[0][i]<=b[1][i] and b[0][i]<=a[1][i] for i in range(3))
assets=[];contacts=[]
for name,lo,hi in q['boxes']:
 par=bpy.data.objects['ASSET '+name];v,f=md(par.children_recursive);assets.append((name,box(v),BVHTree.FromPolygons(v,f,all_triangles=True)))
 zs=[]
 for x,y in [((lo[0]+hi[0])/2,(lo[1]+hi[1])/2),(lo[0]+.18,lo[1]+.18),(hi[0]-.18,lo[1]+.18),(lo[0]+.18,hi[1]-.18),(hi[0]-.18,hi[1]-.18)]:
  v,_,_,_=tb.ray_cast(Vector((x,y,15)),Vector((0,0,-1)),30);assert v;zs.append(v.z-lo[2])
 contacts.append([name,min(zs),max(zs)])
hits=[];tested=0
for o in new:
 v,f=md([o]);b=box(v)
 for a in assets:
  if aabb(b,a[1]):
   tested+=1;k=BVHTree.FromPolygons(v,f,all_triangles=True).overlap(a[2])
   if k:hits.append([o.name,a[0],len(k)])
assert not hits,hits
assert all(-.04<=x[1] and x[2]<.12 for x in contacts),contacts
proof={'contacts':contacts,'actual_root_rock_hard_bvh_checks':tested,'intersections':hits,'triangles':len(terrain.data.polygons),'rocks':len(q['rocks']),'roots':len(q['roots']),'litter':len(q['litter'])};Path('native-proof.json').write_text(json.dumps(proof,indent=2));print('NATIVE',proof,flush=True)
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.resolution_x=960;s.render.resolution_y=585;s.render.resolution_percentage=80;s.render.image_settings.file_format='PNG';cam=s.camera
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Terrain-M-native.blend').resolve()),compress=True)
for i,(p,t) in enumerate([((1.7,-7,2.0),(-3.7,3.4,.25)),((2,-4,12),(-.5,9,0))]):
 cam.location=p;cam.rotation_euler=(Vector(t)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=29;s.render.filepath=str(Path('M-native-'+str(i)+'-raw.png').resolve());bpy.ops.render.render(write_still=True)
