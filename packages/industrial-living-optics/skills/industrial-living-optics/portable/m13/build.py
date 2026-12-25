from pathlib import Path
import hashlib
p=Path('../m12/Winter17-M12-candidate.html')
b=p.read_bytes();assert hashlib.sha256(b).hexdigest()=='4ac898d45cbe66f1120ede476fe35de4d9f1373998abced0109d688181c5bb0e'
s=b.decode()
a='function finish(){makeLeakSteam();floorGrime();'
assert s.count(a)==1
s=s.replace(a,Path('lamp-geometry-pool.js').read_text()+'\nfunction finish(){makeLeakSteam();floorGrime();mobile.m13Geometry=m13PoolLampGeometry(S,world);',1)
Path('Winter18-M13-candidate.html').write_text(s)
