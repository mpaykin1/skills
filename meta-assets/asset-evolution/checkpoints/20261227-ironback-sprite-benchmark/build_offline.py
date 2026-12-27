import json,base64,sys,hashlib
from pathlib import Path
f=Path('timeline-out');r=json.load(open(f/'receipt.json'));assert len(r['entries'])==84
for tag in ['q65','q85','lossless']:
 data={'center':r['model']['center'],'rad':r['model']['rad'],'clips':[],'entries':[]}
 for c in r['model']['clips']:
  inds=[i for i,x in enumerate(r['entries']) if x['clip']==c['name']]
  data['clips'].append(dict(name=c['name'],duration=c['duration'],start=inds[0],count=len(inds)))
 for i,e in enumerate(r['entries']):
  raw=(f/f'{i}-{tag}.webp').read_bytes();data['entries'].append({k:e[k] for k in ['clip','t','count','res','width','mid','bottom','dy']}|{'webp':base64.b64encode(raw).decode()})
 txt='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#303840}canvas{width:100%;height:100%;display:block;touch-action:none}</style></head><body><canvas></canvas><script>const DATA='+json.dumps(data,separators=(',',':'))+';\n'+Path('offline-runtime.js').read_text()+'</script></body></html>'
 p=Path('Ironback-Sprite-Stack-'+tag+'.html');p.write_text(txt);print(tag,p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest())
