from pathlib import Path
import json,gzip,base64,hashlib
P=Path
script=base64.b64encode(gzip.compress(P('bundle.js').read_bytes(),9,mtime=0)).decode()
for mode in ['hq','compact']:
 maps=P('maps-'+mode+'.json').read_text()
 h='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>html,body{margin:0;overflow:hidden;background:#052332;touch-action:none}canvas{display:block;touch-action:none}</style><script>window.SURFACE_MAPS='+maps+';const q="'+script+'";(async()=>{const a=Uint8Array.from(atob(q),c=>c.charCodeAt(0));const text=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).text();const s=document.createElement("script");s.textContent=text;document.head.appendChild(s)})().catch(e=>{document.body.dataset.error=e.message;console.error(e)});</script>'
 p=P('Drowned-City-Surface-Forge-'+mode+'.html');p.write_text(h);print(mode,p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest())
