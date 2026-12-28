"""Independent actual lamp path image metrics, preserving original fixed art ROIs."""
from pathlib import Path
import json,zlib,hashlib
import numpy as np
from scipy.ndimage import gaussian_filter,label
P=Path(__file__).resolve().parent;R2=P.parent/'a02-r18-sol-clock-roof-water-r2-cpu';sha=lambda b:hashlib.sha256(b).hexdigest()
class Proof:
 def __init__(self,D):
  D=Path(D);self.p=json.loads((D/'native-proof.json').read_text());raw=(D/'native-rgba.bin').read_bytes();assert sha(raw)==self.p['archiveSHA256'];self.A=[]
  for r in self.p['records']:
   a=np.frombuffer(zlib.decompress(raw[r['offset']:r['offset']+r['bytes']]),np.uint8).copy().reshape(r['shape'])
   if r['base'] is not None:a^=self.A[r['base']]
   assert sha(a.tobytes())==r['rgbaSHA256'];self.A.append(a)
 def get(self,n):return self.A[self.p['frames'][n]['record']][:,:,:3].astype(np.float64)
D=Proof(P/'proof-r3-lamp-path-split');B=Proof(R2/'proof-r2-water-coverage');A=Proof(P/'proof-r3-multipane-scout')
assert np.array_equal(D.get('normal-on'),A.get('area-on')) and np.array_equal(D.get('both-split-off'),A.get('lamp-off')) and np.array_equal(D.get('normal-restored'),D.get('normal-on'))
M=B.get('white-on')-B.get('black-on');physical=np.max(M,2)>0;H,W=physical.shape
on,mirrorOff,localOff,bothOff=map(D.get,('normal-on','mirror-off','local-off','both-split-off'))
prior=json.loads((R2/'R18-WATER-R2-MATCHED-GOLD.json').read_text());zones={'allPixels':[0,0,1,1],**prior['zones']};L=np.array([.2126,.7152,.0722])
paths={'mirrorOnly':localOff-bothOff,'analyticOnly':mirrorOff-bothOff,'mirrorContributionWithAnalytic':on-mirrorOff,'analyticContributionWithMirror':on-localOff,'combined':on-bothOff,'encodedInteraction':on-localOff-mirrorOff+bothOff}
out={'scope':'Final encoded display-color actual A/B contributions, not additive radiometric flux. Prior actual physical support reused because isolated diagnostic changes no shader/geometry and original R3 OFF matches R2. No art/85 acceptance.','artifact':D.p['diagnostic'],'states':D.p['verifiedStates'],'nativeErrors':D.p['errors'],'nativeNetwork':D.p['network'],'archiveSHA256':D.p['archiveSHA256'],'archiveBytes':D.p['bytes'],'frames':len(D.p['frames']),'uniqueRGBA':len(D.A),'paths':{},'descriptiveArt':{},'priorReference':prior['reference']}
for n,(x,y,z,v) in zones.items():
 s=np.s_[int(y*H):int(v*H),int(x*W):int(z*W)];out['paths'][n]={}
 for k,im in paths.items():
  d=im[s];lum=d@L;changed=np.max(np.abs(d),2)>=3
  out['paths'][n][k]={'changedAt3':int(changed.sum()),'outsideIndependentWater':int((changed&~physical[s]).sum()),'positiveLumaMean':float(np.maximum(lum,0).mean()),'negativeLumaMean':float(np.minimum(lum,0).mean()),'lumaHighFreqMeanAbs':float(np.abs(lum-gaussian_filter(lum,1.5)).mean()),'redDeltaMax':float(d[:,:,0].max())}
 if n=='allPixels':continue
 out['descriptiveArt'][n]={}
 for name,im in (('bothOn',on),('mirrorOnly',localOff),('analyticOnly',mirrorOff),('bothOff',bothOff)):
  rgb=im[s];lum=rgb@L;warm=(rgb[:,:,0]>46)&(rgb[:,:,0]-rgb[:,:,2]>18)&(rgb[:,:,1]-rgb[:,:,2]>4);silver=(rgb.mean(2)>52)&(rgb[:,:,2]-rgb[:,:,0]>0)&(rgb[:,:,2]-rgb[:,:,0]<62);mask=warm if n in ('gold','nearGold')else silver
  out['descriptiveArt'][n][name]={'litFraction':float(mask.mean()),'components8':int(label(mask,np.ones((3,3)))[1]),'lumaHighFreqMeanAbs':float(np.abs(lum-gaussian_filter(lum,1.5)).mean()),'luma95':float(np.quantile(lum,.95))}
(P/'R18-WATER-R3-LAMP-PATH-SPLIT-NATIVE.json').write_text(json.dumps(out,indent=2)+'\n')
for n in ('gold','nearGold'):
 print(n,out['paths'][n],out['descriptiveArt'][n])
