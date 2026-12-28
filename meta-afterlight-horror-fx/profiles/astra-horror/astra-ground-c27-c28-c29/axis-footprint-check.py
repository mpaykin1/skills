"""Exact planar overlap and affine gap of real three-dimensional underside/floor triangle pairs. Measures real area, not hull of disconnected samples."""
import numpy as np,json,collections,itertools,os
from scipy.spatial import ConvexHull
from pathlib import Path as P
p=P(__file__).resolve().parent;raw=json.loads((p/'axis-physical-bed-input.json').read_text());delta={q['id']:q for q in json.loads((p/'axis-milled-floor.json').read_text())};grid=collections.defaultdict(list)
mode=os.getenv('SUPPORT_PAIR','stone');roles={'shoe-rail':('machined bed-shoe','rail'),'shoe-chair':('machined bed-shoe','machined chair'),'chair-rail':('machined chair','rail')}
if mode in roles:
 def reflected(q):
  a=dict(q);a['p']=[[x,-y,z]for x,y,z in q['p']];a['ix']=np.array(q['ix']).reshape(-1,3)[:,[0,2,1]].reshape(-1).tolist();return a
 src,support=roles[mode];rigs=raw['rig'];raw={'deck':[reflected(q)for q in rigs if q['name']==support],'rig':[reflected(q)for q in rigs if q['name']==src]};delta={}
def tri(q):return np.array(q['p'])[np.array(q['ix']).reshape(-1,3)]
def area(a):
 a=np.array(a);return abs(float(np.dot(a[:,0]-a[0,0],np.roll(a[:,1]-a[0,1],-1))-np.dot(a[:,1]-a[0,1],np.roll(a[:,0]-a[0,0],-1))))*.5
def clip(pol,h):
 out=[];A=pol[-1];FA=h[0]*A[0]+h[1]*A[1]+h[2]
 for B in pol:
  FB=h[0]*B[0]+h[1]*B[1]+h[2]
  if (FA>=0)!=(FB>=0):out.append(A+(B-A)*(FA/(FA-FB)))
  if FB>=0:out.append(B)
  A=B;FA=FB
 return out
def prep(t):
 a=t[:,[0,2]].copy();h=np.linalg.solve(np.column_stack((a,np.ones(3))),t[:,1]);lo=a.min(axis=0);hi=a.max(axis=0)
 if np.cross(a[1]-a[0],a[2]-a[0])<0:a=a[[0,2,1]]
 eq=[]
 for A,B in zip(a,np.roll(a,-1,axis=0)):
  x,z=B-A;eq.append([-z,x,z*A[0]-x*A[1]])
 return a,h,lo,hi,eq
rows=[]
for k in raw['deck']:
 t=tri(delta.get(k['id'],k));t=t[np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])[:,1]>1.e-10]
 for z in t:
  a,h,lo,hi,e=prep(z);ind=len(rows);rows.append((a,h,lo,hi,e,k['id']))
  for i in range(int(np.floor(lo[0])),int(np.floor(hi[0]))+1):
   for j in range(int(np.floor(lo[1])),int(np.floor(hi[1]))+1):grid[i,j].append(ind)
out=[]
for q in raw['rig']:
 if mode=='stone' and q['name'] not in ['wood','machined bed-shoe']:continue
 t=tri(q);t=t[np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])[:,1]<-1.e-10];top=0;sumA=0;c=0;minimum=None;best=None;near=None
 for nt,z in enumerate(t):
  a,h,lo,hi,_=prep(z);ids=set()
  for i in range(int(np.floor(lo[0])),int(np.floor(hi[0]))+1):
   for j in range(int(np.floor(lo[1])),int(np.floor(hi[1]))+1):ids.update(grid[i,j])
  for i in ids:
   b,H,L,U,eq,stone=rows[i]
   if np.any(hi<L) or np.any(lo>U):continue
   pol=list(a);gap=h-H
   for e in eq:
    pol=clip(pol,e)
    if len(pol)<3:break
   if len(pol)<3:continue
   pol=clip(pol,gap+np.array([0,0,.000002]));
   if len(pol)<3:continue
   ga=(np.asarray(pol)@gap[:2]+gap[2]);m=int(np.argmin(ga));md=float(ga[m]);X=pol[m]
   if minimum is None or md<minimum:minimum=md;near=dict(xz=X.tolist(),foot=float(X@h[:2]+h[2]),stone=stone)
   contact=clip(pol,np.array([0,0,.0001])-gap)
   if len(contact)<3:continue
   A=area(contact)
   if A<1e-14:continue
   c+=1;sumA+=A
   if A>top:top=A;best=dict(sourceFace=nt,stone=stone,xz=np.mean(contact,axis=0).tolist(),worldFootY=float(np.mean(contact,axis=0)@h[:2]+h[2]),patchXZ=np.array(contact).tolist())
 out.append(dict(id=q['id'],largestSingleAreaM2=top,totalPairedAreaM2=sumA,pairs=c,witness=best,minimumM=minimum,near=near,passLocalArea=top>1.e-6))
neg=[(q['id'],q['minimumM'],q['largestSingleAreaM2'])for q in out if not q['passLocalArea']];(p/('axis-physical-support-patches.json' if mode=='stone'else 'axis-support-'+mode+'.json')).write_text(json.dumps(dict(method='Exact intersection polygons of projected underside/positive floor triangles clipped by true affine vertical gap -2µm..0.1mm. Report largest single contiguous triangle-pair patch; declared positive patch >1mm². This is simulated solid contact, not material stress engineering.',parts=len(out),missing=neg,rows=out),indent=2));print('true continuous areas',len(out)-len(neg),'/',len(out),neg,flush=True)
