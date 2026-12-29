"""Rebuild the verified R19 technical candidate from source-only pinned package.
Output must never be written into this source catalog; no owner reference required.
Install exact npm dependencies from this directory (npm ci) before building.
Python 3.12.16 / gzip mtime=0 and esbuild 0.25.12 were used for the verified byte hashes.
"""
import argparse,pathlib,json,hashlib,subprocess,gzip,base64
P=pathlib.Path(__file__).resolve().parent
p=argparse.ArgumentParser();p.add_argument('--output',type=pathlib.Path,required=True);p.add_argument('--esbuild',type=pathlib.Path,default=P/'node_modules/esbuild/bin/esbuild');a=p.parse_args();out=a.output.resolve()
if out==P or P in out.parents or out==P.parent or P.parent in out.parents:raise SystemExit('output must be separate from source catalog')
pins=json.loads((P/'runtime-source-pins.json').read_text());sha=lambda b:hashlib.sha256(b).hexdigest()
for name,digest in pins['sourceSHA256'].items():
 if sha((P/name).read_bytes())!=digest:raise SystemExit('source digest changed: '+name)
if subprocess.check_output([str(a.esbuild.resolve()),'--version']).decode().strip()!='0.25.12':raise SystemExit('wrong esbuild')
if json.loads((P/'node_modules/three/package.json').read_text())['version']!='0.160.0':raise SystemExit('wrong Three.js')
raw=b'\n'.join((P/n).read_bytes() for n in ('entry-head.mjs','art-kit.source.js','entry-tail.mjs'))
x=subprocess.run([str(a.esbuild.resolve()),'--bundle','--minify','--format=iife','--loader=js','--sourcefile=entry.mjs'],cwd=P,input=raw,capture_output=True,check=True).stdout
assert sha(x)==pins['expectedBundleSHA256'],'inflated source bundle mismatch'
pack=base64.b64encode(gzip.compress(x,compresslevel=9,mtime=0));wr=json.loads((P/'wrapper-source.json').read_text());outputs={}
for mode in ('compact','hq'):
 b=wr[mode]['prefix'].encode()+b'const packed="'+pack+b'"'+wr[mode]['suffix'].encode()
 expected=pins['expectedArtifacts'][mode]
 assert len(b)==expected['bytes'] and sha(b)==expected['sha256'],'exact packed artifact mismatch '+mode
 outputs[mode]=b
out.mkdir(parents=True,exist_ok=True)
for mode,b in outputs.items():(out/('R19-Combined-'+mode+'.html')).write_bytes(b)
print(json.dumps({'bundleSHA256':sha(x),'outputs':pins['expectedArtifacts'],'scope':'exact local source rebuild, no owner acceptance'},indent=2))
