from pathlib import Path
import json
out={}
for s in [45173,7,920104]:
 d=json.load(open(f'repair2-table-{s}.json'))
 for k,v in d.items():
  for t,spans in v.items():
   for key,r in spans.items():r.pop('centers')
 out.update(d)
# exact prereg fail-closed static regression: six alternatives all add pair 11:branch:80|11:branch:83.
del out['920104']['11']['83']
Path('repair-table.json').write_text(json.dumps(out,separators=(',',':')))
