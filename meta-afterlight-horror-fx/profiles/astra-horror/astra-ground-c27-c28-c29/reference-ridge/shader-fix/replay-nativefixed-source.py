"""Rebuild the physically repaired sealed A02 ground scene from the small source overlay plus separately obtained exact R16 and pinned local dependencies, without network or original-worktree edits."""
from pathlib import Path as P
import argparse,base64,gzip,hashlib,tarfile,json,subprocess,tempfile,sys
H=lambda x:hashlib.sha256(x).hexdigest()
ap=argparse.ArgumentParser();ap.add_argument('--base',type=P,required=True);ap.add_argument('--three',type=P,required=True);ap.add_argument('--esbuild',type=P,required=True);ap.add_argument('--archive',type=P,default=P(__file__).parent/'nativefixed-runtime-source.tar.gz');ap.add_argument('--out',type=P);a=ap.parse_args()
if a.out is not None and a.out.exists():raise ValueError('new output folder required; no accepted scene may be overwritten')
expected='1a2264bb9a039811c3d046fabb2b8e457cb533d7b9dae36290ba5d9e3ba3efce';assert H(a.archive.read_bytes())==expected
with tempfile.TemporaryDirectory(prefix='real-a02-ground-') as tmp:
 root=P(tmp);d=root/'scene';d.mkdir()
 with tarfile.open(a.archive,'r:gz')as tar:
  man=json.loads(tar.extractfile('manifest.json').read());assert set(tar.getnames())=={'manifest.json',*man['overrides']}
  for n,h in man['overrides'].items():
   assert not P(n).is_absolute() and '..' not in P(n).parts;f=d/n;f.parent.mkdir(parents=True,exist_ok=True);raw=tar.extractfile(n).read();assert H(raw)==h;f.write_bytes(raw)
 for n,h in man['inheritFromOriginal'].items():
  raw=(a.base/n).read_bytes();assert H(raw)==h,('donor mismatch',n);f=d/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(raw)
 es=str(a.esbuild.resolve());assert subprocess.check_output([es,'--version'],text=True).strip()==man['esbuildVersion'];assert json.loads((a.three/'package.json').read_text())['version']==man['threeVersion'];lib=root/'abyss-recovery/triage/deps/node_modules/three';lib.parent.mkdir(parents=True);lib.symlink_to(a.three.resolve(),target_is_directory=True)
 (d/'supported-entry.mjs').write_text(''.join((d/k).read_text()+'\n' for k in ['supported-entry-head.mjs','art-kit.source.js','supported-entry-tail.mjs']))
 for source,out in [('supported-entry.mjs','supported-bundle.js'),('worker.mjs','worker.js')]:subprocess.run([es,str(d/source),'--bundle','--minify','--format=iife','--outfile='+str(d/out)],cwd=d,check=True)
 worker=json.dumps((d/'worker.js').read_text());sp=base64.b64encode(gzip.compress((d/'supported-bundle.js').read_bytes(),9,mtime=0)).decode()
 frames={}
 for mode,N in [('compact',512),('hq',768)]:
  content='<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>body{margin:0;background:#052332;overflow:hidden;touch-action:none}canvas{display:block;touch-action:none}</style><script>window.DETAIL_SIZE='+str(N)+';window.DETAIL_WORKER='+worker+';const packed="'+sp+'";(async()=>{const a=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));const t=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).text();const elm=document.createElement("script");elm.textContent=t;document.head.append(elm)})().catch(e=>{document.body.dataset.error=e.message;console.error(e)})</script>'
  data=content.encode();assert H(data)==man['expected'][mode],(mode,H(data));frames[mode]=data
 if a.out is not None:
  a.out.mkdir(parents=True)
  for k,b in frames.items():(a.out/f'NativeFixed-Drowned-City-Surface-Forge-{k}.html').write_bytes(b)
 print(json.dumps({k:{'bytes':len(b),'sha':H(b)}for k,b in frames.items()},indent=2))
