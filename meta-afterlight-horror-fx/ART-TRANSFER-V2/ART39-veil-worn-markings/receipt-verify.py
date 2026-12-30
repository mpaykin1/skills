import json
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
p=Path(__file__).parent;get=lambda f:json.loads((p/f).read_text())
b,c,d,mesa,r,s=map(get,['build.json','cpu.json','donor.json','mesa.json','receipt.json','../status.json'])
st={x['id']:x for x in s['features']}
assert len(st)==100 and s['counts']==dict(PLAN_ONLY=90,IN_PROGRESS=0,NATIVE_SCOPED_PASS=8,NEEDS_REWORK=2,NOT_APPLICABLE_TO_TARGET=0)
assert {k for k,v in st.items() if v['status']=='NATIVE_SCOPED_PASS'}=={'ART06','ART21','ART28','ART37','ART39','ART47','ART62','ART64'}
assert {k for k,v in st.items() if v['status']=='NEEDS_REWORK'}=={'ART07','ART79'}
base='4b5958b74fabd0c09308e846c6c282fed83123137cc24e04a6d86caefbfb3cea';cand='1388bfe15fecaab0814006ee9cd3cbb11b8f556563fa8189a27161623c447cce'
q=st['ART39']['proof'];assert st['ART64']['proof']['candidate_sha256']==st['ART39']['target_sha256']==b['sourceSHA256']==c['source']==r['source']==base
assert q['candidate_sha256']==b['candidateSHA256']==c['candidate']==r['candidate']==cand
assert q['owner_artistic_acceptance']=='PENDING' and q['partial_support_hold']==6 and q['unsupported_hold']==2
assert b['sourceReversalExact'] and b['geometryPhysicsAndRenderRestExact'] and b['bytes']==64130 and b['addedBytes']==3404
assert c['actualSampleSites']==4017 and c['markedSites']==3242 and c['unmarkedSites']==775 and c['markedFaces']==3528 and c['possibleDarkFaces']==12051 and c['distinctSerialCodes']==100
assert c['actualDetailedFaceSamples']==128 and c['partialFaces']==109 and c['lowSurvivalFaces']==6 and c['highSurvivalFaces']==13 and c['totalInkSamples']==315686
assert c['oxideReducesCoverage'] and c['pixelFootFadeZeroChecks']==315686 and c['meanSurvival']>.5 and c['meanSurvival']<.65 and c['sourceGeometryAndPhysicsExact']
assert d['status']=='PASS_ACTUAL_SOURCE_MARK_WEATHER_CUES' and d['actualPaintSurvivalWeights']==[.63,.25,.12] and d['sourceGaugeTicks']==18
assert mesa['linked'] and all(x['compiled'] and not x['log'] for x in mesa['shaders'])
assert r['status']=='PASS_NATIVE_SCOPED_WORN_MARKINGS' and r['cpu']==c and r['donor']==d and r['ownerArtPending']
assert len(r['orientations'])==2 and sum(x['protectedPixelsExact'] for x in r['orientations'])==8638813
for t in r['orientations']:
 assert t['sourceOffExact']==t['onLintExact']==18 and len(t['actualMaskRows'])==18 and t['markSameTimeOffReONExact']
 assert all(a['outsidePigmentAny']==0 for a in t['actualMaskRows']) and t['nearChangedGe3']>10 and t['changedGe3']>10 and t['actualStrongErasurePixels']>0 and t['actualRetainedInkPixels']>0
 assert all(v==0 for v in t['priorEffectsOutsideMarkExact'].values()) and t['priorEffectsReONExact']
 assert t['realContactSamples']==263 and t['contactTraceExact'] and t['newBodyOverlapFrames']==0 and t['minBodyClearanceMeters']>=.0009
 assert t['genuineFirstCollection'] and t['jumpDeltaY']>.5 and t['zeroJSHTTPStrictGL']
 assert t['drawCalls']==t['sourceDrawCalls']==27731 and t['sourcePillarVBOBytesPeak']==t['pillarVBOBytesPeak']==343008 and t['addedPillarVBOBytes']==0
 assert t['uniqueLowerSignatures']==120 and t['allLowerUploadSignaturesExact'] and t['combinedPrefixUploadsVerified']==168 and t['groundCachePeak']==24
z=r['actualCloseRoute']
assert z['status']=='PASS_ACTUAL_VISIBLE_CLOSE_ROUTE' and z['sourceOffExact'] and z['markOnReONExact'] and z['actualInputOnly'] and z['sourceCameraStateExact'] and z['sourcePlayerStateExact'] and z['zeroJSHTTP']
assert z['idealProjectedPixels']==383 and z['survivingPigmentPixels']==317 and z['changedGe3']==218 and z['closeUnder4mChangedGe3']==202 and z['minVisibleDepthMeters']<2
assert z['strongErasurePixels']==63 and z['retainedInkPixels']==212 and z['outsidePigmentAny']==0 and z['diagnosticFirstReadInvalid']
print('PASS source-only readback: actual sparse worn markings, real close source/OFF/reON, exact previous geometry and contacts. Scoped technical only.')
