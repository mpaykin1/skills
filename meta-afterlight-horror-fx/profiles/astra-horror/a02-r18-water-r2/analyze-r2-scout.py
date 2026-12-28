"""R2 actual same-build recovery evidence, same frozen source crops; no artistic acceptance threshold."""
from pathlib import Path
import hashlib,json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,label
p=Path(__file__).resolve().parent;prior=p.parent/'a02-r18-sol-clock-roof-water-cpu'
sha=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest()
R1=json.load(open(prior/'R18-WATER-NATIVE-REJECTION.json'));S=p/'proof-r2-scout-ab';native=json.load(open(S/'water.json'))
assert native['artifact']=='7e8012aeefd441d33f034e20157c47e34224828dc40171838335376715c109ff'
for k,v in native['frames'].items():assert sha(S/(k+'.png'))==v['sha256']
def measure(file):
 rgb=np.asarray(Image.open(file).convert('RGB')).astype(float);H,W=rgb.shape[:2];out={}
 for n,(a,b,c,d)in R1['zones'].items():
  im=rgb[int(b*H):int(d*H),int(a*W):int(c*W)];y=im@np.array([.2126,.7152,.0722]);warm=(im[:,:,0]>46)&(im[:,:,0]-im[:,:,2]>18)&(im[:,:,1]-im[:,:,2]>4);silver=(im.mean(2)>52)&(im[:,:,2]-im[:,:,0]>0)&(im[:,:,2]-im[:,:,0]<62);m=warm if n in ('gold','nearGold')else silver
  cc,num=label(m,np.ones((3,3)));sz=np.bincount(cc.ravel())[1:];largest=int(sz.max())if sz.size else 0
  out[n]={'litPixels':int(m.sum()),'litFraction':float(m.mean()),'components8Neighbor':int(num),'largestComponentPx':largest,'largestOfAllLitFraction':float(largest/max(1,m.sum())),'lumaMean':float(y.mean()),'luma95':float(np.quantile(y,.95)),'lumaHighFreqMeanAbsRGB':float(np.abs(y-gaussian_filter(y,1.5)).mean())}
 return out
a=np.asarray(Image.open(S/'on.png').convert('RGB'));b=np.asarray(Image.open(S/'off.png').convert('RGB'));c=np.asarray(Image.open(S/'reon.png').convert('RGB'));d=np.max(np.abs(a.astype(np.int16)-b.astype(np.int16)),axis=2)
baseOff=R1['actualAB']['native']['frames']['off']['sha256'];assert sha(S/'off.png')==baseOff
proof={'status':'RECOVERY_CANDIDATE_NATIVE_SCOUT_NOT_ART_ACCEPTANCE','artifact':native['artifact'],'referenceSHA':R1['referenceSHA'],'fixedZones':R1['zones'],'R1AndReference':R1['measures'],'R2':{k:measure(S/(k+'.png'))for k in ('on','off','reon')},
'controls':{'OFFExactR1':True,'reONExact':bool(np.array_equal(a,c)),'oldOFFSHA':baseOff,'changedAt3':int((d>=3).sum()),'errors':native['errors'],'network':native['network']},'native':native,'artLimits':'Real microfragment structure materially restored, but gold lane near foreground and some silver coverage still differ from owner reference; not W03/W04/W05/W07 or owner PASS.'}
assert proof['controls']['reONExact'] and not native['errors'] and not native['network']
(p/'R18-WATER-R2-NATIVE-SCOUT.json').write_text(json.dumps(proof,indent=2));print(json.dumps({k:proof['R2']['on'][k]for k in ('silver','rightStripe','gold','nearGold')},indent=2))
