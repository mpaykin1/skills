"""Readback verifier for the recorded source-only ART06 native run.
Private game and PNGs are required to independently regenerate pixels.
"""
import json,sys,hashlib
from pathlib import Path
if not __debug__:raise SystemExit("Assertions required; do not use python -O")
p=Path(__file__).parent
def get(f):return json.loads((p/f).read_text())
o=get('receipt.json');d=get('native-raw.json');b=get('build.json');s=json.loads((p.parent/'status.json').read_text())
assert len(s['features'])==100 and sum(q['status']=='NATIVE_SCOPED_PASS' for q in s['features'])==1
assert s['counts']['NATIVE_SCOPED_PASS']==1 and s['counts']['PLAN_ONLY']==99
assert all(q['status']=='PLAN_ONLY' for q in s['features'] if q['id']!='ART06')
assert next(q for q in s['features'] if q['id']=='ART06')['proof']['owner_artistic_acceptance']=='PENDING'
assert o['status']=='PASS_SCOPED_TECHNICAL_TRANSFER_CANDIDATE' and o['source']==b['sourceSHA256']==s['target']['sha256'] and o['candidate']==b['candidateSHA256']
assert o['sourceReversalExact'] and b['sourceReversalExact'] and b['candidateBytes']-b['sourceBytes']==1943
keys=['launch','mid','near','collected','rest','jump','pause','resume'];r=d['runs']
assert len(r)==8 and len(o['tests'])==2
for j,(a,v,c,g) in enumerate([r[:4],r[4:]]):
 assert a['run'].endswith('-base') and v['run'].endswith('-off') and c['run'].endswith('-on') and g['run'].endswith('-lint')
 for k in keys:
  assert a['captures'][k]['sha256']==v['captures'][k]['sha256']
  assert c['captures'][k]['sha256']==g['captures'][k]['sha256']
  assert all(x['captures'][k]['state']['game']==a['captures'][k]['state']['game'] for x in [v,c,g])
 for x in [v,c,g]:
  assert not x['errors'] and not x['console'] and x['networkCount']==0
 assert g['end']['installed'] and not g['end']['removed'] and not g['end']['lost'] and g['end']['gets']==g['end']['contexts']==1 and g['end']['draws']==11897 and g['end']['frames']==206
 z=c['captures'];assert z['near']['sha256']==z['reON']['sha256']!=z['negative']['sha256']
 assert z['near']['state']['game']==z['negative']['state']['game']==z['reON']['state']['game']
 assert z['near']['state']['game']['collected']==0 and z['collected']['state']['game']['collected']==1 and z['near']['state']['lights'][3]==1 and z['collected']['state']['lights'][3]==0
 assert z['jump']['state']['game']['y']-z['rest']['state']['game']['y']>.5
 k=o['tests'][j];assert k['activeLint'] and k['disabledRgbaExact']==k['enabledLintRgbaExact']==8 and k['independentSkyTopQuarterChangedPixels']==0 and k['firstLightRestoredExact'] and k['disableFirstChangedPxGe3']>1000
print('PASS 100 registry status rows (1 scoped,99 plan); both device reports; 32 paired capture hashes; independent first source disable/return; matched game state; grounded jump, actual collect, strict lint; pixel-count measurement requires private frames')

