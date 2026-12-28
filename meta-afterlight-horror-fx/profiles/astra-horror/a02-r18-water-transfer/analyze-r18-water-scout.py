"""Matched actual same-build ON/OFF/reON forensic comparison. Descriptive art zones, not acceptance thresholds."""
from pathlib import Path
import json,hashlib,argparse
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,label
p=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--reference',type=Path,required=True);parser.add_argument('--r17',type=Path,required=True);args=parser.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(args.reference)=='b8a363e4e4673613ea9e7c4914e622356fceb1f63e0f38313eb14a179833d239'
assert sha(args.r17)=='75510d319d8fa0f40c85173053f6255305947298adeb919a44b4f33271d48596'
scout=p/'proof-r18-scout';paired=p/'proof-r18-scout-ab';native=json.loads((scout/'water.json').read_text());AB=json.loads((paired/'water.json').read_text())
for base,record in [(scout,native),(paired,AB)]:
 for name,frame in record['frames'].items():assert sha(base/(name+'.png'))==frame['sha256']
zones={'gold':(.10,.64,.40,.99),'nearGold':(.16,.8,.44,.99),'silver':(.50,.64,.90,.95),'rightStripe':(.68,.65,.86,.99)}
def measure(f):
 rgb=np.array(Image.open(f).convert('RGB')).astype(float);H,W=rgb.shape[:2];result={}
 for n,(a,b,c,d) in zones.items():
  im=rgb[int(b*H):int(d*H),int(a*W):int(c*W)];y=im@np.array([.2126,.7152,.0722])
  warm=(im[:,:,0]>46)&(im[:,:,0]-im[:,:,2]>18)&(im[:,:,1]-im[:,:,2]>4)
  silver=(im.mean(2)>52)&(im[:,:,2]-im[:,:,0]>0)&(im[:,:,2]-im[:,:,0]<62)
  mask=warm if n in ('gold','nearGold') else silver
  cc,num=label(mask,np.ones((3,3)));sizes=np.bincount(cc.ravel())[1:];largest=int(sizes.max())if sizes.size else 0
  result[n]={'litPixels':int(mask.sum()),'litFraction':float(mask.mean()),'components8Neighbor':int(num),'largestComponentPx':largest,'largestOfAllLitFraction':float(largest/max(1,mask.sum())),
   'lumaMean':float(y.mean()),'luma95':float(np.quantile(y,.95)),'lumaHighFreqMeanAbsRGB':float(np.abs(y-gaussian_filter(y,1.5)).mean())}
 return result
a=np.array(Image.open(paired/'on.png').convert('RGB'));b=np.array(Image.open(paired/'off.png').convert('RGB'));c=np.array(Image.open(paired/'reon.png').convert('RGB'))
d=np.abs(a.astype(np.int16)-b.astype(np.int16))
proof={'status':'REJECTED_NATIVE_ART_SCOUT_HOLD','scope':'Exact #423, actual landscape WebGL offline scout. Same-build water OFF/ON/reON isolates water changes. No full native suite, no artist parity, no 85 acceptance.',
 'artifact':{'sha256':AB['artifact'],'bytes':(p/'SOL-A02-Water-compact.html').stat().st_size},
 'referenceSHA':sha(args.reference),'R17NativeHeroSHA':sha(args.r17),'zones':zones,
 'referenceComparisonMethod':'Normalized existing gold/silver ROIs and descriptive high-frequency/right-stripe observations. No numerical acceptance threshold introduced; unchanged frozen masks are reserved for a passing candidate.',
 'measures':{k:measure(v)for k,v in {'reference':args.reference,'R17':args.r17,'R18WaterOFF':paired/'off.png','R18WaterON':paired/'on.png','R18WaterReON':paired/'reon.png'}.items()},
 'actualAB':{'changedPixelsAt3':int((d.max(2)>=3).sum()),'changedAny':int((d.max(2)>0).sum()),'restoredPixelExact':bool(np.array_equal(a,c)),'independentONExact':sha(scout/'on.png')==sha(paired/'on.png'),'native':AB},
 'bootstrap':native,'remaining':['W03 open: high-frequency ripple and artifact fragmentation materially worse','W04 open: loss of actual silver fragment structure; independent source mirror mask not tested','W05 open: broad reflection blur and contact interplay need native A/B','W07 open: real startup contact field present, full motion/contact not tested','Frozen 8 masks, R17 all-source cold OFF, HQ/compact, portrait, Q05, true tap and full combined proof were deliberately not run after decisive art rejection']}
(p/'R18-WATER-NATIVE-REJECTION.json').write_text(json.dumps(proof,indent=2));print(json.dumps({'actualAB':{k:v for k,v in proof['actualAB'].items() if k!='native'},'measures':{n:{z:proof['measures'][n][z]for z in ('silver','rightStripe')}for n in ('reference','R18WaterOFF','R18WaterON')}},indent=2))
# Preserve actual lower-frame negative views locally, without altering or replacing the full captured PNGs.
for name in ('on','off'):
 im=Image.open(paired/(name+'.png')).convert('RGB');im.crop((0,int(im.height*.58),im.width,im.height)).save(paired/(name+'-water-roi-local.png'))
