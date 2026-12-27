import json,pathlib
p=pathlib.Path('.')
a=json.loads((p/'fog-compact-recovery.json').read_text());b=json.loads((p/'fog-native-proof-modal.json').read_text());
assert [r['mode']for r in b['runs']]==['hq','portrait']
out={'runs':[a,*b['runs']],'scope':'Exact-artifact native compact original actual captures recovered via independent replay/state/console; separately corrected HQ+portrait native wrapper. Original wrapper const error explicitly retained as QA history, not game error.'};(p/'fog-native-proof.json').write_text(json.dumps(out,indent=2))
