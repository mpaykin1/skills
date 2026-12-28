"""Independent readback of actual native RGBA archive, no screenshot production or owner delivery."""
from pathlib import Path
import json,zlib,hashlib,numpy as np
p=Path(__file__).resolve().parent;d=p/'native-r2-k4-compact';base=p.parent/'drowned-city-reference-round16';sha=lambda b:hashlib.sha256(b).hexdigest();q=json.loads((d/'receipt.json').read_bytes());raw=(d/'native-rgba.bin').read_bytes();assert q.get('archiveSHA256',sha(raw))==sha(raw)
a=[]
for r in q['records']:
 x=np.frombuffer(zlib.decompress(raw[r['offset']:r['offset']+r['bytes']]),np.uint8).copy().reshape(r['shape']);
 if r['baseID'] is not None:x^=a[r['baseID']]
 assert sha(x.tobytes())==r['rgbaSHA'];a.append(x)
get=lambda n:a[q['frames'][n]['record']][:,:,:3].astype(np.int16)
f=json.loads((base/'frozen-art-contract-r16.json').read_text());w=json.loads((base/'local-source-contract.json').read_text())['warm'];specs={x['source_id']:x for x in [*f['source_pairs'],*f['optics_pairs'],f['wet_bounce_pair'],w]};rows=[]
if 'hero'in q['frames']:
 main=get('hero');H,W=main.shape[:2];xs=(np.arange(W)+.5)/W;ys=(np.arange(H)+.5)/H
 for r in q['masks']:
  n=r['source_id'];s=specs[n];m=np.zeros((H,W),bool)
  for l,t,rr,b in s['intended_masks']:m|=(xs>=l)&(xs<=rr)&(ys[:,None]>=t)&(ys[:,None]<=b)
  delta=np.max(np.abs(main-get(n+'-off')),2);ct=int((delta>=3).sum());outside=int(((delta>=3)&~m).sum());assert r['changed_pixels']==ct and r['outside_pixels']==outside and r['changedAny']==int((delta>0).sum())
  result={'source_id':n,'changed_pixels':ct,'outside_pixels':outside,'minimum':max(5,H*W*.0001),'outsideLimit':s['outside_max_ratio'],'exactReon':q['frames'][n+'-reon']['png']==q['frames']['hero']['png'],'pass':ct>=max(5,H*W*.0001) and outside/max(1,ct)<=s['outside_max_ratio'] and q['frames'][n+'-reon']['png']==q['frames']['hero']['png']};assert result['exactReon']==r['exactReon'];rows.append(result)
mirror={}
if 'water-normal'in q['frames']:
 mask=get('water-normal');mask=(mask[:,:,1]>205)&(mask[:,:,1]>mask[:,:,0]+55)&(mask[:,:,1]>mask[:,:,2]+55)
 for n,k in [('realMirror','mirror-real-lamp-off'),('k4Mirror','mirror-k4-wick-off')]:
  if k not in q['frames'] or n not in q:continue
  delta=get('mirror-on')-get(k);v=np.max(np.abs(delta),2);warm=(delta[:,:,0]>delta[:,:,1])&(delta[:,:,1]>=delta[:,:,2])&(delta[:,:,0]>0)&(v>=3)&mask;out={'normalMaskPixels':int(mask.sum()),'changedAny':int(((v>0)&mask).sum()),'changedGe3':int(((v>=3)&mask).sum()),'warmPixels':int(warm.sum()),'exactReon':q[n]['exactReon']};assert out==q[n];mirror[n]=out
R={'status':q['status'],'scene':'A02 R18+R2+K4 microprofile','artifact':q['artifact'],'trueR2Artifact':q['baselineArtifact'],'coldExact':q.get('offExact'),'coldTrueRepeat':q.get('trueR2Repeat'),'exactModuleOff':q.get('moduleOffExact'),'exactModuleReon':q.get('moduleReon'),'sourceGuard':q.get('receiptOn',{}).get('state',{}).get('visibility'),'canonicalNewPass':0,'frameHashes':q['frames'],'nativeArchiveSHA256':sha(raw),'nativeArchiveBytes':len(raw),'allRGBAExact':True,'sourceMasks':rows,'mirrorScope':mirror,'mirrorRestore':q.get('mirrorRestore'),'errors':q['errors'],'network':q['network'],'inspection':{k:q.get(k)for k in ('hit','inspect','returnExact','returnFrameExact')},'portrait':'NOT_RUN','C26':'NEEDS_REWORK','W04':'NOT_CLAIMED','Q05Full':'NOT_CLAIMED','physicalIPhone':'NOT_RUN','ownerAccepted':False}
for mode in ('hq','portrait'):
 rr=p/f'native-r2-k4-{mode}'/'receipt.json'
 if rr.exists():
  b=json.loads(rr.read_bytes());R[mode]={k:b.get(k)for k in ('status','artifact','frames','errors','network','moduleOffExact','moduleReon','hit','returnExact','returnFrameExact','blocker')}
  if mode=='hq':R['HQCompactIsolatedExact']={n:q['frames'].get(n,{}).get('png')==b['frames'].get(n,{}).get('png') and n in q['frames'] and n in b['frames'] for n in ['macro',*['side'+str(i)for i in range(6)]]}
  if mode=='hq' and 'hero' in b['frames'] and 'record' in b['frames']['hero']:
   from scipy.ndimage import gaussian_filter
   rawHQ=(rr.parent/'native-rgba.bin').read_bytes();AA=[]
   for r in b['records']:
    xx=np.frombuffer(zlib.decompress(rawHQ[r['offset']:r['offset']+r['bytes']]),np.uint8).copy().reshape(r['shape'])
    if r['baseID'] is not None:xx^=AA[r['baseID']]
    assert sha(xx.tobytes())==r['rgbaSHA'];AA.append(xx)
   x=get('hero').astype(np.float64);y=AA[b['frames']['hero']['record']][:,:,:3].astype(np.float64);m=gaussian_filter(x,sigma=(1.5,1.5,0));n=gaussian_filter(y,sigma=(1.5,1.5,0));v=gaussian_filter(x*x,sigma=(1.5,1.5,0))-m*m;w=gaussian_filter(y*y,sigma=(1.5,1.5,0))-n*n;c=gaussian_filter(x*y,sigma=(1.5,1.5,0))-m*n;R['HQCompactHero']={'ssim':float((((2*m*n+6.5025)*(2*c+58.5225))/((m*m+n*n+6.5025)*(v+w+58.5225))).mean()),'maeRGB':float(np.abs(x-y).mean()),'changedAny':int(np.any(x!=y,2).sum()),'maxRGB':float(np.abs(x-y).max())}
block=p/'native-r2-k4-portrait-blocker.json'
if block.exists(): R['portraitBlocker']=json.loads(block.read_text());R['status']='COMPACT_HQ_SCOPED_NATIVE_PORTRAIT_BLOCKED'
(p/'native-r2-k4-independent.json').write_text(json.dumps(R,indent=2));print(R['status'],R['coldExact'],len(rows),'all mask pass',len(rows)==9 and all(r['pass']for r in rows),mirror)
