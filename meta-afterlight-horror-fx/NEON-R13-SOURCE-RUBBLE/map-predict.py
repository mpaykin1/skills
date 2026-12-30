import numpy as np,zstandard as z,json,hashlib
from pathlib import Path
zc=z.ZstdCompressor(level=15)
def pred(a,mode):
 b=a.copy()
 if mode&1:
  b[:,:,1]=a[:,:,1]-a[:,:,0];b[:,:,2]=a[:,:,2]-a[:,:,1]
 m=mode>>1
 if m==1:b[:,1:]=b[:,1:]-b[:,:-1]
 elif m==2:b[1:]=b[1:]-b[:-1]
 elif m==3:
  a=b.copy();x=a.astype(np.int16);left=x[1:,:-1];up=x[:-1,1:];ul=x[:-1,:-1];p=np.where(ul>=np.maximum(left,up),np.minimum(left,up),np.where(ul<=np.minimum(left,up),np.maximum(left,up),left+up-ul));b[1:,1:]=(x[1:,1:]-p).astype('u1');b[0,1:]=a[0,1:]-a[0,:-1];b[1:,0]=a[1:,0]-a[:-1,0]
 return b.transpose(2,0,1).tobytes()
def restore(raw,size,mode):
 b=np.frombuffer(raw,'u1').reshape(3,size,size).transpose(1,2,0).copy();m=mode>>1
 if m==1:b=np.cumsum(b,axis=1,dtype='u1')
 elif m==2:b=np.cumsum(b,axis=0,dtype='u1')
 elif m==3:
  b[0]=np.cumsum(b[0],axis=0,dtype='u1');b[:,0]=np.cumsum(b[:,0],axis=0,dtype='u1')
  for y in range(1,size):
   for x in range(1,size):
    l=b[y,x-1].astype('i2');u=b[y-1,x].astype('i2');ul=b[y-1,x-1].astype('i2');p=np.where(ul>=np.maximum(l,u),np.minimum(l,u),np.where(ul<=np.minimum(l,u),np.maximum(l,u),l+u-ul));b[y,x]=(b[y,x].astype('i2')+p).astype('u1')
 if mode&1:b[:,:,1]+=b[:,:,0];b[:,:,2]+=b[:,:,1]
 return b
for size in [128,256]:
 raw=Path(f'maps-{size}.bin').read_bytes();a=np.frombuffer(raw,'u1').reshape(-1,size,size,3);assert len(a)==20
 choices=[];modes=[]
 for x in a:
  candidates=[pred(x,m) for m in range(8)];sizes=[len(zc.compress(p)) for p in candidates];m=int(np.argmin(sizes));b=candidates[m];assert np.array_equal(restore(b,size,m),x);modes.append(m);choices.append(b)
 packed=b''.join(choices);print(size,'raw zstd',len(zc.compress(raw)),'new',len(zc.compress(packed)),'modes',modes,flush=True)
 Path(f'maps-{size}-pred.bin').write_bytes(packed);Path(f'maps-{size}-pred.json').write_text(json.dumps({'modes':modes,'sha':hashlib.sha256(packed).hexdigest(),'rawSHA':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)},indent=2))
