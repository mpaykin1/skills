"""Readback guard for ART37 actual target; private captures required to remeasure pixels."""
import json,sys
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
p=Path(__file__).parent;get=lambda f:json.loads((p/f).read_text())
s=json.loads((p.parent/'status.json').read_text());b=get('build.json');c=get('cpu.json');g=get('mesa-compile.json');n=get('native-raw.json');r=get('receipt.json')
passed={x['id'] for x in s['features'] if x['status']=='NATIVE_SCOPED_PASS'};assert passed=={'ART06','ART28','ART37'} and len(s['features'])==100 and s['counts']['PLAN_ONLY']==97 and s['counts']['NATIVE_SCOPED_PASS']==3
assert all(x['status']=='PLAN_ONLY' for x in s['features'] if x['id'] not in passed)
m={x['id']:x for x in s['features']};row=m['ART37'];assert m['ART28']['proof']['candidate_sha256']==b['parentSHA256']==r['source']==row['target_sha256'] and row['proof']['candidate_sha256']==b['candidateSHA256']==r['candidate']==c['candidate']
assert row['proof']['owner_artistic_acceptance']=='PENDING' and 'metal-like ruin' in row['proof']['scope']
assert b['candidateBytes']-b['parentBytes']==2492 and b['sourceReversalExact'] and b['previousART06LightSourcesAndART28CodePreserved']
assert c['donorComparisons']==4800 and c['hashMaxError']==0 and c['unfilteredFbmMaxError']<1e-11
assert c['actualUniqueAnchors']==72 and c['families']=={'steel':40,'copper':19,'brass':13} and c['actualSurfaceSamples']==c['farNeutralSamples']==8208
assert c['nearOxidized']['count']>50 and c['nearPolished']['count']>50 and c['nearOxidized']['roughAvg']>c['nearPolished']['roughAvg'] and c['nearPolished']['specAmpAvg']>c['nearOxidized']['specAmpAvg'] and c['nearPolished']['specPowerAvg']>c['nearOxidized']['specPowerAvg'] and c['footprint10umMaxColorStep']<.004
assert g['linked'] and all(v['compiled'] and not v['log'] for v in g['shaders']) and len(g['activeUniformLocations'])==6 and all(v>=0 for v in g['activeUniformLocations'].values())
assert r['status']=='PASS_SCOPED_TECHNICAL_TRANSFER_CANDIDATE' and len(n['runs'])==12 and len(r['tests'])==2
keys=['launch','mid','near','collected','rest','jump','pause','resume']
for j,(base,off,on,lint,mask,wear) in enumerate([n['runs'][:6],n['runs'][6:]]):
 assert [x['run'].split('-')[-1] for x in [base,off,on,lint,mask,wear]]==['base','off','on','lint','mask','wear']
 for k in keys:
  assert base['captures'][k]['sha256']==off['captures'][k]['sha256'] and on['captures'][k]['sha256']==lint['captures'][k]['sha256']
  assert all(x['captures'][k]['state']['game']==base['captures'][k]['state']['game'] for x in [off,on,lint,mask,wear])
 assert all(not x['errors'] and not x['console'] and not x['networkCount'] for x in [off,on,lint])
 l=lint['end'];m=mask['end'];w=wear['end'];assert l['installed'] and l['removed'] is False and not l['lost'] and l['draws']==11897 and l['contexts']==l['gets']==1
 assert m['maskOnly'] is True and m['modifiedShaders']==3 and w['maskOnly']=='wear' and w['modifiedShaders']==3
 z=on['captures'];k='near';assert z[k]['sha256']==z['metalReON']['sha256']==z['stoneReON']['sha256']==z['reON']['sha256']!=z['negative']['sha256'] and z['metalOff']['sha256']==base['captures'][k]['sha256']
 assert all(z[x]['state']['game']==z[k]['state']['game'] for x in ['metalOff','metalReON','stoneOff','stoneReON','negative','reON'])
 assert z['near']['state']['game']['collected']==0 and z['collected']['state']['game']['collected']==1 and z['near']['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0
 assert z['jump']['state']['game']['y']-z['rest']['state']['game']['y']>.5
 v=r['tests'][j];assert v['priorStoneOutsideNewMetalExact'] and v['priorStoneChangedPxGe3']>1000 and v['priorART06NegativeAndReONExact'] and v['priorART06ChangedPxGe3']>1000
 assert len(v['nativeMaterialMasks'])==8 and all(a['outsideTargetChangedAny']==0 and a['targetChangedGe3']>0 for a in v['nativeMaterialMasks'])
 assert all(x>0 for x in v['actualFamilyTotalsAcrossCaptures'].values()) and v['actualChangedStrongOxide']>=10 and v['actualChangedStrongPolish']>=10
 ne=v['nearFarMaterial']['nearFootLE70mm'];fa=v['nearFarMaterial']['farFootGE150mm'];assert ne['pixels']>20 and fa['pixels']>20 and ne['p95']>=3 and ne['p95']>fa['p95'] and v['nearFarMaterial']['allChangedGe3']>=100
print('PASS: 3 scoped,97 plan; exact donor and reversible chain; 4,800 CPU tests and GLES; 32 native pairs, 16 class masks plus 16 oxide/polish masks, genuine gameplay/prior effect controls. Pixel counts recorded; authorized private frames required to remeasure.')

