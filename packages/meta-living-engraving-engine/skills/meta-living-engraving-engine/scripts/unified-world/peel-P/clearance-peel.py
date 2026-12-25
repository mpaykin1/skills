"""Actual Blender BVH for every generated solid against every previous mesh, plus candidate pairs.
Reject any high or low intersection; verify source anchor ray before accepting plate."""
import bpy,json,math,hashlib,struct
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np
s=bpy.context.scene
def bounds(v):return np.asarray([(min(x[i] for x in v),max(x[i] for x in v)) for i in range(3)])
def bvh(v,f):return BVHTree.FromPolygons(v,f,all_triangles=False,epsilon=.00012)
def md(o):
 v=[o.matrix_world@p.co for p in o.data.vertices];f=[tuple(q.vertices) for q in o.data.polygons];return v,f
def snapshot():
 h=hashlib.sha256();objects=0;verts=0;faces=0
 for o in sorted(s.objects,key=lambda x:x.name):
  if o.type!='MESH':continue
  h.update(o.name.encode());h.update(struct.pack('<16f',*[x for row in o.matrix_world for x in row]));v=np.empty(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',v);h.update(v.tobytes());i=np.empty(len(o.data.loops),np.int32);o.data.loops.foreach_get('vertex_index',i);h.update(i.tobytes());pol=np.empty(len(o.data.polygons),np.int32);o.data.polygons.foreach_get('loop_total',pol);h.update(pol.tobytes());objects+=1;verts+=len(o.data.vertices);faces+=len(o.data.polygons)
 return {'sha256':h.hexdigest(),'objects':objects,'vertices':verts,'faces':faces}
before=snapshot();old=[]
for o in s.objects:
 if o.type!='MESH' or not len(o.data.polygons):continue
 v,f=md(o);old.append((o.name,bounds(v),bvh(v,f),o))
B=np.asarray([a[1] for a in old]);lookup={a[0]:i for i,a in enumerate(old)}
print('OLD BVH',len(old),before,flush=True)
def V(q):return [Vector(x) for x in zip(q[0::3],q[1::3],q[2::3])]
def F(q):return list(zip(q[0::3],q[1::3],q[2::3]))
def intersect_box(a,b):return ((a[:,0]<=b[:,1]+.0002)&(b[:,0]<=a[:,1]+.0002)).all()
proof={};selected_default=None
for seed in [6417,1923,8501]:
 q=json.load(open(f'candidate-{seed}.json')); accepted=[];accepted_bvh=[];accepted_boxes=[];out=[];ncheck=0;paircheck=0;rejected={'anchor':0,'old_collision':0,'new_collision':0,'degenerate':0};gaps=[];bad={}
 for g in q['records']:
  group=[];src=old[lookup[g['name']]]
  for a in g['plates']:
   p=Vector(a['anchor']);bottom=Vector(a['anchorBottom']);direction=(p-bottom).normalized();gap=(p-bottom).length
   if gap<.0003 or gap>.006:rejected['anchor']+=1;continue
   hit,_,_,distance=src[2].ray_cast(bottom,direction,.009)
   if hit is None or not (.00025<distance<.006):rejected['anchor']+=1;continue
   hi=V(a['high']['p']);lo=V(a['low']['p']);ht=bvh(hi,F(a['high']['i']));lt=bvh(lo,F(a['low']['i']));bb=bounds(hi+lo)
   cand=np.where(((B[:,:,0]<=bb[None,:,1]+.0002)&(bb[None,:,0]<=B[:,:,1]+.0002)).all(axis=1))[0];fail=None
   for k in cand:
    ncheck+=2
    if ht.overlap(old[k][2]) or lt.overlap(old[k][2]):fail=old[k][0];break
   if fail is not None:rejected['old_collision']+=1;bad[fail]=bad.get(fail,0)+1;continue
   if accepted_boxes:
    AB=np.asarray(accepted_boxes);cand2=np.where(((AB[:,:,0]<=bb[None,:,1]+.0002)&(bb[None,:,0]<=AB[:,:,1]+.0002)).all(axis=1))[0]
    fail=False
    for k in cand2:
     ph,pl=accepted_bvh[k];paircheck+=4
     if ht.overlap(ph) or ht.overlap(pl) or lt.overlap(ph) or lt.overlap(pl):fail=True;break
    if fail:rejected['new_collision']+=1;continue
   accepted.append((g['name'],a));accepted_bvh.append((ht,lt));accepted_boxes.append(bb);group.append(a['fi']);gaps.append(distance)
  out.append({'id':g['id'],'name':g['name'],'faces':group})
 stats={'seed':seed,'candidates':sum(q['counts'].values()),'accepted':len(accepted),'rejected':rejected,'actual_old_mesh_BVH_high_low_checks':ncheck,'actual_plate_pair_high_low_checks':paircheck,'accepted_intersections':0,'anchor_gap_min':min(gaps) if gaps else None,'anchor_gap_max':max(gaps) if gaps else None,'top_rejection_sources':sorted(bad.items(),key=lambda z:-z[1])[:10],'high_triangles':sum(len(a['high']['i'])//3 for _,a in accepted),'low_triangles':sum(len(a['low']['i'])//3 for _,a in accepted)}
 Path(f'accepted-{seed}.json').write_text(json.dumps({'seed':seed,'groups':out,'stats':stats},separators=(',',':')));proof[str(seed)]=stats;print('SEED',stats,flush=True)
 if seed==6417:selected_default=accepted
assert before==snapshot()
assert all(x['accepted']>300 and x['accepted_intersections']==0 for x in proof.values())
Path('clearance-proof-P.json').write_text(json.dumps({'old_geometry':before,'old_bvh_meshes':len(old),'seeds':proof},indent=2))
# actual default accepted world meshes; native materials and proxy UV/path coords from source face.
oldmat=bpy.data.objects['Gnarled tree 0'].data.materials[0];mat=oldmat.copy();mat.name='P exposed split bark | actual layered solid';nt=mat.node_tree;n=nt.nodes;links=nt.links
bs=next(x for x in n if x.type=='BSDF_PRINCIPLED');oldcolor=bs.inputs['Base Color'].links[0].from_socket;attr=n.new('ShaderNodeAttribute');attr.attribute_name='peel_edge';mix=n.new('ShaderNodeMixRGB');mix.blend_type='MIX';mix.inputs[2].default_value=(.132,.091,.075,1);links.new(attr.outputs['Fac'],mix.inputs[0]);links.new(oldcolor,mix.inputs[1]);links.new(mix.outputs[0],bs.inputs['Base Color'])
# Preserve all old geometry exact. New meshes grouped by original source.
groups={}
for name,a in selected_default:groups.setdefault(name,[]).append(a)
new=[]
for name,records in groups.items():
 src=bpy.data.objects[name];coord=src.data.attributes.get('bark_path');assert coord,name;vp=[];faces=[];av=[];ev=[]
 for a in records:
  base=len(vp);v=V(a['high']['p']);idx=a['high']['i'];vp.extend(v);faces.extend([tuple(base+i for i in t) for t in F(idx)])
  poly=src.data.polygons[a['fi']];assert len(poly.vertices)==3
  ids=poly.vertices;xyz=[src.matrix_world@src.data.vertices[i].co for i in ids];k=[Vector(coord.data[i].vector) for i in ids];A,B0,C=xyz;u=B0-A;w=C-A;uu=u.dot(u);uw=u.dot(w);ww=w.dot(w);den=uu*ww-uw*uw;N=(len(v)-2)//3
  for j,p in enumerate(v):
   d=p-A;du=d.dot(u);dw=d.dot(w);b0=(du*ww-dw*uw)/den;c0=(dw*uu-du*uw)/den;a0=1-b0-c0
   av.extend(k[0]*a0+k[1]*b0+k[2]*c0)
   ev.append(.25 if j<N else .95 if j<2*N else .98 if j==2*N+1 else .02)
 m=bpy.data.meshes.new('P split wood '+name);m.from_pydata(vp,[],faces);m.update();m.materials.append(mat);m.polygons.foreach_set('use_smooth',[True]*len(m.polygons));a=m.attributes.new('bark_path','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',av);e=m.attributes.new('peel_edge','FLOAT','POINT');e.data.foreach_set('value',ev);o=bpy.data.objects.new(m.name,m);s.collection.objects.link(o);new.append(o)
# Independent prior geometry hash without new objects, and actual ground contact rays.
for o in new:s.collection.objects.unlink(o)
assert before==snapshot()
for o in new:s.collection.objects.link(o)
q=json.load(open('../terrain-M/seed-9041/terrain-config.json'));terrain=bpy.data.objects['M eroded terrain'];t=old[lookup[terrain.name]][2];contacts=[]
for name,lo,hi in q['boxes']:
 vals=[]
 for x,y in [((lo[0]+hi[0])/2,(lo[1]+hi[1])/2),(lo[0]+.18,lo[1]+.18),(hi[0]-.18,lo[1]+.18),(lo[0]+.18,hi[1]-.18),(hi[0]-.18,hi[1]-.18)]:
  v,_,_,_=t.ray_cast(Vector((x,y,15)),Vector((0,0,-1)),30);assert v;vals.append(v.z-lo[2])
 assert min(vals)>-.04 and max(vals)<.12;contacts.append([name,min(vals),max(vals)])
p=json.load(open('clearance-proof-P.json'));p.update({'ground_contacts':contacts,'native_new_meshes':len(new),'native_new_faces':sum(len(o.data.polygons) for o in new),'old_geometry_hash_exact':True});Path('clearance-proof-P.json').write_text(json.dumps(p,indent=2));bpy.ops.wm.save_as_mainfile(filepath=str(Path('Peel-P-native.blend').resolve()),compress=True);print('P NATIVE COMPLETE',flush=True)
