#!/usr/bin/env python3
"""Independent actual surface mask, source OFF, prior art and controls."""
import json,sys,hashlib
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
if not __debug__:raise SystemExit('Assertions required')
p=Path(sys.argv[1]);q=p/'proof';prior=Path(sys.argv[2]);n=json.loads((q/'native-raw.json').read_text());oldNative=json.loads((prior/'native-raw.json').read_text())
b=json.loads((p/'build.json').read_text());c=json.loads((p/'cpu.json').read_text());d=json.loads((p/'donor.json').read_text());mesa=json.loads((p/'mesa.json').read_text());buffers=json.loads((p/'source-buffer.json').read_text())
assert b['sourceSHA256']==c['source'] and b['candidateSHA256']==c['candidate'] and b['sourceReversalExact'] and b['geometryPhysicsAndRenderRestExact']
assert c['actualSampleSites']==4017 and c['markedSites']==3242 and c['unmarkedSites']==775 and c['markedFaces']==3528 and c['distinctSerialCodes']==100 and c['partialFaces']==109
assert c['oxideReducesCoverage'] and c['pixelFootFadeZeroChecks']==315686 and c['sourceGeometryAndPhysicsExact']
assert d['status']=='PASS_ACTUAL_SOURCE_MARK_WEATHER_CUES' and d['actualPaintSurvivalWeights']==[.63,.25,.12] and d['sourceGaugeTicks']==18
assert mesa['linked'] and all(v['compiled'] and not v['log'] for v in mesa['shaders'])
r=dict(status='PENDING',criterion='ART39',scope='Actual source unengraved darker metal facets only, sparse original procedural nonemissive weathered stencil V00-V99. Existing oxide/runoff and source tone; no external art/label, texture, UI, geometry or collision change.',source=b['sourceSHA256'],candidate=b['candidateSHA256'],bytes=b['bytes'],cpu=c,donor=d,mesa=mesa,nativeChromium=n['chromium'],orientations=[],ownerArtPending=True,limits=['Source 6 partial/2 unsupported footing HOLD unchanged; ART07/79 HOLD.','Only source metal stencil/partly erased markings, not all repair labels/dials or full artistic parity.','No physical iPhone/FPS claim, no 85 A02 change.'])
keys=['launch','mid','near','collected','rest','jump','pause','resume','approach80','approach106','approach112','approach114','approach116','approach128','sustain45','slide15','slide45','reverse45']
priorKeys=['geometryOff','geometryReON','airOff','airReON','metalOff','metalReON','stoneOff','stoneReON','negative','reON']
pix=lambda name,k:np.asarray(Image.open(q/f'{name}-{k}.png')).astype(np.int16)
sha=lambda a:hashlib.sha256(np.asarray(a,dtype='<f4').tobytes()).hexdigest()
assert len(n['runs'])==10
for dev in ['L','P']:
 a,o,cand,l,m=[z for z in n['runs'] if z['run'].startswith(dev+'-')]
 assert [z['run'] for z in (a,o,cand,l,m)]==[dev+'-'+z for z in ['base','off','on','lint','mask']]
 priorRun=next(z for z in oldNative['runs'] if z['run']==dev+'-on')
 for z in (a,o,cand,l,m):
  assert not z['errors'] and not z['networkCount'],(dev,z['run'],z['errors'])
  assert all('GPU stall due to ReadPixels' in s and s.startswith('warning:') for s in z['console']),z['console']
  e=z['end'];assert e['gets']==e['contexts']==1 and not e['lost'] and e['bufferUploads']==1 and e['upperUploads']==0
  assert e['profileUploads']==e['upperDraws']+1 and e['groundCreated']==e['groundDeleted']+e['groundLive'] and e['groundPeak']<=24
  assert e['sourceReceipts']==a['end']['sourceReceipts'] and e['combinedUploads']==e['groundCreated'] and e['combinedDraws']==e['upperDraws']==e['groundDraws']
  assert e['isNew'] and sha(e['actualPillarSource'])==buffers['newFallbackSHA256'] and e['engraveEnabled']==1
  assert e['markEnabled']==(None if z is a else 0 if z is o else 1)
  assert e['draws']==27731+(696 if z is cand else 0),(dev,z['run'],e['draws'])
  assert e['groundPeakBytes']+buffers['newFallbackLength']*4==343008
 assert l['end']['installed'] and not l['end']['removed'] and m['end']['maskOnly'] and m['end']['modifiedShaders']==3
 assert a['contacts']==o['contacts']==cand['contacts']==l['contacts']==m['contacts']==priorRun['contacts']
 assert len(cand['contacts'])==263 and all(t['bodyOverlap']==t['centerInside']==0 for t in cand['contacts'])
 clear=min(t['minBodyClearance'] for t in cand['contacts'] if t['minBodyClearance'] is not None);assert clear>=.0009
 rows=[];totalNear=totalMid=totalFar=totalProtected=totalIdeal=totalSurvive=totalChanged=totalBright=totalErased=totalRetain=0;unionNear=None
 for k in keys:
  A,O,C,L,M=[z['captures'][k] for z in (a,o,cand,l,m)]
  assert A['sha256']==O['sha256'] and C['sha256']==L['sha256'],(dev,k,'OFF or Lint')
  for z in (O,C,L,M):
   for prop in ['game','VP','worldTime']:assert A['state'][prop]==z['state'][prop],(dev,k,prop)
  old,new,mask=pix(a['run'],k),pix(cand['run'],k),pix(m['run'],k)
  assert np.array_equal(old,pix(o['run'],k)) and np.array_equal(new,pix(l['run'],k))
  assert np.array_equal(old,np.asarray(Image.open(prior/f'{dev}-on-{k}.png')).astype(np.int16))
  ideal=mask[:,:,0]>0;survive=mask[:,:,1]>0;assert not np.count_nonzero(survive&~ideal)
  assert ideal.sum()<old.shape[0]*old.shape[1]*.02,(dev,k,'too much visible signage')
  diff=np.abs(old-new).max(2);outside=int(np.count_nonzero((diff>0)&~survive));assert outside==0,(dev,k,outside)
  dep=mask[:,:,2]/255*100;near=survive&(dep<20);mid=survive&(dep>=20)&(dep<35);far=survive&(dep>=35)
  changed=diff>=3
  ratio=mask[:,:,1]/np.maximum(mask[:,:,0],1)
  reliable=mask[:,:,0]>=32
  erased=int(np.count_nonzero(reliable&(ratio<.25)));retain=int(np.count_nonzero(reliable&(ratio>.65)))
  Y=(new[:,:,:3]-old[:,:,:3])@np.array([.2126,.7152,.0722])
  bright=int(np.count_nonzero(survive&(Y>=2)))
  nr=int(np.count_nonzero(near&changed));mi=int(np.count_nonzero(mid&changed));fr=int(np.count_nonzero(far&changed))
  totalNear+=nr;totalMid+=mi;totalFar+=fr;totalProtected+=int((~survive).sum());totalIdeal+=int(ideal.sum());totalSurvive+=int(survive.sum());totalChanged+=int(changed.sum());totalBright+=bright;totalErased+=erased;totalRetain+=retain
  rows.append(dict(capture=k,idealProjectedPixels=int(ideal.sum()),actualSurvivingPigmentPixels=int(survive.sum()),actualStrongErasurePixels=erased,actualRetainedInkPixels=retain,nearChangedGe3=nr,midChangedGe3=mi,farChangedGe3=fr,actualBrighteningPixels=bright,changedGe3=int(changed.sum()),maxRGB=int(diff.max()),outsidePigmentAny=outside,protectedPixels=int((~survive).sum())))
  if k=='near':unionNear=survive
 assert totalChanged>10 and totalNear>10 and totalBright>0 and totalErased>0 and totalRetain>0,(dev,totalChanged,totalNear,totalBright,totalErased,totalRetain)
 z=cand['captures'];assert z['near']['sha256']==z['markReON']['sha256']==z['geometryReON']['sha256']==z['airReON']['sha256']==z['metalReON']['sha256']==z['stoneReON']['sha256']==z['reON']['sha256']
 assert z['markOff']['sha256']==a['captures']['near']['sha256'] and z['markOff']['state']['markEnabled']==0
 assert z['markReON']['state']['markEnabled']==1
 priorProtected={}
 for k in priorKeys:
  old=np.asarray(Image.open(prior/f'{dev}-on-{k}.png')).astype(np.int16);new=pix(cand['run'],k)
  cnt=int(np.count_nonzero(np.abs(old-new).max(2)[~unionNear]));assert cnt==0,(dev,k,cnt);priorProtected[k]=cnt
 for k in ['geometryOff','airOff','metalOff','stoneOff','negative']:
  assert np.count_nonzero(np.abs(pix(cand['run'],'near')-pix(cand['run'],k)).max(2)>=3)>0
 assert z['near']['state']['game']['collected']==0 and z['collected']['state']['game']['collected']==1 and z['near']['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0
 jump=z['jump']['state']['game']['y']-z['rest']['state']['game']['y'];assert jump>.5
 r['orientations'].append(dict(device=dev,sourceOffExact=len(keys),onLintExact=len(keys),priorEffectsReONExact=True,markSameTimeOffReONExact=True,actualMaskRows=rows,protectedPixelsExact=totalProtected,idealProjectedPixels=totalIdeal,survivingPigmentPixels=totalSurvive,actualStrongErasurePixels=totalErased,actualRetainedInkPixels=totalRetain,changedGe3=totalChanged,nearChangedGe3=totalNear,midChangedGe3=totalMid,farChangedGe3=totalFar,actualBrighteningPixels=totalBright,priorEffectsOutsideMarkExact=priorProtected,realContactSamples=len(cand['contacts']),contactTraceExact=True,newBodyOverlapFrames=0,minBodyClearanceMeters=clear,genuineFirstCollection=True,jumpDeltaY=jump,sourceDrawCalls=a['end']['draws'],drawCalls=l['end']['draws'],pillarVBOBytesPeak=343008,sourcePillarVBOBytesPeak=343008,addedPillarVBOBytes=0,allLowerUploadSignaturesExact=True,uniqueLowerSignatures=len(l['end']['sourceReceipts']),combinedPrefixUploadsVerified=l['end']['combinedUploads'],groundCachePeak=l['end']['groundPeak'],zeroJSHTTPStrictGL=True))
 best=max(rows,key=lambda x:x['nearChangedGe3'])['capture'];old=Image.open(q/f'{a["run"]}-{best}.png');new=Image.open(q/f'{cand["run"]}-{best}.png');W,H=old.size
 pair=Image.new('RGB',(W*2,H+27),(20,23,27));draw=ImageDraw.Draw(pair)
 for i,(im,caption) in enumerate([(old,'VEIL 14 / ORIGINAL METAL'),(new,'VEIL 15 / FADED SERIAL STENCIL')]):
  pair.paste(im.convert('RGB'),(i*W,27));draw.text((i*W+12,7),caption,fill='white')
 pair.save(p/f'Veil15-Marks-Compare-{dev}.png')

# Extra actual real-input close route; camera source fixed distance, no injection.
z=json.loads((q/'close-native.json').read_text())
A=z['base']['captures']['close'];C=z['on']['captures']['close'];O=z['on']['captures']['off'];R=z['on']['captures']['reon'];M=z['mask']['captures']['close']
assert A['sha256']==O['sha256'] and C['sha256']==R['sha256'] and A['sha256']!=C['sha256']
for x in [C,O,R,M]:
 for prop in ['game','VP','worldTime']:assert A['state'][prop]==x['state'][prop]
assert all(not a['errors'] and not a['network'] for a in z.values())
assert all(not x['state']['lost'] and x['state']['gets']==1 and x['state']['contexts']==1 for x in [A,C,O,R,M])
im=lambda k:np.asarray(Image.open(q/f'close-{k}.png')).astype(np.int16)
old,new,off,re,mask=map(im,['base-close','on-close','on-off','on-reon','mask-close'])
assert np.array_equal(old,off) and np.array_equal(new,re)
diff=np.abs(old-new).max(2);ideal=mask[:,:,0]>0;survive=mask[:,:,1]>0
depth=mask[:,:,2]/255*100;ratio=mask[:,:,1]/np.maximum(mask[:,:,0],1);reliable=mask[:,:,0]>=32
outside=int(np.count_nonzero((diff>0)&~survive));close=int(np.count_nonzero((diff>=3)&survive&(depth<4)))
assert outside==0 and close>10 and depth[survive].min()<4
assert np.count_nonzero(reliable&(ratio<.25))>0 and np.count_nonzero(reliable&(ratio>.65))>0
negative=q/'close-harness-negative'/'close-base-close.png';hadBad=negative.exists()
if hadBad:assert np.max(np.asarray(Image.open(negative))[:,:,:3])==0
r['actualCloseRoute']=dict(status='PASS_ACTUAL_VISIBLE_CLOSE_ROUTE',sourceOffExact=True,markOnReONExact=True,sourceCameraStateExact=True,sourcePlayerStateExact=True,actualInputOnly=True,sourceMode='real W+D route followed by real right-pointer orbit; no world/camera writes',idealProjectedPixels=int(ideal.sum()),survivingPigmentPixels=int(survive.sum()),changedGe3=int(np.count_nonzero(diff>=3)),closeUnder4mChangedGe3=close,minVisibleDepthMeters=float(depth[survive].min()),maxRGB=int(diff.max()),strongErasurePixels=int(np.count_nonzero(reliable&(ratio<.25))),retainedInkPixels=int(np.count_nonzero(reliable&(ratio>.65))),outsidePigmentAny=outside,zeroJSHTTP=True,diagnosticFirstReadInvalid=hadBad,diagnosticCorrection='Earlier step0 default framebuffer read happened after separate event loop and was invalid black; corrected only immediate actual same-time redraw/read, no candidate or input change. No source/game error claim.')
oldI=Image.open(q/'close-base-close.png');newI=Image.open(q/'close-on-close.png');W,H=oldI.size
pair=Image.new('RGB',(2*W,H+27),(20,23,27));draw=ImageDraw.Draw(pair)
for i,(f,caption) in enumerate([(oldI,'ORIGINAL / ACTUAL CLOSE CAMERA'),(newI,'WORN MARK / SAME ACTUAL CAMERA')]):
 pair.paste(f.convert('RGB'),(i*W,27));draw.text((i*W+12,7),caption,fill='white')
pair.save(p/'Veil15-Marks-Compare-Close.png')
r['status']='PASS_NATIVE_SCOPED_WORN_MARKINGS'
(p/'receipt.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
