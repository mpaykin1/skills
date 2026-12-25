from pathlib import Path
import hashlib
b=Path('../m14e/Winter23-M14e-candidate.html').read_bytes();assert hashlib.sha256(b).hexdigest()=='aad60ddc605499cf57059d0a691a2976c2744ccd321a9f95bd3899f710f04368';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
rep('function makeHouse(p,x,z,side,k){',Path('facade-atlas.js').read_text()+'\n'+Path('facade-shader.js').read_text()+'\n'+Path('facade-host.js').read_text()+'\nfunction makeHouse(p,x,z,side,k){')
rep("wall=wallMaterial(kind,k),audit=[];","wall=m14fWallMaterial(kind,k),audit=[];")
rep("batchLocal(g);facAudit.push({house:g.uuid","m14fRemapHouse(g,k,wall);batchLocal(g);facAudit.push({house:g.uuid")
Path('Winter24-M14f-candidate.html').write_text(s)
