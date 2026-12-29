#!/usr/bin/env python3
"""ART79 native union/actual trajectory/temporal proof, on exact owner source only."""
import json,sys,hashlib,subprocess
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
if not __debug__:raise SystemExit('Assertions required')
p=Path(sys.argv[1]);parent=Path(sys.argv[2]);q=p/'proof'
native=json.loads((q/'native-raw.json').read_text());build=json.loads((p/'build.json').read_text());cpu=json.loads((p/'cpu.json').read_text())
points=np.asarray(json.loads(subprocess.check_output(['node',str(p/'points-from-source.cjs'),str(parent)])),dtype='<f4').reshape(140,3)
pointSHA=hashlib.sha256(points.tobytes()).hexdigest();assert pointSHA==cpu['sourcePointBufferFloat32SHA256']
P=points.astype(float)
pix=lambda n,k:np.asarray(Image.open(q/f'{n}-{k}.png')).astype(np.int16)
def seed(i):v=(i*747796405+2891336453)&0xffffffff;v=((v^(v>>16))*2246822519)&0xffffffff;v=(v^(v>>13))&0xffffffff;return(v&1023)/1023.
def project(st,W,H):
 t=st['particleTime'];vp=np.asarray(st['particleVP']).reshape(4,4).T
 M=P.copy();M[:,0]+=np.sin(t*.7+P[:,2])*.75;M[:,1]+=np.sin(t*1.3+P[:,0])*.55;M[:,2]+=np.cos(t*.6+P[:,0])*.65
 V=np.concatenate([M,np.ones((140,1))],1)@vp.T
 center=(V[:,:2]/np.maximum(.00001,np.abs(V[:,3,None]))*.5+.5)*np.array([W,H])
 visible=(V[:,3]>0)&(np.abs(V[:,0])<=V[:,3])&(np.abs(V[:,1])<=V[:,3])&(np.abs(V[:,2])<=V[:,3])
 return V,center,visible
def coverage(mask0,mask1,st):
 H,W=mask1.shape;V,C,vis=project(st,W,H);out=[]
 for i in np.flatnonzero(vis):
  x,y=C[i];y=H-y;d=V[i,3]
  if not(10<x<W-10 and 10<y<H-10):continue
  others=np.flatnonzero(vis&(np.arange(140)!=i))
  if len(others) and np.min(np.linalg.norm(C[others]-C[i],axis=1))<20:continue
  ix,iy=int(np.floor(x)),int(np.floor(y))
  a=int(np.count_nonzero(mask0[iy-9:iy+10,ix-9:ix+10]));b=int(np.count_nonzero(mask1[iy-9:iy+10,ix-9:ix+10]))
  if a or b:out.append(dict(id=int(i),depth=float(d),oldVisible=a>0,newVisible=b>0,newCoverage=b,projectedCorePx=min(3.2,(.026+.024*seed(int(i)))*H*.8660254037844386/max(3,d))))
 return out
base='640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a';cand='9c6ec4a935934a63c8f5e12870c496f22d67ed9d59111793068a5627518ec417'
assert build['parentSHA256']==base and build['candidateSHA256']==cand==cpu['candidate'] and build['sourceReversalExact'] and build['trajectorySourceUnchanged'] and build['previousART06ART28ART37ART47Preserved']
out=dict(scope='ART79 existing 140 luminous motes only, physically metric screen projection and stable anti-aliased glow; no added weather/artistic acceptance',source=base,candidate=cand,pointBufferSha256=pointSHA,status='HOLD',chromium=native['chromium'],tests=[],limits=['Temporal proof is for the actual selected visible high isolated motes under measured route/camera, not every occlusion or full physical weather simulation.','Halo is art-directed luminance, not material particle diameter; near scale caps are deliberate.','No real hardware iPhone, hardware FPS, new weather, volumetric smoke or user art parity claim.'])
keys=['launch','mid','near','collected','rest','jump','pause','resume'];assert len(native['runs'])==12
for dev in ['L','P']:
 a,b,c,g,m0,m1=[x for x in native['runs'] if x['run'].startswith(dev+'-')]
 assert [x['run'] for x in [a,b,c,g,m0,m1]]==[dev+'-'+s for s in ['base','off','on','lint','maskBase','maskOn']]
 assert all(not x['errors'] and not x['networkCount'] for x in [a,b,c,g,m0,m1])
 assert all(not x['console'] for x in [b,c,g])
 assert all(x['actualPointBufferSha256']==pointSHA and x['end']['particleUploads']==1 for x in [a,b,c,g,m0,m1])
 assert g['end']['installed'] and g['end']['removed'] is False and not g['end']['lost'] and g['end']['draws']==11897 and g['end']['gets']==g['end']['contexts']==1
 assert all(x['end']['gets']==x['end']['contexts']==1 for x in [a,b,c,g,m0,m1])
 assert m0['end']['maskOnly'] is True and m1['end']['maskOnly'] is True and m0['end']['modifiedShaders']==m1['end']['modifiedShaders']==3
 allSourceCoverage=[];rows=[]
 for k in keys:
  states=[x['captures'][k]['state'] for x in [a,b,c,g,m0,m1]]
  for s in states[1:]:
   assert s['game']==states[0]['game'] and s['particleVP']==states[0]['particleVP'] and s['particleTime']==states[0]['particleTime'],(dev,k)
  assert a['captures'][k]['sha256']==b['captures'][k]['sha256'] and c['captures'][k]['sha256']==g['captures'][k]['sha256']
  old,new=pix(a['run'],k),pix(c['run'],k);assert np.array_equal(old,pix(b['run'],k))
  ma=pix(m0['run'],k)[:,:,0]>0;mb=pix(m1['run'],k)[:,:,0]>0;mask=ma|mb
  d=np.abs(old-new).max(2);outside=int(np.count_nonzero((d>0)&~mask));assert outside==0,(dev,k,outside)
  ch=int(np.count_nonzero(d>=2));assert ch>=25 and ma.any() and mb.any(),(dev,k,ch)
  cc=coverage(ma,mb,states[0]);allSourceCoverage.extend(cc)
  rows.append(dict(capture=k,changedByAtLeast2RGB=ch,oldCoveragePixels=int(ma.sum()),newCoveragePixels=int(mb.sum()),unionCoveragePixels=int(mask.sum()),outsideUnionChangedAny=outside,isolatedVisibleSourceCounts=dict(old=sum(x['oldVisible'] for x in cc),new=sum(x['newVisible'] for x in cc))))
 # R1 lacked near coverage; real post-temporal orbit supplements it with unchanged criterion.
 o0=m0['captures']['orbitNear'];o1=m1['captures']['orbitNear']
 assert o0['state']['game']==o1['state']['game'] and o0['state']['particleVP']==o1['state']['particleVP'] and o0['state']['particleTime']==o1['state']['particleTime']
 assert o0['state']['game']['x']==m0['temporal']['frames'][-1]['game']['x'] and o0['state']['game']['z']==m0['temporal']['frames'][-1]['game']['z']
 bm0=pix(m0['run'],'orbitNear')[:,:,0]>0;bm1=pix(m1['run'],'orbitNear')[:,:,0]>0
 orbitCov=coverage(bm0,bm1,o1['state'])
 assert any(x['newVisible'] and x['depth']<25 for x in orbitCov),(dev,'actual orbit near missing')
 # Stronger confirmation: the close source actually contributes nonzero rendered
 # luminance, not just an alpha-support mask at a zero-brightness instant.
 energy=pix(m1['run'],'orbitEnergy');H,W=energy.shape[:2];V,cent,vis=project(o1['state'],W,H)
 actualNearEnergy=[]
 for item in orbitCov:
  if item['newVisible'] and item['depth']<25:
   X,Y=cent[item['id']];ix=int(np.floor(X));iy=int(np.floor(H-Y))
   observed=int(energy[iy-9:iy+10,ix-9:ix+10,1].astype(int).sum())
   actualNearEnergy.append(observed)
 assert max(actualNearEnergy)>0,(dev,'no actual near luminance')

 allSourceCoverage.extend(orbitCov)
 near=[v for v in allSourceCoverage if v['newVisible'] and v['depth']<25];far=[v for v in allSourceCoverage if v['newVisible'] and v['depth']>=45]
 assert near and far,(dev,len(near),len(far))
 coreNear=float(np.mean([x['projectedCorePx'] for x in near]));coreFar=float(np.mean([x['projectedCorePx'] for x in far]));assert coreNear>coreFar
 oldvis=sum(x['oldVisible'] for x in allSourceCoverage);newvis=sum(x['newVisible'] for x in allSourceCoverage);assert newvis>=.8*oldvis
 z=c['captures'];k='near';tog=['particleOff','particleReON','airOff','airReON','metalOff','metalReON','stoneOff','stoneReON','negative','reON']
 assert all(z[x]['state']['game']==z[k]['state']['game'] and z[x]['state']['particleTime']==z[k]['state']['particleTime'] and z[x]['state']['particleVP']==z[k]['state']['particleVP'] for x in tog)
 assert z[k]['sha256']==z['particleReON']['sha256']==z['airReON']['sha256']==z['metalReON']['sha256']==z['stoneReON']['sha256']==z['reON']['sha256'] and z['particleOff']['sha256']==a['captures'][k]['sha256']
 now=pix(c['run'],k);effects={v:int(np.count_nonzero(np.abs(now-pix(c['run'],v)).max(2)>=3)) for v in ['airOff','metalOff','stoneOff','negative']}
 assert effects['airOff']>1000 and effects['metalOff']>100 and effects['stoneOff']>1000 and effects['negative']>1000
 assert z['near']['state']['game']['collected']==0 and z['collected']['state']['game']['collected']==1 and z['near']['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0
 jump=z['jump']['state']['game']['y']-z['rest']['state']['game']['y'];assert jump>.5
 # Actual native 120 frame streaks: projected world source, actual VP/t, exact depth-written
 # color capture; select using source coordinates, not observed color desirability.
 A=m0['temporal'];B=m1['temporal'];assert A['actualFrameCount']==B['actualFrameCount']==120 and len(A['frames'])==len(B['frames'])==120
 for x,y in zip(A['frames'],B['frames']):assert x['frame']==y['frame'] and x['t']==y['t'] and x['vp']==y['vp'] and x['game']==y['game']
 sa=A['samples'];sb=B['samples'];assert len(sa)==len(sb)>=30
 for x,y in zip(sa,sb):assert all(x[key]==y[key] for key in ['frame','id','expected','depth','center'])
 rel=np.array([x['observed']/x['expected'] for x in sb]);err=np.abs(rel-1)
 assert float(np.percentile(err,95))<=.15,(dev,'temporal absolute model error',float(np.percentile(err,95)),len(sb))
 def consecutive(samples):
  prior={};out=[]
  for x in samples:
   key=x['id'];r=x['observed']/x['expected']
   if key in prior and prior[key][0]==x['frame']-1:out.append(abs(prior[key][1]-r))
   prior[key]=(x['frame'],r)
  return out
 delta=consecutive(sb);delta0=consecutive(sa);assert len(delta)>=20
 assert float(np.percentile(delta,95))<=.10 and max(delta)<.30,(dev,'temporal jump',np.percentile(delta,95),max(delta))
 E0=np.median([x['actualGreenEnergy'] for x in A['frames']]);E1=np.median([x['actualGreenEnergy'] for x in B['frames']]);assert E0>0 and E1/E0>=.35 and E1/E0<=1.75,(dev,'relative luminous energy',E1/E0)
 out['tests'].append(dict(orientation='landscape' if dev=='L' else 'portrait touch-emulated',actualDraws=g['end']['draws'],strictLintActive=True,baseOffExact=8,onLintExact=8,sourcePointUploadAndProjectionExact=True,sameTimeParticleOffReONExact=True,oldEffectsIndependentReONExact=True,oldEffectsVisiblePixelCounts=effects,actualGameStateAndCameraEightExact=True,jumpDeltaY=jump,firstCollection=True,zeroErrorsWarningsHTTP=True,unionMasks=rows,actualVisibleNearFar=dict(nearPixelMetricCount=len(near),farPixelMetricCount=len(far),meanNearCorePx=coreNear,meanFarCorePx=coreFar,oldSourceSamples=oldvis,newSourceSamples=newvis,actualOrbitNearSamples=sum(x['newVisible'] and x['depth']<25 for x in orbitCov),actualOrbitNearControl=True,actualOrbitNearGreenEnergy=actualNearEnergy),nativeTemporal=dict(actualFrameCount=120,isolatedSourceSamples=len(sb),consecutivePairs=len(delta),expectedEnergyThreshold=70,p95RelativeEnergyError=float(np.percentile(err,95)),p95ConsecutiveNormalizedChange=float(np.percentile(delta,95)),maxConsecutiveNormalizedChange=float(max(delta)),oldP95NormalizedChange=float(np.percentile(delta0,95)),medianNewToOldActualGreenEnergy=float(E1/E0))))
 img0=Image.open(q/f'{a["run"]}-near.png');img1=Image.open(q/f'{c["run"]}-near.png');W,H=img0.size
 pair=Image.new('RGB',(W*2,H+27),(20,23,27));draw=ImageDraw.Draw(pair)
 for i,(im,caption) in enumerate([(img0,'R8 / BASE'),(img1,'R9 / METRIC MOTES')]):
  pair.paste(im.convert('RGB'),(i*W,27));draw.text((i*W+12,7),caption,fill='white')
 pair.save(p/f'Veil9-Compare-{dev}.png')
out['status']='PASS_SCOPED_TECHNICAL_TRANSFER_CANDIDATE'
(p/'receipt.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))

