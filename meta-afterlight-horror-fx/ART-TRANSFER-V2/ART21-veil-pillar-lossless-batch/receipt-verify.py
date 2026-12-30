import json
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
p=Path(__file__).parent;get=lambda f:json.loads((p/f).read_text())
b,c,br,m,r,s=map(get,['build.json','cpu.json','broad.json','mesa-compile.json','receipt.json','../status.json'])
st={x['id']:x for x in s['features']}
assert len(st)==100 and s['counts']['NATIVE_SCOPED_PASS']==5 and s['counts']['NEEDS_REWORK']==2 and s['counts']['PLAN_ONLY']==93
assert {k for k,v in st.items() if v['status']=='NATIVE_SCOPED_PASS'}=={'ART06','ART21','ART28','ART37','ART47'}
assert {k for k,v in st.items() if v['status']=='NEEDS_REWORK'}=={'ART62','ART79'}
base='718af707cceb2a748904cc50a0d1fb66e133011e26956af717c979c4bd3d90dd';cand='630d8fece5f6f4b0e7e078e46bb061c32cf3c5ae116501f85a26053be11129e7'
q=st['ART21']['proof'];h=q['batch_optimization']
assert q['collision_repair']['candidate_sha256']==h['source_sha256']==b['sourceSHA256']==c['source']==br['source']==r['source']==base
assert h['candidate_sha256']==b['candidateSHA256']==c['candidate']==br['candidate']==r['candidate']==cand
assert q['partial_support_hold']==6 and q['unsupported_hold']==2 and h['owner_artistic_acceptance']=='PENDING'
assert b['sourceReversalExact'] and b['sourcePhysicsUnchanged'] and b['sourceGroundGeometryUnchanged'] and b['bytes']==56159 and b['deltaBytes']==3
for t,N,C in [(c,596,594),(br,4017,3999)]:
 assert t['status']=='PASS_CPU_EXACT_SOURCE_BATCH' and t['actualSites']==N and t['actualCombinedSites']==C and t['unsupportedFallbackUnchanged']==N-C and t['repeatCacheHits']==C
 assert t['upperVerticesExact']==C*54 and t['profileFloatsExact']==C*96 and t['sourceUpperBytes']==1944 and t['lowerSideVerticesExcludedFromClip']>0 and t['wrongCutoffWitnesses']>0 and t['negativePrefixRejected']
 assert t['maxCombinedVertices']<=318 and t['maxSiteCount']==24 and t['peakOldLive']==26 and t['peakNewLive']==25 and t['peakAddedBytes']==44712
 assert t['sourcePhysicalGeometryExact'] and t['sourceCollisionAndMoveExact'] and t['sourceFragmentShaderExact']
assert c['lowerVerticesExact']==76110 and br['lowerVerticesExact']==508068 and br['lowerSideVerticesExcludedFromClip']==56142
assert m['linked'] and all(x['compiled'] and not x['log'] for x in m['shaders'])
assert r['cpu']==c and r['broadCPU']==br and r['ownerArtPending'] and r['status']==h['status']=='PASS_NATIVE_LOSSLESS_SOURCE_BATCH'
assert len(r['orientations'])==2
for t in r['orientations']:
 assert t['sourceSplitOffExact']==t['sourceCombinedOnExact']==t['onLintExact']==18 and t['priorActualFramesExact']==28
 assert t['actualContactSamples']==263 and t['contactTraceExact'] and t['newBodyOverlapFrames']==0 and t['minBodyClearanceMeters']>=.0009
 assert t['genuineFirstCollection'] and t['jumpDeltaY']>.5 and t['zeroJSHTTPStrictGL']
 assert t['sourceDrawCalls']==39227 and t['combinedDrawCalls']==27731 and t['actualDrawCallsSaved']==t['sourceLowerDraws']==t['actualSplitOffSecondDraws']==h['actual_draw_calls_saved']==11496
 assert abs(t['actualDrawCallReductionPercent']-29.306345119433043)<1e-9 and t['sourcePillarVBOBytesPeak']==120096 and t['combinedPillarVBOBytesPeak']==164808 and t['addedPillarVBOBytes']==h['added_pillar_vbo_bytes']==44712
 assert t['actualUniqueSourceLowerSignatures']==120 and t['allLowerUploadSignaturesExact'] and t['combinedPrefixUploadsVerified']==168
 assert t['sourceGroundCachePeak']==t['sourceGroundCacheLive']==24 and t['sourceGroundCacheCreated']==168 and t['sourceGroundCacheDeleted']==144
print('PASS source-only readback: exact native 29.3063% fewer draw calls, identical visual/contacts, explicit VBO +44712B. No new ART pass or FPS claim.')
