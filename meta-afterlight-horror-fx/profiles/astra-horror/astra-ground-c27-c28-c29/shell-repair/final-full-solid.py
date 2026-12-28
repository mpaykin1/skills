"""All actual final clearances, including new-to-new and true machined beds. AABB only rejects definitely disjoint solids; every remaining pair tested by independent Blender Exact volume intersection."""
import bpy,json,gzip,collections,os
from pathlib import Path as P
import numpy as np
p=P(__file__).resolve().parent;donor=p.parent/'a02-astra-ground-bypass';load=lambda x:json.loads(gzip.decompress(x.read_bytes()) if x.suffix=='.gz' else x.read_bytes())
scene=load(p/'bank-self.input.gz');raw=load(donor/'axis-physical-bed-input.json.verified.gz');delta={q['id']:q for q in load(donor/'axis-milled-floor.json')};bed=[dict(delta.get(q['id'],q),name='milled bed / '+str(q['id']),kind='bed')for q in raw['deck']];objs=scene+bed;N=len(scene);bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;dg=bpy.context.evaluated_depsgraph_get();wrapped={};lens=np.array([[np.min(q['p'],axis=0),np.max(q['p'],axis=0)]for q in objs]);pairs=[];counts=collections.Counter();bad=[];worst={};touch={}
for i in range(N):
 bb=np.min(np.minimum(lens[i,1],lens[i+1:,1])-np.maximum(lens[i,0],lens[i+1:,0]),axis=1);pairs.extend((i,int(i+1+j))for j in np.where(bb>1.e-7)[0])
def mesh(i):
 if i in wrapped:return wrapped[i]
 q=objs[i];g=bpy.data.meshes.new(q['name']);I=q['ix'];g.from_pydata(q['p'],[],[I[j:j+3]for j in range(0,len(I),3)]);g.update();o=bpy.data.objects.new(g.name,g);sc.collection.objects.link(o);wrapped[i]=o;return o
def volume(a,b):
 o=mesh(a);m=o.modifiers.new('final all component common solid','BOOLEAN');m.operation='INTERSECT';m.solver='EXACT';m.object=mesh(b);bpy.context.view_layer.update();e=o.evaluated_get(dg);g=e.to_mesh();g.calc_loop_triangles();v=np.array([tuple(pt.co)for pt in g.vertices]);ix=np.array([list(t.vertices)for t in g.loop_triangles],dtype=int);w=0
 if len(ix):
  t=v[ix]-v[0];w=abs(np.einsum('ij,ij->i',t[:,0],np.cross(t[:,1],t[:,2])).sum()/6)
 e.to_mesh_clear();o.modifiers.clear();return float(w)
print('pairs needing actual solids',len(pairs),flush=True)
for n,(i,j) in enumerate(pairs):
 a,b=objs[i],objs[j];k='/'.join(sorted([a['kind'],b['kind']]));s=volume(i,j);counts[k]+=1;worst[k]=max(worst.get(k,0),s)
 if s>1.e-9:bad.append([a['name'],b['name'],s])
 if s>0:touch[k]=touch.get(k,0)+1
 if n%100==0:print(n,'/',len(pairs),'over1mm3',len(bad),flush=True)
r=dict(method='Baked Float32 final new meshes plus exact physically milled floor. Brute-force all 3D AABBs, then actual independent Blender EXACT intersect; no solid class exempt, nominal tolerance 1mm3. Not existing-bed vs existing-bed.',newMeshes=N,beds=len(bed),broadphase=N*(N-1)//2+N*len(bed),truePairs=len(pairs),byType=counts,maxVolumeM3=worst,nonzeroCounts=touch,aboveOneMM3=bad);(p/'all-solid-result.json').write_text(json.dumps(r,indent=2));print('finished',len(pairs),'over1mm3',len(bad),flush=True)
