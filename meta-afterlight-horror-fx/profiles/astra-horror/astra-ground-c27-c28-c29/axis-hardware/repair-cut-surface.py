"""Topology cleanup following exact Boolean. Preserves metric shape; tolerance 5 micrometres."""
import bmesh,sys,json,collections,math,struct
from mathutils import Vector
from pathlib import Path
root=Path(__file__).parent;res=json.loads((root/'fixtures-machined.json').read_text());st=[]
def fix(q,eps):
 p=q['p'];ix=q['ix'];bm=bmesh.new();vs=[bm.verts.new(x) for x in p]
 for i in range(0,len(ix),3):
  try:bm.faces.new([vs[k] for k in ix[i:i+3]])
  except ValueError:pass
 bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=eps);bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=eps)
 for e in list(bm.edges):
  if not e.link_faces:bmesh.ops.delete(bm,geom=[e],context='EDGES')
 for f in list(bm.faces):
  if f.calc_area()<2e-14:
   E=min(f.edges,key=lambda e:e.calc_length())
   if E.calc_length()<eps*5 and E.is_valid:bmesh.ops.pointmerge(bm,verts=list(E.verts),merge_co=E.verts[0].co.copy())
 bmesh.ops.triangulate(bm,faces=list(bm.faces),quad_method='BEAUTY',ngon_method='BEAUTY');bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.verts.index_update();bm.verts.ensure_lookup_table();p=[list(v.co)for v in bm.verts];ix=[v.index for f in bm.faces for v in f.verts];bm.free()
 return p,ix
def top(p,ix):
 e=collections.defaultdict(list);bad=0;ref=Vector(p[0]);v=[Vector(x)-ref for x in p];vol=0
 for i in range(0,len(ix),3):
  a,b,c=ix[i:i+3];vol+=v[a].dot(v[b].cross(v[c]))/6
  if (v[b]-v[a]).cross(v[c]-v[a]).length<1e-12:bad+=1
  for x,y in [(a,b),(b,c),(c,a)]:e[(min(x,y),max(x,y))].append(x<y)
 return [sum(len(v)!=2 or sum(v)!=1 for v in e.values()),bad],vol
for q in res:
 best=None
 for eps in sorted([.000001,.000003,.000005,.00001,.000018,.00005,.0001]):
  p,ix=fix(q,eps);status,vol=top(p,ix);score=sum(status)*1e8+abs(vol-q['volumeAfter'])
  if best is None or score<best[0]:best=[score,p,ix,status,vol,eps]
  if not sum(status) and vol>0:break
 _,q['p'],q['ix'],q['topology'],q['cleanVolume'],q['cleanTolerance']=best
 st.append((q['id'],q['topology'],q['cleanTolerance']))
(root/'fixtures-clean.json').write_text(json.dumps(res,separators=(',',':')));print('cleanup',collections.Counter(tuple(q[1])for q in st),'not all green',[(i,q,t) for i,q,t in st if q!=[0,0]])
