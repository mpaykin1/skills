from pathlib import Path
import gzip,base64,hashlib,subprocess,json,os
p=Path(__file__).resolve().parent
es=p.parent/'w12-recovery/w8/tools/esbuild-local/node_modules/esbuild/bin/esbuild'
# donor file unmodified from R4.
(p/'entry.mjs').write_text(''.join((p/k).read_text()+'\n' for k in ['preview.mjs','art-kit.source.js','preview-tail.mjs']))
subprocess.run([str(es),str(p/'entry.mjs'),'--bundle','--alias:three='+str(p.parent/'fast-playgama/abyss/abyss-1505-lossless-exact/vendor/three/build/three.module.js'),'--minify','--format=iife','--outfile='+str(p/'bundle.js')],check=True)
packed=base64.b64encode(gzip.compress((p/'bundle.js').read_bytes(),9,mtime=0)).decode()
for mode in ['hq','compact']:
 h='<!DOCTYPE html><html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>body{margin:0;background:#394149;overflow:hidden;touch-action:none}canvas{display:block;touch-action:none}</style><body><script>window.QUALITY='+json.dumps(mode)+';const packed="'+packed+'";(async()=>{const a=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));const t=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).text();const s=document.createElement("script");s.textContent=t;document.head.append(s)})().catch(e=>{document.body.dataset.error=e.message;console.error(e)})</script></body></html>'
 f=p/('A02-Clock-'+mode+'.html');f.write_text(h);print(mode,f.stat().st_size,hashlib.sha256(f.read_bytes()).hexdigest())
