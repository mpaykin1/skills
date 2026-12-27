import json,numpy as np,hashlib
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
from pathlib import Path
p=Path('proof-frames'); x=json.loads((p/'native.json').read_text()); contract=json.loads(Path('qa-contract.json').read_text())
def pix(f):return np.asarray(Image.open(f).convert('RGB'))
def ss(a,b):
 a=a.astype(float);b=b.astype(float)
 def fl(v):return gf(v,sigma=(1.5,1.5,0),truncate=3.3333333333,mode='reflect')
 ma=fl(a);mb=fl(b);va=fl(a*a)-ma*ma;vb=fl(b*b)-mb*mb;cov=fl(a*b)-ma*mb
 C1=(.01*255)**2; C2=(.03*255)**2
 return float((((2*ma*mb+C1)*(2*cov+C2))/((ma*ma+mb*mb+C1)*(va+vb+C2)))[5:-5,5:-5].mean())
def diff(a,b):
 return {'ssim':ss(a,b),'rgbMAE':float(np.abs(a.astype('int16')-b).mean()),'maxDelta':int(np.abs(a.astype('int16')-b).max()),'changedPixels':int((a!=b).any(2).sum())}
r={'scope':contract['scope'],'nativeEnvironment':contract['native'],'contract':contract,'errors':x['errors'],'external':x['external'],'pairedViews':{},'lamp':{},'input':{},'variants':{},'frameSHA256':{}}
for name in x['modes']['hq']['views']:
 a=pix(p/f'hq-{name}.png');b=pix(p/f'compact-{name}.png');am=pix(p/f'hq-{name}-mask.png').max(2)>127;bm=pix(p/f'compact-{name}-mask.png').max(2)>127
 s=diff(a,b);s['silhouetteIoU']=float((am&bm).sum()/(am|bm).sum());s['silhouettePixels']=[int(am.sum()),int(bm.sum())]
 q=x['modes']['hq']['views'][name];w=x['modes']['compact']['views'][name]
 s['triangleCount']=[q['triangles'],w['triangles']];s['trueBoundsMaxDelta']=max(abs(v-u) for k in ['min','max'] for v,u in zip(q['boundingBox'][k],w['boundingBox'][k]));s['gate']=s['ssim']>=.995 and s['rgbMAE']<=.5 and s['silhouetteIoU']>=.999 and s['triangleCount'][0]==s['triangleCount'][1] and s['trueBoundsMaxDelta']<=1e-5
 r['pairedViews'][name]=s;print(name,s)
for m,q in x['modes'].items():
 r['lamp'][m]=diff(pix(p/f'{m}-lamp-on.png'),pix(p/f'{m}-lamp-off.png'))
 r['input'][m]=q['input'];r[m]={k:v for k,v in q['views']['neutral-0'].items() if k not in ['camera','bounds']}
 for s,v in q['variants'].items():r['variants'][s]={k:v[k] for k in ['seed','counters','triangles','boundingBox','nonfinite','frame','materialManifest']}
for f in sorted(p.glob('*.png')):r['frameSHA256'][f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
r['summary']={'pairs':len(r['pairedViews']),'passes':sum(v['gate'] for v in r['pairedViews'].values()),'minSSIM':min(v['ssim'] for v in r['pairedViews'].values()),'maxRGBMAE':max(v['rgbMAE'] for v in r['pairedViews'].values()),'minSilhouetteIoU':min(v['silhouetteIoU'] for v in r['pairedViews'].values()),'maxTrueBoundsDelta':max(v['trueBoundsMaxDelta'] for v in r['pairedViews'].values())}
Path('native-proof.json').write_text(json.dumps(r,indent=2)+'\n')
print('summary',r['summary'],'light',r['lamp'])
