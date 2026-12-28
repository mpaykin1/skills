import bpy,gzip,json,collections
from pathlib import Path as P
from mathutils.bvhtree import BVHTree
p=P(__file__).resolve().parent;data=json.loads(gzip.decompress((p/'bank-self.input.gz').read_bytes()))
bpy.ops.wm.read_factory_settings(use_empty=True);details=[];groups={};totalPairs=0;T=0;shared=0
for q in data:
 idx=q['ix'];faces=[tuple(idx[i:i+3]) for i in range(0,len(idx),3)];b=BVHTree.FromPolygons(q['p'],faces,all_triangles=True);contacts=b.overlap(b)
 # Identical xyz were welded on extraction. Edge/vertex neighbours have unavoidable boundary contact, not self-penetration.
 xs=[(i,j)for i,j in contacts if i<j and not set(faces[i]).intersection(faces[j])];adj=sum(i<j and bool(set(faces[i]).intersection(faces[j])) for i,j in contacts)
 m=groups.setdefault(q['kind'],{'meshes':0,'triangles':0,'nonadjacentHits':0});m['meshes']+=1;m['triangles']+=len(faces);m['nonadjacentHits']+=len(xs);T+=len(faces);totalPairs+=len(xs);shared+=adj
 if xs:details.append(dict(name=q['name'],pairs=len(xs),sample=xs))
r={'method':'Blender BVHTree, on every actually decoded, transformed, per-component Float32 surface. Weld equal positions; omit only duplicate order or genuine shared-vertex neighbours. A nonadjacent hit is reported for further coplanar contact assessment, not silently allowed.','objects':len(data),'triangles':T,'adjacentBoundaryPairs':shared,'nonadjacentCandidatePairs':totalPairs,'byGroup':groups,'witnesses':details};(p/'bank-self-bvh.json').write_text(json.dumps(r,indent=2));print(r['byGroup'],'candidatePairs',totalPairs,flush=True)
