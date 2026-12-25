from pathlib import Path
import hashlib
b=Path('../m14/Winter19-M14-candidate.html').read_bytes();assert hashlib.sha256(b).hexdigest()=='32afa09b289fdbad7b6c718418f261db85a50637b121c59fc896194dd9b12839'
s=b.decode();a='function finish(){makeLeakSteam();floorGrime();mobile.m13Geometry=m13PoolLampGeometry(S,world);mobile.grimeTextureStats=colMatStats;refreshSolidBoxes();mobile.collisionAudit=routeCheck();'
assert s.count(a)==1
s=s.replace(a,Path('snow-terrain.js').read_text()+'\n'+Path('micro-snow.js').read_text()+'\n'+Path('terrain-host.js').read_text()+'\n'+a.replace('refreshSolidBoxes();mobile.collisionAudit','refreshSolidBoxes();m14bTerrain();mobile.collisionAudit'),1)
Path('Winter20-M14b-candidate.html').write_text(s)
