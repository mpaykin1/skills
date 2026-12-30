"""Source-neutral exact pixel / signed temporal diagnostic. No owner images bundled."""
import argparse,json
from PIL import Image
import numpy as np
p=argparse.ArgumentParser();p.add_argument('mode',choices=['pair','signed','temporal','visible']);p.add_argument('paths',nargs='+');a=p.parse_args()
def read(f):return np.asarray(Image.open(f).convert('RGBA')).astype('i2')
def metrics(v):
 m=np.abs(v[:,:,:3]).max(2);return {'any':int((m>0).sum()),'changed3':int((m>=3).sum()),'max':int(m.max()),'exactRGBA':bool(not np.any(v))}
arr=[read(f) for f in a.paths]
if a.mode=='pair':
 assert len(arr)==2
 result=metrics(arr[1]-arr[0])
elif a.mode in ['signed','temporal']:
 assert len(arr)==4
 u=arr[1]-arr[0];v=arr[3]-arr[2]
 su=np.abs(u[:,:,:3]).max(2)>=3;sv=np.abs(v[:,:,:3]).max(2)>=3;union=su|sv
 result={'actual':metrics(u),'reference':metrics(v),'supportXorAny':int(np.count_nonzero(np.any(u[:,:,:3]!=0,2)^np.any(v[:,:,:3]!=0,2))),'signedMaxDelta':int(np.abs(u-v).max()),'threshold3SupportIoU':float((su&sv).sum()/union.sum()) if union.any() else 1.}
else:
 assert len(arr)==3
 d=arr[1]-arr[0];m=np.abs(d[:,:,:3]).max(2);r=arr[2][:,:,0]>0
 h,w=r.shape;padded=np.pad(r,2);dilation=np.zeros_like(r)
 for dy in range(5):
  for dx in range(5):dilation|=padded[dy:dy+h,dx:dx+w]
 result={**metrics(d),'actualVisibleMask':int(r.sum()),'outsideMaskAny':int(((m>0)&~dilation).sum()),'outsideMask3':int(((m>=3)&~dilation).sum())}
print(json.dumps(result,indent=2))
