"""Independent CPU protection of actual old emissive geometry across frozen direct/reflection views.
Select entire source-supported wire assemblies, never edit old emitters or fit pixels.
"""
from pathlib import Path
import json,numpy as np,math,collections
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=Path.cwd()
def bv(v,f):return BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True,epsilon=0)
V=np.fromfile('zone-V.bin','<f4').reshape(-1,3);I=np.fromfile('zone-indices.bin','<u4').reshape(-1,3);K=np.fromfile('zone-K.bin','<f4').reshape(-1,3);litidx=np.flatnonzero(K[I[:,0],0]>.5);lit=bv(V,I[litidx])
world=[];man=json.load(open('source-world/manifest.json'))
for m in man:
 p=np.fromfile(P/'source-world'/f"{m['i']}.p",'<f4').reshape(-1,3);f=np.fromfile(P/'source-world'/f"{m['i']}.i",'<u4').reshape(-1,3);world.append(bv(p,f))
plans=json.load(open('wire-accepted.json'));WV=np.fromfile('wire-V.bin','<f4').reshape(-1,3);WM=np.fromfile('wire-M.bin','<f4').reshape(-1,3);WF=np.fromfile('wire-I.bin','<u4').reshape(-1,3)
def unit(v):return v/np.linalg.norm(v)
def camera(cam,wh,mirror):
 target,pitch,yaw,d=cam;w,h=wh;aspect=w/h;d*=1.17 if aspect<.7 else 1;fov=max(.86,min(1.49,2*math.atan(math.tan(.86/2)/min(1,aspect))))
 target=np.array(target,dtype='f8');e=target+np.array([math.sin(yaw)*math.cos(pitch)*d,math.sin(pitch)*d,-math.cos(yaw)*math.cos(pitch)*d])
 if mirror:e[1]*=-1;target[1]*=-1
 z=unit(e-target);x=unit(np.cross([0,1,0],z));y=np.cross(z,x)
 MV=np.array([[*x,-x@e],[*y,-y@e],[*z,-z@e],[0,0,0,1]],dtype='f4');g=1/math.tan(fov/2);n=.12;far=400
 PR=np.array([[g/aspect,0,0,0],[0,g,0,0],[0,0,(far+n)/(n-far),2*far*n/(n-far)],[0,0,-1,0]],dtype='f4');vp=np.zeros((4,4),dtype='f4')
 for j in range(4):
  for i in range(4):
   for k in range(4):vp[i,j]=float(vp[i,j])+float(PR[i,k])*float(MV[k,j])
 return e,vp,np.linalg.inv(vp.astype('f8'))
def project(v,m,W,H):
 q=np.c_[v,np.ones(len(v))]@m.T;good=q[:,3]>.12
 if not good.any():return None
 nd=q[good,:2]/q[good,3:];return (nd+1)*np.array([W/2,H/2])
cams=[]
for orient,wh in [('L',(640,360)),('P',(360,640))]:
 for v in json.load(open('cameras-wire-macro-private.json')):
  for mirror in [False,True]:
   wh0=(max(64,round(wh[0]*.5)),max(64,round(wh[1]*.5)))if mirror else wh
   cams.append((orient,v['name'],mirror,wh0,*camera(v['camera'],wh,mirror)))
def sourceOccluded(o,d,limit,mirror):
 for T in world:
  h,_,_,z=T.ray_cast(Vector(o),Vector(d),limit)
  if h is not None and z<limit-1e-5 and (not mirror or h.y>=-.015):return True
 return False
def test(p):
 v=WV[p['base']:p['base']+p['count']];m=WM[p['base']:p['base']+p['count']];f=WF[p['first']//3:(p['first']+p['indexCount'])//3]-p['base']
 # Source exact shape at max positive/negative deflection, rest, and native fixed phase 4.
 phases=[-1,0,1,math.sin(4*.9+p['id']*.73)];nr=nh=0;hits=[];visible=collections.Counter()
 for amp in phases:
  V0=(v+m*amp).astype('<f4');B=bv(V0,f)
  for orient,name,mirror,wh,e,mat,inv in cams:
   w,h=wh;xy=project(V0,mat,w,h)
   if xy is None:continue
   lo=np.maximum(0,np.floor(xy.min(0)-1).astype(int));hi=np.minimum([w-1,h-1],np.ceil(xy.max(0)+1).astype(int))
   if np.any(lo>hi):continue
   for px in range(lo[0],hi[0]+1):
    for py in range(lo[1],hi[1]+1):
     for ox,oy in [(.5,.5),(.2,.2),(.2,.8),(.8,.2),(.8,.8)]:
      vnd=inv@np.array([2*(px+ox)/w-1,2*(py+oy)/h-1,1,1]);d=unit(vnd[:3]/vnd[3]-e);nr+=1
      o,_,_,dist=B.ray_cast(Vector(e),Vector(d),400)
      if o is None:continue
      nh+=1
      q,_,t,z=lit.ray_cast(Vector(e),Vector(d),400)
      if q is not None and z>dist+1e-5 and not sourceOccluded(e,d,z,mirror):
       hits.append({'orientation':orient,'view':name,'mirror':mirror,'amp':amp,'oldSign':int(K[I[litidx[t],0],1]),'gapM':float(z-dist)})
       return False,nr,nh,hits
      if ox==.5 and oy==.5 and not mirror and amp==phases[-1] and not sourceOccluded(e,d,dist,False):visible[(orient,name)]+=1
 return True,nr,nh,dict((a+'-'+b,n)for (a,b),n in visible.items())

results=[];nr=nh=0
for p in plans:
 ok,n,m,w=test(p);nr+=n;nh+=m
 if not ok or w: print(p['id'],p['attempt'],ok,w,flush=True)
 results.append({'id':p['id'],'attempt':p['attempt'],'ok':ok,'visOrWitness':w})
json.dump({'views':len(cams),'rays':nr,'hits':nh,'results':results},open('wire-macro-cpu-receipt.json','w'),indent=2)
