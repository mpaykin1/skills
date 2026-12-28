"""Actual R4 mirror depth causal scout, old exact R3 guards and original fixed art regions."""
from pathlib import Path
import json,zlib,hashlib
import numpy as np
from scipy.ndimage import gaussian_filter,label
P=Path(__file__).resolve().parent;R2=P.parent/'a02-r18-sol-clock-roof-water-r2-cpu';R3=P.parent/'a02-r18-water-r3-multipane-cpu'
sha=lambda b:hashlib.sha256(b).hexdigest()
class Proof:
 def __init__(self,D):
  D=Path(D);self.p=json.loads((D/'native-proof.json').read_text());raw=(D/'native-rgba.bin').read_bytes();assert sha(raw)==self.p['archiveSHA256'];self.A=[]
  for r in self.p['records']:
   a=np.frombuffer(zlib.decompress(raw[r['offset']:r['offset']+r['bytes']]),np.uint8).copy().reshape(r['shape'])
   if r['base'] is not None:a^=self.A[r['base']]
   assert sha(a.tobytes())==r['rgbaSHA256'];self.A.append(a)
 def get(self,n):return self.A[self.p['frames'][n]['record']][:,:,:3].astype(np.float64)
 def has(self,n):return n in self.p['frames']
D=Proof(P/'proof-r4-oblique-depth-scout');B=Proof(R2/'proof-r2-water-coverage');S=Proof(R3/'proof-r3-lamp-path-split')
M=B.get('white-on')-B.get('black-on');physical=np.max(M,2)>0;H,W=physical.shape
prior=json.loads((R2/'R18-WATER-R2-MATCHED-GOLD.json').read_text());zones={'allPixels':[0,0,1,1],**prior['zones']};L=np.array([.2126,.7152,.0722])
out={'scope':'Actual display-encoded A/B lamp mirror-only contributions, not radiometric flux. Prior physical support reused because same raster/source geometry; no formal art or 85 acceptance, no proposed depth bypass merge. Metric correction reconstructs opaque receiver, not transparent pane surface.','artifact':D.p['diagnostic'],'states':D.p.get('verifiedStates'),'guards':D.p.get('coverage'),'nativeErrors':D.p['errors'],'nativeNetwork':D.p['network'],'archiveSHA256':D.p['archiveSHA256'],'archiveBytes':D.p['bytes'],'frames':len(D.p['frames']),'uniqueRGBA':len(D.A),'paths':{},'art':{},'reference':prior['reference']}
if D.p.get('actualMetricProjection'):
 a=D.p['actualMetricProjection'];p=np.array(a['projection']).reshape(4,4,order='F');i=np.array(a['inverse']).reshape(4,4,order='F')
 out['actualMetricInverseError']=float(np.max(np.abs(p@i-np.eye(4))))
 out['actualProjection']=a
if D.has('legacy-normal'):assert np.array_equal(D.get('legacy-normal'),S.get('normal-on'))
if D.has('legacy-filtered-mirror-on'):assert np.array_equal(D.get('legacy-filtered-mirror-on'),S.get('local-off'))
if D.has('legacy-filtered-background'):assert np.array_equal(D.get('legacy-filtered-background'),S.get('both-split-off'))
if D.has('metric-normal-restored'):assert np.array_equal(D.get('metric-normal-restored'),D.get('metric-on-normal'))
pairs={'legacyFiltered':('legacy-filtered-mirror-on','legacy-filtered-background'),'unfilteredDiagnostic':('unfiltered-mirror-on','unfiltered-background'),'metricFiltered':('metric-filtered-mirror-on','metric-filtered-background')}
for n,(x,y,z,v) in zones.items():
 s=np.s_[int(y*H):int(v*H),int(x*W):int(z*W)];out['paths'][n]={};out['art'][n]={}
 for k,(on,off) in pairs.items():
  if not D.has(on)or not D.has(off):continue
  d=D.get(on)[s]-D.get(off)[s];lum=d@L;changed=np.max(np.abs(d),2)>=3
  out['paths'][n][k]={'changedAt3':int(changed.sum()),'outsidePriorIndependentWater':int((changed&~physical[s]).sum()),'positiveLumaMean':float(np.maximum(lum,0).mean()),'negativeLumaMean':float(np.minimum(lum,0).mean()),'lumaHighFreqMeanAbs':float(np.abs(lum-gaussian_filter(lum,1.5)).mean()),'redDeltaMax':float(d[:,:,0].max())}
 if n=='allPixels':continue
 for k in ['legacy-normal','metric-on-normal','legacy-filtered-mirror-on','legacy-filtered-background','unfiltered-mirror-on','unfiltered-background','metric-filtered-mirror-on','metric-filtered-background']:
  if not D.has(k):continue
  rgb=D.get(k)[s];lum=rgb@L;warm=(rgb[:,:,0]>46)&(rgb[:,:,0]-rgb[:,:,2]>18)&(rgb[:,:,1]-rgb[:,:,2]>4);silver=(rgb.mean(2)>52)&(rgb[:,:,2]-rgb[:,:,0]>0)&(rgb[:,:,2]-rgb[:,:,0]<62);m=warm if n in ('gold','nearGold')else silver
  out['art'][n][k]={'litFraction':float(m.mean()),'components8':int(label(m,np.ones((3,3)))[1]),'lumaHighFreqMeanAbs':float(np.abs(lum-gaussian_filter(lum,1.5)).mean()),'luma95':float(np.quantile(lum,.95))}
(P/'R18-WATER-R4-OBLIQUE-DEPTH-NATIVE-SCOUT.json').write_text(json.dumps(out,indent=2)+'\n')
print('guards',out['guards'],'matrix error',out.get('actualMetricInverseError'),'errors',out['nativeErrors'])
for n in ('gold','nearGold','silver','rightStripe'):print(n,out['paths'][n],out['art'][n])
