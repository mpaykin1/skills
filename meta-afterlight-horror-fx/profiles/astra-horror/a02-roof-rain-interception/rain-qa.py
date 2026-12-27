import json, pathlib, hashlib, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
def ssim(a,b,**kwargs):
 x=a.astype(np.float64);y=b.astype(np.float64)
 mu=gaussian_filter(x,sigma=(1.5,1.5,0));nu=gaussian_filter(y,sigma=(1.5,1.5,0))
 v=gaussian_filter(x*x,sigma=(1.5,1.5,0))-mu*mu;w=gaussian_filter(y*y,sigma=(1.5,1.5,0))-nu*nu
 c=gaussian_filter(x*y,sigma=(1.5,1.5,0))-mu*nu
 return ((2*mu*nu+6.5025)*(2*c+58.5225)/((mu*mu+nu*nu+6.5025)*(v+w+58.5225))).mean()
p=pathlib.Path('.')
proof=json.loads((p/'rain-native-proof.json').read_text())
runs=proof['runs']; metrics={}
for r in runs:
 name=r['mode'];assert not r['errors'] and not r['external']
 assert all(x['changed'] for x in r['pairs'].values()),r['pairs']
 assert all(not q['leakage'] and not q['negative'] and q['temporaryTriangleIndexReleased'] and not q['narrowAudit']['mismatches'] for q in r['probes'])
 q=r['probes'][0];assert q['blocked'] and q['openWater'] and q['drips'] and q['canopyFootprint']['sheltered'] and q['canopyFootprint']['throughToWater']
 if name=='compact':assert max(r['neg'])>0
 metrics[name]={'pairsChronological':r['pairs'],'paths':q['count'],'occluded':q['blocked'],'water':q['openWater'],'other':q['otherSolid'],'canopy':q['canopyFootprint'],'glass':q['glassIntercept'],'drips':q['drips'],'dripWaterStops':q['dripWaterStops'],'narrow':q['narrowAudit'],'triangles':q['triangles'],'roofTriangles':q['roofTriangles'],'glassTriangles':q['glassTriangles'],'indexCells':q['gridCells'],'indexRefs':q['gridRefs'],'bytes':q['bytes'],'activeRange':[min(x['active'] for x in r['probes']),max(x['active'] for x in r['probes'])],'dripActiveRange':[min(x['dripActive'] for x in r['probes']),max(x['dripActive'] for x in r['probes'])],'contactActiveRange':[min(x['contactsActive'] for x in r['probes']),max(x['contactsActive'] for x in r['probes'])],'neg':r['neg'],'frames':len(r['frames']),'route':r['state']['route']}
 # exact source off/on and visual pixel difference
 a=np.asarray(Image.open(p/(name+'-on.png')).convert('RGB'));b=np.asarray(Image.open(p/(name+'-weather-off.png')).convert('RGB'));d=np.abs(a.astype(float)-b.astype(float));metrics[name]['weatherPixels']={'changed':int(np.any(d>0,axis=2).sum()),'mae':float(d.mean()),'max':float(d.max())}
same=['hero-0','hero-1.15','hero-2.3','roof-0','roof-1.15','roof-2.3','near-0','near-1.15','near-2.3']
for n in same:
 a=np.asarray(Image.open(p/('hq-'+n+'.png')).convert('RGB'));b=np.asarray(Image.open(p/('compact-'+n+'.png')).convert('RGB'))
 metrics.setdefault('compactComparison',{})[n]={'ssim':float(ssim(a,b,data_range=255,channel_axis=2)),'mae':float(np.abs(a.astype(float)-b.astype(float)).mean())}
metrics['compactComparison']['minimum']=min(v['ssim'] for v in metrics['compactComparison'].values())
metrics['compactComparison']['threshold']=.995
metrics['compactComparison']['passed']=metrics['compactComparison']['minimum']>=.995
assert metrics['compactComparison']['passed']
# Source preservation for other exact modules. Compare protected runtime architecture excluding new weather.
baseline=json.loads((p/'../drowned-city-reference-round7/orbit-native-r7.json').read_text())
runtime={}
for r in runs:
 mode=r['mode'];old=baseline[mode]
 protected={k:r['state'][k]==old['state'][k] for k in ['route','architecture','staticBatch','cityBatch','surfaceDigest']}
 protected['assetContacts']=r['state']['contact']==old['contact']
 runtime[mode]=protected
 assert all(protected.values()),protected
metrics['protectedRuntime']=runtime
# The baseline and weather states explicitly refresh the actual receiver after new shadows
# at the same frozen camera/time, inherited sequential semantics then compare exact return.
for r in runs:assert all(x['exact'] and x['changed'] for x in r['pairs'].values()),r['pairs']
metrics['frozenWeather']={r['mode']:r['pairs']['weather'] for r in runs}
metrics['inheritedSourceChain']={k:v for k,v in runs[0]['pairs'].items() if k!='weather'}
metrics['preservation']=json.loads((p/'source-preservation.json').read_text())
assert sum(v['exact'] for v in metrics['preservation'].values())==14
(p/'rain-qa.json').write_text(json.dumps(metrics,indent=2))
print(json.dumps({k:({m:v[m] for m in ['paths','occluded','water','drips','narrow','bytes','activeRange','dripActiveRange','contactActiveRange','weatherPixels','neg']} if k in ('compact','hq','portrait') else v.get('minimum') if k=='compactComparison' else 'see json') for k,v in metrics.items()},indent=2))
