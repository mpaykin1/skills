"""Readback validation for ART28 on exact Veil5 → Veil6; original PNGs needed to remeasure."""
import json,sys
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
p=Path(__file__).parent
get=lambda f:json.loads((p/f).read_text())
s=json.loads((p.parent/'status.json').read_text());b=get('build.json');c=get('cpu.json');g=get('mesa-compile.json');n=get('native-raw.json');r=get('receipt.json')
passed={x['id'] for x in s['features'] if x['status']=='NATIVE_SCOPED_PASS'}
assert passed=={'ART06','ART28'} and s['counts']['NATIVE_SCOPED_PASS']==2 and s['counts']['PLAN_ONLY']==98
assert len(s['features'])==100 and all(x['status']=='PLAN_ONLY' for x in s['features'] if x['id'] not in passed)
row=next(x for x in s['features'] if x['id']=='ART28');art06=next(x for x in s['features'] if x['id']=='ART06')
assert art06['proof']['candidate_sha256']==b['parentSHA256']==r['source']==row['target_sha256'] and row['proof']['candidate_sha256']==b['candidateSHA256']==r['candidate']==c['candidate']
assert 'stone' in row['proof']['scope'] and row['proof']['owner_artistic_acceptance']=='PENDING'
assert b['candidateBytes']-b['parentBytes']==2191 and b['sourceReversalExact'] and b['previousART06SourceLogicUnchanged']
assert c['donorComparisons']==4800 and c['hashMaxError']==0 and c['unfilteredBandMaxError']<1e-11 and c['metricGradientFiniteDifferenceMaxError']<1e-5
assert c['boundaryAcrossChunkAndCellGainDelta']<1e-5 and c['footprint10umMaxGainStep']<.003 and c['stats'][-1]['groupRMS']==[0,0,0,0]
assert c['nonRepeatedSamples']['translation24m']==c['nonRepeatedSamples']['translation1_42m']==1200
assert g['linked'] and all(x['compiled'] and not x['log'] for x in g['shaders']) and all(x>=0 for x in g['activeUniformLocations'].values())
assert r['status']=='PASS_SCOPED_TECHNICAL_TRANSFER_CANDIDATE' and len(n['runs'])==10 and len(r['tests'])==2
keys=['launch','mid','near','collected','rest','jump','pause','resume']
for i,(base,off,on,lint,mask) in enumerate([n['runs'][:5],n['runs'][5:]]):
 assert [x['run'].split('-')[-1] for x in [base,off,on,lint,mask]]==['base','off','on','lint','mask']
 for k in keys:
  assert base['captures'][k]['sha256']==off['captures'][k]['sha256']
  assert on['captures'][k]['sha256']==lint['captures'][k]['sha256']
  assert all(x['captures'][k]['state']['game']==base['captures'][k]['state']['game'] for x in [off,on,lint,mask])
 assert all(not x['errors'] and not x['console'] and not x['networkCount'] for x in [off,on,lint])
 l=lint['end'];m=mask['end'];assert l['installed'] and l['removed'] is False and l['draws']==11897 and not l['lost'] and l['gets']==l['contexts']==1
 assert m['maskOnly'] and m['modifiedShaders']==3
 z=on['captures'];assert z['near']['sha256']==z['stoneReON']['sha256']==z['reON']['sha256']!=z['negative']['sha256'] and z['stoneOff']['sha256']==base['captures']['near']['sha256']
 assert all(z[k]['state']['game']==z['near']['state']['game'] for k in ['stoneOff','stoneReON','negative','reON'])
 assert z['near']['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0 and z['collected']['state']['game']['collected']==1
 assert z['jump']['state']['game']['y']-z['rest']['state']['game']['y']>.5
 v=r['tests'][i];assert len(v['targetOnlyMasks'])==8 and all(x['outsideTargetChangedAny']==0 and x['changedTargetPixelsGe3']>1000 for x in v['targetOnlyMasks'])
 assert sum(x['fineFootprintWeightPixels'] for x in v['targetOnlyMasks'])>0
 ne=v['actualIDFootprint']['nearFootLE55mm'];fa=v['actualIDFootprint']['farFootGE150mm'];assert ne['pixels']>100 and fa['pixels']>100 and ne['p95']>=3 and fa['p95']<ne['p95']
print('PASS: ART06 and ART28 scoped, 98 plan; donor pin/4,800 comparisons, GLES, exact source chain, two orientations, 32 native pairs, 16 material ID masks, depth-footprint evidence, old source negative, real gameplay. Pixel counts are recorded; private frames required to remeasure.')

