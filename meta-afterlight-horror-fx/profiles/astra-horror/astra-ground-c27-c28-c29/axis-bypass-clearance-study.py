"""Physical low-rail clearance feasibility against the unchanged tipped tram. This is design screening, not a newly seated production scene."""
import bpy,json,math
from pathlib import Path as P
from mathutils.bvhtree import BVHTree
p=P(__file__).resolve().parent;d=json.loads((p/'supported-protected-props.json').read_text());fixed={};root={q['i']:q for q in d['rig']}
for r in d['environment']:
 t=r['ix'];fixed[r['i']]=BVHTree.FromPolygons(r['p'],[t[k:k+3]for k in range(0,len(t),3)],all_triangles=True)
rows=[]
for depth in (.0,.40,.50,.60,.70,.80,.90):
 b={};hits=[]
 for i,r in root.items():
  if r['kind']=='ground':continue
  t=r['ix'];v=[]
  for x,y,z in r['p']:
   phase=max(0,1-abs((z+10.45)/6.0));off=phase**3*(10+phase*(-15+6*phase));v.append([x-depth*off,y,z])
  b[i]=BVHTree.FromPolygons(v,[t[k:k+3]for k in range(0,len(t),3)],all_triangles=True)
 for i,j in d['pairs']:
  if i not in b:continue
  N=len(b[i].overlap(fixed[j]))
  if N:hits.append((root[i]['name'],j,N))
 rows.append(dict(depth=depth,hits=len(hits),crossingTriangles=sum(x[2]for x in hits),records=hits));print(depth,len(hits),rows[-1]['crossingTriangles'])
(p/'axis-bypass-clearance-study.json').write_text(json.dumps(dict(scope='Feasibility ONLY. Positions of previously close rig descriptors displaced laterally as a design study. Original 465 broad candidates only, not a certificate of contacts with changed terrain/new protected candidates; a production revision must regenerate true constant gauge local course, stock, bed and all tests.',rows=rows),indent=2))
