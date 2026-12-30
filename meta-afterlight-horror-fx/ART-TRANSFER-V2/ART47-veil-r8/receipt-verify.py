"""Readback guards for accepted exact R2 and retained negative R1; private pixels to remeasure."""
import json,sys
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
p=Path(__file__).parent;get=lambda k:json.loads((p/k).read_text())
s=json.loads((p.parent/'status.json').read_text());b=get('build.json');c=get('cpu.json');g=get('mesa-compile.json');n=get('native-raw.json');r=get('receipt.json');rej=get('rejected-r1.json')
passed={x['id'] for x in s['features'] if x['status']=='NATIVE_SCOPED_PASS'}
assert passed=={'ART06','ART28','ART37','ART47'} and len(s['features'])==100 and s['counts']['PLAN_ONLY']==96 and s['counts']['NATIVE_SCOPED_PASS']==4
assert all(x['status']=='PLAN_ONLY' for x in s['features'] if x['id'] not in passed)
m={x['id']:x for x in s['features']};row=m['ART47'];assert m['ART37']['proof']['candidate_sha256']==b['parentSHA256']==r['source']==row['target_sha256'] and row['proof']['candidate_sha256']==b['candidateSHA256']==r['candidate']==c['candidate']
assert row['proof']['owner_artistic_acceptance']=='PENDING' and b['candidateBytes']-b['parentBytes']==1440 and b['sourceReversalExact'] and b['previousART06ART28ART37SourcePreserved']
assert c['donorAnalyticEquivalenceComparisons']==1600 and c['donorAnalyticMaxError']==0 and c['highResolutionQuadratureSamples']==1600 and c['quadratureMaxError']<1e-6
assert c['actualOriginalTerrainSamples']==50843 and c['nearExactProtectedSamples']==3210 and c['actualTerrainTransportByDepth']['near']['changed']==0 and c['fullyAdaptedMinTransmittance']>=.12-1e-12 and c['rgbAndTransmittance1mmContinuityMaxStep']<.002
assert c['inScatteringRadianceRGBDelta']==[.0068,.01836,.02312]
assert g['linked'] and all(x['compiled'] and not x['log'] for x in g['shaders']) and len(g['activeUniformLocations'])==7 and all(x>=0 for x in g['activeUniformLocations'].values())
assert rej['status']=='REJECTED_NATIVE_SILHOUETTE_GUARD' and rej['unchangedThreshold']==.70 and rej['oldCandidate']!=b['candidateSHA256'] and len(rej['rows'])==16
assert any(x['orientation']=='L' and x['capture']=='mid' and x['baseContrast']==18 and x['candidateContrast']==12 and not x['pass70percent'] for x in rej['rows'])
assert r['status']=='PASS_SCOPED_TECHNICAL_TRANSFER_CANDIDATE' and len(n['runs'])==12 and len(r['tests'])==2
keys=['launch','mid','near','collected','rest','jump','pause','resume']
for j,(base,off,on,lint,mask,layer) in enumerate([n['runs'][:6],n['runs'][6:]]):
 assert [x['run'].split('-')[-1] for x in [base,off,on,lint,mask,layer]]==['base','off','on','lint','mask','layer']
 for k in keys:
  assert base['captures'][k]['sha256']==off['captures'][k]['sha256'] and on['captures'][k]['sha256']==lint['captures'][k]['sha256']
  assert all(x['captures'][k]['state']['game']==base['captures'][k]['state']['game'] for x in [off,on,lint,mask,layer])
 assert all(not x['errors'] and not x['console'] and not x['networkCount'] for x in [off,on,lint])
 l=lint['end'];w=mask['end'];t=layer['end'];assert l['installed'] and l['removed'] is False and not l['lost'] and l['draws']==11897 and l['contexts']==l['gets']==1
 assert w['maskOnly'] is True and t['maskOnly']=='layer' and w['modifiedShaders']==t['modifiedShaders']==3
 z=on['captures'];k='near';assert z[k]['sha256']==z['airReON']['sha256']==z['metalReON']['sha256']==z['stoneReON']['sha256']==z['reON']['sha256'] and z['airOff']['sha256']==base['captures'][k]['sha256']
 assert all(z[x]['state']['game']==z[k]['state']['game'] for x in ['airOff','airReON','metalOff','metalReON','stoneOff','stoneReON','negative','reON'])
 assert z['near']['state']['game']['collected']==0 and z['collected']['state']['game']['collected']==1 and z['near']['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0
 assert z['jump']['state']['game']['y']-z['rest']['state']['game']['y']>.5
 v=r['tests'][j];assert v['oldMetalChangedGe3']>100 and v['oldStoneChangedGe3']>1000 and v['oldLocalSourceChangedGe3']>1000 and v['allPriorEffectsIndependentlyReONExact']
 assert len(v['eligibleMasks'])==8 and all(x['outsideEligibleChangedAny']==0 and x['near']['changedGe3']==0 and x['near']['p95']==0 and x['minFullTransport']>=.11 for x in v['eligibleMasks'])
 d=v['actualNearMidFar'];assert d['near']['p95']==0 and d['middle']['p95']>=1 and d['far']['p95']>=3 and d['middle']['changedGe3']+d['far']['changedGe3']>=1000
 assert max(x['delta'] for x in v['visibleEqualDistanceHeightControls'])>.03 and all(x['lowerDensity']>x['higherDensity'] for x in v['visibleEqualDistanceHeightControls'])
 assert len(v['farSilhouetteBoundaryControls'])==8 and all(x['newMedianRGBContrast']>=.70*x['baseMedianRGBContrast'] for x in v['farSilhouetteBoundaryControls'])
 if j==0:assert next(x for x in v['farSilhouetteBoundaryControls'] if x['capture']=='mid')['newMedianRGBContrast']==14
print('PASS: 4 scoped,96 plan; exact source chain and analytic donor math; rejected R1 retained and fixed 70% thresholds; 32 native pairs, 16 actual depth/height masks and 16 optical diagnostic masks; protected foreground, silhouette, prior effects, real gameplay. Reproduce private frames to remeasure pixels.')

