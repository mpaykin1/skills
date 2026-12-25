"""Apply the verified new analytic environment to the same original continuous asset scene."""
import bpy,json,math,time,hashlib,os
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=Path(os.environ.get('FUSION_DIR',str(Path(__file__).parent)));s=bpy.context.scene;out=Path(os.environ.get('FUSION_OUT',str(P)));envpath=Path(os.environ.get('FUSION_ENV',str(P/'environment-final/environment.json')));layoutpath=Path(os.environ.get('FUSION_LAYOUT',str(P/'world-layout-final.json')))
l=json.load(open(layoutpath));e=json.load(open(envpath));phase=e['phase'];bumps=e['bumps'];treepads=e['treepads'];boxes=[(x['name'],*x['bounds']) for x in l['records']]
from math import sin,cos,pi,exp
def smooth(a,b,t):t=max(0,min(1,(t-a)/(b-a)));return t*t*(3-2*t)
def roadx(y):return .45*sin(y*.13)+5.4*exp(-((y-24)/9)**2)-5.8*exp(-((y-44)/8)**2)+9.7*exp(-((y-66)/10)**2)
def terrain(x,y):
 z=.72*sin(.16*x+.19*y+phase[0])+.48*cos(.28*y-.09*x+phase[1])+.25*sin(.49*x+.38*y+phase[2])+.18*cos(.92*x-.57*y+phase[3])+.095*sin(1.73*x+1.34*y+phase[4])
 for cx,cy,sz,a,asp in bumps:
  d=((x-cx)/sz)**2+((y-cy)/(sz*asp))**2
  if d<12:z+=a*exp(-d)
 lane=.19*sin(y*.14+phase[5])+.09*cos(y*.38+phase[6]);d=abs(x-roadx(y));q=1-smooth(2.25,6.8,d);z=z*(1-q)+lane*q
 for x0,y0,z0 in treepads:
  d=math.hypot(x-x0,y-y0);w=1-smooth(1.25,3,d);z=z*(1-w)+(z0-.035)*w
 # Hard footprint/pad priority: no neighbouring taller/lower pad may blend into an occupied footprint.
 for _,lo,hi in boxes:
  dx=max(lo[0]-x,x-hi[0],0);dy=max(lo[1]-y,y-hi[1],0)
  if math.hypot(dx,dy)<=.55:return lo[2]+.04
 for _,lo,hi in boxes:
  dx=max(lo[0]-x,x-hi[0],0);dy=max(lo[1]-y,y-hi[1],0);d=math.hypot(dx,dy);w=1-smooth(.55,2.5,d);z=z*(1-w)+(lo[2]+.04)*w
 return z
def geom(g,mat):
 p=g['p'];i=g['i'];mesh=bpy.data.meshes.new(g['name']);mesh.from_pydata(list(zip(p[0::3],p[1::3],p[2::3])),[],list(zip(i[0::3],i[1::3],i[2::3])));mesh.update();o=bpy.data.objects.new(g['name'],mesh);s.collection.objects.link(o);o.data.materials.append(mat);mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons));return o
def soil_material(name,cols):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;links=m.node_tree.links;p=n.get('Principled BSDF');p.inputs['Roughness'].default_value=.93
 coord=n.new('ShaderNodeTexCoord');noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1.6;noise.inputs['Detail'].default_value=6;links.new(coord.outputs['Object'],noise.inputs['Vector'])
 ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*cols[0],1);ramp.color_ramp.elements[1].color=(*cols[2],1);v=ramp.color_ramp.elements.new(.48);v.color=(*cols[1],1);links.new(noise.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs[0],p.inputs['Base Color'])
 micro=n.new('ShaderNodeTexNoise');micro.inputs['Scale'].default_value=18;micro.inputs['Detail'].default_value=4;links.new(coord.outputs['Object'],micro.inputs['Vector']);b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.55;b.inputs['Distance'].default_value=.20;links.new(micro.outputs['Fac'],b.inputs['Height']);links.new(b.outputs['Normal'],p.inputs['Normal']);return m
old=bpy.data.objects.get('Undulating forest floor');bpy.data.objects.remove(old,do_unlink=True)
soil=soil_material('Rugged dark clay, moss and eroded stone',[(.026,.018,.024),(.064,.046,.057),(.11,.085,.097)]);terrain_obj=geom(e['terrain'],soil)
road=bpy.data.objects['Connected lane'];verts=road.data.vertices
for j in range(260):
 y=-21+j*.34;x=roadx(y);w=1.85+.32*sin(y*.29)+.21*sin(y*1.8)
 for i in range(7):
  a=x+(i/3-1)*w+(.12*sin(y*1.7+i*1.2) if i in [0,6] else 0);verts[j*7+i].co=(a,y,terrain(a,y)+.055+.012*sin(y*4+i))
road.data.update();road.data.materials.clear();road.data.materials.append(soil_material('Uneven worn muddy path',[(.042,.029,.041),(.079,.057,.069),(.12,.087,.095)]))
for o in s.objects:
 if o.type=='LIGHT' and o.name.startswith('Road lantern'):
  o.location.z=terrain(o.location.x,o.location.y)+1.76
 # old actual lamp poles/cores geometry were in same scene, adjust all small primitive lane lamp components by current height difference.
 if o.type=='MESH' and (o.name.startswith('Cylinder') or o.name.startswith('Cube')) and o.data.materials and ('lane lamps' in o.data.materials[0].name or 'lantern cores' in o.data.materials[0].name):
  x,y=o.location.x,o.location.y;X=x/2.65;Y=y/2.25;oldz=1.48*(.095*sin(X*.64+Y*.48)+.12*cos(Y*.75)+.065*sin(X*1.65-Y*.9));o.location.z+=terrain(x,y)-oldz
mwood=bpy.data.objects['Gnarled tree 0'].data.materials[0];mvine=bpy.data.objects['Aerial roots 0'].data.materials[0];weaves=[]
for g in e['groups']:weaves.append(geom(g,mwood if g['kind']=='wood' else mvine))
bpy.context.view_layer.update()
def meshdata(objs):
 v=[];f=[]
 for o in objs:
  if o.type!='MESH':continue
  a=len(v);v.extend([o.matrix_world@p.co for p in o.data.vertices]);f.extend([[a+x for x in q.vertices] for q in o.data.polygons])
 return v,f
def box(v):return [[min(x[i] for x in v) for i in range(3)],[max(x[i] for x in v) for i in range(3)]]
def aabb(a,b):return all(a[0][i]<=b[1][i] and b[0][i]<=a[1][i] for i in range(3))
assets=[]
for r in l['records']:
 par=bpy.data.objects['ASSET '+r['name']];v,f=meshdata(par.children_recursive);assets.append((r['name'],box(v),BVHTree.FromPolygons(v,f,all_triangles=True,epsilon=0)))
hits=[];tested=0
for o in weaves:
 v,f=meshdata([o]);b=box(v);q=[a for a in assets if aabb(b,a[1])]
 if not q:continue
 t=BVHTree.FromPolygons(v,f,all_triangles=True,epsilon=0)
 for a in q:
  tested+=1;over=t.overlap(a[2])
  if over:hits.append([o.name,a[0],len(over)])
assert not hits,hits
# True sampled mesh terrain surface/asset ground checks: use actual BVH ray cast down at base corners/center.
tv,tf=meshdata([terrain_obj]);tb=BVHTree.FromPolygons(tv,tf,all_triangles=True,epsilon=0);contacts=[]
for a in l['records']:
 lo,hi=a['bounds'];points=[((lo[0]+hi[0])/2,(lo[1]+hi[1])/2),(lo[0]+.18,lo[1]+.18),(hi[0]-.18,lo[1]+.18),(lo[0]+.18,hi[1]-.18),(hi[0]-.18,hi[1]-.18)]
 errs=[]
 for x,y in points:
  q,n,i,d=tb.ray_cast(Vector((x,y,15)),Vector((0,0,-1)),30)
  if q is None:raise RuntimeError('terrain hole')
  errs.append(float(q.z-lo[2]))
 contacts.append([a['name'],min(errs),max(errs)])
assert all(-.04<=a[1] and a[2]<.12 for a in contacts),contacts
# reference-inspired openings and layered rim; original canopy/house/titan unchanged except environment layout.
for j,name in enumerate(['Lavender clearing behind giants','White violet opening']):
 if name in bpy.data.objects:bpy.data.objects[name].location=e['stats']['variant_light'][j]
# Camera more immersive and actual relief. Same continuous walkable road surrounding all prior assets.
l['environment']={'seed':e['seed'],'stats':e['stats'],'weave_asset_bvh_tested':tested,'weave_asset_intersections':hits,'asset_ground_samples':contacts,'terrain_sha256':hashlib.sha256(envpath.read_bytes()).hexdigest()}
(out/'world-layout-overgrown.json').write_text(json.dumps(l,indent=2));bpy.ops.wm.save_as_mainfile(filepath=str(out/'Unified-Violet-World-Overgrown.blend'),compress=True);print('ENVIRONMENT VERIFIED',json.dumps(l['environment']),flush=True)
