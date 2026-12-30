from pathlib import Path
import json,math,hashlib,collections,time,struct
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=Path.cwd();t=time.monotonic();man=json.load(open('source-world/manifest.json'));bvh=[]
for m in man:
 v=np.fromfile(P/'source-world'/f"{m['i']}.p",dtype='<f4').reshape(-1,3);f=np.fromfile(P/'source-world'/f"{m['i']}.i",dtype='<u4').reshape(-1,3)
 tree=BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True,epsilon=0.0)
 bvh.append((m['name'],tree,v.min(0).tolist(),v.max(0).tolist()))
 print('BVH',m['i'],len(f),flush=True)
print('built',round(time.monotonic()-t,3),flush=True)
d=json.load(open('plants.json'));raw=Path('plants.bin').read_bytes();signs=json.load(open('charts2.json'))['signs'];out=bytearray();plants=[];reports=[];inputtotal=0
def src_ray(p,x,y,cache):
 key=(round(float(x)*10000),round(float(y)*10000))
 if key in cache:return cache[key]
 o=[p['origin'][i]+p['right'][i]*x+(y if i==1 else 0)+p['normal'][i]*.8 for i in range(3)];direction=[-v for v in p['normal']];end=[o[i]+direction[i]*1.65 for i in range(3)];lo=[min(a,b)for a,b in zip(o,end)];hi=[max(a,b)for a,b in zip(o,end)]
 best=1.65;hit=None
 for name,tree,mn,mx in bvh:
  if any(lo[i]>mx[i] or hi[i]<mn[i] for i in range(3)):continue
  q,n,f,dist=tree.ray_cast(Vector(o),Vector(direction),best)
  if q is not None and dist>.02 and dist<best:best=dist;hit=name
 value=(.8-best,hit) if hit is not None else (None,None);cache[key]=value;return value
def unpack(p,k):
 l=p[k];v=np.frombuffer(raw[l['vertexOffset']:l['indexOffset']],np.uint8).reshape(-1,24).copy();idx=np.frombuffer(raw[l['indexOffset']:l['indexOffset']+l['triangles']*6],'<u2').reshape(-1,3).copy();return v,idx
def qfield(a,offset,count):return np.frombuffer(a[:,offset:offset+count*2].copy().tobytes(),'<i2').reshape(-1,count).copy()
def writefield(a,v,offset,count):a[:,offset:offset+count*2]=np.asarray(v,'<i2').view('u1').reshape(-1,count*2)
def correct(p,k,cache):
 v,ix=unpack(p,k);pos=qfield(v,0,3);joints=qfield(v,6,3);organ=v[:,18].copy();n=len(v);bad=np.zeros(n,bool);shift=np.zeros(n,np.int32);gaps=np.full(n,np.inf);orig=pos.copy()
 for i,(x,y,z) in enumerate(pos):
  h,who=src_ray(p,x*.001,y*.001,cache)
  if h is None:continue
  dz=math.ceil((h+.004)*1000)-int(z);gaps[i]=z*.001-h
  if dz>100:bad[i]=True
  elif dz>0:shift[i]=dz
 # Leaf and veins are rigid about their original petiole. Mild necessary correction is shared.
 group=collections.defaultdict(list)
 for i in range(n):
  if organ[i] in (1,5):group[tuple(joints[i])].append(i)
 leaf_groups=0;wind_groups=0;discarded_groups=0
 for ids in group.values():
  if any(bad[ids]):bad[ids]=True;discarded_groups+=1;continue
  adj=int(max(shift[ids]));shift[ids]=adj
  # Apply same displacement to hinge; deterministic source shape retained.
  joints[ids,2]+=adj;leaf_groups+=1
  if min(gaps[ids]+adj*.001)<.032:
   v[ids,18]+=16
  else:wind_groups+=1
 pos[:,2]+=shift.astype(np.int16)
 # For non-leaf organ hinges (stems) keep fixed; vertex clamp only on contact.
 # Reject any deeply intersecting triangle; preserve source hierarchy elsewhere.
 keep=np.all(~bad[ix],axis=1);initial_removed=int((~keep).sum())
 # Actual interior test at triangle centroid; no claim about all continuous surfaces.
 centre=pos[ix].astype(np.float64).mean(1)*.001;deep=0;maxpenetration=0.
 for t0 in np.flatnonzero(keep):
  x,y,z=centre[t0];h,who=src_ray(p,x,y,cache)
  if h is not None and h-z>.018:keep[t0]=False;deep+=1;maxpenetration=max(maxpenetration,h-z)
 ix=ix[keep];total=p[k]['triangles'];removed=total-len(ix)
 if not len(ix):return None,{'level':k,'reason':'empty'}
 # Validate every retained vertex and centroid after correction, using actual BVH.
 used=np.unique(ix);remap=np.full(n,-1,np.int32);remap[used]=np.arange(len(used));ix=remap[ix].astype('<u2');v=v[used];pos=pos[used];joints=joints[used];shift=shift[used]
 writefield(v,pos,0,3);writefield(v,joints,6,3);
 minGap=1e9;maxPen=0.;noHit=0;wrong=0;intersections=0
 for x,y,z in pos:
  h,who=src_ray(p,x*.001,y*.001,cache)
  if h is None:noHit+=1;continue
  if who!=p['name']:wrong+=1
  minGap=min(minGap,z*.001-h);maxPen=max(maxPen,h-z*.001)
 o=np.array(p['origin']);basis=np.stack([p['right'],[0,1,0],p['normal']],1);world=pos.astype(float)*.001@basis.T+o;t3=world[ix];lo=t3.min(1);hi=t3.max(1)
 for s in signs:
  if s['source']!=p['name']:continue
  sl,sh=np.array(s['bounds']);intersections+=int(np.sum(np.all((lo<=sh)&(hi>=sl),axis=1)))
 metrics={'level':k,'verts_before':n,'verts_after':len(v),'tri_before':total,'tri_after':len(ix),'initial_group_triangle_removed':initial_removed,'centroid_removed':deep,'maxRemovedCentroidPenetration':maxpenetration,'maxCorrection_mm':int(max(shift,default=0)),'adjustedVertices':int((shift>0).sum()),'maxRetainedVertexPenetration':float(maxPen),'minGap':float(minGap),'noRayHit':noHit,'otherInstanceFirstHit':wrong,'signTriangleAABBOverlap':intersections,'leafGroups':leaf_groups,'windGroups':wind_groups,'discardedGroups':discarded_groups}
 if removed/total>.18 or intersections>0 or maxPen>.001: return None,{**metrics,'reason':'quality gate'}
 l={**p[k],'vertices':len(v),'triangles':len(ix),'bounds':{'min':(pos.min(0)*.001).tolist(),'max':(pos.max(0)*.001).tolist()},'sourceMetric':metrics};return (v.tobytes(),ix.tobytes(),l),metrics
for p in d['plants']:
 cache={};a,r=correct(p,'mid',cache);f,s=correct(p,'far',cache)
 row={'i':p['i'],'name':p['name'],'species':p['species'],'mid':r,'far':s,'cacheQueries':len(cache),'accepted':a is not None and f is not None};reports.append(row)
 if row['accepted']:
  q={**p}
  for key,x in [('mid',a),('far',f)]:
   vv,ii,l=x;l['vertexOffset']=len(out);out.extend(vv);l['indexOffset']=len(out);out.extend(ii);q[key]=l
  plants.append(q)
 print('plant',p['i'],row['accepted'],r.get('tri_after'),r.get('centroid_removed'),r.get('maxRetainedVertexPenetration'),r.get('reason',''),s.get('reason',''),flush=True)
texture={**d['texture'],'offset':len(out)};out.extend(raw[d['texture']['offset']:]);result={**d,'plants':plants,'texture':texture,'bytes':len(out),'bufferSHA':hashlib.sha256(out).hexdigest()}
Path('plants-conformed.json').write_text(json.dumps(result,indent=1));Path('plants-conformed.bin').write_bytes(out)
receipt={'method':'Blender native mathutils.bvhtree actual exported world meshes, triangle vertex and centroid queries all levels; scoped, not continuous triangle intersection proof','sourceTriangles':sum(m['triangles']for m in man),'sourceVertices':sum(m['verts']for m in man),'counts':dict(collections.Counter(p['name']for p in plants)),'accepted':len(plants),'rejected':len(d['plants'])-len(plants),'seconds':time.monotonic()-t,'plants':reports}
Path('conform-receipt.json').write_text(json.dumps(receipt,indent=2));print('TOTAL',len(plants),receipt['counts'],receipt['seconds'],flush=True)
