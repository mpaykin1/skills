"""Readback guard for two intentionally nonpassing ART directions."""
import json,sys
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
p=Path(__file__).parent;get=lambda n:json.loads((p/n).read_text())
s=json.loads((p.parent/'status.json').read_text());b=get('build.json');c=get('cpu.json');g=get('mesa-compile.json');a=get('rejected-r1.json');d=get('rejected-r2.json');t=json.loads((p.parent/'ART62-metal-topology-HOLD'/'topology.json').read_text())
passed={x['id'] for x in s['features'] if x['status']=='NATIVE_SCOPED_PASS'};rework={x['id'] for x in s['features'] if x['status']=='NEEDS_REWORK'}
assert passed=={'ART06','ART28','ART37','ART47'} and rework=={'ART62','ART79'} and s['counts']['PLAN_ONLY']==94 and s['counts']['NATIVE_SCOPED_PASS']==4 and s['counts']['NEEDS_REWORK']==2
m={x['id']:x for x in s['features']};assert m['ART47']['proof']['candidate_sha256']==t['sourceSHA256']==b['parentSHA256']==d['source']==m['ART62']['target_sha256']==m['ART79']['target_sha256']
assert m['ART79']['proof']['rejected_candidate_sha256']==d['candidate']==b['candidateSHA256']==c['candidate'] and m['ART62']['proof']['candidate_sha256'] is None
assert t['status']=='HOLD_ART62_EXISTING_METAL_SOURCE_NOT_CLOSED' and not t['meshes']['pillar']['closed'] and t['meshes']['pillar']['triangles']==12 and t['meshes']['pillar']['boundaryEdges']==12 and t['meshes']['pillar']['inwardVersusAuthoredNormal']==12
assert t['meshes']['crystal']['closed'] and t['meshes']['orb']['closed']
assert b['sourceReversalExact'] and b['existingParticleCount']==140 and b['positionInitUnchanged'] and b['trajectorySourceUnchanged'] and b['depthAndBlendingUnchanged'] and b['previousART06ART28ART37ART47Preserved']
assert c['sourcePointBufferFloat32SHA256']=='7e22de02875772b21165fb2be6dbb478eded78fb655c8618bc0f9695f039807a' and c['subpixelKernelTrials']==32400 and c['maxRelativeSubpixelEnergySwing']<.012
assert g['linked'] and all(x['compiled'] and not x['log'] for x in g['shaders']) and g['aliasedPointSizeRange'][1]>=19
assert a['status']=='REJECTED_NATIVE_VISIBILITY_AND_NEAR_COVERAGE' and d['status']=='REJECTED_R2_VISIBILITY_ENERGY_HOLD' and a['oldCandidate']!=d['candidate']
assert a['unchangedEnergyRatioMinimum']==d['unchangedEnergyRatioMinimum']==.35 and a['unchangedNearDepthLimitMeters']==d['unchangedNearDepthLimitMeters']==25
assert a['landscapeOriginalRouteIsolatedVisibleNearCount']==0 and a['rows'][0]['energyRatio']<.35
assert len(d['rows'])==2 and [x['orientation'] for x in d['rows']]==['L','P']
for x in d['rows']:
 assert x['exactBaseOFF']==x['exactOnLint']==8 and x['exactAllPrimaryGameVPTime'] and x['pointBuffersExact'] and x['newParticleOffExact'] and x['priorEffectsReONExact']
 assert x['actualDraws']==11897 and x['strictLintActive'] and x['candidateErrorsWarningsHttp']==0
 assert len(x['nativeUnionMasks'])==8 and all(v['outsideChanged']==0 and v['changedGe2']>=25 for v in x['nativeUnionMasks'])
 assert x['nearOrbitMatchedSourcePose'] and any(j['depth']<25 and j['actualGreenEnergy']>0 for j in x['nearActualOrbit'])
 assert x['temporalFrames']==120 and x['selectedTemporalSamples']>=30 and x['adjacentTemporalPairs']>=20 and x['temporalP95EnergyError']<=.15 and x['temporalP95NormalizedStep']<=.10 and x['temporalMaxNormalizedStep']<.30
 assert x['energyRatio']==x['newMedianGreenEnergy']/x['oldMedianGreenEnergy'] and x['passesMinimum35percent']==(x['energyRatio']>=.35)
assert d['rows'][0]['oldMedianGreenEnergy']==7690 and d['rows'][0]['newMedianGreenEnergy']==2230 and not d['rows'][0]['passesMinimum35percent']
assert d['rows'][1]['passesMinimum35percent']
print('Verified negative receipt integrity: 4 earlier scoped PASS unchanged, 2 NEEDS_REWORK,94 PLAN_ONLY. ART62 open source topology, ART79 failed the original landscape visibility threshold after one adjustment. This is NOT artistic or ART79 feature PASS.')

