"""Descriptive gold remainder from actual matched startup frames and existing fixed art ROIs; no acceptance threshold."""
from pathlib import Path
import hashlib,json,zlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,label
P=Path(__file__).resolve().parent;D=P/'proof-r2-matched-sources';p=json.loads((D/'native-proof.json').read_text());raw=(D/'native-rgba.bin').read_bytes();sha=lambda x:hashlib.sha256(x).hexdigest();assert sha(raw)==p['archiveSHA256']
v=[]
for r in p['records']:
 a=np.frombuffer(zlib.decompress(raw[r['offset']:r['offset']+r['bytes']]),np.uint8).copy().reshape(r['shape'])
 if r['base'] is not None:a^=v[r['base']]
 assert sha(a.tobytes())==r['rgbaSHA256'];v.append(a)
get=lambda n:v[p['frames'][n]['record']][:,:,:3]
prior=json.loads((P/'R18-WATER-R2-NATIVE-SCOUT.json').read_text());zones=prior['fixedZones']
def measure(rgb):
 rgb=rgb.astype(float);H,W=rgb.shape[:2];out={}
 for n,(a,b,c,d)in zones.items():
  im=rgb[int(b*H):int(d*H),int(a*W):int(c*W)];y=im@np.array([.2126,.7152,.0722]);warm=(im[:,:,0]>46)&(im[:,:,0]-im[:,:,2]>18)&(im[:,:,1]-im[:,:,2]>4);silver=(im.mean(2)>52)&(im[:,:,2]-im[:,:,0]>0)&(im[:,:,2]-im[:,:,0]<62);m=warm if n in ('gold','nearGold')else silver
  cc,num=label(m,np.ones((3,3)));sz=np.bincount(cc.ravel())[1:];largest=int(sz.max())if sz.size else 0
  out[n]={'litPixels':int(m.sum()),'litFraction':float(m.mean()),'components8Neighbor':int(num),'largestComponentPx':largest,'largestOfAllLitFraction':float(largest/max(1,m.sum())),'lumaMean':float(y.mean()),'luma95':float(np.quantile(y,.95)),'lumaHighFreqMeanAbsRGB':float(np.abs(y-gaussian_filter(y,1.5)).mean())}
 return out
ref=prior['R1AndReference']['reference'];R17=P/'proof-r2-matched-baseline/true-r17.png';assert sha(R17.read_bytes())=='75510d319d8fa0f40c85173053f6255305947298adeb919a44b4f33271d48596'
hero,cold=get('hero'),get('reflection-lamp-off');delta=hero.astype(np.int16)-cold.astype(np.int16);H,W=hero.shape[:2];changes={}
for k in ('gold','nearGold'):
 a,b,c,d=zones[k];r=delta[int(b*H):int(d*H),int(a*W):int(c*W)]
 changes[k]={'actualLampChangedAt2Pixels':int((np.max(np.abs(r),2)>=2).sum()),'actualLampChangedAt3Pixels':int((np.max(np.abs(r),2)>=3).sum()),'positiveLumaDeltaMean':float(np.maximum(r@np.array([.2126,.7152,.0722]),0).mean()),'maxRedDelta':int(r[:,:,0].max()),'meanRGBDelta':r.mean((0,1)).tolist()}
R={'scope':'Descriptive fixed art ROI, original owner reference metrics previously verified by SHA. Actual matched startup R17/R2/individual reflected lamp-off only. No acceptance threshold, no new gain or mask.','referenceSHA':prior['referenceSHA'],'zones':zones,'reference':ref,'R17Matched':measure(np.asarray(Image.open(R17).convert('RGB'))),'R2MatchedOn':measure(hero),'R2MatchedReflectedLampOff':measure(cold),'R2UnmatchedOnForHistory':prior['R2']['on'],'actualLampContributionInGold':changes,'artifact':p['artifact'],'heroSHA':p['frames']['hero']['pngSHA256'],'negativeSHA':p['frames']['reflection-lamp-off']['pngSHA256'],'status':'GOLD_ART_REMAINDER_OPEN'}
(P/'R18-WATER-R2-MATCHED-GOLD.json').write_text(json.dumps(R,indent=2)+'\n')
for name in ('reference','R17Matched','R2MatchedOn','R2MatchedReflectedLampOff'):
 print(name,{k:{'litFraction':R[name][k]['litFraction'],'hf':R[name][k]['lumaHighFreqMeanAbsRGB'],'luma95':R[name][k]['luma95'],'components':R[name][k]['components8Neighbor']}for k in ('gold','nearGold')})
print('actual lamp contribution',changes)
