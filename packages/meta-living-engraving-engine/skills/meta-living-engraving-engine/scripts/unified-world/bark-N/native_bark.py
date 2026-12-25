"""Original path-local bark PBR in Blender; exact all previous mesh geometry and ground contacts."""
import bpy,math,json,hashlib,struct,os,sys
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np
q=json.load(open('../terrain-M/seed-9041/terrain-config.json'));orig=json.load(open('../compact-paths/canopy-paths.json'));env=json.load(open('../environment-final/environment.json'));s=bpy.context.scene
def snapshot():
 h=hashlib.sha256();objects=0;verts=0;faces=0
 for o in sorted(s.objects,key=lambda x:x.name):
  if o.type!='MESH':continue
  h.update(o.name.encode());h.update(struct.pack('<16f',*[x for row in o.matrix_world for x in row]));v=np.empty(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',v);h.update(v.tobytes());i=np.empty(len(o.data.loops),np.int32);o.data.loops.foreach_get('vertex_index',i);h.update(i.tobytes());pol=np.empty(len(o.data.polygons),np.int32);o.data.polygons.foreach_get('loop_total',pol);h.update(pol.tobytes());objects+=1;verts+=len(o.data.vertices);faces+=len(o.data.polygons)
 return {'sha256':h.hexdigest(),'objects':objects,'vertices':verts,'faces':faces}
before=snapshot()
def coords(records,scale):
 out=[]
 for r in records:
  if r[0]=='generic':_,p,rr,n,phase,rough=r
  elif r[0]=='branch':
   _,a,b,bend,k,rad,n,phase=r;ts=np.linspace(0,1,k);p=[[a[j]*(1-t)+b[j]*t+bend[j]*math.sin(math.pi*t) for j in range(3)] for t in ts];rr=[rad*(1-.88*i/(k-1))**.83 for i in range(k)];rough=.13
  else:raise ValueError('nonwood record')
  seed=math.sin(phase*13.177+p[0][0]*2.017+p[0][1]*.413);ox=seed*4.1;oy=math.cos(seed*4.17)*3.3;oz=math.sin(seed*7.9)*3.9;arc=0
  for j,(a,rad) in enumerate(zip(p,rr)):
   if j:arc+=math.dist(a,p[j-1])*scale
   for k in range(n):
    t=k*math.tau/n;w=rad*(1+rough*(math.sin(t*3+phase+j*.88)+.45*math.cos(t*5-j*.63)))
    out.extend([w*math.cos(t)*scale+ox,w*math.sin(t)*scale+oy,arc+oz])
 return out
wood=bpy.data.objects['Gnarled tree 0'].data.materials[0];mat=wood.copy();mat.name='N twisted bark | anisotropic fissures and wet cork';mat.use_nodes=True;nodes=mat.node_tree.nodes;links=mat.node_tree.links;nodes.clear()
def node(kind,name):
 n=nodes.new(kind);n.label=name;return n
def vm(op,a,b=None):
 n=node('ShaderNodeVectorMath',op);n.operation=op;links.new(a,n.inputs[0])
 if b is not None:
  if hasattr(b,'node'):links.new(b,n.inputs[1])
  else:n.inputs[1].default_value=b
 return n.outputs[0]
def mathn(op,a,b=None):
 n=node('ShaderNodeMath',op);n.operation=op
 for j,k in enumerate([a,b]):
  if k is None:continue
  if hasattr(k,'node'):links.new(k,n.inputs[j])
  else:n.inputs[j].default_value=k
 return n.outputs[0]
def noise(P,scale,shift=(0,0,0),detail=2):
 v=vm('MULTIPLY',P,scale);v=vm('ADD',v,shift);n=node('ShaderNodeTexNoise','Nonperiodic volume grain');n.inputs['Scale'].default_value=1;n.inputs['Detail'].default_value=detail;n.inputs['Roughness'].default_value=.63;links.new(v,n.inputs['Vector']);return n.outputs['Fac'],n.outputs['Color']
def maprange(x,a,b,c,d):
 n=node('ShaderNodeMapRange','Clamped continuous remap');n.clamp=True;n.interpolation_type='SMOOTHERSTEP';links.new(x,n.inputs['Value']);n.inputs['From Min'].default_value=a;n.inputs['From Max'].default_value=b;n.inputs['To Min'].default_value=c;n.inputs['To Max'].default_value=d;return n.outputs[0]
def groove(x,w):
 v=mathn('ABSOLUTE',mathn('SUBTRACT',x,.5));return maprange(v,w,w*3.6,1,0)
attr=node('ShaderNodeAttribute','Actual tube ring + arclength data');attr.attribute_name='bark_path';P=attr.outputs['Vector']
_,warp=noise(P,(1.7,1.7,.29),(1.3,7.1,2.9),2);war=vm('SUBTRACT',warp,(.5,.5,.5));war=vm('MULTIPLY',war,(.24,.24,0));Q=vm('ADD',P,war)
broad,_=noise(Q,(3.8,3.8,.40),detail=3);slab,_=noise(Q,(8.1,8.1,.93),(5.2,1.8,2.3),detail=2);plate,_=noise(Q,(5.3,5.3,2.9),(2.3,8.7,4.9),detail=2);fine,_=noise(Q,(24,24,2.4),(12,3,1),detail=2);micro,_=noise(Q,(40,40,7.7),detail=2)
f1=groove(slab,.037);f2=groove(fine,.028);cross=mathn('MULTIPLY',groove(plate,.024),maprange(broad,.32,.68,0,1))
height=mathn('ADD',mathn('MULTIPLY',broad,.037),mathn('MULTIPLY',slab,.025));height=mathn('SUBTRACT',height,mathn('MULTIPLY',f1,.021));height=mathn('SUBTRACT',height,mathn('MULTIPLY',cross,.016));height=mathn('SUBTRACT',height,mathn('MULTIPLY',f2,.009));height=mathn('ADD',height,mathn('MULTIPLY',micro,.005))
cavity=mathn('ADD',mathn('MULTIPLY',f1,.56),mathn('MULTIPLY',cross,.45));cavity=mathn('ADD',cavity,mathn('MULTIPLY',f2,.26));cavity=maprange(cavity,0,.87,1,.42)
color=node('ShaderNodeValToRGB','Natural charcoal / umber wood');color.color_ramp.elements[0].color=(.034,.024,.032,1);color.color_ramp.elements[1].color=(.115,.079,.085,1);color.color_ramp.elements.new(.55).color=(.071,.046,.051,1);links.new(mathn('ADD',mathn('MULTIPLY',broad,.58),mathn('MULTIPLY',slab,.42)),color.inputs[0]);mult=node('ShaderNodeMixRGB','Fissure occlusion');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1;links.new(color.outputs[0],mult.inputs[1]);links.new(cavity,mult.inputs[2])
wet,_=noise(P,(2.6,2.6,.43),(21,5,6),detail=2);rough=maprange(wet,.52,.81,.92,.47)
bump=node('ShaderNodeBump','Real differential bark surface relief');bump.inputs['Strength'].default_value=.86;bump.inputs['Distance'].default_value=.35;links.new(height,bump.inputs['Height'])
bs=node('ShaderNodeBsdfPrincipled','Organic dielectric bark');links.new(mult.outputs[0],bs.inputs['Base Color']);links.new(rough,bs.inputs['Roughness']);links.new(bump.outputs['Normal'],bs.inputs['Normal']);bs.inputs['Metallic'].default_value=0;bs.inputs['Specular IOR Level'].default_value=.34
out=node('ShaderNodeOutputMaterial','Output');links.new(bs.outputs[0],out.inputs['Surface'])
targets=[]
for o in s.objects:
 if o.type!='MESH' or not o.data.materials or o.data.materials[0]!=wood:continue
 if o.name in orig:a=coords(orig[o.name],2.13)
 elif o.name in env['path_records']:a=coords(env['path_records'][o.name],1)
 elif o.name=='M exposed roots':
  a=[]
  for path in q['roots']:
   arc=0;ox=math.sin(path[0][0]*2.01+path[0][1]*.43)*4.1;oy=math.cos(ox*1.83)*3.3;oz=math.sin(ox*2.7)*3.9
   for j,(x,y,z,r) in enumerate(path):
    if j:arc+=math.dist(path[j][:3],path[j-1][:3])
    for k in range(8):
     t=k*math.pi/4;w=r*(1+.13*math.sin(3*t+j));a.extend([w*math.cos(t)+ox,w*math.sin(t)+oy,arc+oz])
 else:continue
 assert len(a)==len(o.data.vertices)*3,(o.name,len(a),len(o.data.vertices))
 at=o.data.attributes.new('bark_path','FLOAT_VECTOR','POINT');at.data.foreach_set('vector',a);o.data.materials[0]=mat;targets.append([o.name,len(o.data.vertices)])
# Physical Cycles gives actual geometric contact shadows. Local root/stone mask supplements only ambient soil response, exact domain.
terrain=bpy.data.objects['M eroded terrain'];oldsoil=terrain.data.materials[0];soil=oldsoil.copy();soil.name='N eroded soil contact response';terrain.data.materials[0]=soil;mask=np.fromfile('contact-mask.bin',dtype=np.uint8).astype(float).reshape(324,288)/255
def sample(x,y):
 gx=max(0,min(287.9999,(x+49)/98*288-.5));gy=max(0,min(323.9999,(y+25)/110*324-.5));i,j=int(gx),int(gy);u,v=gx-i,gy-j;ii,jj=min(i+1,287),min(j+1,323);return (1-u)*(1-v)*mask[j,i]+u*(1-v)*mask[j,ii]+(1-u)*v*mask[jj,i]+u*v*mask[jj,ii]
at=terrain.data.attributes.new('root_contact','FLOAT','POINT');at.data.foreach_set('value',[sample(v.co.x,v.co.y) for v in terrain.data.vertices]);n=soil.node_tree.nodes;l=soil.node_tree.links;p=n.get('Principled BSDF');old=p.inputs['Base Color'].links[0].from_socket;attr=n.new('ShaderNodeAttribute');attr.attribute_name='root_contact';mix=n.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.36;l.new(old,mix.inputs[1]);l.new(attr.outputs['Fac'],mix.inputs[2]);l.new(mix.outputs[0],p.inputs['Base Color'])
after=snapshot();assert before==after,(before,after)
# Independent actual terrain mesh contact rays retained exactly.
tv=[terrain.matrix_world@v.co for v in terrain.data.vertices];tf=[tuple(x.vertices) for x in terrain.data.polygons];tb=BVHTree.FromPolygons(tv,tf,all_triangles=True);contacts=[]
for name,lo,hi in q['boxes']:
 vals=[]
 for x,y in [((lo[0]+hi[0])/2,(lo[1]+hi[1])/2),(lo[0]+.18,lo[1]+.18),(hi[0]-.18,lo[1]+.18),(lo[0]+.18,hi[1]-.18),(hi[0]-.18,hi[1]-.18)]:
  w,_,_,_=tb.ray_cast(Vector((x,y,15)),Vector((0,0,-1)),30);assert w;vals.append(w.z-lo[2])
 assert min(vals)>-.04 and max(vals)<.12;contacts.append([name,min(vals),max(vals)])
proof={'geometry_before':before,'geometry_after':after,'wood_meshes':targets,'wood_vertices':sum(v for _,v in targets),'contact_rays':contacts,'native_cpu':True,'no_geometry_change':True};Path('native-bark-proof.json').write_text(json.dumps(proof,indent=2));print('NATIVE EXACT',proof,flush=True)
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.resolution_x=960;s.render.resolution_y=585;s.render.resolution_percentage=80;s.render.image_settings.file_format='PNG';cam=s.camera
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Bark-N-native.blend').resolve()),compress=True)
# Same real actual camera and fixed lighting in old/new for macro; a scene view from the previous authored route.
cams=[((1.7,-7,2.0),(-3.7,3.4,.25),29),((-17.1,-14.2,2.25),(-19.7,-12.05,2.0),38)]
for i,(p,t,lens) in enumerate(cams):
 cam.location=p;cam.rotation_euler=(Vector(t)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens;s.render.filepath=str(Path('N-native-'+str(i)+'-raw.png').resolve());bpy.ops.render.render(write_still=True)
# actual baseline same camera, only intended woody and soil material restored; old geometry untouched.
for name,_ in targets:bpy.data.objects[name].data.materials[0]=wood
terrain.data.materials[0]=oldsoil
cam.location=cams[1][0];cam.rotation_euler=(Vector(cams[1][1])-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=cams[1][2];s.render.filepath=str(Path('N-native-old-raw.png').resolve());bpy.ops.render.render(write_still=True)
