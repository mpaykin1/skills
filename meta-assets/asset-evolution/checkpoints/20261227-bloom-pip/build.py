import json,base64,gzip,hashlib,sys
from pathlib import Path
d=Path(sys.argv[1] if len(sys.argv)>1 else 'quantized')
b=(d/'Pip.zst').read_bytes();code=Path('bundle.js').read_bytes()
data={'geometry':base64.b64encode(b).decode(),'json':json.load(open(d/'Pip.gltf'))}
gz=base64.b64encode(gzip.compress(code,9)).decode()
f=Path('Bloom-Pip-Animated-Optimized.html')
s='<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>html,body{margin:0;overflow:hidden;background:#303840}canvas{width:100%;height:100%;touch-action:none;display:block}</style></head><body><script>window.EMBEDDED_MODEL='+json.dumps(data,separators=(',',':'))+';const gz="'+gz+'";(async()=>{const a=Uint8Array.from(atob(gz),x=>x.charCodeAt(0));const js=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).text();const tag=document.createElement("script");tag.textContent=js;document.body.appendChild(tag)})();</script></body></html>'
s=s.replace('<head>','<head><!-- Bloom: Woolen World source artwork and pose library\n'+Path('source/LICENSE').read_text()+'\n-->');f.write_text(s);print('HTML',f.stat().st_size,'SHA',hashlib.sha256(f.read_bytes()).hexdigest(),'zstd',len(b),'code gz',len(gzip.compress(code,9)))
