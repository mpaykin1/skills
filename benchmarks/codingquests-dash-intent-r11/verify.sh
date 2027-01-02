#!/bin/sh
set -eu
export XDG_DATA_HOME="$PWD/.verify-xdg/data" XDG_CONFIG_HOME="$PWD/.verify-xdg/config" XDG_CACHE_HOME="$PWD/.verify-xdg/cache"
mkdir -p "$XDG_DATA_HOME" "$XDG_CONFIG_HOME" "$XDG_CACHE_HOME"
node test.mjs > js.log
godot --headless --editor --path . --import --quit > import.log 2>&1
godot --headless --path . > source.log 2>&1
godot --headless --path . -s test.gd > native.log 2>&1
python3 - <<'PY'
import json,hashlib,pathlib
p=pathlib.Path('.');s=json.load(open('source-receipt.json'));n=json.load(open('native-receipt.json'));j=json.load(open('js-vectors.json'))
assert n['crossDecisionStatePairs']==sum(len(a['rows'])for a in j['scenarios'])+len(j['rows'])
for f in ['source.log','native.log']:
 text=(p/f).read_text();assert not any(k in text for k in ['ERROR:','SCRIPT ERROR','Parse Error']),f
r={'sourceChecks':s['checks'],'jsChecks':j['checks'],'godotChecks':n['checks'],'crossDecisionStatePairs':n['crossDecisionStatePairs'],'actualPhysicsCases':len(n['actualPhysics']),'deterministicVectorSHA256':hashlib.sha256((p/'js-vectors.json').read_bytes()).hexdigest(),'source':s,'native':n}
(p/'cross-receipt.json').write_text(json.dumps(r,indent=2));print({k:v for k,v in r.items()if k not in ['source','native']})
PY
