import numpy as np, math, random
def place_rubble(meta,source_loader,bounds,trees,signs,footpads,road,ground,seed=381779,district_count=8,road_index=8,road_half_width=6.55,focus_districts=(2,3),focus_z=-7):
 """Use exact authorized source geometry, height query and scene AABBs.
 Coarse centerline is a prefilter only: independently audit all actual road triangles
 and visible component ground contacts before native deployment."""
 rng=random.Random(seed)
 def distbox(x,z,b):
  lo,hi=b;return math.hypot(max(lo[0]-x,0,x-hi[0]),max(lo[2]-z,0,z-hi[2]))
 src=[]
 for v in meta:
  pos,indices=source_loader(v['id']);p=np.rint(np.asarray(pos,dtype=np.float32).reshape(-1,3)*4096).astype('<i2').astype(float)/4096;idx=np.asarray(indices,dtype=np.uint32).reshape(-1,3);uniq,inv=np.unique(p,axis=0,return_inverse=True);parent=np.arange(len(uniq))
  def root(a):
   while parent[a]!=a:parent[a]=parent[parent[a]];a=parent[a]
   return a
  for t in inv[idx]:
   for x,y in [(t[0],t[1]),(t[0],t[2])]:parent[root(x)]=root(y)
  roots=np.array([root(i) for i in inv]);groups=[np.flatnonzero(roots==q)for q in np.unique(roots)]
  if v['kind']=='pebbles':assert len(groups)==v['options']['count'],(v['id'],len(groups),v['options']['count'])
  src.append((p,groups,float(np.max(np.linalg.norm(p[:,[0,2]],axis=1)))))
 out=[]
 for district in range(district_count):
  box=bounds[district];lo,hi=box;side=-1 if (lo[0]+hi[0])/2<0 else 1
  for slot in range(7):
   kind=0 if slot<4 else 1;vid=(district*3+slot)%6 if not kind else 6+(district+slot)%4;v=meta[vid];p,groups,r0=src[vid];scale=rng.uniform(.68,1.02) if not kind else rng.uniform(.55,.95);radius=r0*scale+.035;yaw=rng.uniform(0,math.tau);cs=math.cos(yaw);sn=math.sin(yaw);pv=p*scale;pv[:,[0,2]]=np.column_stack([cs*pv[:,0]-sn*pv[:,2],sn*pv[:,0]+cs*pv[:,2]])
   opts=[]
   for k in range(2800):
    x=rng.uniform(lo[0]-10,hi[0]+10);z=rng.uniform(lo[2]-8,hi[2]+8);dist=distbox(x,z,box)
    if not radius+.15<dist<9.7 or abs(x-road(z))<road_half_width+radius:continue
    sep=min(distbox(x,z,b)for i,b in enumerate(bounds)if i!=road_index)
    if sep<radius+.14:continue
    if any(math.hypot(x-t['x'],z-t['z'])<radius+t['radius']+.08 for t in trees):continue
    if any(math.hypot(x-o['x'],z-o['z'])<radius+o['radius']+.12 for o in out):continue
    if any(math.hypot(x-q['x'],z-q['z'])<q['outer']+radius+.1 for q in footpads):continue
    if any(s['position'][1]<1.7 and math.hypot(x-s['position'][0],z-s['position'][2])<radius+max(.5,s['scale']*1.7)for s in signs):continue
    # Favor road-facing accessible foundations, with staggered z and some side debris.
    score=dist*.7+abs(x-road(z))*.19+rng.random()*4+abs(z-((lo[2]+hi[2])*.5))*.015
    if district in focus_districts and slot<2:score+=abs(z-focus_z)*.1
    if slot in (2,5):score+=abs(z-(lo[2]+3))*.05
    opts.append((score,x,z,sep))
   found=None
   for score,x,z,sep in sorted(opts)[:100]:
    g=ground(x,z);gh=np.array([ground(x+xx,z+zz)for xx,_,zz in pv]);signed=pv[:,1]+g-gh
    mins=np.array([signed[ix].min()for ix in groups]);maxs=np.array([signed[ix].max()for ix in groups]);sink=max(.018,float(mins.max())+.022)
    if sink>.14 or np.count_nonzero(maxs-sink>.018)<math.ceil(len(groups)*.75) or (kind and np.min(maxs-sink)<.045):continue
    y=g-sink;found=(x,z,sep,y,float(np.min(maxs-sink)),float(np.max(mins-sink)),float(gh.max()-gh.min()),int(np.count_nonzero(maxs-sink>.018)));break
   if not found:raise ValueError(f'no physically grounded rubble {district}:{slot} opts={len(opts)} variant={vid} radius={radius} scale={scale} lastVisible={min(maxs-sink) if opts else None}')
   x,z,sep,y,above,support,delta,visible=found
   out.append({'id':len(out),'district':district,'variant':vid,'kind':kind,'x':round(x,7),'y':round(y,7),'z':round(z,7),'scale':round(scale,7),'yaw':yaw,'radius':radius,'height':float(p[:,1].max()*scale),'sourceClearance':sep-radius,'components':len(groups),'visibleComponents':visible,'smallestVisibleHeight':above,'highestBaseBelowGround':support,'groundDelta':delta})
  print(district,'groups',len(out),flush=True)
 assert len(out)==district_count*7

 return out
