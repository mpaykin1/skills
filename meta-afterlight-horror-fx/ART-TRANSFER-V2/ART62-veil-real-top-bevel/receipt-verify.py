import json
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
p=Path(__file__).parent;get=lambda f:json.loads((p/f).read_text())
b,c,br,d,m,mesa,r,s=map(get,['build.json','cpu.json','broad.json','donor.json','motion.json','mesa-compile.json','receipt.json','../status.json'])
st={x['id']:x for x in s['features']}
assert len(st)==100 and s['counts']==dict(PLAN_ONLY=93,IN_PROGRESS=0,NATIVE_SCOPED_PASS=6,NEEDS_REWORK=1,NOT_APPLICABLE_TO_TARGET=0)
assert {k for k,v in st.items() if v['status']=='NATIVE_SCOPED_PASS'}=={'ART06','ART21','ART28','ART37','ART47','ART62'}
assert {k for k,v in st.items() if v['status']=='NEEDS_REWORK'}=={'ART79'}
base='630d8fece5f6f4b0e7e078e46bb061c32cf3c5ae116501f85a26053be11129e7';cand='5113b8ff788b2f2b92c8adf087b1916a833bc57bcf4f01c12b3640dbe00b1899'
q=st['ART62']['proof'];old=st['ART21']['proof']
assert old['batch_optimization']['candidate_sha256']==st['ART62']['target_sha256']==b['sourceSHA256']==c['source']==br['source']==r['source']==base
assert q['candidate_sha256']==b['candidateSHA256']==c['candidate']==br['candidate']==m['candidate']==r['candidate']==cand
assert q['owner_artistic_acceptance']=='PENDING' and q['partial_support_hold']==old['partial_support_hold']==6 and q['unsupported_hold']==old['unsupported_hold']==2
assert q['initial_negative_preserved']['closure_prerequisite']['source_collision_hold']
assert b['sourceReversalExact'] and b['sourceCollisionUnchanged'] and b['sourceGroundBottomPreserved'] and b['bytes']==58227 and b['deltaBytes']==2068
assert b['actualBevelTriangles']==12 and b['actualInsetCapTriangles']==6 and b['newUpperVertices']==90
assert d['status']=='PASS_ACTUAL_DONOR_PROFILE_CUE' and d['sourceActualLatheVertices']==725 and d['sourceActualLatheTriangles']==1440 and abs(d['sourceSlopeRatio']-d['targetSlopeRatio'])<1e-12
for t,N,F,P,U in [(c,596,588,6,2),(br,4017,3959,40,18)]:
 z=t['mesh'];assert t['status']=='PASS_CPU_REAL_BEVEL_CONSERVATIVE_HULL' and z['sites']==N and z['supported']==F and z['partial']==P and z['unsupported']==U
 assert z['physicalBottomExact']==z['upperActualGeometryExact']==z['topHeightAndBoundsExact']==N and z['renderLowerExact']==z['profilesExact']==z['originalSideRasterExact']==N-U
 assert z['badTopology']==0 and z['actualBevelFaces']==12*N and z['actualInsetTopFaces']==6*N and z['minVolume']>0 and z['minDoubleArea']>1e-10
 assert z['maxHullExcess']<1e-7 and z['maxVolumeRemovalError']<1e-6 and z['minBevelNormalAgreement']>.999999 and z['actualSunPositiveChanges']>0 and z['maxSunIncrease']>.05 and z['cacheAddedPeak']==32400
 assert t['sourceCollisionAndMoveExact'] and t['sourceFallbackBottomExact'] and t['oneDrawPerSite']
assert br['mesh']['conservativeHullVertexChecks']==5116716 and br['mesh']['actualBevelFaces']==48204
assert m['ordinaryExactFrames']==204 and m['allContactMotionFrames']==263 and m['stress']['frames']==7200 and m['stress']['penetrationFrames']==0 and m['actualApproach128']['newBodyOverlapFrames']==0
assert mesa['linked'] and all(x['compiled'] and not x['log'] for x in mesa['shaders'])
assert r['status']=='PASS_NATIVE_SCOPED_REAL_TOP_BEVEL' and r['cpu']==c and r['broadCPU']==br and r['motionCPU']==m and r['donor']==d and r['ownerArtPending']
assert len(r['orientations'])==2 and sum(x['protectedPixelsExact'] for x in r['orientations'])==8629488
for t in r['orientations']:
 assert t['sourceOffExact']==t['onLintExact']==18 and len(t['actualMasks'])==18
 assert all(a['outsideProjectedTopAny']==0 and a['outsideProjectedTopGe3']==0 for a in t['actualMasks'])
 assert [(a['capture'],a['newPillarSilhouetteOutsideOld']) for a in t['actualMasks'] if a['newPillarSilhouetteOutsideOld']]==([('sustain45',1)] if t['device']=='L' else [])
 assert t['actualBevelFacePixels']>10 and t['actualBevelChangedGe3']>10 and t['actualNearBevelChangedGe3']>0 and t['actualFarBevelChangedGe3']>0 and t['nearBrighterBevelPairs']>0 and t['maxNearEdgeLightDifference']>=2
 assert all(v==0 for v in t['priorEffectsOutsideBevelExact'].values()) and t['priorEffectsReONExact']
 assert t['realContactSamples']==263 and t['contactTraceExact'] and t['newBodyOverlapFrames']==0 and t['minBodyClearanceMeters']>=.0009
 assert t['genuineFirstCollection'] and t['jumpDeltaY']>.5 and t['zeroJSHTTPStrictGL']
 assert t['drawCalls']==t['sourceDrawCalls']==27731 and t['sourcePillarVBOBytesPeak']==164808 and t['candidatePillarVBOBytesPeak']==197208 and t['addedPillarVBOBytes']==32400
 assert t['uniqueLowerSignatures']==120 and t['allLowerUploadSignaturesExact'] and t['combinedPrefixUploadsVerified']==168 and t['groundCachePeak']==24
print('PASS source-only readback: actual closed source bevel, measured near/far native, exact protected/contact, draw count unchanged. ART62 scope only; owner review and support HOLD.')
