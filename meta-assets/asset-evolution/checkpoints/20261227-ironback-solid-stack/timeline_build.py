import json,base64,hashlib
from pathlib import Path
f=Path('timeline-native');r=json.load(open(f/'receipt.json'));assert len(r['rows'])==84
original=json.load(open('../sprite-test/timeline-out/receipt.json'))
def b64(p):return base64.b64encode(p.read_bytes()).decode()
out={'center':original['model']['center'],'rad':original['model']['rad'],'clips':[],'entries':[]}
for c in original['model']['clips']:
 ids=[x['index'] for x in r['rows'] if x['clip']==c['name']];out['clips'].append(dict(name=c['name'],duration=c['duration'],start=ids[0],count=len(ids)))
for row in r['rows']:
 if 'ref' in row:out['entries'].append({k:row[k] for k in ['index','clip','t','ref','translation']})
 else:out['entries'].append({k:row[k] for k in ['index','clip','t','dims','coarseDims','origin','pitch']}|{'parts':[b64(f/f'{row["index"]}-{p}.deflate') for p in ['ids','bits','rgb']]})
s='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#303840}canvas{width:100%;height:100%;display:block;touch-action:none}</style></head><body><canvas></canvas><script>const DATA='+json.dumps(out,separators=(',',':'))+';\n'+Path('timeline-runtime.js').read_text()+'</script></body></html>'
p=Path('Ironback-Solid-Stack-Animated.html');p.write_text(s);print(p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest(),'unique',sum('ref' not in x for x in r['rows']), 'total raw deflate',sum(sum(x.get('deflateBytes',[])) for x in r['rows']))
