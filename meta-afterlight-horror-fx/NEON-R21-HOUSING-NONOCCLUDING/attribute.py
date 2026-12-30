"""CPU source-space attribution of new casing occlusion. No native browser or edits."""
from pathlib import Path
import argparse,sys
import json,numpy as np,math,collections
from mathutils import Vector
from mathutils.bvhtree import BVHTree
q=argparse.ArgumentParser()
for name in ['pieces','source-dir','zone-geometry','zone-vertices','zone-indices','zone-kinds','cameras','out']:q.add_argument('--'+name,required=True)
args=q.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else None);SRC=Path(args.source_dir)
pieces=json.load(open(args.pieces)); G=json.load(open(args.zone_geometry))
V=np.fromfile(args.zone_vertices,'<f4').reshape(-1,3);I=np.fromfile(args.zone_indices,'<u4').reshape(-1,3);K=np.fromfile(args.zone_kinds,'<f4').reshape(-1,3)
assert np.all(K[I][:,:,0]==K[I][:,:1,0]);kind=K[I[:,0],0];sid=K[I[:,0],1].astype(int)
zone=BVHTree.FromPolygons(V.tolist(),I.tolist(),all_triangles=True,epsilon=0)
litidx=np.flatnonzero(kind>.5);lit=BVHTree.FromPolygons(V.tolist(),I[litidx].tolist(),all_triangles=True,epsilon=0)
pv=[];pf=[];pidx=[]
for k,p in enumerate(pieces):
 base=len(pv);pv.extend(p['V']);pf.extend([[i+base for i in t]for t in p['F']]);pidx.extend([k]*len(p['F']))
PV=np.array(pv,dtype='<f4');PI=np.array(pf,dtype='<u4')
housing=BVHTree.FromPolygons(PV.tolist(),PI.tolist(),all_triangles=True,epsilon=0)
man=json.load(open(SRC/'manifest.json'));world=[]
for m in man:
 v=np.fromfile(SRC/f"{m['i']}.p",'<f4').reshape(-1,3);f=np.fromfile(SRC/f"{m['i']}.i",'<u4').reshape(-1,3);world.append((m['name'],BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True,epsilon=0),v.min(0),v.max(0)))
def unit(v):return v/np.linalg.norm(v)
def camera(cam,wh):
 target,pitch,yaw,d=cam;w,h=wh;aspect=w/h;d*=1.17 if aspect<.7 else 1;fov=max(.86,min(1.49,2*math.atan(math.tan(.86/2)/min(1,aspect))))
 e=np.array(target)+np.array([math.sin(yaw)*math.cos(pitch)*d,math.sin(pitch)*d,-math.cos(yaw)*math.cos(pitch)*d]);z=unit(e-target);x=unit(np.cross([0,1,0],z));y=np.cross(z,x)
 MV=np.array([ [*x,-x@e],[*y,-y@e],[*z,-z@e],[0,0,0,1]],dtype='f4');g=1/math.tan(fov/2);n=.12;far=400
 PR=np.array([[g/aspect,0,0,0],[0,g,0,0],[0,0,(far+n)/(n-far),2*far*n/(n-far)],[0,0,-1,0]],dtype='f4')
 vp=np.zeros((4,4),dtype='f4')
 for j in range(4):
  for i in range(4):
   for k in range(4):vp[i,j]=float(vp[i,j])+float(PR[i,k])*float(MV[k,j])
 return e,vp,np.linalg.inv(vp.astype('f8'))
def project(v,m,W,H):
 q=np.c_[v,np.ones(len(v))]@m.T;good=q[:,3]>.12;nd=q[good,:2]/q[good,3:];return (nd+1)*np.array([W/2,H/2])
def closest_world(e,d,lim):
 best=lim;who=None
 for name,t,lo,hi in world:
  # exact BVH ray, no AABB false reject
  pos,no,idx,dist=t.ray_cast(Vector(e),Vector(d),best)
  if pos is not None and dist<best:best=dist;who=(name,int(idx))
 return best,who
def test(cam,wh,offsets):
 e,vp,inv=camera(cam,wh);w,h=wh;pp=project(PV,vp,w,h)
 # Per-volume projected boxes (not expanded mask hack; conservative scan for physical contact).
 rects=[];base=0
 for p in pieces:
  n=len(p['V']);xy=project(PV[base:base+n],vp,w,h);base+=n
  if not len(xy):continue
  lo=np.maximum(0,np.floor(xy.min(0)-2).astype(int));hi=np.minimum([w-1,h-1],np.ceil(xy.max(0)+2).astype(int))
  if np.all(lo<=hi):rects.append((lo,hi))
 pixels=set()
 for lo,hi in rects:pixels.update((x,y)for x in range(lo[0],hi[0]+1)for y in range(lo[1],hi[1]+1))
 rows=[];nrows=0;phits=0
 for px,py in sorted(pixels):
  for ox,oy in offsets:
   nd=np.array([2*(px+ox)/w-1,2*(py+oy)/h-1,1,1]);far=inv@nd;d=unit(far[:3]/far[3]-e);a,_,i,dist=housing.ray_cast(Vector(e),Vector(d),400);nrows+=1
   if a is None:continue
   phits+=1;p=pidx[i];a0,_,j,z=zone.ray_cast(Vector(e),Vector(d),400);a1,_,jj,z1=lit.ray_cast(Vector(e),Vector(d),400)
   if a1 is None or z1<=dist+1e-5:continue
   wall,who=closest_world(e,d,z1)
   if who:continue
   # Zone proxy omission vs actual old sign depth. Require actual old nearest sign face emissive.
   actual=a0 is not None and kind[j]>.5 and abs(z-z1)<.0001
   if not actual:continue
   # Physical ray reaches original emitter if new panel removed; closer new plate is real occluder.
   rows.append({'pixel':[px,py],'subpixel':[ox,oy],'piece':p,'newSign':pieces[p]['id'],'newRecipe':pieces[p]['recipe'],'oldSign':int(sid[j]),'originalTriangle':int(j),'housingTriangle':int(i),'gapM':float(z-dist),'oldDepthM':float(z),'panelDepthM':float(dist)})
 return {'wh':wh,'offsets':offsets,'rays':nrows,'newPanelHits':phits,'trueEmitterOcclusion':rows}
cam=json.load(open(args.cameras))[0]['camera']
res=test(cam,(640,360),[(.5,.5)]);print('hero centre',len(res['trueEmitterOcclusion']),res['trueEmitterOcclusion'],flush=True)
# Independently sample nearby subpixel positions and map support assembly families, not tune hero pixel.
near=test(cam,(640,360),[(.2,.2),(.2,.5),(.2,.8),(.5,.2),(.5,.5),(.5,.8),(.8,.2),(.8,.5),(.8,.8)])
print('hero 9-position',len(near['trueEmitterOcclusion']),collections.Counter(r['piece']for r in near['trueEmitterOcclusion']),flush=True)
json.dump({'camera':cam,'center':res,'near':near,'sourceMeshes':len(world),'sourceTriangles':sum(m['triangles']for m in man),'oldSignTriangles':len(I),'sourcePieces':len(pieces)},open(args.out,'w'),indent=2)
