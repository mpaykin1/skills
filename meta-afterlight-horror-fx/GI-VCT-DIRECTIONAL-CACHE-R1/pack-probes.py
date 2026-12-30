import numpy as np,base64,json,hashlib,math,sys
from pathlib import Path
from vct_native import pyramid
a=np.load(sys.argv[1] if len(sys.argv)>1 else 'private-voxels-279.npy');levels,native=pyramid(a)
def enc(a):return base64.b64encode(np.asarray(a,np.uint8).tobytes()).decode()
iso=[a]
while iso[-1].shape[0]>1:
 x=iso[-1];n=x.shape[0]//2
 z=x.astype(np.int64).reshape(n,2,n,2,n,2,4).sum((1,3,5));iso.append(((z+4)//8).astype(np.uint8))
directions=[[x[k]for x in levels] for k in range(6)]
# CPU independent trilinear / mip-linear sampler using normalized coordinates.
def tex(A,q):
 n=A.shape[0];p=np.asarray(q,dtype=np.float64)*n-.5;i=np.floor(p).astype(int);f=p-i;out=np.zeros(4)
 for z in range(2):
  for y in range(2):
   for x in range(2):
    k=np.clip(i+np.array([x,y,z]),0,n-1);w=(f[0]if x else 1-f[0])*(f[1]if y else 1-f[1])*(f[2]if z else 1-f[2]);out+=A[k[2],k[1],k[0]].astype(float)*w/255
 return out
def lod_tex(levels,q,lod):
 t=np.clip(lod,0,len(levels)-1);i=int(t);j=min(i+1,len(levels)-1);return tex(levels[i],q)*(1-(t-i))+tex(levels[j],q)*(t-i)
def trace(origin,normal,d,aniso):
 o=np.asarray(origin,float);n=np.asarray(normal,float);d=np.asarray(d,float);d/=np.linalg.norm(d);step=2/64;dst=step;start=o+n*dst;acc=np.zeros(4);face=[0 if d[0]<0 else 1,2 if d[1]<0 else 3,4 if d[2]<0 else 5];weights=d*d
 for _ in range(64):
  if acc[3]>=.999999 or dst>.80:break
  q=start+d*dst
  if np.any(q<0)or np.any(q>1):break
  diam=2*.25*dst;mip=math.log2(diam/step)
  if aniso:
   v=sum(weights[k]*lod_tex(directions[face[k]],q,max(mip-1,0))for k in range(3))
   if mip<1:v=tex(a,q)*(1-max(0,mip))+v*max(0,mip)
  else:v=lod_tex(iso,q,mip)
  acc+=(1-acc[3])*v;dst+=diam*.5
 return np.clip(np.rint(acc*255),0,255).astype(np.uint8)
# Actual emissive cells; position probes anchored around source voxel coordinates.
# select high-emission cells across the sign volume and test six axes plus diagonals.
coords=np.argwhere((a[...,:3]>0).any(3));rng=np.random.default_rng(612)
anchors=coords[np.linspace(0,len(coords)-1,32,dtype=int)]
P=[];D=[];N=[];ref=[[],[]]
for i in range(128):
 z,y,x=anchors[i%len(anchors)];q=(np.array([x,y,z])+.5)/64
 d=np.array([[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0],[1,0,1],[-1,0,-1]][(i//16)%8],float);d/=np.linalg.norm(d)
 # launch towards the selected real emission cell, from 0.25-0.45 normalized units away.
 o=np.clip(q-d*(.25+.15*(i%3)),.03,.97);n=np.zeros(3)
 P.append([*o,0]);D.append([*d,0]);N.append([*n,0])
 for k in [0,1]:ref[k].append(trace(o,n,d,bool(k)).tolist())
out={'size':64,'base':enc(a),'directional':[[enc(x)for x in l]for l in directions],'isotropic':[enc(x)for x in iso],'positions':P,'directions':D,'normals':N,'reference':ref,'native':native}
Path('probe-data.json').write_text(json.dumps(out,separators=(',',':')))
print('CPU reference',sum(any(v[:3])for v in ref[0]),sum(any(v[:3])for v in ref[1]),'changed',sum(x!=y for x,y in zip(*ref)),flush=True)
