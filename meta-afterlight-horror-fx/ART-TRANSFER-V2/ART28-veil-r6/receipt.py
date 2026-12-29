#!/usr/bin/env python3
"""Independent native proof classifier; exact source and actual shader depth-aware mask."""
import json,hashlib,sys
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
if not __debug__:raise SystemExit("Assertions required")
p=Path(sys.argv[1]);q=p/'proof';native=json.loads((q/'native-raw.json').read_text());build=json.loads((p/'build.json').read_text());cpu=json.loads((p/'cpu.json').read_text())
def pix(n,k):return np.array(Image.open(q/f"{n}-{k}.png")).astype(np.int16)
baseSHA='9ec2492af78e7d678b18c5e803a265f620972924b973f59d159d2a7d69eea9f6'
newSHA='f21d766ba6d378fbfe113105cc139242565e73a61e94137d59587f92f6e1a43d'
assert build['parentSHA256']==baseSHA and build['candidateSHA256']==newSHA==cpu['candidate']
assert build['sourceReversalExact'] and build['previousART06SourceLogicUnchanged']
out=dict(scope='ART28: actual top terrain stone only, procedural multi-scale color and analytic relief; actual WebGL native target, owner aesthetics pending',source=baseSHA,candidate=newSHA,chromium=native['chromium'],status='HOLD',tests=[],limits=['The full ART28 set of brick, stone and plaster PBR is not established; here only the actual target stone, with no full PBR claim.','Fine and pore amplitudes must be assessed at visible pixel footprint. This is not a claim of full texture detail on physical iPhone.','No benchmark of hardware phone performance; no geometry upgrades or artist acceptance.'])
keys=['launch','mid','near','collected','rest','jump','pause','resume']
assert len(native['runs'])==10
for dev in ['L','P']:
 a,b,c,g,m=[r for r in native['runs'] if r['run'].startswith(dev+'-')]
 assert [r['run'] for r in [a,b,c,g,m]]==[dev+'-'+k for k in ['base','off','on','lint','mask']]
 assert all(not r['errors'] and not r['networkCount'] for r in [a,b,c,g,m])
 # Console messages are preserved in raw; unexpected candidate messages block.
 assert all(not r['console'] for r in [b,c,g]), [b['console'],c['console'],g['console']]
 assert g['end']['installed'] and g['end']['removed'] is False and not g['end']['lost'] and g['end']['draws']==11897
 assert g['end']['gets']==g['end']['contexts']==1 and all(r['end']['gets']==r['end']['contexts']==1 for r in [a,b,c,g,m])
 assert m['end']['maskOnly'] and m['end']['modifiedShaders']==3
 guard=[];nearReport=None
 for k in keys:
  assert all(r['captures'][k]['state']['game']==a['captures'][k]['state']['game'] for r in [b,c,g,m])
  assert a['captures'][k]['sha256']==b['captures'][k]['sha256']
  assert c['captures'][k]['sha256']==g['captures'][k]['sha256']
  base,on,ids=pix(a['run'],k),pix(c['run'],k),pix(m['run'],k)
  assert np.array_equal(base,pix(b['run'],k))
  diff=np.abs(base-on).max(2);terrain=ids[:,:,0]==255;foot=ids[:,:,1]/255*.25
  assert np.all((ids[:,:,0]==0)|terrain)
  outside=int(np.count_nonzero((diff>0)&~terrain))
  assert outside==0,(dev,k,outside)
  guard.append(dict(capture=k,changedTargetPixelsGe3=int(np.count_nonzero(diff>=3)),outsideTargetChangedAny=outside,fineFootprintWeightPixels=int(np.count_nonzero(terrain&(ids[:,:,2]>=3)))) )
  if k=='near':
   near=terrain&(foot<=.055);far=terrain&(foot>=.15);fine=terrain&(ids[:,:,2]>=3)
   assert np.count_nonzero(near)>100 and np.count_nonzero(far)>100
   summary=lambda sel:dict(pixels=int(sel.sum()),percentChangedGe3=float(np.mean(diff[sel]>=3)*100),median=float(np.median(diff[sel])),p95=float(np.percentile(diff[sel],95)),mean=float(np.mean(diff[sel])))
   nearReport=dict(nearFootLE55mm=summary(near),farFootGE150mm=summary(far),fine22mVisibleWeightPixels=int(np.count_nonzero(fine)),actualTerrainPixels=int(terrain.sum()))
   assert nearReport['nearFootLE55mm']['p95']>=3 and nearReport['farFootGE150mm']['p95']<nearReport['nearFootLE55mm']['p95']
 assert all(x['changedTargetPixelsGe3']>1000 for x in guard)
 assert sum(x['fineFootprintWeightPixels'] for x in guard)>0
 z=c['captures']
 assert z['near']['sha256']==z['stoneReON']['sha256'] and z['stoneOff']['sha256']==a['captures']['near']['sha256']
 assert z['near']['state']['game']==z['stoneOff']['state']['game']==z['stoneReON']['state']['game']==z['negative']['state']['game']==z['reON']['state']['game']
 # Additional previous ART06 targeted proof at same time; first source removal remains independent.
 assert z['near']['sha256']==z['reON']['sha256'] and z['negative']['sha256']!=z['near']['sha256']
 assert z['near']['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0
 assert z['near']['state']['game']['collected']==0 and z['collected']['state']['game']['collected']==1
 jump=z['jump']['state']['game']['y']-z['rest']['state']['game']['y'];assert jump>.5
 first=np.abs(pix(c['run'],'negative')-pix(c['run'],'near')).max(2)
 assert not np.count_nonzero(first[:first.shape[0]//4]) and np.count_nonzero(first>=3)>1000
 out['tests'].append(dict(orientation='landscape' if dev=='L' else 'portrait touch-emulated',actualDraws=g['end']['draws'],activeLint=True,baseVsOffExact=8,onVsLintExact=8,sameTimeOffAndReOnExact=True,previousART06NegativeAndReturnExact=True,previousART06PixelsChangedGe3=int(np.count_nonzero(first>=3)),firstCollected=True,jumpDeltaY=jump,exactGameStateAndCamera8=True,zeroPageErrorsConsoleWarningsHttp=True,actualIDFootprint=nearReport,targetOnlyMasks=guard))
 w,h=Image.open(q/f'{a["run"]}-near.png').size
 v=Image.new('RGB',(w*2,h+27),(20,23,27));draw=ImageDraw.Draw(v)
 for t,name,txt in [(0,a['run'],'R5 / BASE'),(1,c['run'],'R6 / STONE DETAIL')]:
  draw.text((w*t+12,7),txt,fill='white');v.paste(Image.open(q/f"{name}-near.png").convert('RGB'),(w*t,27))
 v.save(p/f'Veil6-Compare-{dev}.png')
out['status']='PASS_SCOPED_TECHNICAL_TRANSFER_CANDIDATE'
(p/'receipt.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out,indent=2))

