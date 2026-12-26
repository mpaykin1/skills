import bpy,json,numpy as np
from mathutils.bvhtree import BVHTree
from pathlib import Path
s=bpy.context.scene;obs=[o for o in s.objects if o.type=='MESH' and o.name.startswith('U ')]
def bvh(o):
 v=[o.matrix_world@x.co for x in o.data.vertices];f=[tuple(x.vertices)for x in o.data.polygons];return BVHTree.FromPolygons(v,f,all_triangles=True,epsilon=.000005)
bb={o.name:bvh(o)for o in obs};pairs=[]
for i,a in enumerate(obs):
 for b in obs[:i]:
  if a.name.split(' ')[1]!=b.name.split(' ')[1]:continue
  hits=bb[a.name].overlap(bb[b.name]);pairs.append({'a':a.name,'b':b.name,'overlap_triangle_pairs':len(hits)})
bad=[r for r in pairs if r['overlap_triangle_pairs']];print('ACTUAL LAYER PAIRS',len(pairs),'contacts',bad);assert not bad,bad
Path('native-layer-contact-U.json').write_text(json.dumps({'same_house_actual_BVH_pairs':len(pairs),'contacts':bad,'pairs':pairs},indent=2))
