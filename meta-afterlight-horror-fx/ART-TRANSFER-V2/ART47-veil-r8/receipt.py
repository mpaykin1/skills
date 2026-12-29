#!/usr/bin/env python3
"""ART47 independent native depth/height masks. Real source colors only, no synthetic result."""
import json,sys
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
if not __debug__:raise SystemExit('Assertions required')
p=Path(sys.argv[1]);q=p/'proof'
native=json.loads((q/'native-raw.json').read_text());build=json.loads((p/'build.json').read_text());cpu=json.loads((p/'cpu.json').read_text())
pix=lambda n,k:np.asarray(Image.open(q/f'{n}-{k}.png')).astype(np.int16)
base='d9d75c87552de21a528c8e8f74a1ac2c4a2a4cebcdba12c05e09184ee4f951aa';cand='640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a'
assert build['parentSHA256']==base and build['candidateSHA256']==cand==cpu['candidate'] and build['sourceReversalExact'] and build['previousART06ART28ART37SourcePreserved']
out=dict(scope='ART47 exact world geometry height/distance direct air path on mid/far environment only; no global filter, no owner aesthetic approval',source=base,candidate=cand,status='HOLD',chromium=native['chromium'],tests=[],limits=['No air volumes, water optics, true multiple scattering, physical phone or art parity claim.','Existing distance fog is adapted into one transport. New layer restricted to environment and >18m, not sky/particles/player/collectibles.','Donor-height analytic principle only, not a faithful clone of the original A02 scene or its full basin/tier fog.'])
keys=['launch','mid','near','collected','rest','jump','pause','resume'];assert len(native['runs'])==12
for dev in ['L','P']:
 a,b,c,g,m,v=[r for r in native['runs'] if r['run'].startswith(dev+'-')]
 assert [r['run'] for r in [a,b,c,g,m,v]]==[dev+'-'+s for s in ['base','off','on','lint','mask','layer']]
 assert all(not r['errors'] and not r['networkCount'] for r in [a,b,c,g,m,v])
 assert all(not r['console'] for r in [b,c,g])
 assert g['end']['installed'] and g['end']['removed'] is False and not g['end']['lost'] and g['end']['draws']==11897 and g['end']['gets']==g['end']['contexts']==1
 assert all(r['end']['gets']==r['end']['contexts']==1 for r in [a,b,c,g,m,v])
 assert m['end']['maskOnly'] is True and m['end']['modifiedShaders']==3 and v['end']['maskOnly']=='layer' and v['end']['modifiedShaders']==3
 reports=[];heights=[];boundaryChecks=[];nearRpt=None
 for k in keys:
  assert all(r['captures'][k]['state']['game']==a['captures'][k]['state']['game'] for r in [b,c,g,m,v])
  assert a['captures'][k]['sha256']==b['captures'][k]['sha256'] and c['captures'][k]['sha256']==g['captures'][k]['sha256']
  old,new,ids,layer=pix(a['run'],k),pix(c['run'],k),pix(m['run'],k),pix(v['run'],k)
  assert np.array_equal(old,pix(b['run'],k))
  rgb=np.abs(old-new).max(2);tag=ids[:,:,0];env=tag>0;allowed=(tag==255)|(tag==191);assert np.array_equal(env,layer[:,:,0]==255)
  assert set(np.unique(tag)) <= {0,64,128,191,255}
  outside=int(np.count_nonzero((rgb>0)&~allowed));assert outside==0,(dev,k,outside)
  dep=ids[:,:,1]/255*100;h=ids[:,:,2]/255*14-6;low=layer[:,:,1]/255;tr=layer[:,:,2]/255
  ne=env&~allowed;mi=allowed&(dep<45.);fa=allowed&(dep>=45.)
  assert all(int(x.sum())>100 for x in [ne,mi,fa]),(dev,k,int(ne.sum()),int(mi.sum()),int(fa.sum()))
  assert np.count_nonzero(rgb[ne])==0
  summary=lambda a:dict(pixels=int(a.sum()),p95=float(np.percentile(rgb[a],95)),mean=float(np.mean(rgb[a])),changedGe3=int(np.count_nonzero(rgb[a]>=3)),meanLayer=float(np.mean(low[a])),meanTransport=float(np.mean(tr[a])))
  rr=dict(capture=k,near=summary(ne),middle=summary(mi),far=summary(fa),outsideEligibleChangedAny=outside)
  # Verify that >=36.5m full adaptation retains nonzero source transmittance.
  assert np.min(tr[allowed&(dep>=36.5)])>=.11
  rr['minFullTransport']=float(np.min(tr[allowed&(dep>=36.5)]));reports.append(rr)
  assert rr['middle']['changedGe3']+rr['far']['changedGe3']>=1000,(dev,k,rr)
  if k=='near':
   assert rr['middle']['p95']>=1 and rr['far']['p95']>=3,(dev,rr)
   nearRpt=rr
  # Equal distance bins use actual depth/height masks and actual visible samples.
  for lo in range(22,85,4):
   same=allowed&(dep>=lo)&(dep<lo+4);lowH=same&(h<=1.);highH=same&(h>=3.)
   if lowH.sum()>=25 and highH.sum()>=25:
    L=float(np.mean(low[lowH]));H=float(np.mean(low[highH]))
    assert L>H,(dev,k,lo,L,H)
    heights.append(dict(capture=k,distanceMeters=[lo,lo+4],lowerPixels=int(lowH.sum()),higherPixels=int(highH.sum()),lowerDensity=L,higherDensity=H,delta=L-H))
  # Far silhouette preservation: actual far-environment upper boundary adjacent
  # to non-environment pixels, within upper 60% of frame (sky).
  edge=fa[1:,:]&(tag[:-1,:]==0)
  edge[int(edge.shape[0]*.60):,:]=False
  if edge.sum()>=20:
   bo=np.abs(old[1:,:,:3]-old[:-1,:,:3]).max(2)[edge]
   bn=np.abs(new[1:,:,:3]-new[:-1,:,:3]).max(2)[edge]
   bmed=float(np.median(bo));nmed=float(np.median(bn))
   assert nmed>=.70*bmed,(dev,k,bmed,nmed)
   boundaryChecks.append(dict(capture=k,boundaryPairs=int(edge.sum()),baseMedianRGBContrast=bmed,newMedianRGBContrast=nmed))
 assert len(heights)>0 and max(j['delta'] for j in heights)>.03,(dev,heights)
 assert len(boundaryChecks)>0,(dev,boundaryChecks)
 z=c['captures'];k='near';assert z[k]['sha256']==z['airReON']['sha256']==z['metalReON']['sha256']==z['stoneReON']['sha256']==z['reON']['sha256'] and z['airOff']['sha256']==a['captures'][k]['sha256']
 assert all(z[x]['state']['game']==z[k]['state']['game'] for x in ['airOff','airReON','metalOff','metalReON','stoneOff','stoneReON','negative','reON'])
 ids=pix(m['run'],k)[:,:,0];metal=(ids==191)|(ids==64);stone=(ids==255)|(ids==128)
 n=pix(c['run'],k);md=np.abs(n-pix(c['run'],'metalOff')).max(2);sd=np.abs(n-pix(c['run'],'stoneOff')).max(2);fd=np.abs(n-pix(c['run'],'negative')).max(2)
 assert np.count_nonzero(md>=3)>100 and np.count_nonzero(md[~metal])==0
 assert np.count_nonzero(sd>=3)>1000 and np.count_nonzero(sd[~stone])==0
 assert np.count_nonzero(fd>=3)>1000 and np.count_nonzero(fd[:fd.shape[0]//4])==0
 assert z['near']['state']['game']['collected']==0 and z['collected']['state']['game']['collected']==1 and z['near']['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0
 jump=z['jump']['state']['game']['y']-z['rest']['state']['game']['y'];assert jump>.5
 out['tests'].append(dict(orientation='landscape' if dev=='L' else 'portrait touch-emulated',draws=g['end']['draws'],strictLintActive=True,baseOffExact=8,onLintExact=8,newAirOffReONExact=True,actualNearMidFar=nearRpt,eligibleMasks=reports,visibleEqualDistanceHeightControls=heights,farSilhouetteBoundaryControls=boundaryChecks,oldMetalChangedGe3=int(np.count_nonzero(md>=3)),oldStoneChangedGe3=int(np.count_nonzero(sd>=3)),oldLocalSourceChangedGe3=int(np.count_nonzero(fd>=3)),allPriorEffectsIndependentlyReONExact=True,genuineFirstCollection=True,jumpDeltaY=jump,gameStateAndCameraExact8=True,zeroCandidateErrorsWarningsHTTP=True))
 old=Image.open(q/f'{a["run"]}-near.png');new=Image.open(q/f'{c["run"]}-near.png');W,H=old.size
 pair=Image.new('RGB',(W*2,H+27),(20,23,27));draw=ImageDraw.Draw(pair)
 for i,(im,caption) in enumerate([(old,'R7 / BASE'),(new,'R8 / HEIGHT AND DEPTH')]):
  pair.paste(im.convert('RGB'),(i*W,27));draw.text((i*W+12,7),caption,fill='white')
 pair.save(p/f'Veil8-Compare-{dev}.png')
out['status']='PASS_SCOPED_TECHNICAL_TRANSFER_CANDIDATE'
(p/'receipt.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))

