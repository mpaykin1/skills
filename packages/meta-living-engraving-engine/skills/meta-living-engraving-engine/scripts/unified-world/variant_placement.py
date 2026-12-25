"""Deterministic variation of the same authorized architecture and titans. Hard assets and root pairs stay clear."""
import bpy,json,math,random,os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
P=Path(os.environ.get('FUSION_DIR',Path(__file__).parent));seed=int(os.environ.get('FUSION_SEED','731'));OUT=P/f'variant-base-{seed}';OUT.mkdir(exist_ok=True);r=random.Random(seed);l=json.load(open(P/'world-layout-final.json'));s=bpy.context.scene
def roadx(y):return .45*math.sin(y*.13)+5.4*math.exp(-((y-24)/9)**2)-5.8*math.exp(-((y-44)/8)**2)+9.7*math.exp(-((y-66)/10)**2)
def sep(a,b,margin=.45):return any(a[1][j]+margin<b[0][j] or b[1][j]+margin<a[0][j] for j in [0,1])
def lane_clear(box):
 lo,hi=box;N=math.ceil((hi[1]-lo[1])/.35)+1
 return all(not (lo[0]-2.1<=roadx(lo[1]+(hi[1]-lo[1])*i/max(1,N-1))<=hi[0]+2.1) for i in range(N))
moved=[]
for a in l['records']:
 x,y=a['location'];base=a['bounds'];direction=-1 if x<0 else 1;chosen=(0.,0.)
 candidates=[(direction*r.uniform(.7,3.6),r.uniform(-2.7,2.7)) for _ in range(24)]
 for dx,dy in candidates:
  new=[[base[k][0]+dx,base[k][1]+dy,base[k][2]] for k in [0,1]]
  if all(sep(new,b['bounds']) for b in l['records'] if b is not a) and lane_clear(new):
   chosen=dx,dy;a['bounds']=new;break
 dx,dy=chosen;a['location']=[x+dx,y+dy];o=bpy.data.objects['ASSET '+a['name']];o.location.x+=dx;o.location.y+=dy
 for q in s.objects:
  if q.type=='LIGHT' and a['name'] in q.name:q.location.x+=dx;q.location.y+=dy
 moved.append({'asset':a['name'],'delta':[dx,dy]})
bpy.context.view_layer.update()
def combined(objs):
 v=[];f=[]
 for o in objs:
  if o.type!='MESH':continue
  a=len(v);v.extend([o.matrix_world@x.co for x in o.data.vertices]);f.extend([[a+i for i in p.vertices] for p in o.data.polygons])
 return v,f
def box(v):return [[min(q[i] for q in v) for i in range(3)],[max(q[i] for q in v) for i in range(3)]]
def overlap(a,b):return not any(a[1][j]<b[0][j] or b[1][j]<a[0][j] for j in range(3))
assets=[]
for a in l['records']:
 v,f=combined(bpy.data.objects['ASSET '+a['name']].children_recursive);b=box(v);a['bounds']=b;assets.append((a['name'],b,BVHTree.FromPolygons(v,f,all_triangles=True,epsilon=0)))
for i,a in enumerate(assets):
 for b in assets[i+1:]:assert not overlap(a[1],b[1]) or not a[2].overlap(b[2])
left={0,2,4,6,8,10};checks=[]
for i in range(12):
 objs=[bpy.data.objects[f'Gnarled tree {i}'],bpy.data.objects[f'Aerial roots {i}']];v,f=combined(objs);direction=-1 if i in left else 1
 def hits(dx,dy):
  q=[p+Vector((dx,dy,0)) for p in v];b=box(q);c=[a for a in assets if overlap(b,a[1])]
  if not c:return []
  t=BVHTree.FromPolygons(q,f,all_triangles=True,epsilon=0);return [(a[0],len(z)) for a in c if (z:=t.overlap(a[2]))]
 before=hits(0,0);dx=dy=0;remaining=before
 if remaining:
  for x,y in sorted([(direction*dx,dy) for dx in range(0,31,3) for dy in range(-20,21,4)],key=lambda z:z[0]**2+z[1]**2):
   if not (q:=hits(x,y)):dx,dy,remaining=x,y,q;break
 assert not remaining,(i,remaining)
 for o in objs:o.location.x+=dx;o.location.y+=dy
 old=l['tree_offsets'][str(i)];l['tree_offsets'][str(i)]=[old[0]+dx,old[1]+dy];checks.append({'tree':i,'initial':before,'delta':[dx,dy]})
l['variant']={'seed':seed,'placements':moved,'changed_count':sum(abs(x['delta'][0])+abs(x['delta'][1])>.5 for x in moved),'BVH_asset_pairs':55,'BVH_tree_asset_pairs':132,'remaining_cross_intersections':0,'tree_checks':checks}
assert l['variant']['changed_count']>=6
(OUT/'world-layout-final.json').write_text(json.dumps(l,indent=2));bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Variant-Base.blend'),compress=True);print('VARIANT VERIFIED',json.dumps(l['variant']),flush=True)
