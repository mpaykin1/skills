#!/usr/bin/env python3
"""Independent actual ground-contact masks, source closure OFF, prior effects and cache audit."""
import json,sys,hashlib
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
if not __debug__:raise SystemExit('Assertions required')
p=Path(sys.argv[1]);q=p/'proof';prior=Path(sys.argv[2])
n=json.loads((q/'native-raw.json').read_text());build=json.loads((p/'build.json').read_text());cpu=json.loads((p/'cpu.json').read_text());broad=json.loads((p/'broad.json').read_text());buffers=json.loads((p/'source-buffer.json').read_text())
pix=lambda name,k:np.asarray(Image.open(q/f'{name}-{k}.png')).astype(np.int16)
sha=lambda a:hashlib.sha256(np.asarray(a,dtype='<f4').tobytes()).hexdigest()
assert build['sourceSHA256']==cpu['source']==broad['source'] and build['candidateSHA256']==cpu['candidate']==broad['candidate'] and build['sourceReversalExact']
for z,N in [(cpu,596),(broad,4017)]:
 m=z['mesh'];assert m['sites']==m['topExact']==N and m['badTopology']==z['errorCount']==0
 assert m['newGapSamples']==m['newPenetrationSamples']==m['capGapSamples']==m['capPenetrationSamples']==m['deformationHolds']==m['otherHolds']==0
 assert z['deformationNegativeRejected'] and m['gpuPlaneChecks']==m['capPlaneChecks'] and m['gpuGapSamples']==m['gpuPenetrationSamples']==0 and m['gpuMaxAbs']<1e-5
 assert m['capMaxAbs']<1e-6 and m['maxDeformMeters']<=.6 and m['maxRelativeHeightDeform']<=.32
 assert m['physicalMeshR1Exact']==N and m['visualEquivalentSites']==m['grounded']+m['partial'] and m['lowerGeometryExactBottomCaps']==m['visualEquivalentSites'] and m['maxProfileClipError']<1e-6 and m['maxCombinedAreaError']<1e-9 and m['maxLowerVertices']<=264
 assert m['grounded']+m['partial']+m['unsupported']==N and m['partial']>0 and m['unsupported']>0
report=dict(status='PENDING_NATIVE',scope='ART21 R2 actual existing metal pillar base terrain-triangle source contact only; supported footprint on real terrain. Missing terrain/unsupported sites and original gameplay collider explicitly HOLD.',source=build['sourceSHA256'],candidate=build['candidateSHA256'],bytes=build['bytes'],nativeChromium=n['chromium'],orientations=[],ownerArtPending=True,contact='HOLD_ORIGINAL_REACHABLE_PILLAR_WITHOUT_COLLIDER',supportCPU=cpu['mesh'],broadSupportCPU=broad['mesh'],rejectedR1=build['rejectedR1'],limits=['No invented terrain, no new foundation objects, no whole pillar sinking/floating, no new collider or movement.','Source top, model placement, class, previous shading calculations and all earlier effects preserved. Scoped exact original side raster clipping and real lower geometry are mathematically equivalent to physically closed R1 contact surface. Actual bottom follows source terrain triangle patches; partial support retained explicitly unverified, fully absent support falls back to original closure.','The native test samples a finite real route, not an infinite-world proof or physical iPhone.', 'ART62 bevel and precise player-pillar contact remain HOLD.'])
keys=['launch','mid','near','collected','rest','jump','pause','resume','approach80','approach106','approach114','approach116']
assert len(n['runs'])==12
for dev in ['L','P']:
 a,b,c,g,m0,m1=[r for r in n['runs'] if r['run'].startswith(dev+'-')]
 assert [r['run'] for r in [a,b,c,g,m0,m1]]==[dev+'-'+s for s in ['base','off','on','lint','mask-base','mask-on']]
 for r in [a,b,c,g,m0,m1]:
  assert not r['errors'] and not r['networkCount'],(dev,r['run'],r['errors'])
  assert all('GPU stall due to ReadPixels' in s and s.startswith('warning:') for s in r['console']),r['console']
  e=r['end'];assert e['gets']==e['contexts']==1 and not e['lost'] and e['bufferUploads']==1
  assert sha(e['actualPillarSource'])==buffers['oldSHA256']
  assert e['draws']-(e['groundDraws']-e['skippedLower'])==a['end']['draws']+(580 if r is c or r is m1 else 0)
  if r is a or r is m0:assert e['groundCreated']==e['groundDeleted']==e['groundLive']==e['groundDraws']==e['upperDraws']==e['upperUploads']==0
  else:
   assert e['groundCreated']==e['groundDeleted']+e['groundLive'] and e['groundPeak']<=24 and e['groundDeleted']>0 and e['groundLive']>0 and e['groundCreated']>24
   assert e['groundMaxVertices']<=264 and e['groundDraws']>1000
   assert e['upperUploads']==1 and sha(e['actualUpperSource'])==buffers['upperSHA256'] and e['upperDraws']==e['groundDraws'] and e['profileUploads']==e['upperDraws']+1
 assert b['end']['offDraws']==b['end']['skippedLower']==b['end']['groundDraws'] and c['end']['offDraws']==c['end']['skippedLower']>0 and g['end']['offDraws']==g['end']['skippedLower']==0
 assert g['end']['installed'] and g['end']['removed'] is False
 assert m0['end']['maskOnly'] and m1['end']['maskOnly'] and m0['end']['modifiedShaders']==m1['end']['modifiedShaders']==4
 assert a['contacts']==b['contacts']==c['contacts']==g['contacts']==m0['contacts']==m1['contacts']
 contact=[z for z in c['contacts'] if z['centerInside']>0];assert [z['frame'] for z in contact]==[112,113,114,115]
 rows=[];upperN=upperExact=upperMax=topN=topExact=0;nearFoot=farFoot=baseChange=0
 for k in keys:
  base=a['captures'][k]
  for r in [b,c,g,m0,m1]:
   st=r['captures'][k]['state'];assert st['game']==base['state']['game'] and st['VP']==base['state']['VP'] and st['worldTime']==base['state']['worldTime']
  assert base['sha256']==b['captures'][k]['sha256'],(dev,k,'OFF')
  assert c['captures'][k]['sha256']==g['captures'][k]['sha256'],(dev,k,'Lint')
  old,new,ma,mb=pix(a['run'],k),pix(c['run'],k),pix(m0['run'],k),pix(m1['run'],k)
  assert np.array_equal(old,pix(b['run'],k)) and len(np.unique(old[:,:,:3].reshape(-1,3),axis=0))>100
  oldP=ma[:,:,0]==255;newP=mb[:,:,0]==255
  foot0=oldP&(ma[:,:,1]==255);foot1=newP&(mb[:,:,1]==255);foot=foot0|foot1
  top0=oldP&(ma[:,:,1]==128);top1=newP&(mb[:,:,1]==128);top=top0&top1
  assert set(np.unique(mb[:,:,1]))<={0,128,255}
  upper=oldP&newP&~foot;union=oldP|newP
  assert int(upper.sum())>0 and int(top.sum())>0
  d=np.abs(old-new).max(2);outside=int(np.count_nonzero((d>0)&~union));outsideFoot=int(np.count_nonzero((d>=3)&~foot))
  s=int(upper.sum());exact=int(np.count_nonzero(upper&(d==0)));smax=int(d[upper].max())
  assert outside==0 and outsideFoot==0 and smax<=2,(dev,k,outside,outsideFoot,smax)
  ts=int(top.sum());te=int(np.count_nonzero(top&(d==0)));assert ts==te,(dev,k,ts,te)
  upperN+=s;upperExact+=exact;upperMax=max(upperMax,smax);topN+=ts;topExact+=te
  dep0=ma[:,:,2]/255*100;dep1=mb[:,:,2]/255*100
  near=foot&((foot0&(dep0<20))|(foot1&(dep1<20)));far=foot&((foot0&(dep0>=35))|(foot1&(dep1>=35)))
  nearFoot+=int(np.count_nonzero(near));farFoot+=int(np.count_nonzero(far))
  change=int(np.count_nonzero(foot&(d>=3)));baseChange+=change
  rows.append(dict(capture=k,upperOriginalPixels=s,upperExactPixels=exact,sideMaxRGBDelta=smax,actualTopPixels=ts,actualTopExactPixels=te,footUnionPixels=int(foot.sum()),footChangedGe3=change,nearFootPixels=int(near.sum()),farFootPixels=int(far.sum()),outsidePillarUnionChangedAny=outside,outsideFootChangedGe3=outsideFoot))
 assert upperExact/upperN>=.995 and baseChange>10 and nearFoot>0 and farFoot>0,(dev,upperExact,upperN,baseChange,nearFoot,farFoot)
 z=c['captures'];near=z['near']
 assert near['sha256']==z['geometryReON']['sha256']==z['airReON']['sha256']==z['metalReON']['sha256']==z['stoneReON']['sha256']==z['reON']['sha256']
 assert z['geometryOff']['sha256']==a['captures']['near']['sha256']
 for k in ['geometryOff','geometryReON','airOff','airReON','metalOff','metalReON','stoneOff','stoneReON','negative','reON']:
  assert z[k]['state']['game']==near['state']['game'] and z[k]['state']['VP']==near['state']['VP'] and z[k]['state']['worldTime']==near['state']['worldTime']
 m=pix(m1['run'],'near');mbase=pix(m0['run'],'near');union=(m[:,:,0]==255)|(mbase[:,:,0]==255);stone=m[:,:,0]==64;metal=m[:,:,0]==255
 curr=pix(c['run'],'near');priorMatches={}
 for key in ['airOff','metalOff','stoneOff','negative','near']:
  before=np.asarray(Image.open(prior/f'{dev}-on-{key}.png')).astype(np.int16);after=pix(c['run'],key)
  outside=int(np.count_nonzero(np.abs(before-after).max(2)[~union]))
  assert outside==0,(dev,key,outside)
  priorMatches[key]=outside
 md=np.abs(curr-pix(c['run'],'metalOff')).max(2);sd=np.abs(curr-pix(c['run'],'stoneOff')).max(2);ad=np.abs(curr-pix(c['run'],'airOff')).max(2);fd=np.abs(curr-pix(c['run'],'negative')).max(2)
 assert np.count_nonzero(md>=3)>100 and np.count_nonzero(md[~metal])==0
 assert np.count_nonzero(sd>=3)>1000 and np.count_nonzero(sd[~stone])==0
 assert np.count_nonzero(ad>=3)>1000 and np.count_nonzero(fd>=3)>1000
 assert near['state']['game']['collected']==0 and z['collected']['state']['game']['collected']==1 and near['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0
 jump=z['jump']['state']['game']['y']-z['rest']['state']['game']['y'];assert jump>.5
 e=g['end'];report['orientations'].append(dict(device=dev,drawCalls=e['draws'],baseOffExact=len(keys),onLintExact=len(keys),statesVPTimeExact=len(keys),actualMaskRows=rows,upperOriginalPixels=upperN,upperExactPixels=upperExact,upperExactRatio=upperExact/upperN,upperMaxRGBDelta=upperMax,actualTopPixels=topN,actualTopExactPixels=topExact,footChangedGe3=baseChange,nearFootPixels=nearFoot,farFootPixels=farFoot,preservedPriorEffectOutsidePillar=priorMatches,allPreviousEffectsReONExact=True,geometryOffReONExact=True,actualFirstCollection=True,jumpDeltaY=jump,nativeReachableContactFrames=[r['frame'] for r in contact],realContactSamples=len(c['contacts']),minOriginalPillarCenterDistance=min(r['nearestCenter'] for r in c['contacts'] if r['nearestCenter'] is not None),driverReadPixelsWarnings=sum(sum(r['console'].values()) for r in [a,b,c,g,m0,m1]),zeroJSHTTPAndStrictGL=True,actualUpperBufferExact=True,logicalSourceDraws=e['draws']-e['groundDraws'],actualGroundCache=dict(peak=e['groundPeak'],created=e['groundCreated'],deleted=e['groundDeleted'],live=e['groundLive'],maxVertices=e['groundMaxVertices'],realDraws=e['groundDraws'],offRestoreDraws=b['end']['offDraws'])))
 best=max(rows,key=lambda r:r['footChangedGe3'])['capture'];old=Image.open(q/f'{a["run"]}-{best}.png');new=Image.open(q/f'{c["run"]}-{best}.png');W,H=old.size
 pair=Image.new('RGB',(W*2,H+27),(20,23,27));draw=ImageDraw.Draw(pair)
 for i,(im,caption) in enumerate([(old,'VEIL 9 / ORIGINAL BASE'),(new,'VEIL 10 / TERRAIN CONTACT')]):
  pair.paste(im.convert('RGB'),(i*W,27));draw.text((i*W+12,7),caption,fill='white')
 pair.save(p/f'Veil10-Ground-Compare-{dev}.png')
report['status']='PASS_NATIVE_SCOPED_SUPPORTED_GROUND_CONTACT_WITH_HOLDS'
(p/'receipt.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
