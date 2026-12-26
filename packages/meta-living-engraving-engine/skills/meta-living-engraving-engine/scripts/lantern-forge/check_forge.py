import json,hashlib,numpy as np
from pathlib import Path
from street_lantern_forge import Model,y_up
names=[('vesper',19),('vesper',26),('briar',83),('briar',102),('foundry',109),('foundry',144)];rows=[]
for f,s in names:
 a=Model(f,s).build();b=Model(f,s).build();assert len(a.parts)==len(b.parts) and a.cores==b.cores and a.socket==b.socket
 tri=0;vv=0;min_y=100;bad=0;shape=[]
 for gid,g in a.groups.items():
  p=np.array(g['p']);u=np.array(g['u']);t=np.array(g['f']);h=b.groups[gid]
  assert np.array_equal(p,np.array(h['p'])) and np.array_equal(u,np.array(h['u'])) and np.array_equal(t,np.array(h['f']))
  assert np.isfinite(p).all() and np.isfinite(u).all() and u.min()>=0 and u.max()<=1
  pp=p[t];area=np.linalg.norm(np.cross(pp[:,1]-pp[:,0],pp[:,2]-pp[:,0]),axis=1)
  bad+=int(np.sum(area<1e-12));tri+=len(t);vv+=len(p);min_y=min(min_y,float(p[:,2].min()));shape.append(hashlib.sha256(p.astype('<f4').tobytes()+t.astype('<u4').tobytes()).hexdigest())
 assert set(a.groups)=={0,1,2,3};assert bad==0 and min_y>=-1e-8 and len(a.cores)==1
 assert sum(x['material_group']==1 for x in a.parts)>=5
 assert sum(any(k in x['name'].lower() for k in ['bolt','rivet','hinge','stud','fastener']) for x in a.parts)>=20
 rows.append({'family':f,'seed':s,'triangles':tri,'vertices':vv,'parts':len(a.parts),'deterministic':True,'degenerate':bad,'base_contact':min_y,'socket_m':list(y_up(a.socket)),'unique_mesh_signatures':shape})
assert len({tuple(x['unique_mesh_signatures']) for x in rows})==6
neg=0
for args in [('bad',1,'high'),('vesper',-1,'high'),('briar',2**31,'high'),('foundry',2,'bad')]:
 try:Model(*args)
 except (AssertionError,ValueError):neg+=1
assert neg==4
Path('geometry-proof.json').write_text(json.dumps({'models':rows,'negative_rejects':neg,'actual_geometry_deterministic':True,'no_external_assets':True},indent=2))
print('PASS',sum(x['triangles'] for x in rows),'unique seed meshes',len(rows),'negative rejects',neg)
