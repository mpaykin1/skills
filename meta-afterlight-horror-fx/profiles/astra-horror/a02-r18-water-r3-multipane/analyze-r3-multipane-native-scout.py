"""Compare actual R3 multipane scout using same prior fixed art ROIs. No new acceptance threshold."""
from pathlib import Path
import json,gzip,zlib,hashlib
import numpy as np
from scipy.ndimage import gaussian_filter,label
P=Path(__file__).resolve().parent;D=P/'proof-r3-multipane-scout';p=json.loads((D/'native-proof.json').read_text());raw=(D/'native-rgba.bin').read_bytes();sha=lambda b:hashlib.sha256(b).hexdigest();assert sha(raw)==p['archiveSHA256']
prior=json.loads((P.parent/'a02-r18-sol-clock-roof-water-r2-cpu/R18-WATER-R2-MATCHED-GOLD.json').read_text());z=prior['zones'];A=[]
for r in p['records']:
 a=np.frombuffer(zlib.decompress(raw[r['offset']:r['offset']+r['bytes']]),np.uint8).copy().reshape(r['shape'])
 if r['base'] is not None:a^=A[r['base']]
 assert sha(a.tobytes())==r['rgbaSHA256'];A.append(a)
get=lambda n:A[p['frames'][n]['record']][:,:,:3]
def measure(rgb):
 rgb=rgb.astype(float);H,W=rgb.shape[:2];out={}
 for n,(a,b,c,d)in z.items():
  im=rgb[int(b*H):int(d*H),int(a*W):int(c*W)];y=im@np.array([.2126,.7152,.0722]);warm=(im[:,:,0]>46)&(im[:,:,0]-im[:,:,2]>18)&(im[:,:,1]-im[:,:,2]>4);silver=(im.mean(2)>52)&(im[:,:,2]-im[:,:,0]>0)&(im[:,:,2]-im[:,:,0]<62);m=warm if n in ('gold','nearGold')else silver
  cc,num=label(m,np.ones((3,3)));sz=np.bincount(cc.ravel())[1:];largest=int(sz.max())if sz.size else 0
  out[n]={'litPixels':int(m.sum()),'litFraction':float(m.mean()),'components8Neighbor':int(num),'largestComponentPx':largest,'largestOfAllLitFraction':float(largest/max(1,m.sum())),'lumaMean':float(y.mean()),'luma95':float(np.quantile(y,.95)),'lumaHighFreqMeanAbsRGB':float(np.abs(y-gaussian_filter(y,1.5)).mean())}
 return out
R={'scope':'R3 finite glazing actual native scout, same original fixed art ROIs, no owner/W04 acceptance. Guard must pass and actual visual compare required.','artifact':p['diagnostic'],'original':p['original'],'frames':len(p['frames']),'archiveBytes':len(raw),'allRawExact':True,'guard':{k:p.get(k)for k in ('scalarReceiptExact','actualAreaEnabled','actualAreaOFF','areaOFFExactR2','areaReONExact','lampChanged','lampRestoreExact')},'errors':p['errors'],'network':p['network'],'reference':prior['reference'],'R2MatchedOn':prior['R2MatchedOn'],'R3':{n:measure(get(n))for n in ('area-on','area-off','area-reon','lamp-off','lamp-restored')if n in p['frames']},'scopeArt':'No new gain, normalized weights and source-specific rays; descriptive art metrics only. Actual visual review and previous all5/8 masks need new candidate rerun if selected.'}
(P/'R18-WATER-R3-MULTIPANE-SCOUT.json').write_text(json.dumps(R,indent=2)+'\n');print('guard',R['guard'],'errors',R['errors'])
for name,im in [('ref',R['reference']),('R2',R['R2MatchedOn']),*R['R3'].items()]:
 print(name,{n:{'litFraction':im[n]['litFraction'],'highfreq':im[n]['lumaHighFreqMeanAbsRGB'],'luma95':im[n]['luma95'],'components8':im[n]['components8Neighbor']}for n in ('gold','nearGold','silver','rightStripe')})
