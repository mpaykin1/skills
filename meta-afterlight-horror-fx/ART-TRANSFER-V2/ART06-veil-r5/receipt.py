#!/usr/bin/env python3
import json,hashlib,sys,zipfile
from pathlib import Path
if not __debug__:raise SystemExit("Assertions required; do not use -O")
from PIL import Image,ImageDraw
import numpy as np
root=Path(sys.argv[1]);proof=root/'proof'
d=json.loads((proof/'native-raw.json').read_text());build=json.loads((root/'build.json').read_text())
runs=d['runs'];keys=['launch','mid','near','collected','rest','jump','pause','resume']
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
pix=lambda n,k:np.asarray(Image.open(proof/f'{n}-{k}.png')).astype(np.int16)
out=dict(scope='ART06 collectible anchored local illumination with differentiated original stone and ruin materials; scoped native proof, no artist approval',candidate=build['candidateSHA256'],source=build['sourceSHA256'],chromium=d['chromium'],sourceReversalExact=build['sourceReversalExact'],tests=[],status='HOLD',notClaimed=['physically accurate point shadow occlusion or true GI','the donor scene or level reproduced','ART07-ART12 full criteria','hardware iPhone/Safari or FPS','texture/geometry quality, artistic owner acceptance','fallback Canvas2D art match'])
assert len(runs)==8
for dev in ['L','P']:
 a,b,c,g=[r for r in runs if r['run'].startswith(dev+'-')]
 assert [r['run'] for r in [a,b,c,g]]==[dev+'-'+k for k in ['base','off','on','lint']]
 assert not any(r['errors'] or r['networkCount'] for r in [a,b,c,g])
 # Retain any warning text in raw receipt. Candidate native runs were silent.
 assert not any(r['console'] for r in [b,c,g]),'candidate console findings remain'
 assert g['end']['installed'] and not g['end']['removed'] and not g['end']['lost'] and g['end']['draws']>1000
 assert all(r['end']['gets']==r['end']['contexts']==1 for r in [a,b,c,g])
 assert all(r['end']['draws']==a['end']['draws'] for r in [b,g])
 for k in keys:
  states=[r['captures'][k]['state']['game'] for r in [a,b,c,g]]
  assert all(x==states[0] for x in states[1:]),(dev,k,states)
  assert a['captures'][k]['sha256']==b['captures'][k]['sha256']
  assert c['captures'][k]['sha256']==g['captures'][k]['sha256']
  assert np.array_equal(pix(a['run'],k),pix(b['run'],k))
 near=c['captures']['near'];collect=c['captures']['collected'];n=c['captures']['negative'];r=c['captures']['reON']
 assert near['sha256']==r['sha256'] and near['state']['game']==n['state']['game']==r['state']['game']
 assert near['state']['game']['collected']==0 and collect['state']['game']['collected']==1
 assert near['state']['lights'][3]==1 and collect['state']['lights'][3]==0
 j=c['captures']['jump']['state']['game']['y']-c['captures']['rest']['state']['game']['y']
 assert j>.5
 old=pix(a['run'],'near');new=pix(c['run'],'near');disabled=pix(c['run'],'negative')
 ab=np.abs(old-new).max(axis=2);neg=np.abs(disabled-new).max(axis=2);ys,xs=np.where(neg>=3)
 assert np.count_nonzero(ab>=3)>1000 and len(xs)>1000 and np.count_nonzero(neg[:neg.shape[0]//4])==0
 # Source-local negative mask: top quarter is an independently fixed distant/sky guard.
 out['tests'].append(dict(orientation='landscape' if dev=='L' else 'portrait touch-emulated',stateTrajectoryMatchesAll8=True,actualFrames=g['end']['frames'],draws=g['end']['draws'],disabledRgbaExact=8,enabledLintRgbaExact=8,activeLint=True,candidatePageErrors=0,candidateConsoleWarnings=0,networkRequests=0,firstCollected=True,firstLightStrengthBeforeAfter=[near['state']['lights'][3],collect['state']['lights'][3]],groundedJumpRiseMeters=j,oldNewNearChangedPxGe3=int(np.count_nonzero(ab>=3)),disableFirstChangedPxGe3=int(len(xs)),disableFirstBoundingRect=[int(f) for f in [xs.min(),ys.min(),xs.max(),ys.max()]],firstLightRestoredExact=True,independentSkyTopQuarterChangedPixels=0))
 # Actual native RGBA images from same camera, simply put side by side with labels.
 w,h=map(int,old.shape[1::-1]);m=Image.new('RGB',(w*2,h+27),(21,25,30));draw=ImageDraw.Draw(m)
 for k,n0,label in [(0,a['run'],'R4 / ORIGINAL'),(1,c['run'],'R5 / LOCAL SOURCE')]:
  m.paste(Image.open(proof/(n0+'-near.png')).convert('RGB'),(w*k,27));draw.text((w*k+12,7),label,fill='white')
 m.save(root/('Veil-Compare-'+dev+'.png'))
out['status']='PASS_SCOPED_TECHNICAL_TRANSFER_CANDIDATE'
(root/'receipt.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out,indent=2))

