from pathlib import Path
import numpy as np,json,hashlib
P=Path(__file__).parent;W=P.parent/'neon-city-r9-climbers/source-world';r=json.loads((P/'placements.json').read_text());meta=json.loads((W/'manifest.json').read_text());source=meta[8]
pos=np.fromfile(W/'8.p','<f4').reshape(-1,3);ind=np.fromfile(W/'8.i','<u4').reshape(-1,3)
assert len(pos)==source['verts'] and len(ind)==source['triangles']
assert hashlib.sha256((W/'8.p').read_bytes()).hexdigest()==source['positionsSHA'] and hashlib.sha256((W/'8.i').read_bytes()).hexdigest()==source['indicesSHA']
T=pos[ind][:,:,[0,2]].astype(np.float64)
def dist(q):
 a=T[:,0];b=T[:,1];c=T[:,2];xy=np.asarray(q)
 def edge(u,v):
  d=v-u;den=(d*d).sum(1);v0=xy-u;t=np.clip((v0*d).sum(1)/np.maximum(den,1e-30),0,1);return ((u+t[:,None]*d-xy)**2).sum(1)
 ab=b-a;bc=c-b;ca=a-c
 cross=lambda u,v:u[:,0]*v[:,1]-u[:,1]*v[:,0]
 a0=cross(ab,xy-a);b0=cross(bc,xy-b);c0=cross(ca,xy-c);area=cross(ab,c-a)
 inside=((a0>=-1e-12)&(b0>=-1e-12)&(c0>=-1e-12)|(a0<=1e-12)&(b0<=1e-12)&(c0<=1e-12))&(abs(area)>1e-15)
 return 0 if inside.any() else float(np.sqrt(np.minimum(np.minimum(edge(a,b),edge(b,c)),edge(c,a))).min())
rows=[]
for p in r['plants']:
 d=dist([p['x'],p['z']]);rows.append({'id':p['id'],'district':p['district'],'road_triangle_clearance':d-p['radius'],'root_source_clearance':p['clearance'],'ground_sink_m':p['support']-p['y']})
 assert d-p['radius']>.5
res={'source_road_triangles':len(ind),'source_road_hash':source['positionsSHA'],'roots':len(rows),'min_road_triangle_clearance':min(x['road_triangle_clearance'] for x in rows),'min_nonroad_aabb_clearance':min(x['root_source_clearance'] for x in rows),'min_sink':min(x['ground_sink_m'] for x in rows),'max_sink':max(x['ground_sink_m'] for x in rows),'rows':rows}
(P/'support-receipt.json').write_text(json.dumps(res,indent=2));print({k:v for k,v in res.items()if k!='rows'})
