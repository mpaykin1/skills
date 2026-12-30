import json
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
p=Path(__file__).parent;get=lambda f:json.loads((p/f).read_text())
b,c,r,s=map(get,['build.json','cpu.json','receipt.json','../status.json'])
st={x['id']:x for x in s['features']}
assert len(st)==100 and s['counts']['NATIVE_SCOPED_PASS']==5 and s['counts']['NEEDS_REWORK']==2 and s['counts']['PLAN_ONLY']==93
assert {k for k,v in st.items() if v['status']=='NATIVE_SCOPED_PASS'}=={'ART06','ART21','ART28','ART37','ART47'}
assert {k for k,v in st.items() if v['status']=='NEEDS_REWORK'}=={'ART62','ART79'}
base='7c58c8dfa22e8e8765d9c5a5865cf2ef50887b1bdbde8e900ff31a99eb43dc90';cand='718af707cceb2a748904cc50a0d1fb66e133011e26956af717c979c4bd3d90dd'
q=st['ART21']['proof'];h=q['collision_repair']
assert q['candidate_sha256']==h['source_sha256']==b['sourceSHA256']==c['source']==r['source']==base
assert h['candidate_sha256']==b['candidateSHA256']==c['candidate']==r['candidate']==cand
assert q['partial_support_hold']==6 and q['unsupported_hold']==2 and h['source_collision_hold_resolved_on_candidate'] and h['owner_artistic_acceptance']=='PENDING'
assert b['qaOffSHA256']==c['off'] and b['sourceReversalExact'] and b['unchangedRendering'] and b['bytes']==56156 and b['deltaBytes']==9887
assert c==r['cpu'] and c['ordinaryExactFrames']==204 and c['actualApproach128']['oldCenterInside']==4 and c['actualApproach128']['oldBodyOverlapFrames']==8
assert c['actualApproach128']['newCenterInside']==c['actualApproach128']['newBodyOverlapFrames']==c['additionalPenetrationFrames']==0 and c['actualApproach128']['minClearanceMeters']>=.00099
assert c['sustained45']['maxDriftMeters']<.001 and c['slide45']['horizontalProgressMeters']>.2 and c['slide45']['sideProgressMeters']>.5 and c['reverse45']['progressMeters']>.5
assert c['highSpeedSweep']['spanMeters']==5 and c['highSpeedSweep']['activeBeforeCellBoundary'] and abs(c['highSpeedSweep']['contactClearanceError'])<1e-6
assert c['sourcePolygonOracle']['rays']==96 and c['sourcePolygonOracle']['hit']==64 and c['sourcePolygonOracle']['miss']==32 and c['sourcePolygonOracle']['maxTOIError']<1e-6
assert c['actualBodyEnvelope']['vertexChecks']==51840 and c['stress']['frames']==7200 and c['stress']['penetrationFrames']==0 and c['actualTopAndUnderside']['topHeightError']==c['actualTopAndUnderside']['undersideHeightError']==0
assert h['status']==r['status']=='PASS_NATIVE_SCOPED_PLAYER_PILLAR_CONTACT' and r['ownerArtPending'] and len(r['orientations'])==2
for a in r['orientations']:
 assert a['sourceOffExact']==a['onLintExact']==a['priorActualArtFramesExact']==18 and a['unaffectedSourceOnExact']==8
 assert a['oldApproachCenterInsideFrames']==4 and a['oldApproachBodyOverlapFrames']==8 and a['newCenterInsideFrames']==a['newBodyOverlapFrames']==a['newMaxConservativePenetration']==0
 assert a['actualContactSamples']==263 and a['minBodyClearanceMeters']>=.0009 and a['sustain45DriftMeters']<.001 and a['slide45ProgressX']>.2 and a['slide45ProgressZ']>.5 and a['reverse45Progress']>.5 and a['maxActualStepMeters']<.14
 assert a['genuineFirstCollection'] and a['jumpDeltaY']>.5 and a['strictDrawCalls']==39227 and a['zeroJSHTTPStrictGL'] and a['actualControlStateExactOFFAndLint'] and a['priorRenderBufferExact']
print('PASS readback: scoped actual source pillar contact, 526 native samples clear; exact ordinary and prior art. 5/2/93 unchanged; unsupported footing and bevel still HOLD.')
