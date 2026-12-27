from pathlib import Path
import gzip,base64,hashlib,subprocess,json
p=Path(__file__).resolve().parent
es=p.parent/'monster-atlas-owner-source/w8/tools/esbuild-local/node_modules/esbuild/bin/esbuild'
subprocess.run([str(es),str(p/'entry.mjs'),'--bundle','--minify','--format=iife','--outfile='+str(p/'bundle.js')],check=True)
subprocess.run([str(es),str(p/'worker.mjs'),'--bundle','--minify','--format=iife','--outfile='+str(p/'worker.js')],check=True)
worker=json.dumps((p/'worker.js').read_text())
s=base64.b64encode(gzip.compress((p/'bundle.js').read_bytes(),9,mtime=0)).decode()
for mode,N in [('compact',512),('hq',768)]:
 h='<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>body{margin:0;background:#102033;overflow:hidden;touch-action:none}canvas{display:block;touch-action:none}</style><script>window.DETAIL_SIZE='+str(N)+';window.EXACT_COMPACT='+str(mode=='compact').lower()+';window.DETAIL_WORKER='+worker+';const packed="'+s+'";(async()=>{const a=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));const t=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).text();const elm=document.createElement("script");elm.textContent=t;document.head.append(elm)})().catch(e=>{document.body.dataset.error=e.message;console.error(e)})</script>'
 f=p/('Storm-Tower-'+mode+'.html');f.write_text(h);print(mode,f.stat().st_size,hashlib.sha256(f.read_bytes()).hexdigest())
