"""Create and verify exact PR414->PR418 patch; never writes to the input release directories."""
from pathlib import Path
import difflib,hashlib,subprocess, tempfile,json,shutil
here=Path(__file__).resolve().parent
parent=here.parent/'sol414-review'
manifest=json.loads((here/'SOL-A02-WATER-exact-source.json').read_text())
fields=[e['name'] for e in manifest['files']]
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
def diff(a,b,n):
 x=a.read_bytes().decode().splitlines(keepends=True) if a.exists() else []
 y=b.read_bytes().decode().splitlines(keepends=True)
 return ''.join(difflib.unified_diff(x,y,fromfile='a/'+n if a.exists() else '/dev/null',tofile='b/'+n,n=3))
for x in manifest['files']:assert sha(here/x['name'])==x['sha256']
p=here/'SOL-A02-WATER-ECF80FF.patch';p.write_text(''.join(diff(parent/n,here/n,n)for n in fields))
with tempfile.TemporaryDirectory(prefix='exact-solwater-',dir=here) as d:
 d=Path(d)
 for n in fields:
  if (parent/n).exists():shutil.copyfile(parent/n,d/n)
 subprocess.run(['patch','-p1','--batch','--forward','-i',str(p)],cwd=d,check=True,capture_output=True)
 for r in manifest['files']:assert sha(d/r['name'])==r['sha256'],r['name']
result={'parent':manifest['parent'],'head':manifest['head'],'patch':p.name,'bytes':p.stat().st_size,'sha256':sha(p),'exactFiles':len(fields),'allPostPatchBytesMatch':True}
(here/'SOL-A02-WATER-patch-proof.json').write_text(json.dumps(result,indent=2));print(result)
