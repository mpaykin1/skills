from pathlib import Path
import gzip,base64,hashlib,subprocess,json
p=Path(__file__).resolve().parent
es=p.parent/'w12-recovery/w8/tools/esbuild-local/node_modules/esbuild/bin/esbuild'
(p/'entry.mjs').write_text(''.join((p/k).read_text()+'\n' for k in ['entry-head.mjs','art-kit.source.js','entry-tail.mjs']))
for n in ['entry','worker']:subprocess.run([str(es),str(p/(n+'.mjs')),'--bundle','--minify','--format=iife','--outfile='+str(p/(n+'.js'))],check=True)
s=base64.b64encode(gzip.compress((p/'entry.js').read_bytes(),9,mtime=0)).decode()
worker=json.dumps((p/'worker.js').read_text())
for mode,N in [('compact',768),('hq',768)]:
 h='<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>body{margin:0;background:#20292d;overflow:hidden;touch-action:none}canvas{display:block;touch-action:none}</style><script>window.DETAIL_SIZE='+str(N)+';window.COMPACT='+str(mode=='compact').lower()+';window.WORKER='+worker+';const packed="'+s+'";(async()=>{const a=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));const t=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).text();const elm=document.createElement("script");elm.textContent=t;document.head.append(elm)})().catch(e=>{console.error(e);document.body.dataset.error=e.message})</script>'
 f=p/('A02-Tram-STD03-'+mode+'.html');f.write_text(h);print(mode,f.stat().st_size,hashlib.sha256(f.read_bytes()).hexdigest())
