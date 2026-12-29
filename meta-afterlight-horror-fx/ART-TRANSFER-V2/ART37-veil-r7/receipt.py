#!/usr/bin/env python3
"""Independent native proof classifier. Mask renderer is actual depth/geometry, not production."""
import json,sys
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
if not __debug__:raise SystemExit('Assertions required')
p=Path(sys.argv[1]);q=p/'proof'
native=json.loads((q/'native-raw.json').read_text());build=json.loads((p/'build.json').read_text());cpu=json.loads((p/'cpu.json').read_text())
def pix(run,k):return np.asarray(Image.open(q/f'{run}-{k}.png')).astype(np.int16)
baseSHA='f21d766ba6d378fbfe113105cc139242565e73a61e94137d59587f92f6e1a43d';newSHA='d9d75c87552de21a528c8e8f74a1ac2c4a2a4cebcdba12c05e09184ee4f951aa'
assert build['parentSHA256']==baseSHA and build['candidateSHA256']==newSHA==cpu['candidate']
assert build['sourceReversalExact'] and build['previousART06LightSourcesAndART28CodePreserved']
out=dict(scope='ART37 existing metal-like class1 ruin fixtures, source-derived corrosion/alloy/polish and artistic lobe; no full material renderer or art acceptance',source=baseSHA,candidate=newSHA,chromium=native['chromium'],status='HOLD',tests=[],limits=['Veil R4 initially had no PBR metadata. The eligible exact Veil6 independent ART06 metal-like receiver class is the only target.','Copper/brass/steel variation only on these ruin fixtures; not all metals, not bronze family, not calibrated PBR/reflections or hardware performance.','Donor art and user artistic acceptance not established.'])
keys=['launch','mid','near','collected','rest','jump','pause','resume'];assert len(native['runs'])==12
for dev in ['L','P']:
 a,b,c,g,m,w=[r for r in native['runs'] if r['run'].startswith(dev+'-')]
 assert [r['run'] for r in [a,b,c,g,m,w]]==[dev+'-'+k for k in ['base','off','on','lint','mask','wear']]
 assert all(not r['errors'] and not r['networkCount'] for r in [a,b,c,g,m,w])
 assert all(not r['console'] for r in [b,c,g]),[b['console'],c['console'],g['console']]
 assert g['end']['installed'] and g['end']['removed'] is False and not g['end']['lost'] and g['end']['draws']==11897 and g['end']['gets']==g['end']['contexts']==1
 assert all(r['end']['gets']==r['end']['contexts']==1 for r in [a,b,c,g,m,w])
 assert m['end']['maskOnly'] is True and m['end']['modifiedShaders']==3 and w['end']['maskOnly']=='wear' and w['end']['modifiedShaders']==3
 reports=[];familyTotals=dict(copper=0,brass=0,steel=0);oxideTotal=wearTotal=changedOxide=changedWear=0;nearRpt=None
 for k in keys:
  assert all(r['captures'][k]['state']['game']==a['captures'][k]['state']['game'] for r in [b,c,g,m,w])
  assert a['captures'][k]['sha256']==b['captures'][k]['sha256']
  assert c['captures'][k]['sha256']==g['captures'][k]['sha256']
  old,new,ids,wear=pix(a['run'],k),pix(c['run'],k),pix(m['run'],k),pix(w['run'],k)
  assert np.array_equal(old,pix(b['run'],k))
  diff=np.abs(old-new).max(2);metal=ids[:,:,0]==255;assert np.array_equal(metal,wear[:,:,0]==255)
  outside=int(np.count_nonzero((diff>0)&~metal));assert outside==0,(dev,k,outside)
  foot=ids[:,:,1]/255*.30
  family={name:int(np.count_nonzero(metal&(ids[:,:,2]==v))) for name,v in [('copper',84),('brass',168),('steel',255)]}
  assert sum(family.values())==metal.sum(),(dev,k,family,np.unique(ids[:,:,2][metal]))
  for nm in family:familyTotals[nm]+=family[nm]
  ox=metal&(wear[:,:,1]>=128);po=metal&(wear[:,:,2]>=64)
  oc,pc=int(ox.sum()),int(po.sum());co,cp=int(np.count_nonzero(ox&(diff>=3))),int(np.count_nonzero(po&(diff>=3)))
  oxideTotal+=oc;wearTotal+=pc;changedOxide+=co;changedWear+=cp
  changed=int(np.count_nonzero(diff>=3));assert changed>0,(dev,k,changed)
  reports.append(dict(capture=k,targetChangedGe3=changed,outsideTargetChangedAny=outside,actualMetalPixels=int(metal.sum()),familyPixels=family,oxideWeightGe128=oc,polishWeightGe64=pc,changedOxideGe3=co,changedPolishGe3=cp))
  if k=='near':
   ne=metal&(foot<=.07);fa=metal&(foot>=.15)
   assert np.count_nonzero(ne)>20 and np.count_nonzero(fa)>20,(dev,ne.sum(),fa.sum())
   st=lambda a:dict(pixels=int(a.sum()),p95=float(np.percentile(diff[a],95)),median=float(np.median(diff[a])),mean=float(np.mean(diff[a])),changedGe3=int(np.count_nonzero(diff[a]>=3)))
   nearRpt=dict(nearFootLE70mm=st(ne),farFootGE150mm=st(fa),allChangedGe3=changed)
   assert changed>=100 and nearRpt['nearFootLE70mm']['p95']>=3 and nearRpt['nearFootLE70mm']['p95']>nearRpt['farFootGE150mm']['p95'],(dev,nearRpt)
 assert all(x>0 for x in familyTotals.values())
 assert changedOxide>=10 and changedWear>=10,(dev,changedOxide,changedWear)
 z=c['captures'];k='near'
 assert z[k]['sha256']==z['metalReON']['sha256']==z['stoneReON']['sha256']==z['reON']['sha256']
 assert z['metalOff']['sha256']==a['captures'][k]['sha256'] and z['negative']['sha256']!=z[k]['sha256']
 assert all(z[x]['state']['game']==z[k]['state']['game'] for x in ['metalOff','metalReON','stoneOff','stoneReON','negative','reON'])
 metal=pix(m['run'],k)[:,:,0]==255;stone=np.abs(pix(c['run'],'stoneOff')-pix(c['run'],k)).max(2)
 assert not np.count_nonzero(stone[metal]) and np.count_nonzero(stone>=3)>1000
 first=np.abs(pix(c['run'],'negative')-pix(c['run'],k)).max(2);assert not np.count_nonzero(first[:first.shape[0]//4]) and np.count_nonzero(first>=3)>1000
 assert z['near']['state']['game']['collected']==0 and z['collected']['state']['game']['collected']==1 and z['near']['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0
 jump=z['jump']['state']['game']['y']-z['rest']['state']['game']['y'];assert jump>.5
 out['tests'].append(dict(orientation='landscape' if dev=='L' else 'portrait touch-emulated',nativeDraws=g['end']['draws'],strictLintActive=True,baseOffExact=8,onLintExact=8,sameTimeMetalOffReONExact=True,priorStoneReONExact=True,priorStoneChangedPxGe3=int(np.count_nonzero(stone>=3)),priorStoneOutsideNewMetalExact=True,priorART06NegativeAndReONExact=True,priorART06ChangedPxGe3=int(np.count_nonzero(first>=3)),gameStateAndCameraEightExact=True,jumpDeltaY=jump,collectedFirstShard=True,zeroErrorsWarningsHTTP=True,nearFarMaterial=nearRpt,actualFamilyTotalsAcrossCaptures=familyTotals,actualOxideStrongSamples=oxideTotal,actualPolishStrongSamples=wearTotal,actualChangedStrongOxide=changedOxide,actualChangedStrongPolish=changedWear,nativeMaterialMasks=reports))
 old=Image.open(q/f'{a["run"]}-near.png');new=Image.open(q/f'{c["run"]}-near.png');W,H=old.size
 pair=Image.new('RGB',(W*2,H+27),(20,23,27));text=ImageDraw.Draw(pair)
 for i,(img,title) in enumerate([(old,'R6 / BASE'),(new,'R7 / METAL WEAR')]):
  pair.paste(img.convert('RGB'),(i*W,27));text.text((i*W+12,7),title,fill='white')
 pair.save(p/f'Veil7-Compare-{dev}.png')
out['status']='PASS_SCOPED_TECHNICAL_TRANSFER_CANDIDATE'
(p/'receipt.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out,indent=2))

