from pathlib import Path
import hashlib,sys
b=Path(sys.argv[1] if len(sys.argv)>1 else '../m14i/Winter27-M14i-candidate.html').read_bytes();assert hashlib.sha256(b).hexdigest()=='6e2b00c7485a600e4c1c391dfe9e72dcd80933dd44625813c51327a969e154fb';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
rep('function makeTerrain(){',Path('road-surface.js').read_text()+'\n'+Path('road-host.js').read_text()+'\nfunction makeTerrain(){')
rep("const road=deMesh(geo,slushMat,world,0,0,0,'Непрерывная зимняя улица');road.castShadow=false;roadSnowbanks(world);","const road=deMesh(geo,slushMat,world,0,0,0,'Непрерывная зимняя улица');road.castShadow=false;m14jRoad(road,slushMat);roadSnowbanks(world);")
Path('Winter28-M14j-candidate.html').write_text(s)
