import json
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
p=Path(__file__).parent;get=lambda f:json.loads((p/f).read_text())
b,c,br,g,r,neg,s=map(get,['build.json','cpu.json','broad.json','mesa-compile.json','receipt.json','rejected-r1/rejected-r1.json','../status.json'])
st={x['id']:x for x in s['features']}
assert len(st)==100 and s['counts']['NATIVE_SCOPED_PASS']==5 and s['counts']['NEEDS_REWORK']==2 and s['counts']['PLAN_ONLY']==93
assert {k for k,v in st.items() if v['status']=='NATIVE_SCOPED_PASS'}=={'ART06','ART21','ART28','ART37','ART47'}
assert {k for k,v in st.items() if v['status']=='NEEDS_REWORK'}=={'ART62','ART79'}
base='a8b078d5c27db49e996c59c9255bd6ded9c374da5bf5b496c906142b1db05dc4';cand='7c58c8dfa22e8e8765d9c5a5865cf2ef50887b1bdbde8e900ff31a99eb43dc90'
row=st['ART21'];assert base==row['target_sha256']==r['source']==b['sourceSHA256']==c['source']==br['source']==st['ART62']['proof']['closure_prerequisite']['candidate_sha256']
assert cand==row['proof']['candidate_sha256']==r['candidate']==b['candidateSHA256']==c['candidate']==br['candidate']
assert row['proof']['owner_artistic_acceptance']=='PENDING' and row['proof']['partial_support_hold']==6 and row['proof']['unsupported_hold']==2 and row['proof']['source_collision_hold']
assert b['sourceReversalExact'] and b['sourceMovementUnchanged'] and b['sourceTopAndMaterialsUnchanged'] and b['bytes']==46269 and b['deltaBytes']==9890
assert neg['status']=='REJECTED_NATIVE_UPPER_MATERIAL_PRESERVATION' and neg['candidate']==b['rejectedR1']==r['rejectedR1'] and neg['source']==base
assert neg['upperExactRatio']<neg['requiredUpperExactRatio']==.995 and neg['outsideFootGe3']==65 and neg['requiredOutsideFootGe3']==0 and neg['actualFootBandMeters']==.6 and neg['sourceOffExact']==neg['onLintExact']==12
assert len(neg['nativeRows'])==12 and all(z['outsidePillarAny']==0 for z in neg['nativeRows'])
for o,N,grounded,partial,unsupported in [(c,596,588,6,2),(br,4017,3959,40,18)]:
 m=o['mesh'];assert m['sites']==m['topExact']==m['physicalMeshR1Exact']==N and m['grounded']==grounded and m['partial']==partial and m['unsupported']==unsupported
 assert m['badTopology']==o['errorCount']==m['newGapSamples']==m['newPenetrationSamples']==m['capGapSamples']==m['capPenetrationSamples']==m['deformationHolds']==m['otherHolds']==0
 assert m['sourceValidSamples']==m['newSupportSamples'] and m['gpuPlaneChecks']==m['capPlaneChecks'] and m['gpuGapSamples']==m['gpuPenetrationSamples']==0 and m['gpuMaxAbs']<1e-5 and m['capMaxAbs']<1e-6
 assert m['maxDeformMeters']<=.6 and m['maxRelativeHeightDeform']<=.32 and o['deformationNegativeRejected'] and o['shaderSideEndpointChecks']==36
 assert m['visualEquivalentSites']==m['lowerGeometryExactBottomCaps']==grounded+partial and m['maxProfilePoints']<=8 and m['maxProfileClipError']<1e-6 and m['maxCombinedAreaError']<1e-9
assert c['mesh']['sourceGapSites']==226 and c['mesh']['sourcePenetrationSites']==207 and c['mesh']['newSupportSamples']==4138 and c['mesh']['capPlaneChecks']==155869
assert br['mesh']['newSupportSamples']==27862 and br['mesh']['capPlaneChecks']==1049195
assert r['supportCPU']==c['mesh'] and r['broadSupportCPU']==br['mesh'] and r['ownerArtPending']
assert g['linked'] and all(x['compiled'] and not x['log'] for x in g['shaders']) and all(v>=0 for v in g['activeUniformLocations'].values())
assert r['status']=='PASS_NATIVE_SCOPED_SUPPORTED_GROUND_CONTACT_WITH_HOLDS' and r['contact']=='HOLD_ORIGINAL_REACHABLE_PILLAR_WITHOUT_COLLIDER' and len(r['orientations'])==2
for t,U,T,C in zip(r['orientations'],[32364,26924],[1962,1503],[632,1110]):
 assert t['drawCalls']==28157 and t['logicalSourceDraws']==19901 and t['baseOffExact']==t['onLintExact']==t['statesVPTimeExact']==12
 assert t['upperOriginalPixels']==t['upperExactPixels']==U and t['upperExactRatio']==1 and t['upperMaxRGBDelta']==0 and t['actualTopPixels']==t['actualTopExactPixels']==T
 assert t['footChangedGe3']==C and len(t['actualMaskRows'])==12 and all(x['outsidePillarUnionChangedAny']==x['outsideFootChangedGe3']==0 for x in t['actualMaskRows'])
 assert t['nearFootPixels']>0 and t['farFootPixels']>0 and t['actualUpperBufferExact'] and all(v==0 for v in t['preservedPriorEffectOutsidePillar'].values())
 assert t['allPreviousEffectsReONExact'] and t['geometryOffReONExact'] and t['actualFirstCollection'] and t['jumpDeltaY']>.5
 assert t['nativeReachableContactFrames']==[112,113,114,115] and t['realContactSamples']==128 and t['zeroJSHTTPAndStrictGL']
 q=t['actualGroundCache'];assert q['created']==144 and q['deleted']==120 and q['live']==q['peak']==24 and q['realDraws']==q['offRestoreDraws']==8256
print('PASS source-only receipt: supported ART21, unchanged R1 gates, exact prior upper/light, 8 support HOLD; collider/bevel HOLD. 5/2/93, A02 unchanged.')
