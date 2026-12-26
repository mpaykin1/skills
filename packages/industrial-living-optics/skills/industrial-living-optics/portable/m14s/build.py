from pathlib import Path
import hashlib,json,sys
base=Path(sys.argv[1]).read_bytes();assert hashlib.sha256(base).hexdigest()=='e2abbbe533fc9771ef65ab0954afa69128c8e8607a15eae48b05c9ca6c3e88a8';s=base.decode()
b=json.loads(Path('light-field.json').read_text());assert b['litPixels']>100 and len(b['sources'])>=4 and b['W']*b['H']<=131072
needle='function finish(){makeLeakSteam();floorGrime();mobile.m13Geometry=m13PoolLampGeometry(S,world);'
assert s.count(needle)==1
# Runtime needs only the independently exact decoder, not the offline BVH bake.
decoder=Path('aperture-bake.js').read_text().split('function m14sUnpackRGBA')[1].split('if(typeof module')[0]
runtime='function m14sUnpackRGBA'+decoder+'\n'+Path('aperture-light-host.js').read_text()+'\nconst m14sField='+json.dumps(b,ensure_ascii=False,separators=(',',':'))+';\n'
s=s.replace(needle,runtime+needle,1)
needle='mobile.m14rArchitectureIndex=m14rOptimizeArchitecture(T,S,world);refreshSolidBoxes();'
assert s.count(needle)==1
s=s.replace(needle,'mobile.m14rArchitectureIndex=m14rOptimizeArchitecture(T,S,world);mobile.m14sLight=m14sApplyReceiverField(T,S,world,m14sField);refreshSolidBoxes();',1)
Path('Winter37-M14s-candidate.html').write_text(s)
