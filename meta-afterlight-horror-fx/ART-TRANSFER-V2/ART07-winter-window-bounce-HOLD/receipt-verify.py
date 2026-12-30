import json
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
p=Path(__file__).parent;r=json.loads((p/'receipt.json').read_text());s=json.loads((p/'../status.json').read_text());st={x['id']:x for x in s['features']}
assert len(st)==100 and s['counts']==dict(PLAN_ONLY=92,IN_PROGRESS=0,NATIVE_SCOPED_PASS=6,NEEDS_REWORK=2,NOT_APPLICABLE_TO_TARGET=0)
assert {k for k,v in st.items() if v['status']=='NATIVE_SCOPED_PASS'}=={'ART06','ART21','ART28','ART37','ART47','ART62'}
assert {k for k,v in st.items() if v['status']=='NEEDS_REWORK'}=={'ART07','ART79'}
q=st['ART07'];assert q['target_sha256']==r['source']=='22077a63ded08099fe7d0989dfbe128b8b8c820c981093250e210c489cefb4c2'
assert q['proof']['candidate_sha256']==r['candidate']=='7167d7c82d7b5bc6e77001cd0f073c36589e01334c18492a2bf315b3aeb1e70b'
assert r['status']=='NEEDS_REWORK_NATIVE_LOCAL_LIGHT_TOO_SUBTLE' and q['proof']['owner_artistic_acceptance']=='NOT_REQUESTED_REJECTED_CANDIDATE'
c=r['cpu'];b=r['build']
assert c['sourceHouseTriangles']==14592 and c['sourceUniqueVertices']==28252 and c['firstLegTests']==1544 and c['firstLegBlocked']==1175 and c['firstLegClear']==369 and c['litReflectorTriangles']==208
assert c['secondLegTests']==7390 and c['secondLegBlocked']==3786 and c['secondLegClear']==3604 and c['receiverCenterTests']==716 and c['receiverCenterBlocked']==18 and c['prunedVertexPatchContributions']==2156
assert c['directRayTests']==978 and c['directBlocked']==418 and c['directClear']==560 and c['directCenterTests']==123 and c['directCenterBlocked']==0 and c['directRetainedVertexCount']==219
assert c['retainedVertexCount']==734 and b['bounceNonzeroAfterQuantization']==731 and b['directNonzeroAfterQuantization']==219
assert b['sourceRestExact'] and b['reversibleRendererOnly'] and b['geometryUnchanged'] and b['workerAndRouteUnchanged'] and b['instanceBufferUnchanged']
assert b['textureBytes']==170496 and b['transportBytes']==2422 and b['addedBytes']==4944
assert r['mesa']['linked'] and all(x['compiled'] and not x['log'] for x in r['mesa']['shaders'])
assert len(r['orientations'])==2 and r['strictLint']['timeoutMs']==90000 and r['strictLint']['portrait']=='HOLD_TIMEOUT_BEFORE_RUNTIME_QA'
for o in r['orientations']:
 assert o['sourceModeExact'] and o['sourceOffExact']==o['reONExact']==6 and o['realMasks']==4 and o['actualCameraSourceStatesExact'] and o['realHouseTapOrbitZoomReturnWalk'] and o['ordinaryNativeZeroJS_HTTP_GL']
 assert o['drawsPerModeFrame']==21
 assert all(x['outsideDirect']==x['outsideBounce']==x['outsideCombined']==0 and x['sourceOffExact'] and x['reONExact'] for x in o['rows'])
 assert all(x['metrics']['on']['ge3']==0 for x in o['rows'])
 assert sum(x['metrics']['direct']['changed'] for x in o['rows'])==(615 if o['device']=='L' else 89)
 assert sum(x['metrics']['bounce']['changed'] for x in o['rows'])==(2 if o['device']=='L' else 0)
assert max(x['metrics']['direct']['maxRGB'] for o in r['orientations'] for x in o['rows'])==2
assert max(x['metrics']['bounce']['maxRGB'] for o in r['orientations'] for x in o['rows'])==1
print('PASS negative receipt consistency. ART07 remains NEEDS_REWORK, no candidate promotion, previous six scoped directions unchanged.')
