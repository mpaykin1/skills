"""Manually read approximate source-photo rail crown centres, not pixel-precise synthetic ground truth. Report projected current trajectory against them."""
import json,numpy as np,math
from pathlib import Path
P=Path(__file__).parent;Q=json.loads((P/'fixtures-stock.json').read_text())['rails'];wf,hf=828,481;W,H=844,490;f=math.tan(math.radians(57)/2);yaw=-.055;pitch=.034;eye=np.array([.2,1.48,8.45]);right=np.array([math.cos(yaw),0,math.sin(yaw)]);look=np.array([math.sin(yaw)*math.cos(pitch),math.sin(pitch),-math.cos(yaw)*math.cos(pitch)]);up=np.cross(right,look)
def project(pts):
 a=pts-eye;Z=a@look;return np.stack(((.5+.5*(a@right)/(f*W/H*Z))*W,(.5-.5*(a@up)/(f*Z))*H,Z),axis=1)
trace=[[327,424,476],[346,401,473],[366,384,482],[385,373,495],[404,365,511],[423,358,529],[443,353,546],[462,349,563],[476,347,576]]
rows=[];tri=[[],[]]
for obj in Q:
 v=np.array(obj['p']);faces=np.array(obj['ix']).reshape(-1,3);pp=project(v)
 for ix in faces:
  X=v[ix];n=np.cross(X[1]-X[0],X[2]-X[0]);l=np.linalg.norm(n);z=np.mean(X[:,2]);npy=np.mean(X[:,1]);tiny=v[np.abs(v[:,2]-z)<.26]
  if pp[ix,2].min()<.05 or l<1e-9 or n[1]<.5*l or not len(tiny) or npy-np.min(tiny[:,1])<.115:continue
  tri[obj['id']//13].append(pp[ix])
for y,L,R in trace:
 py=H*y/hf;vals=[]
 for side in tri:
  xx=[]
  for xs in side:
   if min(xs[:,1])>py or max(xs[:,1])<py:continue
   for a,b in zip(xs,np.roll(xs,-1,axis=0)):
    if min(a[1],b[1])<=py<=max(a[1],b[1]) and abs(a[1]-b[1])>1e-9:xx.append(a[0]+(b[0]-a[0])*(py-a[1])/(b[1]-a[1]))
  vals.append(None if not xx else (max(xx)+min(xx))/2/W*wf)
 rows.append(dict(photoRowY=y,photoXY=[L,R],actualProjectedXY=vals,deltaPx=[round(val-ref,2)if val is not None else None for val,ref in zip(vals,[L,R])]))
obj={'source':'Frozen owner photo 828×481; approximate manually observed centre of each visible rail crown (rough uncertainty ±3–5 px). The actual comparison projects the final 3D rail head triangles through the unchanged canonical camera; not a silhouette IoU. Original R16 route remains unaltered by this pass.','rows':rows};(P/'reference-rail-trace.json').write_text(json.dumps(obj,indent=2));print(rows)
