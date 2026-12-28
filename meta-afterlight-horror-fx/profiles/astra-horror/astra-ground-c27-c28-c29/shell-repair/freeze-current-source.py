"""Pack only changed runtime modules, with exact donor hashes. Round-trip rebuild both HTML in an empty fresh directory; do not modify the scene."""
import tarfile,io,gzip,re,json,hashlib,shutil,tempfile,subprocess,os,sys,base64
from pathlib import Path as P
here=P(__file__).resolve().parent; donor=here.parent/'drowned-city-reference-round16';H=lambda b:hashlib.sha256(b).hexdigest();seen={};delta={};base={};external=set()
def visit(n):
 if n in seen:return
 b=(here/n).read_bytes();seen[n]=H(b)
 if (donor/n).exists() and (donor/n).read_bytes()==b:base[n]=H(b)
 else:delta[n]=b
 for dep in re.findall(r'''(?:from\s*|import\s*\(\s*|import\s*)['"]([^'"]+)['"]''',b.decode()):
  if dep.startswith('./'):visit(str(P(n).parent/dep[2:]))
  elif dep.startswith('../'):external.add(dep)
for n in ('supported-entry-head.mjs','art-kit.source.js','supported-entry-tail.mjs','worker.mjs'):visit(n)
es=P(os.environ.get('ESBUILD',here.parent/'w12-recovery/w8/tools/esbuild-local/node_modules/esbuild/bin/esbuild'));v=subprocess.check_output([str(es),'--version'],text=True).strip();three=here.parent/'abyss-recovery/triage/deps/node_modules/three'
expectedCompact='00dbbbd5e7713c25a132a8a2e327a4ffdbd466991cecb8092790ac3c77b73c08';expectedHQ='1ef62efbc30f990d7b53849128f0658aa47536cb0e116d3191ccd9577293d1b7'
man=dict(baseCommit='d984ba6f7d7db6f6a77f488e2fbe031dbd295db6',sourceOnly=True,containsHTML=False,containsScreenshot=False,overrides={n:H(b)for n,b in sorted(delta.items())},inheritFromOriginal={n:h for n,h in sorted(base.items())},externalModuleLocators=sorted(external),threeVersion=json.loads((three/'package.json').read_text())['version'],esbuildVersion=v,expected={'compact':expectedCompact,'hq':expectedHQ})
manifest=json.dumps(man,sort_keys=True,indent=2).encode();buf=io.BytesIO()
with tarfile.open(fileobj=buf,mode='w',format=tarfile.USTAR_FORMAT) as t:
 for n,b in sorted({**delta,'manifest.json':manifest}.items()):
  it=tarfile.TarInfo(n);it.size=len(b);it.mtime=0;it.mode=0o644;t.addfile(it,io.BytesIO(b))
file=here/'repaired-runtime-source.tar.gz';file.write_bytes(gzip.compress(buf.getvalue(),compresslevel=9,mtime=0));assert gzip.decompress(file.read_bytes())==buf.getvalue()
with tempfile.TemporaryDirectory(prefix='a02-ground-repro-',dir=here.parent)as d:
 d=P(d)
 with tarfile.open(file,'r:gz')as ar:
  for n in delta:
   b=ar.extractfile(n).read();assert H(b)==man['overrides'][n];loc=d/n;loc.parent.mkdir(parents=True,exist_ok=True);loc.write_bytes(b)
 for n,h in base.items():
  b=(donor/n).read_bytes();assert H(b)==h;loc=d/n;loc.parent.mkdir(parents=True,exist_ok=True);loc.write_bytes(b)
 source=(here/'build.py').read_text().replace("'entry.mjs'","'supported-entry.mjs'").replace("'bundle.js'","'supported-bundle.js'").replace("'entry-head.mjs'","'supported-entry-head.mjs'").replace("'entry-tail.mjs'","'supported-entry-tail.mjs'").replace("'Drowned-City-Surface-Forge-'","'Supported-Drowned-City-Surface-Forge-'")
 (d/'build-replay.py').write_text(source);subprocess.run([sys.executable,str(d/'build-replay.py')],cwd=d,check=True)
 frames={s:H((d/f'Supported-Drowned-City-Surface-Forge-{s}.html').read_bytes())for s in ('compact','hq')}
 assert frames==man['expected'],frames
out=dict(archiveSize=file.stat().st_size,archiveSHA=H(file.read_bytes()),overrideModules=len(delta),exactInheritedModules=len(base),actualCleanRebuildSHA=frames,ownerApproval=False,visualParity='not inferred from rebuild')
(here/'repair-source-manifest.json').write_bytes(manifest);(here/'verified-repaired-source.json').write_text(json.dumps(out,indent=2));print(json.dumps(out,indent=2))
