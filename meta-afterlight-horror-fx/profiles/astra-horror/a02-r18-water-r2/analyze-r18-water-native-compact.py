"""Check native proof archive losslessly; frozen source masks are identical to R16. Partial runs never become all-pass."""
from pathlib import Path
import sys,json,hashlib,zlib,argparse
import numpy as np
from scipy.ndimage import gaussian_filter,binary_dilation
P=Path(__file__).resolve().parent
ap=argparse.ArgumentParser();ap.add_argument('--out',type=Path,default=P/'R18-WATER-R2-NATIVE-RECEIPT.json');ap.add_argument('--dirs',nargs='*',default=['proof-r2-r17off','proof-r2-sources','proof-r2-motion','proof-r2-hq','proof-r2-portrait']);args=ap.parse_args()
f=json.load(open(P/'frozen-art-contract-r16.json'));local=json.load(open(P/'local-source-contract.json'));sha=lambda b:hashlib.sha256(b).hexdigest()
class Archive:
 def __init__(self,d):
  self.d=d; self.p=json.load(open(d/'native-proof.json'));self.raw=(d/'native-rgba.bin').read_bytes();self.cache=[];self.valid=True
  for r in self.p['records']:
   chunk=self.raw[r['offset']:r['offset']+r['bytes']];q=np.frombuffer(zlib.decompress(chunk),np.uint8).copy().reshape(r['shape'])
   if r['base'] is not None:q=np.bitwise_xor(q,self.cache[r['base']])
   assert sha(q.tobytes())==r['rgbaSHA256'],r['firstName'];self.cache.append(q)
  self.valid=self.p.get('archiveSHA256')==sha(self.raw)
 def rgb(self,name):
  r=self.p['frames'].get(name);return self.cache[r['record']][:,:,:3].astype(np.int16) if r else None
 def png(self,name):
  r=self.p['frames'].get(name);return r['pngSHA256'] if r else None
A={}
for name in args.dirs:
 d=P/name
 if (d/'native-proof.json').exists():
  a=Archive(d);A[a.p['mode']]=a
R={'scope':'R2 partial native technical only, no artistic or 85 acceptance','modes':{k:{'artifact':a.p['artifact'],'frames':len(a.p['frames']),'unique':len(a.p['records']),'archiveBytes':len(a.raw),'archiveVerified':a.valid,'errors':a.p['errors'],'network':a.p['network'],'finalExact':a.p.get('finalExact'),'readyMs':a.p.get('readyMs'),'totalMs':a.p.get('totalMs')}for k,a in A.items()},'checks':{},'data':{}}
def rec(n,ok,data):R['checks'][n]=bool(ok);R['data'][n]=data
if 'r17off' in A:
 a=A['r17off'];expected='75510d319d8fa0f40c85173053f6255305947298adeb919a44b4f33271d48596'
 rec('archived R17 exact comparison (environment unmatched)',a.png('hero')==expected and a.valid and a.p.get('finalExact') and not a.p['errors']and not a.p['network'],{'actual':a.png('hero'),'expected':expected,'mode':a.p['mode']})
if 'sources' in A:
 a=A['sources'];on=a.rgb('hero');H,W=on.shape[:2]
 expected='72042f66b2ffc07c50ee9b433ca1762b140b79bc0314f7be8b580dfc72aad415'
 rec('independent ON matches R2 scout',a.png('hero')==expected,{'actual':a.png('hero'),'expected':expected})
 y=(np.arange(H)+.5)/H;x=(np.arange(W)+.5)/W;gates=[]
 for pair in f['source_pairs']+f['optics_pairs']+[f['wet_bounce_pair'],local['warm']]:
  n='warm' if pair==local['warm'] else pair['source_id'];off=a.rgb('mask-'+n+'-off')
  if off is None:continue
  m=np.zeros((H,W),bool)
  for x0,y0,x1,y1 in pair['intended_masks']:m|=(x>=x0)&(x<=x1)&(y[:,None]>=y0)&(y[:,None]<=y1)
  changed=np.max(np.abs(on-off),axis=2)>=3;count=int(changed.sum());outside=int((changed&~m).sum());ratio=outside/max(count,1);gates.append({'source':pair['source_id'],'changed':count,'outside':outside,'ratio':ratio,'limit':pair['outside_max_ratio'],'pass':count>=max(5,W*H*.0001) and ratio<=pair['outside_max_ratio']})
 rec('eight frozen source masks plus warm and exact restore',len(gates)==9 and all(v['pass']for v in gates) and a.p['sources'].get('masksRestored') is True,gates)
 normal=a.rgb('water-source-mask');sourceData=[]
 for name in ('lamp','moon','arches','city','tram'):
  b=a.rgb('reflection-'+name+'-off')
  if b is None:continue
  d=np.max(np.abs(on-b),2);m=d>=3;outside=None
  if normal is not None:
   water=binary_dilation((normal[:,:,1]>205)&(normal[:,:,1]>normal[:,:,0]+55)&(normal[:,:,1]>normal[:,:,2]+55),iterations=3)
   outside=int((m&~water).sum())
  sourceData.append({'source':name,'changedAt2':int((d>=2).sum()),'changedAt3':int(m.sum()),'outsideActualWater':outside})
 rec('individual five reflected sources actual isolated and exact reON',len(sourceData)==5 and all(v['changedAt2']>=max(5,W*H*.0001) and v['outsideActualWater']==0 for v in sourceData) and a.p['sources'].get('reflectionRestored') is True and a.p['sources'].get('debugMaskRestored') is True,sourceData)
 route=a.p.get('state',{}).get('route',{});tap=a.p.get('tap');rec('actual route and six-side touch return',route.get('samples')==551 and route.get('collisionHits')==0 and route.get('minCenterDistance',0)>0 and bool(tap and tap['unique']==6 and tap['restored'] and tap['pixels']),{'route':route,'tap':tap})
 rec('combined sol/roof live controls restored',a.p['sources'].get('roofBatch')=={'unbatchedExact':True,'restored':True} and a.p['sources'].get('sol')=={'changed':True,'restored':True},{k:a.p['sources'].get(k)for k in ('roofBatch','sol')})
 if 'r17off' in A:
  base=A['r17off'].p['state'];now=a.p['state'];protected={k:base.get(k)==now.get(k)for k in ('architecture','surface','windows','maps','tram')}
  rec('protected source semantic state',all(protected.values()),protected)
if 'motion' in A:
 a=A['motion'];motion={};ok=True
 for k in ('near','front'):
  im=[a.rgb('normal-'+k+'-'+t)for t in ('0.6','1.15','1.7')]
  if any(x is None for x in im):ok=False;continue
  mask=lambda b:(b[:,:,1]>205)&(b[:,:,1]>b[:,:,0]+55)&(b[:,:,1]>b[:,:,2]+55)
  vs=[int(((np.max(np.abs(x-y),2)>=2)&mask(x)&mask(y)).sum())for x,y in zip(im,im[1:])];motion[k]=vs;ok&=all(v>0 for v in vs)
 rec('actual water-only normals motion near/far',ok and len(motion)==2,motion)
 phases=a.p.get('Q05',{}).get('phases',[]);rec('Q05 original 14 phases',len(phases)==14 and all(i['otherSolidCrossings']==i['distinctOrganicCrossings']==0 for i in phases),a.p.get('Q05'))
 m={k:a.p['sources'].get('w05-'+k)for k in ('depth','incident')};rec('W05 two independent reversals',all(v=={'changed':True,'restored':True}for v in m.values()),m)
def ssim(a,b):
 if a is None or b is None or a.shape!=b.shape:return None
 a,b=a.astype(np.float64),b.astype(np.float64);x=gaussian_filter(a,(1.5,1.5,0));y=gaussian_filter(b,(1.5,1.5,0));u=gaussian_filter(a*a,(1.5,1.5,0))-x*x;v=gaussian_filter(b*b,(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,(1.5,1.5,0))-x*y
 return float((((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(u+v+58.5225))).mean())
if 'hq' in A and 'sources' in A:
 v=ssim(A['hq'].rgb('hero'),A['sources'].rgb('hero'));rec('HQ/compact real hero',v is not None and v>=.995,{'ssim':v,'unchangedMin':.995,'scope':'hero only; not full Q08'})
if 'portrait' in A:
 a=A['portrait'];t=a.p.get('tap');rec('portrait real interaction',bool(t and t['unique']==6 and t['pixels'] and t['restored']),t)
required=['r17off','sources','motion','hq','portrait'];R['missingModes']=[k for k in required if k not in A];R['failed']=[k for k,v in R['checks'].items()if not v];R['status']='NEEDS_REWORK' if R['failed'] else ('PARTIAL_NATIVE_CANDIDATE' if R['missingModes'] else 'TECHNICAL_CANDIDATE_ONLY')
args.out.write_text(json.dumps(R,indent=2));print(R['status'],'failed',R['failed'],'missing',R['missingModes']);print(json.dumps(R['data'].get('eight frozen source masks plus warm and exact restore',[]),indent=2))
