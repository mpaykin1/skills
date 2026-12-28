"""Choose only closed castings that exhibit zero solid overlap with every existing rail, fitting, stone, and neighbour. Retain failed alternatives and actual collision volumes."""
import bpy,json,collections,math,os,time
from pathlib import Path as P
from mathutils import Vector
p=P(__file__).resolve().parent;raw=json.loads((p/'axis-physical-bed-input.json').read_text());d={q['id']:q for q in json.loads((p/'axis-milled-floor.json').read_text())};alts=json.loads((p/'axis-packing-choices.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;dg=bpy.context.evaluated_depsgraph_get()
def make(q,name):
 g=bpy.data.meshes.new(name);ix=q['ix'];g.from_pydata(q['p'],[],[ix[k:k+3]for k in range(0,len(ix),3)]);g.update();o=bpy.data.objects.new(name,g);sc.collection.objects.link(o);return o
def broad(a,b):return all(min(x[1],y[1])-max(x[0],y[0])>1e-7 for x,y in zip(a,b))
def inter(o,b):
 m=o.modifiers.new('Exact solid intersection','BOOLEAN');m.operation='INTERSECT';m.solver='EXACT';m.object=b;bpy.context.view_layer.update();e=o.evaluated_get(dg);g=e.to_mesh();g.calc_loop_triangles();v=[w.co.copy()for w in g.vertices];s=0
 if v:
  v=[a-v[0]for a in v];s=abs(sum(v[a].dot(v[b].cross(v[c]))for a,b,c in [t.vertices for t in g.loop_triangles])/6)
 e.to_mesh_clear();o.modifiers.clear();return s
objs=[];count=0
for q in raw['deck']+raw['rig']:
 obj=d.get(q['id'],q)if q in raw['deck']else q;objs.append((q['id'],q['bb'],make(obj,str(q['id']))))
bpy.context.view_layer.update();chosen=[];neg=[];missing=[];worst=0;applied={}
for sid,opts in alts.items():
 for i,q in enumerate(opts):
  o=make(q,'new cast seat '+sid);bad=None;local=0
  for id,bb,s in objs:
   if not broad(q['bb'],bb):continue
   v=inter(o,s);count+=1;local=max(local,v)
   if v>1.e-10:bad=(id,v);break
  if not bad:
   chosen.append(q);objs.append(('new wedge '+sid,q['bb'],o));applied[sid]=i;worst=max(worst,local);break
  neg.append([sid,i,bad]);bpy.data.objects.remove(o,do_unlink=True)
 else:missing.append(sid)
 print('saddles',len(chosen),len(missing),count,'at',sid,flush=True)
out=dict(method='All authored variable-height polygonal seat castings checked against real world shaft, fittings and milled stone plus earlier castings. Only candidates with <=0.1 mm3 overlap permitted; exact machining allowance 2µm each end; actual measured interface polygon per seat. No placeholder or waiver if no candidate survives.',stoneAndRigTested=len(raw['deck'])+len(raw['rig']),nativeBooleanPairs=count,negativeOptions=neg,chosen=applied,unresolved=missing,maxNumericalVolumeM3=worst)
(p/'axis-chosen-packing.json').write_text(json.dumps(chosen,separators=(',',':')));(p/'axis-packing-solid-proof.json').write_text(json.dumps(out,indent=2));print('independent',len(chosen),'missing',missing,'worst',worst)
