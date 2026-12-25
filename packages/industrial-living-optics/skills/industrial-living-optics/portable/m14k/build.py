from pathlib import Path
import hashlib,sys
b=Path(sys.argv[1] if len(sys.argv)>1 else '../m14j/Winter28-M14j-candidate.html').read_bytes();assert hashlib.sha256(b).hexdigest()=='66151ae79eb20e9f42d74f97ac5e5ff8f3cbbf4a24ddbf1fac5538a000bd9ad4';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
rep('function finish(){makeLeakSteam();',Path('cut-road.js').read_text()+'\n'+Path('seam-host.js').read_text()+'\nfunction finish(){makeLeakSteam();')
rep('refreshSolidBoxes();m14bTerrain();m14hSnowbanks();refreshSolidBoxes();mobile.collisionAudit=routeCheck();','refreshSolidBoxes();m14bTerrain();m14hSnowbanks();m14kRepairRoadSeam();refreshSolidBoxes();mobile.collisionAudit=routeCheck();')
Path('Winter29-M14k-candidate.html').write_text(s)
