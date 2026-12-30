#!/usr/bin/env python3
"""Independent actual rendered pillar/animated body collision and preserved graphics."""
import json,sys,hashlib,math
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
if not __debug__:raise SystemExit('Assertions required')
p=Path(sys.argv[1]);q=p/'proof';prior=Path(sys.argv[2])
n=json.loads((q/'native-raw.json').read_text());b=json.loads((p/'build.json').read_text());cpu=json.loads((p/'cpu.json').read_text());buffers=json.loads((p/'source-buffer.json').read_text())
pix=lambda name,k:np.asarray(Image.open(q/f'{name}-{k}.png')).astype(np.int16)
sha=lambda a:hashlib.sha256(np.asarray(a,dtype='<f4').tobytes()).hexdigest()
assert b['sourceSHA256']==cpu['source'] and b['candidateSHA256']==cpu['candidate'] and b['qaOffSHA256']==cpu['off'] and b['sourceReversalExact'] and b['unchangedRendering']
assert cpu['ordinaryExactFrames']==204 and cpu['actualApproach128']['oldCenterInside']==4 and cpu['actualApproach128']['oldBodyOverlapFrames']>0
assert cpu['actualApproach128']['newCenterInside']==cpu['actualApproach128']['newBodyOverlapFrames']==cpu['additionalPenetrationFrames']==0 and cpu['actualApproach128']['minClearanceMeters']>=.00099
assert cpu['sustained45']['maxDriftMeters']<.001 and cpu['slide45']['horizontalProgressMeters']>.2 and cpu['slide45']['sideProgressMeters']>.5 and cpu['reverse45']['progressMeters']>.5
assert cpu['highSpeedSweep']['spanMeters']==5 and cpu['highSpeedSweep']['activeBeforeCellBoundary'] and abs(cpu['highSpeedSweep']['contactClearanceError'])<1e-6
assert cpu['sourcePolygonOracle']['rays']==96 and cpu['sourcePolygonOracle']['hit']==64 and cpu['sourcePolygonOracle']['miss']==32 and cpu['sourcePolygonOracle']['maxTOIError']<1e-6
assert cpu['actualBodyEnvelope']['vertexChecks']==51840 and cpu['stress']['frames']==7200 and cpu['stress']['penetrationFrames']==0 and cpu['actualTopAndUnderside']['topHeightError']==cpu['actualTopAndUnderside']['undersideHeightError']==0
report=dict(status='PENDING',scope='Actual source rendered metal hex pillar swept player body contact; source ground geometry/base, top, rounded edge/vertex Minkowski contact; no other game collider claim.',source=b['sourceSHA256'],candidate=b['candidateSHA256'],bytes=b['bytes'],nativeChromium=n['chromium'],cpu=cpu,orientations=[],ownerArtPending=True,limits=['Actual source orb body enclosed by conservative cylinder with 1mm skin; independent native audit uses actual drawn model matrices and the source base deformation lower bound.','Original supported terrain contact ART21 retained; 6 partial/2 unsupported source footing HOLD untouched.','Source cell-relative rendered pillars only; exact source ordinary move retained. No collider claim for other objects, no new geometry/shaders, no iPhone performance claim.','High-speed and actual top/underside independently tested CPU against actual source geometry; no native artificial teleport or state injection.','ART62 bevel still NEEDS_REWORK.'])
standard=['launch','mid','near','collected','rest','jump','pause','resume'];extra=['approach80','approach106','approach112','approach114','approach116','approach128','sustain45','slide15','slide45','reverse45'];keys=standard+extra
assert len(n['runs'])==8
for dev in ['L','P']:
 a,o,c,g=[r for r in n['runs'] if r['run'].startswith(dev+'-')]
 assert [r['run'] for r in [a,o,c,g]]==[dev+'-'+s for s in ['base','off','on','lint']]
 for r in [a,o,c,g]:
  assert not r['errors'] and not r['networkCount'],(dev,r['run'],r['errors'])
  assert all('GPU stall due to ReadPixels' in s and s.startswith('warning:') for s in r['console']),r['console']
  e=r['end'];assert e['gets']==e['contexts']==1 and not e['lost'] and e['bufferUploads']==1 and e['upperUploads']==1
  assert sha(e['actualPillarSource'])==buffers['oldSHA256'] and sha(e['actualUpperSource'])==buffers['upperSHA256']
  assert e['upperDraws']==e['groundDraws'] and e['profileUploads']==e['upperDraws']+1 and e['groundCreated']==e['groundDeleted']+e['groundLive'] and e['groundPeak']<=24
  assert e['groundMaxVertices']<=264
 assert g['end']['installed'] and g['end']['removed'] is False
 for k in keys:
  A,O,C,G=[r['captures'][k] for r in [a,o,c,g]]
  assert A['sha256']==O['sha256'] and C['sha256']==G['sha256'],(dev,k,'OFF or Lint')
  for r,s in [(A,O),(C,G)]:
   for prop in ['game','VP','worldTime']:assert r['state'][prop]==s['state'][prop],(dev,k,prop)
  assert np.array_equal(pix(a['run'],k),pix(o['run'],k)) and np.array_equal(pix(c['run'],k),pix(g['run'],k))
  if k in standard:
   assert A['sha256']==C['sha256'],(dev,k,'unaffected source')
   for prop in ['game','VP','worldTime']:assert A['state'][prop]==C['state'][prop],(dev,k,prop)
 # Every one of the ordinary prior accepted ART21 actual frames/effect toggles
 # is preserved. No changed renderer or fake screenshot overlay.
 priorKeys=standard+['geometryOff','geometryReON','airOff','airReON','metalOff','metalReON','stoneOff','stoneReON','negative','reON']
 for k in priorKeys:
  prev=np.asarray(Image.open(prior/f'{dev}-on-{k}.png')).astype(np.int16)
  assert np.array_equal(prev,pix(c['run'],k)),(dev,k,'prior effect')
 z=c['captures'];assert z['near']['sha256']==z['geometryReON']['sha256']==z['airReON']['sha256']==z['metalReON']['sha256']==z['stoneReON']['sha256']==z['reON']['sha256']
 assert z['near']['state']['game']['collected']==0 and z['collected']['state']['game']['collected']==1 and z['near']['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0
 jump=z['jump']['state']['game']['y']-z['rest']['state']['game']['y'];assert jump>.5
 assert len(a['contacts'])==len(o['contacts'])==len(c['contacts'])==len(g['contacts'])==263 and a['contacts']==o['contacts'] and c['contacts']==g['contacts']
 old=[t for t in a['contacts'] if t['phase']=='approach'];new=c['contacts'];newApproach=[t for t in new if t['phase']=='approach']
 oldCenter=sum(t['centerInside']>0 for t in old);oldBody=sum(t['bodyOverlap']>0 for t in old);newCenter=sum(t['centerInside']>0 for t in new);newBody=sum(t['bodyOverlap']>0 for t in new)
 assert oldCenter==4 and oldBody>0 and newCenter==newBody==0,(dev,oldCenter,oldBody,newCenter,newBody)
 minClear=min(t['minBodyClearance'] for t in new if t['minBodyClearance'] is not None);assert minClear>=.0009,(dev,minClear)
 last=newApproach[-1]['game'];sustain=[t['game'] for t in new if t['phase']=='sustain'];slide=[t['game'] for t in new if t['phase']=='slide'];reverse=[t['game'] for t in new if t['phase']=='reverse']
 drift=max(math.hypot(x['x']-last['x'],x['z']-last['z']) for x in sustain);assert drift<.001
 dx=slide[-1]['x']-sustain[-1]['x'];dz=slide[-1]['z']-sustain[-1]['z'];rev=slide[-1]['x']-reverse[-1]['x'];assert dx>.2 and dz>.5 and rev>.5,(dev,dx,dz,rev)
 maxStep=max(math.hypot(v['game']['x']-u['game']['x'],v['game']['z']-u['game']['z']) for u,v in zip(new,new[1:]));assert maxStep<.14
 # Actual source contact is observable (not an invisible avoidance claim).
 oldImg=pix(a['run'],'approach114');newImg=pix(c['run'],'approach114');assert np.count_nonzero(np.abs(oldImg-newImg).max(2)>=3)>100
 report['orientations'].append(dict(device=dev,sourceOffExact=len(keys),onLintExact=len(keys),unaffectedSourceOnExact=len(standard),priorActualArtFramesExact=len(priorKeys),genuineFirstCollection=True,jumpDeltaY=jump,strictDrawCalls=g['end']['draws'],zeroJSHTTPStrictGL=True,oldApproachCenterInsideFrames=oldCenter,oldApproachBodyOverlapFrames=oldBody,oldMaxConservativePenetration=max(t['bodyPenetration'] for t in old),newCenterInsideFrames=newCenter,newBodyOverlapFrames=newBody,newMaxConservativePenetration=max(t['bodyPenetration'] for t in new),actualContactSamples=len(new),minBodyClearanceMeters=minClear,sustain45DriftMeters=drift,slide45ProgressX=dx,slide45ProgressZ=dz,reverse45Progress=rev,maxActualStepMeters=maxStep,actualControlStateExactOFFAndLint=True,priorRenderBufferExact=True,driverReadPixelsWarnings=sum(sum(r['console'].values()) for r in [a,o,c,g]),sourceGroundCachePeak=g['end']['groundPeak']))
 old=Image.open(q/f'{a["run"]}-approach114.png');newI=Image.open(q/f'{c["run"]}-approach114.png');W,H=old.size
 pair=Image.new('RGB',(W*2,H+27),(20,23,27));draw=ImageDraw.Draw(pair)
 for i,(im,caption) in enumerate([(old,'VEIL 10 / ORIGINAL COLLISION GAP'),(newI,'VEIL 11 / SWEPT CONTACT')]):
  pair.paste(im.convert('RGB'),(i*W,27));draw.text((i*W+12,7),caption,fill='white')
 pair.save(p/f'Veil11-Contact-Compare-{dev}.png')
report['status']='PASS_NATIVE_SCOPED_PLAYER_PILLAR_CONTACT'
(p/'receipt.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
