import pathlib,subprocess,gzip,base64,hashlib
p=pathlib.Path('.');entry=p/'city-standalone-entry.mjs';entry.write_text(''.join((p/k).read_text()+'\n' for k in ['city-standalone-head.mjs','art-kit.source.js','city-standalone-tail.mjs']))
es='../w12-recovery/w8/tools/esbuild-local/node_modules/esbuild/bin/esbuild'
subprocess.run([es,str(entry),'--bundle','--minify','--format=iife','--outfile=city-standalone-bundle.js'],check=True)
d=base64.b64encode(gzip.compress((p/'city-standalone-bundle.js').read_bytes(),9,mtime=0)).decode()
h='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;background:#202c35;overflow:hidden}canvas{display:block}</style><script>(async()=>{const bytes=Uint8Array.from(atob("'+d+'"),c=>c.charCodeAt(0));const script=document.createElement("script");script.textContent=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).text();document.head.append(script)})().catch(console.error)</script>'
f=p/'A02-Hill-City-Source-Atlas.html';f.write_text(h);print(f.stat().st_size,hashlib.sha256(f.read_bytes()).hexdigest())
