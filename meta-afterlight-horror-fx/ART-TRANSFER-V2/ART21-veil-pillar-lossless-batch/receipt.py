#!/usr/bin/env python3
"""Native lossless source batch receipt: actual GPU draws, buffers, contacts and pixels."""
import json,sys,hashlib,math
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
if not __debug__:raise SystemExit('Assertions required')
p=Path(sys.argv[1]);q=p/'proof';prior=Path(sys.argv[2])
n=json.loads((q/'native-raw.json').read_text());oldNative=json.loads((prior/'native-raw.json').read_text());b=json.loads((p/'build.json').read_text());cpu=json.loads((p/'cpu.json').read_text());broad=json.loads((p/'broad.json').read_text());mesa=json.loads((p/'mesa-compile.json').read_text());buffers=json.loads((p/'source-buffer.json').read_text())
pix=lambda name,k:np.asarray(Image.open(q/f'{name}-{k}.png')).astype(np.int16)
sha=lambda a:hashlib.sha256(np.asarray(a,dtype='<f4').tobytes()).hexdigest()
assert b['sourceSHA256']==cpu['source']==broad['source'] and b['candidateSHA256']==cpu['candidate']==broad['candidate'] and b['sourceReversalExact'] and b['sourcePhysicsUnchanged'] and b['sourceGroundGeometryUnchanged'] and b['deltaBytes']==3
for r,N,C in [(cpu,596,594),(broad,4017,3999)]:
 assert r['status']=='PASS_CPU_EXACT_SOURCE_BATCH' and r['actualSites']==N and r['actualCombinedSites']==C and r['unsupportedFallbackUnchanged']==N-C and r['repeatCacheHits']==C
 assert r['upperVerticesExact']==C*54 and r['profileFloatsExact']==C*96 and r['sourceUpperBytes']==1944 and r['lowerSideVerticesExcludedFromClip']>0 and r['wrongCutoffWitnesses']>0 and r['negativePrefixRejected']
 assert r['maxCombinedVertices']<=318 and r['maxSiteCount']==24 and r['peakOldLive']==26 and r['peakNewLive']==25 and r['peakAddedBytes']==44712
 assert r['sourcePhysicalGeometryExact'] and r['sourceCollisionAndMoveExact'] and r['sourceFragmentShaderExact']
assert mesa['linked'] and all(a['compiled'] and not a['log'] for a in mesa['shaders'])
report=dict(status='PENDING',scope='Atlas-style exact source pillar VBO batching only; same source upper/lower geometry, profile, GPU materials and real contacts. Draw-call count, not FPS claim.',source=b['sourceSHA256'],candidate=b['candidateSHA256'],bytes=b['bytes'],nativeChromium=n['chromium'],cpu=cpu,broadCPU=broad,orientations=[],ownerArtPending=True,limits=['One combined VBO per real source supported pillar; lower group vertexID>=54 never clipped, actual source upper interpolation exact.','Extra GPU upload/cache bytes due source upper duplication; measured honest tradeoff, no physical phone/FPS claim.','Source 6 partial/2 unsupported footing HOLD untouched; player-pillar collision repair retained. ART62 bevel and all other game collisions open.','No new artistic PASS or 85 A02 change.'])
standard=['launch','mid','near','collected','rest','jump','pause','resume'];extra=['approach80','approach106','approach112','approach114','approach116','approach128','sustain45','slide15','slide45','reverse45'];keys=standard+extra
priorKeys=keys+['geometryOff','geometryReON','airOff','airReON','metalOff','metalReON','stoneOff','stoneReON','negative','reON']
assert len(n['runs'])==8
for dev in ['L','P']:
 a,o,c,g=[r for r in n['runs'] if r['run'].startswith(dev+'-')]
 assert [r['run'] for r in [a,o,c,g]]==[dev+'-'+s for s in ['base','off','on','lint']]
 priorRun=next(r for r in oldNative['runs'] if r['run']==dev+'-on')
 for r in [a,o,c,g]:
  assert not r['errors'] and not r['networkCount'],(dev,r['run'],r['errors'])
  assert all('GPU stall due to ReadPixels' in s and s.startswith('warning:') for s in r['console']),r['console']
  e=r['end'];assert e['gets']==e['contexts']==1 and not e['lost'] and e['bufferUploads']==1
  assert sha(e['actualPillarSource'])==buffers['oldSHA256']
  assert e['profileUploads']==e['upperDraws']+1 and e['groundCreated']==e['groundDeleted']+e['groundLive'] and e['groundPeak']<=24
  assert e['sourceReceipts']==a['end']['sourceReceipts']
  if r is a:
   assert not e['isCombined'] and e['upperUploads']==1 and sha(e['actualUpperSource'])==buffers['upperSHA256'] and e['upperDraws']==e['groundDraws'] and e['combinedUploads']==0
   assert e['groundMaxVertices']<=264
  else:
   assert e['isCombined'] and e['upperUploads']==0 and e['combinedUploads']==e['groundCreated'] and e['combinedDraws']==e['upperDraws']==e['groundDraws']
   assert e['groundMaxVertices']<=318
 assert g['end']['installed'] and g['end']['removed'] is False
 oldD=a['end']['draws'];newD=g['end']['draws'];oldLower=a['end']['groundDraws'];saved=oldD-newD
 assert oldD==39227 and oldLower==11496 and saved==oldLower and newD==27731
 assert o['end']['batchOff'] and o['end']['draws']==oldD and o['end']['splitSecond']==oldLower
 assert not c['end']['batchOff'] and c['end']['draws']==newD+580 and c['end']['splitSecond']==g['end']['splitSecond']==0
 assert g['end']['combinedDraws']==oldLower and g['end']['groundCreated']==a['end']['groundCreated'] and g['end']['groundDeleted']==a['end']['groundDeleted'] and g['end']['groundLive']==a['end']['groundLive']
 # Actual bytes resident in source pillar VBOs, including common static closure and
 # original static upper for the unbatched source; exclude unrelated terrain.
 oldBytes=a['end']['groundPeakBytes']+buffers['oldLength']*4+buffers['upperLength']*4
 newBytes=g['end']['groundPeakBytes']+buffers['oldLength']*4
 assert newBytes-oldBytes==44712,(dev,oldBytes,newBytes)
 for k in keys:
  A,O,C,G=[r['captures'][k] for r in [a,o,c,g]]
  assert A['sha256']==O['sha256']==C['sha256']==G['sha256'],(dev,k,'pixel parity')
  for r in [O,C,G]:
   for prop in ['game','VP','worldTime']:assert A['state'][prop]==r['state'][prop],(dev,k,prop)
  assert np.array_equal(pix(a['run'],k),pix(o['run'],k)) and np.array_equal(pix(a['run'],k),pix(c['run'],k)) and np.array_equal(pix(c['run'],k),pix(g['run'],k))
 for k in priorKeys:
  prev=np.asarray(Image.open(prior/f'{dev}-on-{k}.png')).astype(np.int16)
  assert np.array_equal(prev,pix(c['run'],k)),(dev,k,'prior actual fixture')
 z=c['captures'];assert z['near']['sha256']==z['geometryReON']['sha256']==z['airReON']['sha256']==z['metalReON']['sha256']==z['stoneReON']['sha256']==z['reON']['sha256']
 assert z['near']['state']['game']['collected']==0 and z['collected']['state']['game']['collected']==1 and z['near']['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0
 jump=z['jump']['state']['game']['y']-z['rest']['state']['game']['y'];assert jump>.5
 assert len(a['contacts'])==263 and a['contacts']==o['contacts']==c['contacts']==g['contacts']==priorRun['contacts']
 assert all(t['centerInside']==t['bodyOverlap']==0 and t['bodyPenetration']==0 for t in c['contacts'])
 clear=min(t['minBodyClearance'] for t in c['contacts'] if t['minBodyClearance'] is not None);assert clear>=.0009
 report['orientations'].append(dict(device=dev,sourceSplitOffExact=len(keys),sourceCombinedOnExact=len(keys),onLintExact=len(keys),priorActualFramesExact=len(priorKeys),actualContactSamples=len(c['contacts']),contactTraceExact=True,minBodyClearanceMeters=clear,newBodyOverlapFrames=0,genuineFirstCollection=True,jumpDeltaY=jump,zeroJSHTTPStrictGL=True,sourceDrawCalls=oldD,combinedDrawCalls=newD,actualDrawCallsSaved=saved,actualDrawCallReductionPercent=100*saved/oldD,sourceLowerDraws=oldLower,actualSplitOffSecondDraws=o['end']['splitSecond'],sourcePillarVBOBytesPeak=oldBytes,combinedPillarVBOBytesPeak=newBytes,addedPillarVBOBytes=newBytes-oldBytes,actualUniqueSourceLowerSignatures=len(a['end']['sourceReceipts']),allLowerUploadSignaturesExact=True,combinedPrefixUploadsVerified=g['end']['combinedUploads'],sourceGroundCachePeak=g['end']['groundPeak'],sourceGroundCacheCreated=g['end']['groundCreated'],sourceGroundCacheDeleted=g['end']['groundDeleted'],sourceGroundCacheLive=g['end']['groundLive'],driverReadPixelsWarnings=sum(sum(r['console'].values()) for r in [a,o,c,g])))
 old=Image.open(q/f'{a["run"]}-approach114.png');newI=Image.open(q/f'{c["run"]}-approach114.png');W,H=old.size
 pair=Image.new('RGB',(W*2,H+27),(20,23,27));draw=ImageDraw.Draw(pair)
 for i,(im,caption) in enumerate([(old,'VEIL 11 / TWO DRAWS'),(newI,'VEIL 12 / ONE DRAW — PIXEL EXACT')]):
  pair.paste(im.convert('RGB'),(i*W,27));draw.text((i*W+12,7),caption,fill='white')
 pair.save(p/f'Veil12-Batch-Compare-{dev}.png')
report['status']='PASS_NATIVE_LOSSLESS_SOURCE_BATCH'
(p/'receipt.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
