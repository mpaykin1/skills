import json,numpy as np,hashlib
from pathlib import Path
from PIL import Image
p=Path('results/frames')
contract=json.load(open('qa-contract.json'));native=json.load(open('results/native-proof.json'))
def a(f):return np.asarray(Image.open(p/f).convert('RGB'))
def compare(x,y):
 u=a(x);v=a(y);d=np.abs(u.astype(np.int16)-v.astype(np.int16));return {'pixels':int(u.shape[0]*u.shape[1]),'changedPixels':int((u!=v).any(axis=2).sum()),'maxRGBDelta':int(d.max()),'RGBMAE':float(d.mean()),'pixelExact':bool(np.array_equal(u,v))}
r={'hqCompact':{},'baselineHQ':{},'loop':{},'sourceMotion':{},'return':{},'native':native}
for label in ['portrait','landscape']:
 for s in contract['frames']:
  n=s['name'];r['hqCompact'][label+'/'+n]=compare(f'HQ-{label}-{n}.png',f'Compact-{label}-{n}.png');r['baselineHQ'][label+'/'+n]=compare(f'Source-Baseline-{label}-{n}.png',f'HQ-{label}-{n}.png')
 for mode in ['Source-Baseline','HQ','Compact']:
  r['loop'][mode+'/'+label]=compare(f'{mode}-{label}-start.png',f'{mode}-{label}-loop30.png')
  r['sourceMotion'][mode+'/'+label]=compare(f'{mode}-{label}-start.png',f'{mode}-{label}-phase8.png')
 r['return'][label]=compare(f'inspect-{label}-before.png',f'inspect-{label}-return.png')
source=json.load(open('results/source-audit.json'));counts=[]
for key,frames in native['frames'].items():
 if key.startswith('Source-Baseline'):continue
 expected=source['quality']['sourceLow' if 'portrait' in key else 'sourceHigh']['totalTriangles']
 for name,frame in frames.items():
  d=frame['state']['source'];got=sum(x['totalTriangles'] for x in d['rows']);counts.append({'frame':key+'/'+name,'expected':expected,'actual':got,'nativeRendererTriangles':frame['state']['actualFrame']['triangles'],'exact':got==expected})
r['sourceRuntimeCounts']=counts
r['gate']={'sourceRuntimeCounts':all(x['exact'] for x in counts),'hqCompact':all(v['pixelExact'] for v in r['hqCompact'].values()),'baselineHQ':all(v['pixelExact'] for v in r['baselineHQ'].values()),'loop':all(v['pixelExact'] for v in r['loop'].values()),'sourceMotion':all(v['changedPixels']>0 for v in r['sourceMotion'].values()),'return':all(v['pixelExact'] for v in r['return'].values()),'interaction':all(v['autoplayAdvanced'] and v['phaseFrozen'] and v['returnedView'] and v['realTapMatches'] and v['orbitMoved'] and v['pinchMoved'] and v['negative']['outside'] is None and v['negative']['background'] is None for v in native['interaction']),'noErrorsOrNetwork':not native['errors'] and not native['external']}
Path('results/pixel-proof.json').write_text(json.dumps(r,indent=2)+'\n')
print(r['gate'])
for k in ['hqCompact','baselineHQ','loop','sourceMotion','return']:
 print(k,'pairs',len(r[k]),'pixelExact',sum(v['pixelExact'] for v in r[k].values()),'maxRGBDelta',max(v['maxRGBDelta'] for v in r[k].values()))
if not all(r['gate'].values()):raise SystemExit(2)
