import numpy as np,json,time
from pathlib import Path
from vct_native import pyramid
def exact_axis(a,m,axis,descending):
 # volume is indexed z,y,x. Divide into m-cell blocks, composite actual
 # full-resolution premultiplied voxel columns in the specified direction
 # before averaging across orthographic rays. Reference independent of mip code.
 x=a.astype(np.float32)/255;n=a.shape[0]//m
 # separate block and within-block per dimension, then put axis traversal last.
 x=x.reshape(n,m,n,m,n,m,4).transpose(0,2,4,1,3,5,6)
 inner=3+axis
 x=np.moveaxis(x,inner,-2)
 if descending:x=x[...,::-1,:]
 remain=np.concatenate([np.ones_like(x[...,:1,3]),np.cumprod(1.-x[...,:-1,3],axis=-1)],axis=-1)
 result=(x*remain[...,None]).sum(-2).mean((3,4))
 return result
def isotropic(a,m):
 n=a.shape[0]//m;return (a.astype(np.float32)/255).reshape(n,m,n,m,n,m,4).mean((1,3,5))
# Shader direction array x-,x+,y-,y+,z-,z+.
def metric(v,r):
 d=np.abs(v[...,:3]-r[...,:3]);empty=(r[...,:3].max(-1)<=1e-7);active=(r[...,:3].max(-1)>.001)|(v[...,:3].max(-1)>.001)
 leak=(v[...,:3].max(-1)>1/255)&empty
 return {'maeAll':float(d.mean()),'maeActive':float(d[active].mean())if active.any() else 0,'activeCells':int(active.sum()),'falseLightCells':int(leak.sum()),'falseLightEnergy':float(v[empty,:3].sum()),'max':float(d.max())}
report=[]
for f in sorted(Path('.').glob('private-voxels-*.npy')):
 a=np.load(f);assert a.dtype==np.uint8
 levels,native=pyramid(a);out={'volume':f.stem,'native':native,'levels':[]}
 for level,l in enumerate(levels,1):
  m=2**level;iso=isotropic(a,m);stats=[]
  for d,v in enumerate(l):
   axis=[2,2,1,1,0,0][d]
   ref=exact_axis(a,m,axis,d%2==0);data=v.astype(np.float32)/255
   stats.append({'direction':d,'anisotropic':metric(data,ref),'isotropic':metric(iso,ref)})
  out['levels'].append({'m':m,'stats':stats})
  if level in [1,2,3]:np.savez_compressed(f'{f.stem}-mip{level}.npz',*l)
 print(f.stem,[(x['m'],sum(z['anisotropic']['falseLightCells']for z in x['stats']),sum(z['isotropic']['falseLightCells']for z in x['stats']),round(sum(z['anisotropic']['maeAll']for z in x['stats']),6),round(sum(z['isotropic']['maeAll']for z in x['stats']),6))for x in out['levels']],flush=True)
 report.append(out)
Path('city-native-receipt.json').write_text(json.dumps(report,indent=2))
