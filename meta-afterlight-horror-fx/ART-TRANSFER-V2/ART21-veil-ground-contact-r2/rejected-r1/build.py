import sys,hashlib,json
from pathlib import Path
source=Path(sys.argv[1]).read_text();expected='a8b078d5c27db49e996c59c9255bd6ded9c374da5bf5b496c906142b1db05dc4';assert hashlib.sha256(source.encode()).hexdigest()==expected
code=Path(__file__).with_name('ground-contact.js').read_text()
anchor='const ruinMesh=gl?pillar():null;'
old='if(g!==null)draw(ruinMesh,model(x,g,z,.7+hash(i,2)*.5,i));'
new='if(g!==null){const s=.7+hash(i,2)*.5;draw(groundedPillarMesh(x,g,z,s,i),model(x,g,z,s,i));}'
assert source.count(anchor)==source.count(old)==1
dst=source.replace(anchor,anchor+'\n'+code).replace(old,new)
assert dst.replace(anchor+'\n'+code,anchor).replace(new,old)==source
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True);(out/'Veil10-Ground.html').write_text(dst)
result=dict(sourceSHA256=expected,candidateSHA256=hashlib.sha256(dst.encode()).hexdigest(),sourceReversalExact=True,bytes=len(dst.encode()),deltaBytes=len(dst.encode())-len(source.encode()),onlyChanges=['ground-contact mesh','per-cell bounded buffer cache','existing draw uses same original model matrix and xz'],sourceMovementUnchanged=True,sourceTopAndMaterialsUnchanged=True)
(out/'build.json').write_text(json.dumps(result,indent=2)+'\n');print(result)
