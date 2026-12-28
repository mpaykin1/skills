"""Fail-closed author-time exact Boolean: excavate actual target rock, not hidden fragments or alpha masks. Never overwrite R16."""
import bpy,bmesh,json,collections,math
from pathlib import Path as P
from mathutils import Vector
p=P(__file__).resolve().parent
import runpy
boundary_repair=runpy.run_path(str(p/'axis-stitch-bed.py'))['boundary_repair']
data=json.loads((p/'axis-physical-bed-input.json').read_text());tools=json.loads((p/'axis-milling-tools.json').read_text());bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;dg=bpy.context.evaluated_depsgraph_get()
def obj(q,name):
 m=bpy.data.meshes.new(name);idx=q['ix'];m.from_pydata(q['p'],[],[idx[i:i+3]for i in range(0,len(idx),3)]);m.update();o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);return o
def calc(q):
 import numpy as np
 a=np.array(q['p'],dtype=float);t=np.array(q['ix']).reshape(-1,3);A=a[t];A-=a.mean(axis=0);edge=collections.defaultdict(list)
 for x,y,z in t:
  for i,j in ((x,y),(y,z),(z,x)):edge[tuple(sorted((i,j)))].append(i<j)
 area=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1)/2
 return abs(np.sum(np.einsum('ij,ij->i',A[:,0],np.cross(A[:,1],A[:,2])))/6),sum(len(v)!=2 or sum(v)!=1 for v in edge.values()),int(sum(area<1e-15))
objs={q['id']:obj(q,str(q['id'])) for q in tools};jobs=collections.defaultdict(list);out=[];bad=[];loss=0;repairs={}
for q in tools:
 for k in q['targets']:jobs[k].append(q['id'])
for j,q in enumerate(data['deck']):
 ids=jobs.get(q['id'],[]);before,et,et2=calc(q)
 if not ids:continue
 o=obj(q,'stone'+str(q['id']))
 for k in ids:
  mod=o.modifiers.new('Machine measured mounting envelope','BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=objs[k]
 bpy.context.view_layer.update();ev=o.evaluated_get(dg);m=ev.to_mesh();bm=bmesh.new();bm.from_mesh(m);ev.to_mesh_clear()
 # Dissolve only submicron duplicate edges. Flat manufactured faces triangulate once after all rebates.
 bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1.e-7)
 bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=1.e-7)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bmesh.ops.triangulate(bm,faces=list(bm.faces),quad_method='BEAUTY',ngon_method='BEAUTY');bm.verts.index_update()
 r=dict(id=q['id'],p=[list(v.co)for v in bm.verts],ix=[v.index for f in bm.faces for v in f.verts],name=q['name'])
 bm.free();bpy.data.objects.remove(o,do_unlink=True)
 rec=boundary_repair(r)
 if rec['oppositeDoubleFaces'] or rec['existingSourceEdgeSplits']:repairs[str(r['id'])]=rec
 after,e,z=calc(r)
 if before-after>1.e-9:
  out.append(r);loss+=before-after
  if e or z or after<=0:bad.append((q['id'],float(before),float(after),int(e),int(z)))
 if j%10==0:print('tile',j,len(out),'cut-volume-m3',round(loss,6),'bad',len(bad),flush=True)
(p/'axis-milled-floor.json').write_text(json.dumps(out,separators=(',',':')));(p/'axis-milling-topology.json').write_text(json.dumps(dict(method='Blender Exact against individually formed actual metal and timber envelope tools. Directed incidence and closed-surface volume checked, prior to artist/export approval.',tools=len(tools),candidateParts=len(jobs),removedM3=loss,modifiedSlabs=len(out),openOrDegenerate=bad,numericRepairs=repairs),indent=2));print('done',len(out),loss,bad,flush=True);assert not bad,bad
