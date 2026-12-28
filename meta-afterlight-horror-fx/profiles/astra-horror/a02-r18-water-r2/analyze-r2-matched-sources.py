"""Independent lossless native archive checker; original frozen mask unchanged."""
from pathlib import Path
import json,hashlib,zlib,gzip
import numpy as np
from scipy.ndimage import binary_dilation,distance_transform_edt
P=Path(__file__).resolve().parent;D=P/'proof-r2-matched-sources';data=(D/'native-proof.json').read_bytes();p=json.loads(data);raw=(D/'native-rgba.bin').read_bytes();sha=lambda b:hashlib.sha256(b).hexdigest();assert sha(raw)==p['archiveSHA256']
A=[]
for r in p['records']:
 a=np.frombuffer(zlib.decompress(raw[r['offset']:r['offset']+r['bytes']]),np.uint8).copy().reshape(r['shape'])
 if r['base'] is not None:a^=A[r['base']]
 assert sha(a.tobytes())==r['rgbaSHA256'];A.append(a)
get=lambda n:A[p['frames'][n]['record']][:,:,:3].astype(np.int16)
on=get('hero');H,W=on.shape[:2];y=(np.arange(H)+.5)/H;x=(np.arange(W)+.5)/W
f=json.loads((P/'frozen-art-contract-r16.json').read_text());loc=json.loads((P/'local-source-contract.json').read_text())
gates=[]
for pair in f['source_pairs']+f['optics_pairs']+[f['wet_bounce_pair'],loc['warm']]:
 n='warm'if pair==loc['warm']else pair['source_id'];k='mask-'+n+'-off'
 if k not in p['frames']:continue
 m=np.zeros((H,W),bool)
 for x0,y0,x1,y1 in pair['intended_masks']:m|=(x>=x0)&(x<=x1)&(y[:,None]>=y0)&(y[:,None]<=y1)
 d=np.max(np.abs(on-get(k)),axis=2);changed=d>=3;ct=int(changed.sum());outside=int((changed&~m).sum())
 v={'id':pair['source_id'],'pix2':int((d>=2).sum()),'pix3':ct,'outside3':outside,'outsideRatio':outside/max(ct,1),'limit':pair['outside_max_ratio'],'pass':ct>=max(5,W*H*.0001)and outside/max(ct,1)<=pair['outside_max_ratio']}
 gates.append(v)
assert gates==p['sources']['maskStats']
normal=get('water-source-mask');water=(normal[:,:,1]>205)&(normal[:,:,1]>normal[:,:,0]+55)&(normal[:,:,1]>normal[:,:,2]+55);dilation=binary_dilation(water,iterations=3);dist=distance_transform_edt(~water)
reflect=[];outsidePixels=[]
for n in ('lamp','moon','arches','city','tram'):
 k='reflection-'+n+'-off'
 if k not in p['frames']:continue
 off=get(k);d=np.max(np.abs(on-off),2);q=(d>=3)&~dilation;out=int(q.sum())
 v={'id':n,'changedAt2':int((d>=2).sum()),'changedAt3':int((d>=3).sum()),'outsideActualWater':out,'pass':int((d>=2).sum())>=max(5,W*H*.0001)and out==0};reflect.append(v)
 for yy,xx in zip(*np.where(q)):
  outsidePixels.append({'source':n,'x':int(xx),'y':int(yy),'on':on[yy,xx].tolist(),'off':off[yy,xx].tolist(),'nativeNormalDebugRGB':normal[yy,xx].tolist(),'distanceToStrictWaterMaskPixels':float(dist[yy,xx]),'maxRGBDelta':int(d[yy,xx])})
assert reflect==p['sources']['reflectedStats']
hero=p['frames']['hero']['pngSHA256'];restores={k:p['frames'][k]['pngSHA256']==hero for k in ('masks-restored','source-mask-restored','reflection-restored')}
R={'scope':'Matched-startup native compact landscape. Frozen mask not modified. Source technical only, W04 FAIL under unchanged strict rule; no art or 85 acceptance.','artifact':p['artifact'],'camera':p['camera'],'readyMs':p['readyMs'],'previewMs':p['previewMs'],'totalMs':p['totalMs'],'frames':len(p['frames']),'uniqueRGBA':len(A),'archiveBytes':len(raw),'archiveSHA256':sha(raw),'nativeProofSHA256':sha(data),'allRGBAExact':True,'hero':hero,'restoreExact':restores,'errors':p['errors'],'network':p['network'],'frozenGates':gates,'frozenPassed':len(gates)==9 and all(v['pass']for v in gates),'reflectGates':reflect,'unrun':['city','tram'],'strictSpillPixels':outsidePixels,'status':'W04_NEEDS_REWORK','classification':'Eight contiguous boundary pixels by arcade pier3 contain substantially green native normal-debug mix (G97..202, RGB not pure marker), all y294; geometry independent audit, not broadening mask. Could be partial MSAA/depth/transparent coverage. No native independent coverage A/B yet; retain fail.'}
(P/'R18-WATER-R2-MATCHED-SOURCES.json').write_text(json.dumps(R,indent=2)+'\n')
(P/'r2-matched-sources-native-proof.json.gz').write_bytes(gzip.compress(data,compresslevel=9,mtime=0))
print(R['status'],'frozen',len(gates),'reflect',len(reflect),'outside',len(outsidePixels),'restores',restores)
