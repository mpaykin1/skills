import os
"""Conservative cross-asset BVH intersection clearance of the original unified layout."""
import bpy,json,math,time,hashlib
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
P=Path(os.environ.get('FUSION_DIR','.'));s=bpy.context.scene;l=json.load(open(P/'world-layout.json'));shift={'raised-gallery':-4.2,'twin-tower':3.9}
for r in l['records']:
 name=r['name'];d=shift.get(name,0)
 if d:
  bpy.data.objects['ASSET '+name].location.x+=d
  r['location'][0]+=d
  for b in r['bounds']:b[0]+=d
  for o in s.objects:
   if o.type=='LIGHT' and name in o.name:o.location.x+=d
bpy.context.view_layer.update()
def combined(objs):
 vs=[];fs=[]
 for o in objs:
  if o.type!='MESH':continue
  a=len(vs);vs.extend([o.matrix_world@v.co for v in o.data.vertices]);fs.extend([[a+x for x in p.vertices] for p in o.data.polygons])
 return vs,fs
def bounds(v):
 return [min(x[i] for x in v) for i in range(3)],[max(x[i] for x in v) for i in range(3)]
def aabb(a,b):return all(a[0][i]<=b[1][i] and b[0][i]<=a[1][i] for i in range(3))
assets=[]
for r in l['records']:
 par=bpy.data.objects['ASSET '+r['name']];v,f=combined(par.children_recursive);box=bounds(v);r['bounds']=box
 assets.append((r['name'],box,BVHTree.FromPolygons(v,f,all_triangles=True,epsilon=0)))
for i,a in enumerate(assets):
 for b in assets[i+1:]:
  assert not aabb(a[1],b[1]) or not a[2].overlap(b[2]),(a[0],b[0])
# Move only whole tree+root pairs, preserving every branch/filament and their attachment.
left={0,2,4,6,8,10};audit=[];offsets={}
for i in range(12):
 objs=[bpy.data.objects[f'Gnarled tree {i}'],bpy.data.objects[f'Aerial roots {i}']];v,f=combined(objs);direction=-1 if i in left else 1;orig=objs[0].location.x
 def hits(delta,dy=0):
  q=[p+Vector((delta,dy,0)) for p in v];box=bounds(q);candidates=[a for a in assets if aabb(box,a[1])]
  if not candidates:return []
  tree=BVHTree.FromPolygons(q,f,all_triangles=True,epsilon=0);return [(a[0],len(z)) for a in candidates if (z:=tree.overlap(a[2]))]
 initial=hits(0);delta=dy=0;remaining=initial
 candidates=sorted([(direction*x,y) for x in range(0,45,3) for y in range(-24,25,4)],key=lambda q:(q[0]**2+q[1]**2,.6*abs(q[1])))
 if remaining:
  for dx,ny in candidates:
   if dx==0 and ny==0:continue
   z=hits(dx,ny)
   if not z:delta,dy,remaining=dx,ny,z;break
 if remaining:raise RuntimeError(f'tree {i} still intersects {remaining}')
 for o in objs:o.location.x+=delta;o.location.y+=dy
 audit.append({'tree':i,'cross_intersections_initial':initial,'delta_x':delta,'delta_y':dy,'remaining':remaining});offsets[str(i)]=[orig+delta,dy]
 print('CLEAR',audit[-1],flush=True)
l['tree_offsets']=offsets;l['collision']={'asset_pairs':len(assets)*(len(assets)-1)//2,'tree_asset_pairs':12*len(assets),'tree_checks':audit,'all_cross_mesh_intersection_pairs_after':0,'method':'Blender BVHTree overlap of actual world triangles, distinct prior assets; own branch/tree connections retained'}
# change continuous road around the foundry titan instead of its bounding footprint.
def ground(x,y):
 X=x/2.65;Y=y/2.25;return 1.48*(.095*math.sin(X*.64+Y*.48)+.12*math.cos(Y*.75)+.065*math.sin(X*1.65-Y*.9))
def roadx(y):return .45*math.sin(y*.13)+5.4*math.exp(-((y-24)/9)**2)-5.8*math.exp(-((y-44)/8)**2)+9.7*math.exp(-((y-66)/10)**2)
road=bpy.data.objects['Connected lane'];verts=road.data.vertices
for j in range(260):
 y=-21+j*.34;x=roadx(y);w=2.1+.22*math.sin(y*.29)+.15*math.sin(y*1.8)
 for i in range(7):
  a=x+(i/3-1)*w+(.08*math.sin(y*1.7+i*1.2) if i in [0,6] else 0);verts[j*7+i].co=(a,y,ground(a,y)+.055+.012*math.sin(y*4+i))
road.data.update()
# Cool rim and gentle main fill for readable titan face and wooden window frames in real scene.
for name,energy in [('Titan face reveal',10500),('Wood titan face reveal',5600),('Subtle foreground moon',9300)]:
 if name in bpy.data.objects:bpy.data.objects[name].data.energy=energy
l['road_formula']='.45*sin(y*.13)+5.4*exp(-((y-24)/9)^2)-5.8*exp(-((y-44)/8)^2)+9.7*exp(-((y-66)/10)^2)'
(P/'world-layout-final.json').write_text(json.dumps(l,indent=2));bpy.context.view_layer.update();bpy.ops.wm.save_as_mainfile(filepath=str(P/'Unified-Violet-World-Final.blend'),compress=True);print('FINAL CLEAR',json.dumps(l['collision']),flush=True)
