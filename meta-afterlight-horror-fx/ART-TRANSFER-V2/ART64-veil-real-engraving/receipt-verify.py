import json
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
p=Path(__file__).parent;get=lambda f:json.loads((p/f).read_text())
b,c,br,d,part,m,mesa,r,s=map(get,['build.json','cpu.json','broad.json','donor.json','partition.json','motion.json','mesa.json','receipt.json','../status.json'])
st={x['id']:x for x in s['features']}
assert len(st)==100 and s['counts']==dict(PLAN_ONLY=91,IN_PROGRESS=0,NATIVE_SCOPED_PASS=7,NEEDS_REWORK=2,NOT_APPLICABLE_TO_TARGET=0)
assert {k for k,v in st.items() if v['status']=='NATIVE_SCOPED_PASS'}=={'ART06','ART21','ART28','ART37','ART47','ART62','ART64'}
assert {k for k,v in st.items() if v['status']=='NEEDS_REWORK'}=={'ART07','ART79'}
base='5113b8ff788b2f2b92c8adf087b1916a833bc57bcf4f01c12b3640dbe00b1899';cand='4b5958b74fabd0c09308e846c6c282fed83123137cc24e04a6d86caefbfb3cea'
q=st['ART64']['proof'];assert st['ART62']['proof']['candidate_sha256']==st['ART64']['target_sha256']==b['sourceSHA256']==c['source']==br['source']==r['source']==base
assert q['candidate_sha256']==b['candidateSHA256']==c['candidate']==br['candidate']==m['candidate']==r['candidate']==cand
assert q['owner_artistic_acceptance']=='PENDING' and q['partial_support_hold']==6 and q['unsupported_hold']==2
assert b['sourceReversalExact'] and b['sourceCollisionCodeOnlyExactLowerCapSelector'] and b['bytes']==60726 and b['addedBytes']==2499
assert b['oldUpperPrefixVertices']==90 and b['addedRenderVertices']==162 and b['realEngravingTriangles']==54
assert d['status']=='PASS_ACTUAL_SOURCE_CONSTRUCTOR_CUE' and d['sourcePolygonPointCount']==7 and abs(d['sourceDepthToWidth']-d['targetDepthToWidth'])<1e-12
assert part['status']=='PASS_ACTUAL_PARTITION' and part['allProjectedPairs']==459 and part['maxProjectedOverlap']<1e-9
for t,N,F,P,U in [(c,596,588,6,2),(br,4017,3959,40,18)]:
 z=t['mesh'];assert t['status']=='PASS_CPU_ACTUAL_RECESSED_GEOMETRY' and z['sites']==N and z['supported']==F and z['partial']==P and z['unsupported']==U
 assert z['physicalBottomExact']==z['topHeightAndBoundsExact']==z['topBevelExact']==z['colliderExact']==z['physicalRecessGeometryExact']==N and z['renderLowerExact']==z['profilesExact']==z['originalUpperPrefixExact']==N-U
 assert z['badTopology']==0 and z['actualEngravingFaces']==54*N and z['wrongOldCapSelectorWitnessFaces']==18*N and z['minVolume']>0 and z['minDoubleArea']>1e-10
 assert z['maxHullExcess']<1e-7 and z['maxVolumeRemovalError']<1e-6 and z['minEngraveNormalAgreement']>.999999 and z['newLightPositive']>0 and z['newLightNegative']>0 and z['cacheAddedPeak']==145800
 assert t['sourceCollisionSemanticExact'] and t['sourceFallbackBottomExact'] and t['oneDrawPerSite']
assert br['mesh']['conservativeHullVertexChecks']==14661108 and br['mesh']['actualEngravingFaces']==216918
assert m['ordinaryExactFrames']==204 and m['allContactMotionFrames']==263 and m['stress']['frames']==7200 and m['stress']['penetrationFrames']==0 and m['actualApproach128']['newBodyOverlapFrames']==0
assert mesa['linked'] and all(x['compiled'] and not x['log'] for x in mesa['shaders'])
assert r['status']=='PASS_NATIVE_SCOPED_REAL_ENGRAVING' and r['cpu']==c and r['broadCPU']==br and r['motionCPU']==m and r['donor']==d and r['partition']==part and r['ownerArtPending']
assert len(r['orientations'])==2 and sum(x['protectedPixelsExact'] for x in r['orientations'])==8633427
for t in r['orientations']:
 assert t['sourceOffExact']==t['onLintExact']==18 and len(t['actualMasks'])==18
 assert all(a['outsideProjectedMouthAny']==0 and a['outsideProjectedMouthGe3']==0 and a['newPillarSilhouetteOutsideOld']==0 for a in t['actualMasks'])
 assert t['actualEngraveFacePixels']>10 and t['actualEngraveChangedGe3']>10 and t['actualNearEngraveChangedGe3']>0 and t['actualFarEngraveChangedGe3']>0 and t['actualEngraveBrighterThanSourcePixels']>0 and t['actualEngraveDarkerThanSourcePixels']>0
 assert all(v==0 for v in t['priorEffectsOutsideEngraveExact'].values()) and t['priorEffectsReONExact']
 assert t['realContactSamples']==263 and t['contactTraceExact'] and t['newBodyOverlapFrames']==0 and t['minBodyClearanceMeters']>=.0009
 assert t['genuineFirstCollection'] and t['jumpDeltaY']>.5 and t['zeroJSHTTPStrictGL']
 assert t['drawCalls']==t['sourceDrawCalls']==27731 and t['sourcePillarVBOBytesPeak']==197208 and t['candidatePillarVBOBytesPeak']==343008 and t['addedPillarVBOBytes']==145800
 assert t['uniqueLowerSignatures']==120 and t['allLowerUploadSignaturesExact'] and t['combinedPrefixUploadsVerified']==168 and t['groundCachePeak']==24
print('PASS source-only receipt: actual grounded closed recess, exact prior collider and native masks/controls, explicit memory increase. ART64 source scope only.')
