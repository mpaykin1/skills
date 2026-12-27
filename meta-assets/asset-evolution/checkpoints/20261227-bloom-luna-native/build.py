import json,gzip,base64,pathlib,hashlib
r=pathlib.Path(__file__).parent
b64=lambda b:base64.b64encode(b).decode()
script=b64(gzip.compress((r/'runtime.js').read_bytes(),9,mtime=0))
license=(r/'source/LICENSE').read_text()+'\n'+'\n'.join(p.name+'\n'+p.read_text() for p in sorted((r/'vendor-licenses').glob('*.txt')))
for mode in ('exact','hair','hair-exact'):
 data=dict(mode=mode,parts=json.loads((r/mode/'parts.json').read_text()),stream=b64((r/mode/'stream.zst').read_bytes()))
 o=r/('Luna-Native-Reference.html' if mode=='exact' else ('Luna-Q16-REJECTED.html' if mode=='hair' else 'Luna-Source-Animated.html'))
 html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><!-- Original Luna design and motion: Pallav Agarwal / Bloom (MIT)\n'+license+'--><style>html,body{margin:0;overflow:hidden;background:#17242b;touch-action:none}canvas{display:block;touch-action:none}</style><script>window.LUNA_DATA='+json.dumps(data,separators=(',',':'))+';let s="'+script+'";(async()=>{const a=Uint8Array.from(atob(s),c=>c.charCodeAt(0));const text=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).text();const q=document.createElement("script");q.textContent=text;document.head.appendChild(q)})().catch(e=>{document.body.dataset.error=e.message;console.error(e)});</script>'
 o.write_text(html);print(o.name,o.stat().st_size,hashlib.sha256(o.read_bytes()).hexdigest())
