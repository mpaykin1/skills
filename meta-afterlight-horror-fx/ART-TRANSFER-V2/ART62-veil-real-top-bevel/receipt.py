#!/usr/bin/env python3
"""Independent native real bevel masks, actual visibility/light, protected source and controls."""
import json,sys,hashlib,math
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
if not __debug__:raise SystemExit('Assertions required')
p=Path(sys.argv[1]);q=p/'proof';prior=Path(sys.argv[2])
n=json.loads((q/'native-raw.json').read_text());oldNative=json.loads((prior/'native-raw.json').read_text());b=json.loads((p/'build.json').read_text());cpu=json.loads((p/'cpu.json').read_text());broad=json.loads((p/'broad.json').read_text());donor=json.loads((p/'donor.json').read_text());motion=json.loads((p/'motion.json').read_text());mesa=json.loads((p/'mesa-compile.json').read_text());buffers=json.loads((p/'source-buffer.json').read_text())
pix=lambda name,k:np.asarray(Image.open(q/f'{name}-{k}.png')).astype(np.int16)
sha=lambda a:hashlib.sha256(np.asarray(a,dtype='<f4').tobytes()).hexdigest()
assert b['sourceSHA256']==cpu['source']==broad['source'] and b['candidateSHA256']==cpu['candidate']==broad['candidate']==motion['candidate'] and b['sourceReversalExact'] and b['sourceCollisionUnchanged']
assert donor['status']=='PASS_ACTUAL_DONOR_PROFILE_CUE' and abs(donor['sourceSlopeRatio']-donor['targetSlopeRatio'])<1e-12 and donor['sourceActualLatheVertices']==725 and donor['sourceActualLatheTriangles']==1440
for each,N,S,P,U in [(cpu,596,588,6,2),(broad,4017,3959,40,18)]:
 m=each['mesh'];assert m['sites']==N and m['supported']==S and m['partial']==P and m['unsupported']==U
 assert m['physicalBottomExact']==m['topHeightAndBoundsExact']==m['upperActualGeometryExact']==N and m['renderLowerExact']==m['profilesExact']==m['originalSideRasterExact']==N-U
 assert m['badTopology']==0 and m['actualBevelFaces']==12*N and m['actualInsetTopFaces']==6*N and m['minBevelNormalAgreement']>.999999
 assert m['maxHullExcess']<1e-7 and m['maxVolumeRemovalError']<1e-6 and m['minVolume']>0 and m['minDoubleArea']>1e-10
 assert m['actualSunPositiveChanges']>0 and m['maxSunIncrease']>.05 and m['cacheAddedPeak']==32400 and each['sourceCollisionAndMoveExact'] and each['sourceFallbackBottomExact'] and each['oneDrawPerSite']
assert motion['ordinaryExactFrames']==204 and motion['allContactMotionFrames']==263 and motion['stress']['frames']==7200 and motion['stress']['penetrationFrames']==0 and motion['actualApproach128']['newBodyOverlapFrames']==0
assert mesa['linked'] and all(v['compiled'] and not v['log'] for v in mesa['shaders'])
report=dict(status='PENDING',scope='ART62 actual source top-edge inset frustum on existing metal-like hex pillars only, including real closed fallback. Objective source cast flange slope, no fake shader bevel.',source=b['sourceSHA256'],candidate=b['candidateSHA256'],bytes=b['bytes'],donor=donor,cpu=cpu,broadCPU=broad,motionCPU=motion,nativeChromium=n['chromium'],orientations=[],ownerArtPending=True,limits=['Source 6 partial/2 unsupported footing HOLD unchanged; original collider remains conservative old solid, bevel is subset, no exact sloped bevel/top-contact rewrite claimed.','Actual closed physical mesh and real bevel surfaces, original raster side clipped only to equivalent cuff after old material derivatives. No old top cap or submerged overlap.','Only existing source upper edge material/geometry; no new primitive substitution or all-game bevel/collision claim.','No physical iPhone/FPS claim, ART79 still separate HOLD, no 85 A02 change.'])
standard=['launch','mid','near','collected','rest','jump','pause','resume'];extra=['approach80','approach106','approach112','approach114','approach116','approach128','sustain45','slide15','slide45','reverse45'];keys=standard+extra
priorKeys=['geometryOff','geometryReON','airOff','airReON','metalOff','metalReON','stoneOff','stoneReON','negative','reON']
assert len(n['runs'])==12
for dev in ['L','P']:
 a,o,c,g,m0,m1=[r for r in n['runs'] if r['run'].startswith(dev+'-')]
 assert [r['run'] for r in [a,o,c,g,m0,m1]]==[dev+'-'+s for s in ['base','off','on','lint','mask-base','mask-on']]
 priorRun=next(r for r in oldNative['runs'] if r['run']==dev+'-on')
 for r in [a,o,c,g,m0,m1]:
  assert not r['errors'] and not r['networkCount'],(dev,r['run'],r['errors'])
  assert all('GPU stall due to ReadPixels' in s and s.startswith('warning:') for s in r['console']),r['console']
  e=r['end'];assert e['gets']==e['contexts']==1 and not e['lost'] and e['bufferUploads']==1 and e['upperUploads']==0
  assert e['profileUploads']==e['upperDraws']+1 and e['groundCreated']==e['groundDeleted']+e['groundLive'] and e['groundPeak']<=24
  assert e['sourceReceipts']==a['end']['sourceReceipts'] and e['combinedUploads']==e['groundCreated'] and e['combinedDraws']==e['upperDraws']==e['groundDraws']
  if r is a or r is m0:
   assert not e['isNew'] and sha(e['actualPillarSource'])==buffers['oldSHA256'] and e['bevelEnabled'] is None
  else:
   assert e['isNew'] and sha(e['actualPillarSource'])==buffers['newFallbackSHA256'] and e['bevelEnabled']==(0 if r is o else 1)
  assert e['draws']==a['end']['draws']+(580 if r is c or r is m1 else 0)
 assert g['end']['installed'] and g['end']['removed'] is False and g['end']['draws']==27731
 assert m0['end']['maskOnly'] and m1['end']['maskOnly'] and m0['end']['modifiedShaders']==m1['end']['modifiedShaders']==4
 assert a['contacts']==o['contacts']==c['contacts']==g['contacts']==m0['contacts']==m1['contacts']==priorRun['contacts']
 assert len(c['contacts'])==263 and all(t['bodyOverlap']==t['centerInside']==0 for t in c['contacts'])
 clear=min(t['minBodyClearance'] for t in c['contacts'] if t['minBodyClearance'] is not None);assert clear>=.0009
 oldBytes=a['end']['groundPeakBytes']+buffers['oldLength']*4;newBytes=g['end']['groundPeakBytes']+buffers['newFallbackLength']*4
 assert newBytes-oldBytes==32400 and o['end']['groundPeakBytes']+buffers['oldLength']*4==oldBytes
 rows=[];protectedTotal=0;bevelTotal=nearTotal=farTotal=nearChanged=farChanged=bevelChanged=positiveY=negativeY=edgePairs=edgeBright=0;maxEdgeLight=0;unionNear=None
 for k in keys:
  A,O,C,G,M,N=[r['captures'][k] for r in [a,o,c,g,m0,m1]]
  assert A['sha256']==O['sha256'] and C['sha256']==G['sha256'],(dev,k,'OFF or Lint')
  for r in [O,C,G,M,N]:
   for prop in ['game','VP','worldTime']:assert A['state'][prop]==r['state'][prop],(dev,k,prop)
  old,new,ma,mb=pix(a['run'],k),pix(c['run'],k),pix(m0['run'],k),pix(m1['run'],k)
  assert np.array_equal(old,pix(o['run'],k)) and np.array_equal(new,pix(g['run'],k))
  assert np.array_equal(old,np.asarray(Image.open(prior/f'{dev}-on-{k}.png')).astype(np.int16))
  oldP=ma[:,:,0]==255;newP=mb[:,:,0]==255;oldTop=oldP&(ma[:,:,1]>0);newTop=newP&(mb[:,:,1]>0);realBevel=newP&(mb[:,:,1]==255);allowed=oldTop|newTop
  assert set(np.unique(ma[:,:,1]))<={0,128} and set(np.unique(mb[:,:,1]))<={0,128,255}
  d=np.abs(old-new).max(2);outside=int(np.count_nonzero((d>0)&~allowed));outside3=int(np.count_nonzero((d>=3)&~allowed))
  assert outside==outside3==0,(dev,k,outside,outside3)
  protectedTotal+=int((~allowed).sum());depth=mb[:,:,2]/255*100;near=realBevel&(depth<20);far=realBevel&(depth>=35)
  bt=int(realBevel.sum());bc=int(np.count_nonzero(realBevel&(d>=3)));nn=int(near.sum());ff=int(far.sum());nc=int(np.count_nonzero(near&(d>=3)));fc=int(np.count_nonzero(far&(d>=3)))
  bevelTotal+=bt;bevelChanged+=bc;nearTotal+=nn;farTotal+=ff;nearChanged+=nc;farChanged+=fc
  Y0=old[:,:,:3]@np.array([.2126,.7152,.0722]);Y1=new[:,:,:3]@np.array([.2126,.7152,.0722]);diff=Y1-Y0
  positiveY+=int(np.count_nonzero(realBevel&(diff>=2)));negativeY+=int(np.count_nonzero(realBevel&(diff<=-2)))
  # Near actual bevel face vs neighboring preserved side of a matching depth.
  ep=eb=0;ebmax=0
  for step in [1,2,3,4]:
   pair=near[:-step,:]&newP[step:,:]&(mb[step:,:,1]==0)&(np.abs(depth[:-step,:]-depth[step:,:])<2)
   if pair.any():
    dy=(Y1[:-step,:]-Y1[step:,:])[pair];ep+=int(pair.sum());eb+=int(np.count_nonzero(dy>=2));ebmax=max(ebmax,float(np.max(dy)))
  edgePairs+=ep;edgeBright+=eb;maxEdgeLight=max(maxEdgeLight,ebmax)
  rows.append(dict(capture=k,sourceTopMaskPixels=int(oldTop.sum()),candidateTopMaskPixels=int(newTop.sum()),realBevelFacesPixels=bt,realBevelChangedGe3=bc,realBevelNearPixels=nn,realBevelFarPixels=ff,realBevelNearChangedGe3=nc,realBevelFarChangedGe3=fc,outsideProjectedTopAny=outside,outsideProjectedTopGe3=outside3,protectedPixels=int((~allowed).sum()),newPillarSilhouetteOutsideOld=int(np.count_nonzero(newP&~oldP)),nearEdgeLightPairs=ep,nearBrighterPairs=eb))
  if k=='near':unionNear=allowed
 assert bevelTotal>10 and bevelChanged>10 and nearTotal>0 and farTotal>0 and nearChanged>0 and farChanged>0,(dev,bevelTotal,bevelChanged,nearTotal,farTotal,nearChanged,farChanged)
 assert edgePairs>0 and edgeBright>0 and maxEdgeLight>=2,(dev,edgePairs,edgeBright,maxEdgeLight)
 z=c['captures'];assert z['near']['sha256']==z['geometryReON']['sha256']==z['airReON']['sha256']==z['metalReON']['sha256']==z['stoneReON']['sha256']==z['reON']['sha256']
 priorProtected={}
 for k in priorKeys:
  old=np.asarray(Image.open(prior/f'{dev}-on-{k}.png')).astype(np.int16);new=pix(c['run'],k)
  cnt=int(np.count_nonzero(np.abs(old-new).max(2)[~unionNear]));assert cnt==0,(dev,k,cnt);priorProtected[k]=cnt
 for k in ['geometryOff','airOff','metalOff','stoneOff','negative']:
  assert np.count_nonzero(np.abs(pix(c['run'],'near')-pix(c['run'],k)).max(2)>=3)>0
 assert z['near']['state']['game']['collected']==0 and z['collected']['state']['game']['collected']==1 and z['near']['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0
 jump=z['jump']['state']['game']['y']-z['rest']['state']['game']['y'];assert jump>.5
 report['orientations'].append(dict(device=dev,sourceOffExact=len(keys),onLintExact=len(keys),actualMasks=rows,protectedPixelsExact=protectedTotal,actualBevelFacePixels=bevelTotal,actualBevelChangedGe3=bevelChanged,actualNearBevelPixels=nearTotal,actualFarBevelPixels=farTotal,actualNearBevelChangedGe3=nearChanged,actualFarBevelChangedGe3=farChanged,actualBevelBrighterThanSourcePixels=positiveY,actualBevelDarkerThanSourcePixels=negativeY,nearEdgeLightPairs=edgePairs,nearBrighterBevelPairs=edgeBright,maxNearEdgeLightDifference=maxEdgeLight,priorEffectsOutsideBevelExact=priorProtected,priorEffectsReONExact=True,realContactSamples=len(c['contacts']),contactTraceExact=True,newBodyOverlapFrames=0,minBodyClearanceMeters=clear,genuineFirstCollection=True,jumpDeltaY=jump,drawCalls=g['end']['draws'],sourceDrawCalls=a['end']['draws'],sourcePillarVBOBytesPeak=oldBytes,candidatePillarVBOBytesPeak=newBytes,addedPillarVBOBytes=newBytes-oldBytes,allLowerUploadSignaturesExact=True,uniqueLowerSignatures=len(g['end']['sourceReceipts']),combinedPrefixUploadsVerified=g['end']['combinedUploads'],groundCachePeak=g['end']['groundPeak'],zeroJSHTTPStrictGL=True))
 best=max(rows,key=lambda r:r['realBevelChangedGe3'])['capture'];old=Image.open(q/f'{a["run"]}-{best}.png');newI=Image.open(q/f'{c["run"]}-{best}.png');W,H=old.size
 pair=Image.new('RGB',(W*2,H+27),(20,23,27));draw=ImageDraw.Draw(pair)
 for i,(im,caption) in enumerate([(old,'VEIL 12 / ORIGINAL HARD EDGE'),(newI,'VEIL 13 / REAL INSET BEVEL')]):
  pair.paste(im.convert('RGB'),(i*W,27));draw.text((i*W+12,7),caption,fill='white')
 pair.save(p/f'Veil13-Bevel-Compare-{dev}.png')
report['status']='PASS_NATIVE_SCOPED_REAL_TOP_BEVEL'
(p/'receipt.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
