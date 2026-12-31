"""Recheck actual native evidence without rerendering. Capture PNGs remain private."""
from pathlib import Path
import json,math,hashlib
import numpy as np
from PIL import Image
p=Path('native');d=json.loads((p/'receipt.json').read_text());entry=json.loads((p/'entry-receipt.json').read_text());assert len(d['runs'])==2 and all(x['status']=='PASS' for x in d['runs'])
rows=[]
for run in d['runs']:
 assert len(run['sequence'])==17 and len({x['positionSHA'] for x in run['sequence']})==17 and not run['errors'] and not run['http']
 for view,q in run['views'].items():
  A,B,C=[np.asarray(Image.open(p/f"{run['mode']}-{view}-{suffix}.png").convert('RGB')) for suffix in ['neutral','active','return']]
  diff=np.max(np.abs(A.astype(int)-B.astype(int)),axis=2)
  lo=q['movingRegion']['lo'];hi=q['movingRegion']['hi'];pad=d['gates']['outsideSupportPadPx'];n=int((diff>=3).sum())
  x0=max(0,int(math.floor(lo[0]))-pad);x1=min(diff.shape[1],int(math.ceil(hi[0]))+pad+1);y0=max(0,int(math.floor(lo[1]))-pad);y1=min(diff.shape[0],int(math.ceil(hi[1]))+pad+1);mask=np.ones(diff.shape,bool);mask[y0:y1,x0:x1]=False
  outside=int((diff[mask]>0).sum());ret=bool(np.array_equal(A,C));assert n==q['changedPixelsGe3'] and outside==q['outsideSupportDifferentPixels']==0 and ret==q['exactPixelReturn']==True and n>=d['gates']['minChangedPixelsGe3']
  e=q['activeEvidence'];assert e['gpuBuffersExact'] and e['uvIndexGpuExact'] and e['sourceImagesUnchanged'] and e['protectedPositionChanges']==e['protectedNormalChanges']==e['protectedTangentChanges']==0
  rows.append({'mode':run['mode'],'view':view,'changedPixelsGe3':n,'outsideDifferentPixels':outside,'exactReturn':ret,'changedSourceVertices':e['changedSourceVertices']})
 assert len(run['views'])==4
assert entry['status']=='PASS_ACTUAL_ENTRY_INPUT_CORRUPT_AND_STATIC_LOADER' and len(entry['negatives'])==4 and all(q['actualRangeInputEndpoint'] and q['actualRangeInputNeutral'] for q in entry['runs'])
r={'status':'PASS_INDEPENDENT_ACTUAL_FRAME_RECHECK','views':rows,'nativeReceiptSHA':hashlib.sha256((p/'receipt.json').read_bytes()).hexdigest(),'entryReceiptSHA':hashlib.sha256((p/'entry-receipt.json').read_bytes()).hexdigest()}
Path('native-recheck-receipt.json').write_text(json.dumps(r,indent=2));print(r['status'],len(rows))
