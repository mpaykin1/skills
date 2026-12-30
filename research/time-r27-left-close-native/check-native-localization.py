"""Recheck actual captured neutral/active/return images; no image generation.
Pass a private authorized native evidence directory containing receipt.json
and exact source screenshots. No owner pixels are supplied with this kit.
"""
from pathlib import Path
import argparse,json,math
import numpy as np
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('native_dir',type=Path);p.add_argument('--output',type=Path);a=p.parse_args()
d=a.native_dir;r=json.loads((d/'receipt.json').read_text());g=r['gates']
assert g['outsideDifferentPixels']==0 and g['exactPixelReturn'] is True
rows=[]
def rgb(path):return np.array(Image.open(path).convert('RGB'))
for run in r['runs']:
 assert run['status']=='PASS' and not run['errors'] and not run['http']
 for name,v in run['views'].items():
  A=rgb(d/f"{run['mode']}-{name}-neutral.png");B=rgb(d/f"{run['mode']}-{name}-active.png");C=rgb(d/f"{run['mode']}-{name}-return.png")
  assert A.shape==B.shape==C.shape
  diff=np.max(np.abs(A.astype(np.int16)-B.astype(np.int16)),axis=2);mask=np.ones(diff.shape,bool)
  lo=v['movingRegion']['lo'];hi=v['movingRegion']['hi'];pad=g['outsideSupportPadPx']
  x0=max(0,int(math.floor(lo[0]))-pad);x1=min(diff.shape[1],int(math.ceil(hi[0]))+pad+1)
  y0=max(0,int(math.floor(lo[1]))-pad);y1=min(diff.shape[0],int(math.ceil(hi[1]))+pad+1);mask[y0:y1,x0:x1]=False
  result={'orientation':run['mode'],'view':name,'changedPixelsGe3':int((diff>=3).sum()),'outsideSupportDifferentPixels':int((diff[mask]>0).sum()),'exactPixelReturn':bool(np.array_equal(A,C))}
  assert result['changedPixelsGe3']==v['changedPixelsGe3']>=g['minChangedPixelsGe3']
  assert result['outsideSupportDifferentPixels']==v['outsideSupportDifferentPixels']==0
  assert result['exactPixelReturn']==v['exactPixelReturn']==True
  e=v['activeEvidence'];assert e['gpuBuffersExact'] and e['uvIndexGpuExact'] and e['sourceImagesUnchanged'] and e['glError']==0
  assert e['protectedPositionChanges']==e['protectedNormalChanges']==e['protectedTangentChanges']==0 and e['maxWorldError']<=g['maxWorldError']
  rows.append(result)
assert len(rows)==8
out={'status':'PASS_EXACT_RECHECK','views':rows,'scope':'actual native source image comparison; no model or screenshot distributed'}
if a.output:a.output.write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out,indent=2))
