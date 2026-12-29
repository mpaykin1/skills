"""Independent Blender BVH on actual triangles selected from the real source, not synthetic test models."""
from mathutils.bvhtree import BVHTree
from pathlib import Path
import json,sys
src=Path(sys.argv[-1]);rows=json.loads(src.read_text());out=[]
for m in rows:
 v=m['verts'];f=m['faces'];b=BVHTree.FromPolygons(v,f,all_triangles=True,epsilon=0.)
 hits=[]
 for i,j in b.overlap(b):
  if i>=j or set(f[i])&set(f[j]):continue
  hits.append([i,j])
 out.append({'owner':m['owner'],'ordinal':m['ordinal'],'triangles':len(f),'nonAdjacent':len(hits),'first':hits[:4]})
r={'method':'Blender zero-epsilon BVH actual exact selected Float32 triangle coordinates, exclude only welded-adjacent faces, no broad sphere proxy','meshCount':len(out),'triangleCount':sum(q['triangles']for q in out),'nonAdjacentCount':sum(q['nonAdjacent']for q in out),'rows':out}
Path('/tmp/c15-profile-self-bvh.json').write_text(json.dumps(r,indent=2));print(json.dumps({k:v for k,v in r.items()if k!='rows'}));assert r['nonAdjacentCount']==0
