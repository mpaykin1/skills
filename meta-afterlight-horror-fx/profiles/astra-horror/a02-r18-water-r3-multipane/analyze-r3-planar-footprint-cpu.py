"""Actual geometry projection/footprint and oblique-depth CPU forensics. No new visual or mask gate."""
from pathlib import Path
import json,zlib,hashlib,collections
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import maximum_filter,map_coordinates
P=Path(__file__).resolve().parent;R2=P.parent/'a02-r18-sol-clock-roof-water-r2-cpu';sha=lambda b:hashlib.sha256(b).hexdigest()
f=json.loads(Path('/tmp/a02-r3-planar-projection.json').read_text());tri=f['triangles'];M=576
class Proof:
 def __init__(self,D):
  D=Path(D);self.p=json.loads((D/'native-proof.json').read_text());raw=(D/'native-rgba.bin').read_bytes();assert sha(raw)==self.p['archiveSHA256'];self.A=[]
  for r in self.p['records']:
   a=np.frombuffer(zlib.decompress(raw[r['offset']:r['offset']+r['bytes']]),np.uint8).copy().reshape(r['shape'])
   if r['base'] is not None:a^=self.A[r['base']]
   assert sha(a.tobytes())==r['rgbaSHA256'];self.A.append(a)
 def get(self,n):return self.A[self.p['frames'][n]['record']][:,:,:3].astype(np.float64)
N=Proof(R2/'proof-r2-matched-sources');B=Proof(R2/'proof-r2-water-coverage');S=Proof(P/'proof-r3-lamp-path-split')
normal=N.get('water-source-mask');marker=B.get('white-on')-B.get('black-on');physical=np.max(marker,2)>0
pure=(np.min(marker,2)==255)&(normal[:,:,1]>205)&(normal[:,:,1]>normal[:,:,0]+55)&(normal[:,:,1]>normal[:,:,2]+55)
H,W=physical.shape;normal=normal/127.5-1.;normal/=np.maximum(1e-12,np.linalg.norm(normal,axis=2,keepdims=True))
C=np.array(S.p['camera']['position']);yaw,pitch=S.p['camera']['angles'];fov=S.p['camera']['fov']*np.pi/180
F=np.array([np.sin(yaw)*np.cos(pitch),np.sin(pitch),-np.cos(yaw)*np.cos(pitch)]);R=np.cross(F,[0.,1.,0.]);R/=np.linalg.norm(R);U=np.cross(R,F)
xx,yy=np.meshgrid((2*(np.arange(W)+.5)/W-1),(1-2*(np.arange(H)+.5)/H));t=np.tan(fov*.5)
rays=F[None,None,:]+xx[:,:,None]*t*(W/H)*R+yy[:,:,None]*t*U;rays/=np.linalg.norm(rays,axis=2,keepdims=True);down=rays[:,:,1]<-1e-6
dist=(.225-C[1])/np.where(down,rays[:,:,1],-1);pos=C+dist[:,:,None]*rays
pure&=down
# Exact reflected camera orientation: reflection flips handedness, so right axis reverses.
refl=np.array([1.,-1.,1.]);Cv=np.array(f['virtualCamera']['position']);Fv=F*refl;Uv=U*refl;Rv=np.cross(Fv,Uv);Rv/=np.linalg.norm(Rv)
r=pos-Cv;vz=r@Fv;uv=np.stack([((r@Rv)/(np.maximum(1e-12,vz)*t*W/H)+1)*.5,((r@Uv)/(np.maximum(1e-12,vz)*t)+1)*.5],axis=2)
# Actual measured normal gradient, source camera axes. Reflector texture sampling
# at nominal plane plus inherited directional .015 distortion; real displacement ±16.51mm.
grad=-normal[:,:,[0,2]]/np.maximum(.25,normal[:,:,1,None]);camX=R[[0,2]];camX/=np.linalg.norm(camX);camZ=np.array([-camX[1],camX[0]])
ruv=uv+np.stack([-(grad@camX),grad@camZ],2)*.015
ndv=np.maximum(0,np.sum(normal*(-rays),2));fresnel=.02037+.97963*(1-ndv)**5
# Actual source polygon footprint, centroid-visible subset is a sample not complete visibility.
# Rasterizing just projected geometry support, never creating a synthetic image or art.
def mask(which):
 im=Image.new('1',(M,M));d=ImageDraw.Draw(im)
 for tr in tri:
  if which=='clear' and not tr['centroidClear']:continue
  if not all(tr['clipVertices']):continue
  points=[(p[0]*M,p[1]*M)for p in tr['projectedUV']];d.polygon(points,fill=1)
 return np.asarray(im,dtype=bool)
allMask=mask('all');clearMask=mask('clear')
# Actual inherited 5-tap directions. Physical roughness interval and jitter
# bounds; center/tap lookup includes linear footprint via 1-texel neighborhood.
# No ROI-dependent parameter or acceptance mask extension.
taps=[(0,0),(.32,1.1),(-.41,-1),(-.14,1.8),(.15,-1.65)]
def sample(m,u):
 return map_coordinates(m.astype(float),[(u[:,:,1]*M-.5),(u[:,:,0]*M-.5)],order=1,mode='constant',cval=0)>0
def footprint(m):
 o={'center':sample(m,ruv)}
 for name,rough,jitter in [('min',.07,.76),('mid',(.07+.26)/2,1.),('max',.26,1.24)]:
  spr=rough*(.008+.020*fresnel)*jitter
  hit=np.zeros((H,W),bool)
  for a,b in taps:hit|=sample(m,ruv+np.stack([a*spr,b*spr],2))
  o[name]=hit
 # Conservative global bounding rectangle derived mathematically from maximum
 # legal roughness/fresnel/jitter and existing tap offsets (not an acceptance mask).
 # Includes nearest opaque projection, all tap positions inside these extents.
 maxTexelX=int(np.ceil(.41*.26*(.008+.020)*1.24*M))+1
 maxTexelY=int(np.ceil(1.8*.26*(.008+.020)*1.24*M))+1
 o['physicalUpperBound']=sample(maximum_filter(m,size=(2*maxTexelY+1,2*maxTexelX+1)),ruv)
 return o,[maxTexelX,maxTexelY]
am,extent=footprint(allMask);cm,_=footprint(clearMask)
actual=S.get('local-off')-S.get('both-split-off');actualChanged=np.max(np.abs(actual),2)>=3
prior=json.loads((R2/'R18-WATER-R2-MATCHED-GOLD.json').read_text());zones={'allVisibleExactNormal':[0,0,1,1],**prior['zones']}
scopes={}
for n,(x,y,z,v)in zones.items():
 s=np.s_[int(y*H):int(v*H),int(x*W):int(z*W)];selected=pure[s];a=actualChanged[s]&selected
 scopes[n]={'decodedVisibleWaterPixels':int(selected.sum()),'actualMirrorChangedAt3Pure':int(a.sum()),'allSourceProjection':{k:int((m[s]&selected).sum())for k,m in am.items()},'centroidVisibleSubset':{k:int((m[s]&selected).sum())for k,m in cm.items()},'actualChangeCoveredByAllProjectionEnvelope':int((a&am['physicalUpperBound'][s]).sum()),'actualChangeCoveredByVisibleSubsetEnvelope':int((a&cm['physicalUpperBound'][s]).sum()),'referenceLitPixels':prior['reference'].get(n,{}).get('litPixels')}
obs=collections.Counter((x['obstruction']['owner'],x['obstruction']['mesh'])for x in tri if x['obstruction']);owners=collections.Counter(x['obstruction']['owner']for x in tri if x['obstruction'])
q=f['probes'];same=[k for k in q if k['sameMesh']];cross=[k for k in q if not k['sameMesh']];median=lambda v:float(np.median(v))if v else None
stats=lambda q:{'count':len(q),'meanOldGate':float(np.mean([x['oldGate']for x in q]))if q else None,'meanMetricGate':float(np.mean([x['metricGate']for x in q]))if q else None,'changedAbove10pct':sum(abs(x['metricGate']-x['oldGate'])>.1 for x in q),'meanOldProxyRelative':float(np.mean([x['oldProxyRelative']for x in q]))if q else None,'meanActualMetricRelative':float(np.mean([x['actualMetricRelative']for x in q]))if q else None}
background=[x['firstOpaque']['axial']-x['actualPaneAxial']for x in tri if x['centroidClear'] and x['firstOpaque']]
out={'scope':'CPU exact source pane/clock/architecture projection fixture and previous actual native mirror-only contribution support; no full native depth texture readback or scene edit. Projected polygon footprint upper bounds approximate nominal water and native sampled gradient, not art acceptance.', 'fixture':{k:f[k]for k in ('scope','actualPaneMeshes','clockPose','opaqueBlockers','summary','virtualCamera')},'paneGeometry':{'clearCentroidPhysicalAreaM2':sum(x['area']for x in tri if x['centroidClear']),'allOutwardAreaM2':sum(x['area']for x in tri),'obstructionOwners':dict(owners),'topBlockingMeshes':[{'owner':k[0],'mesh':k[1],'count':v}for k,v in obs.most_common(12)],'clearOpaqueBehindPaneAxialDifference':{'min':min(background),'median':median(background),'max':max(background)},'transparentDepthWriteFalse':True},'projectedMasks':{'allSourceTexels576':int(allMask.sum()),'clearCentroidSubsetTexels576':int(clearMask.sum()),'allProjectionSHA256':sha(allMask.tobytes()),'clearProjectionSHA256':sha(clearMask.tobytes()),'derivedMaximumFootprintTexelsXY':extent},'actualDepthCue':{'sourcePaneAxialMinMax':[min(x['actualPaneAxial']for x in tri),max(x['actualPaneAxial']for x in tri)],'legacyPseudoDepthMinMax':[min(x['oldPaneDepth']for x in tri),max(x['oldPaneDepth']for x in tri)],'sampledGatesAll':stats(q),'sameOpaqueMesh':stats(same),'distinctOpaqueMesh':stats(cross),'note':'Current standard near/far inverse on oblique depth is nonmetric; use actual Reflector.camera projection inverse if correcting, but sampled actual source fixture mean gate not improved by simple substitution. Pane color is transparent/depthWrite false, so depth discontinuity belongs to opaque background, not pane.'},'fixedScopes':scopes,'status':'CPU_CAUSAL_FORENSICS_NO_ART_ACCEPTANCE','limitations':['Actual clock source at previously recorded pose, full current scene could have additional occluders and actual late material differences.','Centroid clear subset is sampled triangle visibility, not exact union of visible pane subregions.','Native coverage/normal frames actual; projected tap envelope is nominal CPU geometric diagnostic, not native GPU texture readback or replacement mask.','Reference lit-pixel numbers are prior fixed art metrics; no exact mapping between reference and source geometry or artistic pass asserted.']}
# Remove accidental placeholder if present.
out.pop('source',None)
(P/'R18-WATER-R3-PLANAR-FOOTPRINT-CPU.json').write_text(json.dumps(out,indent=2)+'\n')
print('projected',out['projectedMasks']);print('depth',out['actualDepthCue']);print('owners',out['paneGeometry']['obstructionOwners'])
for k,v in scopes.items():print(k,v)
