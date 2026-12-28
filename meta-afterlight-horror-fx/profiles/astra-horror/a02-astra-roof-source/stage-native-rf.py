"""Explicit public allowlist; excludes owner reference, auth, local environment, third-party private material."""
from pathlib import Path
import hashlib,json,gzip
p=Path(__file__).resolve().parent
files=['SCOUT-RF2.md','verify-glass-inspection.cjs','SHORTLIST-ROOF.md','stage-native-rf.py','trace-macro-visibility.mjs','rf-macro-visibility.json','RF-RESULT.md','R16-roof-integration.patch','Drowned-City-Surface-Forge-compact.html','Drowned-City-Surface-Forge-hq.html','roof-fabric.mjs','audit-fabric.mjs','audit-fabric.json','rebuild-roof.py','evaluate-native-rf.py','verify-roof-native.cjs','roof-art-study.py','roof-art-study.json','roof-rain-fixture.mjs','roof-rain-fixture.json','pack-native-rf.py','unpack-native-rf.py','rf-canvases.json','rf-canvases.bin','rf-native-receipt.json']
if (p/'proof-glass-inspection.json').exists():files+=['proof-glass-inspection.json','glass-inspect-side-4.png','glass-inspect-side-2.png']
files+=['compact-hero.png','compact-bearing-close.png','compact-fastener-macro.png','compact-splice-macro.png','compact-glass-close.png','portrait-hero.png']
for m in ['compact','hq','portrait','base','reon']:
 src=p/('proof-'+m+'.json');dst=p/('proof-'+m+'.json.gz');dst.write_bytes(gzip.compress(src.read_bytes(),6,mtime=0));files.append(dst.name)
sha=lambda q:hashlib.sha256(q).hexdigest()
git=lambda q:hashlib.sha1(('blob '+str(len(q))+'\0').encode()+q).hexdigest()
table=[];splits=[]
for name in files:
 data=(p/name).read_bytes();chunk=600000 if len(data)>950000 else len(data)
 parts=[]
 for ix in range(0,len(data),chunk):
  b=data[ix:ix+chunk];dest=name if len(data)<=chunk else name+'.part-'+str(ix//chunk+1).zfill(3)
  row={'path':dest,'source':name,'offset':ix,'size':len(b),'sha256':sha(b),'git':git(b)};table.append(row);parts.append({'name':dest,'sha256':sha(b),'bytes':len(b)})
 if len(parts)>1:splits.append({'file':name,'sha256':sha(data),'bytes':len(data),'parts':parts})
index={'scope':'Only original rendered roof candidate evidence, not private reference','parent':'d984ba6f7d7db6f6a77f488e2fbe031dbd295db6','featureCheckpoint':'762acab3eed0823d955b9676b03137bb6a7d52de','split':splits,'files':[{k:v for k,v in r.items()if k not in ('source','offset')}for r in table]}
dest='native-evidence-index.json';(p/dest).write_text(json.dumps(index,indent=2));b=(p/dest).read_bytes();table.append({'path':dest,'source':dest,'offset':0,'size':len(b),'sha256':sha(b),'git':git(b)});(p/'publish-rf.json').write_text(json.dumps(table))
print('stage',len(table),'files',sum(i['size']for i in table),'bytes; split',[(i['file'],len(i['parts']))for i in splits])
