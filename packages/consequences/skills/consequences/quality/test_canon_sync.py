from copy import deepcopy
from pathlib import Path
import hashlib,json
from canon_sync import validate,revision_gate
d=Path(__file__).parent;load=lambda n:json.loads((d/n).read_text())
s=load('source-original.private.json');m=load('source-manifest.json');c=load('canonical-dialogues.json')
assert validate(c,s)['activeCards']==30
assert revision_gate(m,s,m['conversation'])['pass']
a=deepcopy(s);a[73]['sourceRenderText']+=' новая правка';assert revision_gate(m,a)['edited']==[s[73]['id']]
a=deepcopy(s);a.append({'id':'replacement-owner-branch','role':'user','sourceRenderText':'поменять прежний выбор'});assert revision_gate(m,a)['added']==['replacement-owner-branch']
assert revision_gate(m,s[1:])['removed']==[s[0]['id']]
assert not revision_gate(m,s,'other-branch')['pass']
assert not revision_gate(m,s+[s[0]])['pass']
assert revision_gate(m,list(reversed(s)))['pass']
print('8 source/correction checks passed; no source mutation or publish')
