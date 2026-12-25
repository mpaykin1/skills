"""Compact deterministic recipe on exact v0.1.13. No previous DATA/CFG replacement."""
import json,gzip,base64,hashlib,re
from pathlib import Path
def b91(b):
 a=''.join(chr(i) for i in range(33,127) if chr(i) not in ['"',chr(92),'<']);v=n=0;o=[]
 for x in b:
  v|=x<<n;n+=8
  if n>13:
   q=v&8191
   if q>88:v>>=13;n-=13
   else:q=v&16383;v>>=14;n-=14
   o.extend([a[q%91],a[q//91]])
 if n:
  o.append(a[v%91])
  if n>7 or v>90:o.append(a[v//91])
 return ''.join(o)
q=json.load(open('accepted-6417.json'));cfg={'seed':q['seed'],'groups':[x for x in q['groups'] if x['faces']],'stats':q['stats']}
js=Path('peel-geometry.js').read_text()+'\n'+Path('peel-runtime.js').read_text()
for mob in [False,True]:
 s=Path('mobile-rollback.html' if mob else 'master-rollback.html').read_text();enc=b91 if mob else lambda b:base64.b64encode(b).decode();payload=enc(gzip.compress(json.dumps(cfg,separators=(',',':')).encode(),compresslevel=9,mtime=0))
 marker='const forestMeshes=[], assets=[], allPick=[], D=window.__unified='
 assert s.count(marker)==1
 # const D, GR, allPick initialized before calls. Functions capture lexical symbols, invoked only after definitions.
 m=s.index(marker);i=s.index(';',m)+1;rt=js.replace('PEEL_PAYLOAD',json.dumps(payload));s=s[:i]+'\n'+rt+'\nD.peelStats=peelStats;D.peelControl=v=>{peelEnabled=!!v;draw(phase)};D.fullPeel=v=>{peelForce=!!v;draw(phase)};\n'+s[i:]
 marker='allPick.push(m);group.add(m);GR.push(m);forestMeshes.push(m)}'
 assert s.count(marker)==1
 s=s.replace(marker,'allPick.push(m);group.add(m);GR.push(m);forestMeshes.push(m);if(e.kind==="wood")makePeelMesh(e.name,d,m,e.world?1:2.13)}')
 marker="rm.userData={id:'terrain',kind:'wood'};group.add(rm);GR.push(rm);allPick.push(rm);"
 assert s.count(marker)==1
 s=s.replace(marker,marker+"makePeelMesh('M exposed roots',{p:rp,bark:rb,ind:ri},rm,1);")
 assert s.count('setLOD();terrainLOD();')==1;s=s.replace('setLOD();terrainLOD();','setLOD();peelLOD();terrainLOD();')
 out='Violet-Titan-Peel-P'+('-Mobile' if mob else '')+'.html';Path(out).write_text(s);print(out,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
