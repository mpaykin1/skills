from pathlib import Path
import hashlib,sys
base=Path(sys.argv[1]).read_bytes();assert hashlib.sha256(base).hexdigest()=='c7004a837cd8805fb7ea16fed3178d6eb9a2b9a0a5aa7131964dfb22c5fc9ad1';s=base.decode()
needle='function finish(){makeLeakSteam();floorGrime();mobile.m13Geometry=m13PoolLampGeometry(S,world);'
assert s.count(needle)==1
s=s.replace(needle,Path('architecture-index.js').read_text()+'\n'+Path('architecture-host.js').read_text()+'\n'+needle,1)
needle='m14lInit();refreshSolidBoxes();mobile.collisionAudit=routeCheck();'
assert s.count(needle)==1
s=s.replace(needle,'m14lInit();mobile.m14rArchitectureIndex=m14rOptimizeArchitecture(T,S,world);refreshSolidBoxes();mobile.collisionAudit=routeCheck();',1)
Path('Winter36-M14r-candidate.html').write_text(s)
