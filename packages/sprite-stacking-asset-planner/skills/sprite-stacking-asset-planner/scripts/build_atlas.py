"""Recover original NOCTURNE v07 assets; generate a private live inventory preview."""
import json, sys, hashlib
from pathlib import Path

source, template, out = map(Path, sys.argv[1:4])
s = source.read_text(encoding='utf-8')
def obj(anchor):
    if s.count(anchor)!=1: raise ValueError('ambiguous source anchor: '+anchor)
    return json.JSONDecoder().raw_decode(s[s.index(anchor)+len(anchor):])[0]
models=obj(',N='); effects=obj('const OLD=')['D']
# Inventory uses original IDs, not guesses about unobserved states.
def clean(v):
    if isinstance(v, dict): return {k:clean(x) for k,x in v.items() if k not in ('img','pages','atlas')}
    if isinstance(v, list): return [clean(x) for x in v]
    return v
inventory={'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'status':'observed source exports; no source-rig acceptance','models':clean(models),'effects':clean(effects)}
layout=[('CITY-16',-6,0,-4,.95),('CITY-15',1.8,0,-3,.9),('CITY-20',1.8,8.55*.9,-3,.9),('CITY-19',1.8,11.42*.9,-3,.9),('CITY-16',9.5,0,-4,1),('CITY-17a',-3.4,0,0,1),('CITY-17b',5,0,0,1),('CITY-04',-8.2,0,3,1),('CITY-05',-4.6,0,4,1),('CITY-06',0,0,5,1),('CITY-05',4.6,0,4,1),('CITY-04',8.2,0,3,1),('CITY-10',4.8,.32,5,1),('CITY-08',-.65,4.15,5,.8),('CITY-13',.8,4.15,5,.75),('CITY-14',-.15,4.15,5,.8),('CITY-18',-3,-.1,7,1),('CITY-02',-3,.48,7,.9),('CITY-01',-3,2.95,7,.9)]
needed={a[0] for a in layout}|{'NPC-01','NPC-03','UFO-02'}
fx={'SKY-02':'drift','FX-09':'fall','FX-04':'rise'}
payload={'models':{k:models[k] for k in sorted(needed)},'effects':{k:effects[k]['clips'][c] for k,c in fx.items()},'layout':layout,'inventory':inventory}
html=template.read_text(encoding='utf-8')
assert html.count('/*PAYLOAD*/')==1
out.write_text(html.replace('/*PAYLOAD*/',json.dumps(payload,ensure_ascii=False,separators=(',',':'))),encoding='utf-8')
out.with_suffix('.inventory.json').write_text(json.dumps(inventory,ensure_ascii=False,indent=2),encoding='utf-8')
