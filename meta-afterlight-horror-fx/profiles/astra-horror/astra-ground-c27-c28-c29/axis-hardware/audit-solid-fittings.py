"""Read actually encoded XYZ/indices, not author-time floats. Independent full Boolean volume for every broadphase candidate; no original fixture omitted."""
import bpy,json,struct,base64,collections,sys,math,time
from pathlib import Path
from mathutils import Vector
P=Path(__file__).parent;d=json.loads((P/'fixtures-stock.json').read_text());buf=base64.b64decode((P/'rail-fittings-stock.mjs').read_text().split("'")[1]);import runpy;buf=runpy.run_path(str(P/'fixture_codec.py'))['decode'](buf);off=0;f32=lambda a:struct.unpack('<f',struct.pack('<f',a))[0];scene=bpy.context.scene
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;dep=bpy.context.evaluated_depsgraph_get()
def obj(q):
 ix=q['ix'];g=bpy.data.meshes.new(q['tag']+str(q['id']));g.from_pydata(q['p'],[],[ix[i:i+3]for i in range(0,len(ix),3)]);g.update();ob=bpy.data.objects.new(g.name,g);scene.collection.objects.link(ob);return ob
def vol(o):
 bpy.context.view_layer.update();ev=o.evaluated_get(dep);m=ev.to_mesh();m.calc_loop_triangles();total=0;v=[V.co.copy() for V in m.vertices]
 if v:
  p=v[0];v=[a-p for a in v];total=sum(v[a].dot(v[b].cross(v[c])) for a,b,c in [t.vertices for t in m.loop_triangles])/6
 ev.to_mesh_clear();return abs(total)
def topo(q):
 e=collections.defaultdict(lambda:[0,0]);bad=0;A=q['p'];V=[Vector(x)for x in A];I=q['ix']
 for i in range(0,len(I),3):
  a,b,c=I[i:i+3]
  if (V[b]-V[a]).cross(V[c]-V[a]).length<1e-14:bad+=1
  for x,y in [(a,b),(b,c),(c,a)]:u=e[(min(x,y),max(x,y))];u[0]+=1;u[1]+=1 if x<y else -1
 return [sum(v!=[2,0]for v in e.values()),bad]
exact=json.loads((P/'fitting-exact-verts.json').read_text());allq=[];flags=[]
for r in d['source']:
 n,ni,*dims=struct.unpack_from('<HH6f',buf,off);off+=28;xyz=struct.unpack_from('<'+'H'*n*3,buf,off);off+=n*6;t='B'if n<256 else'H';ix=struct.unpack_from('<'+t*ni,buf,off);off+=ni*(1 if t=='B'else 2);p=[[f32(dims[k]+(dims[k+3]-dims[k])*xyz[3*i+k]/65535)for k in range(3)]for i in range(n)];
 for k,vertex in exact.get(str(r['id']),{}).items():p[int(k)]=list(map(f32,vertex))
 Q={'id':r['id'],'tag':r['tag'],'p':p,'ix':ix,'bb':[[min(v[k] for v in p),max(v[k] for v in p)]for k in range(3)]};allq.append(Q);to=topo(Q)
 if to!=[0,0]:flags.append([Q['id'],to])
assert off==len(buf);bearings=json.loads((P/'bearings-world.json').read_text()) if (P/'bearings-world.json').exists() else [];allq.extend(bearings);src=d['rails']+d['woods'];objects={id(q):obj(q)for q in allq+src};bpy.context.view_layer.update()
def overlap(a,b):return all(min(x[1],y[1])-max(x[0],y[0])>1e-6 for x,y in zip(a['bb'], b['bb']))
def inter(a,b):
 ob=objects[id(a)];md=ob.modifiers.new('Full bounding polygon mesh intersection','BOOLEAN');md.solver='EXACT';md.operation='INTERSECT';md.object=objects[id(b)];v=vol(ob);ob.modifiers.clear();return v
negA=d['source'][0];objects[id(negA)]=obj(negA);bpy.context.view_layer.update();neg=inter(negA,next(b for b in d['rails'] if overlap(negA,b)));assert neg>1e-6,neg
stats={};viol=[];samples=0;t0=time.time()
for i,a in enumerate(allq):
 for b in allq[:i]+src:
  if not overlap(a,b):continue
  v=inter(a,b);samples+=1;k='/'.join(sorted([a['tag'],b['tag']]));q=stats.setdefault(k,{'broadphasePairs':0,'maxIntersectionM3':0,'sumM3':0,'above1mm3':0});q['broadphasePairs']+=1;q['sumM3']+=v;q['maxIntersectionM3']=max(q['maxIntersectionM3'],v);q['above1mm3']+=v>1e-9
  if v>1e-9:viol.append([a['tag'],a['id'],b['tag'],b['id'],v])
 if i%80==0:print(i,samples,round(time.time()-t0,2),flush=True)
(P/'seat-solid-proof.json').write_text(json.dumps({'method':'independent Blender 4.3.2 exact solid Boolean on final decoded Float32 world geometry; reports every >1 cubic millimetre without reclassifying it','knownOriginalOverlapM3':neg,'actualFixtureCount':len(allq)-len(bearings),'bearingKeys':len(bearings),'closedFailures':flags,'pairs':samples,'types':stats,'above1mm3':viol},indent=2));print('done',samples,'topology',len(flags),'overlap',len(viol),'worst',max((r[-1]for r in viol),default=0))
