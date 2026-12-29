#!/usr/bin/env python3
"""Independent native image/mask/actual model-state gates for the closure prerequisite."""
import json,sys,hashlib
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
if not __debug__:raise SystemExit('Assertions required')
p=Path(sys.argv[1]);q=p/'proof';prior=Path(sys.argv[2])
n=json.loads((q/'native-raw.json').read_text());build=json.loads((p/'build.json').read_text());cpu=json.loads((p/'cpu.json').read_text());buffers=json.loads((p/'source-buffer.json').read_text())
pix=lambda name,k:np.asarray(Image.open(q/f'{name}-{k}.png')).astype(np.int16)
sha=lambda a:hashlib.sha256(np.asarray(a,dtype='<f4').tobytes()).hexdigest()
assert build['sourceSHA256']==cpu['sourceSHA256'] and build['candidateSHA256']==cpu['candidateSHA256'] and build['sourceReversalExact']
assert cpu['repaired']['boundaryEdges']==cpu['repaired']['nonmanifoldEdges']==cpu['repaired']['orientationMismatch']==cpu['repaired']['degenerate']==cpu['repaired']['inward']==0
assert cpu['repaired']['euler']==2 and cpu['repaired']['signedVolume']>0 and cpu['repaired']['aabb']==cpu['old']['aabb']
report=dict(status='HOLD',scope='Existing authored decorative pillar cap/winding repair, not bevel and not collision-resolution pass.',source=build['sourceSHA256'],candidate=build['candidateSHA256'],bytes=build['bytes'],nativeChromium=n['chromium'],orientations=[],ownerArtPending=True,contact='HOLD_ORIGINAL_REACHABLE_PILLAR_WITHOUT_COLLIDER',sourceGroundContact=cpu['sourceGroundContact'],limits=['No beveled geometry; ART62 remains NEEDS_REWORK.','No new or changed collider, movement, terrain, world-placement, materials or shaders.','Existing source pillar placements can float/penetrate terrain; this pass only closes their exact model-local geometry.','No physical iPhone test/performance claim.','Original open fixture and candidate closed fixture have the same authored silhouette envelope; added cap color spans existing material sectors.'])
keys=['launch','mid','near','collected','rest','jump','pause','resume','approach80','approach106','approach114','approach116']
assert len(n['runs'])==12
for dev in ['L','P']:
 a,b,c,g,m0,m1=[r for r in n['runs'] if r['run'].startswith(dev+'-')]
 assert [r['run'] for r in [a,b,c,g,m0,m1]]==[dev+'-'+s for s in ['base','off','on','lint','mask-base','mask-on']]
 for r in [a,b,c,g,m0,m1]:
  assert not r['errors'] and not r['networkCount'],(dev,r['run'],r['errors'])
  # Only native diagnostic glReadPixels stall notifications can be present, and are reported, not suppressed.
  assert all('GPU stall due to ReadPixels' in s and s.startswith('warning:') for s in r['console']),r['console']
  e=r['end'];assert e['gets']==e['contexts']==1 and not e['lost'] and e['bufferUploads']==1
  expected='original' if r in [a,m0] else 'closed'
  assert e['bufferKind']==expected and sha(e['actualPillarSource'])==buffers['oldSHA256' if expected=='original' else 'newSHA256']
  assert e['draws']==a['end']['draws']+(580 if r is c or r is m1 else 0)
 assert g['end']['installed'] and g['end']['removed'] is False
 assert m0['end']['maskOnly'] and m1['end']['maskOnly'] and m0['end']['modifiedShaders']==m1['end']['modifiedShaders']==3
 assert a['contacts']==b['contacts']==c['contacts']==g['contacts']==m0['contacts']==m1['contacts']
 contact=[z for z in c['contacts'] if z['centerInside']>0];assert len(contact)>=1
 rows=[];sideN=sideExact=sideMax=0;nearCap=farCap=capChange=0
 for k in keys:
  base=a['captures'][k]
  for r in [b,c,g,m0,m1]:
   st=r['captures'][k]['state'];assert st['game']==base['state']['game'] and st['VP']==base['state']['VP'] and st['worldTime']==base['state']['worldTime']
  assert base['sha256']==b['captures'][k]['sha256'],(dev,k,'OFF mismatch')
  assert c['captures'][k]['sha256']==g['captures'][k]['sha256'],(dev,k,'Lint mismatch')
  old,new,ma,mb=pix(a['run'],k),pix(c['run'],k),pix(m0['run'],k),pix(m1['run'],k)
  assert np.array_equal(old,pix(b['run'],k))
  assert len(np.unique(old[:,:,:3].reshape(-1,3),axis=0))>100
  oldP=ma[:,:,0]==255;newP=mb[:,:,0]==255
  cap=newP&(mb[:,:,1]>0);oldCap=oldP&(ma[:,:,1]>0)
  assert not oldCap.any();assert set(np.unique(mb[:,:,1]))<={0,128,255}
  side=oldP&newP&~cap;union=oldP|newP
  assert int(side.sum())>0
  d=np.abs(old-new).max(2)
  outside=int(np.count_nonzero((d>0)&~union));outsideCap=int(np.count_nonzero((d>=3)&~cap))
  s=int(side.sum());exact=int(np.count_nonzero(side&(d==0)));smax=int(d[side].max())
  assert outside==0 and outsideCap==0,(dev,k,outside,outsideCap)
  # Reversed triangle winding can only change harmless 1-2 code values on GPU
  # interpolation, never a visible side material. Require >99.5% exact overall.
  assert smax<=2,(dev,k,smax)
  sideN+=s;sideExact+=exact;sideMax=max(sideMax,smax)
  dep=mb[:,:,2]/255*100;nearCap+=int(np.count_nonzero(cap&(dep<20)));farCap+=int(np.count_nonzero(cap&(dep>=35)))
  change=int(np.count_nonzero(cap&(d>=3)));capChange+=change
  rows.append(dict(capture=k,visibleOriginalSidePixels=s,originalSideExactPixels=exact,sideMaxRGBDelta=smax,capPixels=int(cap.sum()),capChangedGe3=change,nearCapPixels=int(np.count_nonzero(cap&(dep<20))),farCapPixels=int(np.count_nonzero(cap&(dep>=35))),outsidePillarUnionChangedAny=outside,outsideCapsChangedGe3=outsideCap))
 assert sideExact/sideN>=.995 and capChange>10 and nearCap>0,(dev,sideExact,sideN,capChange,nearCap)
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
 report['orientations'].append(dict(device=dev,drawCalls=g['end']['draws'],baseOffExact=len(keys),onLintExact=len(keys),statesVPTimeExact=len(keys),actualMaskRows=rows,originalSidePixels=sideN,originalSideExactPixels=sideExact,originalSideExactRatio=sideExact/sideN,sideMaxRGBDelta=sideMax,capChangedGe3=capChange,nearCapPixels=nearCap,farCapPixels=farCap,preservedPriorEffectOutsidePillar=priorMatches,allPreviousEffectsReONExact=True,geometryOffReONExact=True,actualFirstCollection=True,jumpDeltaY=jump,nativeReachableContactFrames=[r['frame'] for r in contact],realContactSamples=len(c['contacts']),minOriginalPillarCenterDistance=min(r['nearestCenter'] for r in c['contacts'] if r['nearestCenter'] is not None),driverReadPixelsWarnings=sum(sum(r['console'].values()) for r in [a,b,c,g,m0,m1]),zeroJSHTTPAndStrictGL=True))
 # Candidate is a technical prerequisite only; compare actual frame with most visible changed cap pixels.
 best=max(rows,key=lambda r:r['capChangedGe3'])['capture'];old=Image.open(q/f'{a["run"]}-{best}.png');new=Image.open(q/f'{c["run"]}-{best}.png');W,H=old.size
 pair=Image.new('RGB',(W*2,H+27),(20,23,27));draw=ImageDraw.Draw(pair)
 for i,(im,caption) in enumerate([(old,'VEIL 8 / ORIGINAL'),(new,'VEIL 9 / CLOSED PILLAR')]):
  pair.paste(im.convert('RGB'),(i*W,27));draw.text((i*W+12,7),caption,fill='white')
 pair.save(p/f'Veil9-Closure-Compare-{dev}.png')
report['status']='PASS_NATIVE_SCOPED_GEOMETRY_PREREQUISITE_CONTACT_HOLD'
(p/'receipt.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
