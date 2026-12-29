#!/usr/bin/env python3
"""Fail-closed source-only aggregate readback; private inputs required for native remeasure."""
import json
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
p=Path(__file__).parent;get=lambda n:json.loads((p/n).read_text())
b,c,r=map(get,['build.json','cpu.json','receipt.json']);s=json.loads((p.parent/'status.json').read_text())
st={x['id']:x for x in s['features']}
assert len(st)==100 and s['counts']['NATIVE_SCOPED_PASS']==4 and s['counts']['PLAN_ONLY']==94 and s['counts']['NEEDS_REWORK']==2
assert {k for k,v in st.items() if v['status']=='NATIVE_SCOPED_PASS'}=={'ART06','ART28','ART37','ART47'}
assert {k for k,v in st.items() if v['status']=='NEEDS_REWORK'}=={'ART62','ART79'}
base='640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a';cand='a8b078d5c27db49e996c59c9255bd6ded9c374da5bf5b496c906142b1db05dc4'
o=st['ART62']['proof']['closure_prerequisite']
assert st['ART47']['proof']['candidate_sha256']==r['source']==b['sourceSHA256']==c['sourceSHA256']==o['source_sha256']==base
assert r['candidate']==b['candidateSHA256']==c['candidateSHA256']==o['candidate_sha256']==cand
assert b['sourceReversalExact'] and b['onlyFunction']=='pillar' and b['bytes']==36379 and b['deltaBytes']==233
assert c['old']['triangles']==12 and c['old']['boundaryEdges']==12 and c['old']['inward']==12
q=c['repaired'];assert q['triangles']==24 and q['euler']==2 and q['connected'] and q['signedVolume']>0 and q['aabb']==c['old']['aabb']
assert all(q[k]==0 for k in ['boundaryEdges','nonmanifoldEdges','orientationMismatch','degenerate','inward'])
assert c['sideAttributesExact']==12 and c['capRimMatches']==12 and c['convexHalfspaceTests']==1728 and c['maxSideSeamPositionDeltaMeters']<1e-15
assert all(v>0 for v in c['negativeControls'].values()) and c['sourceMovementUnchanged'] and c['sourceTerrainOnlyPhysics'] and c['noBevel']
assert c['sourceGroundContact']['drawnSiteCount']==596 and c['sourceGroundContact']['aboveToleranceSites']==226 and c['sourceGroundContact']['belowToleranceSites']==207
assert c['sourceGroundContact']==r['sourceGroundContact'] and c['actualSourceMoveControlledContact']['insideFrames']==4
assert r['status']==o['status']=='PASS_NATIVE_SCOPED_GEOMETRY_PREREQUISITE_CONTACT_HOLD' and r['ownerArtPending'] and o['source_collision_hold']
assert r['contact']=='HOLD_ORIGINAL_REACHABLE_PILLAR_WITHOUT_COLLIDER' and len(r['orientations'])==2
for t in r['orientations']:
 assert t['drawCalls']==19901 and t['baseOffExact']==t['onLintExact']==t['statesVPTimeExact']==12
 assert len(t['actualMaskRows'])==12 and all(v['outsidePillarUnionChangedAny']==v['outsideCapsChangedGe3']==0 for v in t['actualMaskRows'])
 assert t['originalSideExactRatio']>=.995 and t['sideMaxRGBDelta']<=2 and t['capChangedGe3']>10 and t['nearCapPixels']>0 and t['farCapPixels']>0
 assert all(v==0 for v in t['preservedPriorEffectOutsidePillar'].values()) and t['allPreviousEffectsReONExact'] and t['geometryOffReONExact'] and t['actualFirstCollection'] and t['jumpDeltaY']>.5
 assert t['nativeReachableContactFrames']==[112,113,114,115] and t['realContactSamples']==128 and t['minOriginalPillarCenterDistance']<.001 and t['zeroJSHTTPAndStrictGL']
print('PASS source-only readback: actual closure prerequisite, 24/24 native geometry A/B, old effects and side material preserved. ART62 collision/ground and bevel remain HOLD; 4 scoped PASS, 2 rework, 94 plan.')
