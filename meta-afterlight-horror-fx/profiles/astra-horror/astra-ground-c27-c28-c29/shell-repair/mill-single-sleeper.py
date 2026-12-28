"""C29 directed repair for an independently found rail-flange vs rotted sleeper penetration. No history rewritten: machine only the actual enclosed volume."""
from pathlib import Path as P
import bpy,json,gzip,collections
import numpy as np
from mathutils.bvhtree import BVHTree
p=P(__file__).resolve().parent;D={q['name']:q for q in json.loads(gzip.decompress((p/'bank-self.input.gz').read_bytes()))};r=json.loads((p/'pre-mortise-all-solid-negative.json').read_text());assert len(r['aboveOneMM3'])==1
ra,sl,oldV=r['aboveOneMM3'][0];A,B=D[sl],D[ra];assert sl.endswith('1244')and ra.endswith('span 8')
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;dg=bpy.context.evaluated_depsgraph_get()
def make(q):
 t=q['ix'];me=bpy.data.meshes.new(q['name']);me.from_pydata(q['p'],[],[t[i:i+3]for i in range(0,len(t),3)]);me.update();o=bpy.data.objects.new(q['name'],me);sc.collection.objects.link(o);return o
a,b=make(A),make(B);m=a.modifiers.new('actual old flange notch','BOOLEAN');m.operation='DIFFERENCE';m.solver='EXACT';m.object=b;bpy.context.view_layer.update();e=a.evaluated_get(dg);g=e.to_mesh();g.calc_loop_triangles();xyz=[list(v.co) for v in g.vertices];ix=[int(i)for tr in g.loop_triangles for i in tr.vertices];e.to_mesh_clear();a.modifiers.clear()
# Three collinear CSG cut vertices may leave a zero-area fan. Exchange its diagonal with the adjacent coplanar cut-face triangle, keeping the exact boundary and all vertices.
PP=np.array(xyz);II=np.array(ix).reshape(-1,3);VV=PP[II];AA=np.linalg.norm(np.cross(VV[:,1]-VV[:,0],VV[:,2]-VV[:,0]),axis=1);repairs=[]
for i in np.where(AA<1.e-11)[0]:
 tri=II[i];side=int(np.argmax(np.linalg.norm(PP[tri]-PP[np.roll(tri,-1)],axis=1)));u,w,z=map(int,[tri[side],tri[(side+1)%3],tri[(side+2)%3]]);ns=[j for j,f in enumerate(II)if j!=i and u in f and w in f];assert len(ns)==1;j=ns[0];h=next(int(k)for k in II[j]if k not in [u,w]);assert np.ptp(PP[[u,w,z,h],1])<1e-8
 II[i]=[z,u,h];II[j]=[z,h,w];repairs.append([int(i),int(j)])
ix=II.ravel().tolist()
# Compact source recipe uses only existing (original world-space) vertex numbers plus any newly cut corner positions. The original Float32 coordinates are not copied to the shipping packet.
old=np.array(A['p']);v=np.array(xyz);err=((v[:,None]-old[None])**2).sum(axis=2);ids=err.argmin(axis=1);verts=[];new=[]
for i,k in enumerate(ids):
 if err[i,k]<1e-22:verts.append(int(k))
 else:verts.append(-1-len(new));new.append(xyz[i])
faces=[ix[i:i+3]for i in range(0,len(ix),3)];tree=BVHTree.FromPolygons(xyz,faces,all_triangles=True);selfx=[(i,j) for i,j in tree.overlap(tree) if i<j and not set(faces[i])&set(faces[j])];E=collections.defaultdict(list)
for f in faces:
 for i,j in zip(f,f[1:]+f[:1]):E[tuple(sorted((i,j)))].append(i<j)
tr=v[np.array(faces)];area=np.linalg.norm(np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]),axis=1);bad=sum(len(z)!=2 or sum(z)!=1 for z in E.values())
print('cut',len(old),len(v),'new',len(new),'tris',len(faces),'badEdges',bad,'badArea',sum(area<1e-11),'self',len(selfx),flush=True)
R=dict(sleeper=sl,rail=ra,originalOverlapM3=oldV,coplanarDiagonalRepairs=repairs,sourceVertexCount=len(old),retainedSourceVertices=sum(i>=0 for i in verts),newCorners=len(new),faces=len(faces),badEdges=bad,degenerate=int(sum(area<1e-11)),selfCrossings=selfx);(p/'notch-manufacture.json').write_text(json.dumps(R,indent=2))
Q=dict(original=A,mesh=dict(p=xyz,ix=ix),map=verts,new=new);(p/'single-notch-offline.gz').write_bytes(gzip.compress(json.dumps(Q).encode(),mtime=0));assert not(bad or np.any(area<1e-11) or selfx)
