import json,hashlib,pathlib
p=pathlib.Path
def get(prefix,path):
 for l in p(path).read_text().splitlines():
  if l.startswith(prefix):return json.loads(l[len(prefix):])
 raise ValueError(path)
source=get('SOURCE ','source.log');native=get('NATIVE ','native.log');js=json.loads(p('js.log').read_text())
a=json.loads(p('js-decisions.json').read_text());b=json.loads(p('native-decisions.json').read_text())
assert a==b and len(a)==4000
assert source['cost']==native['cost']==js['cost']
assert source['valid']=={'level':3,'xp':0,'stat_points':6}
assert source['negativeSpend'] and source['negativeXP']['xp']==-10 and source['malformed']['level']==999
for f in ['source.log','native.log','import.log']:
 assert 'SCRIPT ERROR' not in p(f).read_text() and 'ERROR:' not in p(f).read_text(),f
sha=lambda b:hashlib.sha256(b).hexdigest()
receipt={'scope':'actual native Godot 4.8 official upstream and independent native/JS adapter; no owner project, UI, persistent storage or network claim','source':source,'native':native,'js':js,'decisions':len(a),'accepted':sum(x[2] for x in a),'canonicalSHA':sha(json.dumps(a,separators=(',',':')).encode()),'rawDecisionsSHA':sha(p('native-decisions.json').read_bytes())}
p('cross-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt))
