from pathlib import Path
import json,re,gzip,base64,sys
p=Path(__file__).resolve().parents[1]
tech=(p/'demo.html').read_text(encoding='utf-8')
def get(id):
 m=re.search(r'<script type="text/plain" id="'+id+r'">(.*?)</script>',tech,re.S);assert m,id;return m[1]
s=(p/'assets/generate_mourner.js').read_text(encoding='utf-8')+'\n'+(p/'assets/mourner-scene.mjs').read_text(encoding='utf-8')
native=p/'assets/native-runtime.mjs'
use_native=native.exists() and '--three-renderer' not in sys.argv
payload={'three-source':native.read_text(encoding='utf-8') if use_native else get('three-source'),'meta-source':get('meta-source'),'mourner-topology':(p/'assets/mourner.topology.json').read_text(encoding='utf-8'),'entry':s}
header='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>Living Ink — Compact</title><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;height:100dvh;overflow:hidden;background:#c9c9c7;touch-action:none;overscroll-behavior:none}canvas{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}#error{position:fixed;inset:0;display:none;place-items:center;padding:24px;font:14px monospace;color:#202020}</style></head><body><canvas></canvas><div id="error"></div>'
packed=base64.b64encode(gzip.compress(json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=9,mtime=0)).decode()
loader="""<script type="module">
try{
 const raw=Uint8Array.from(atob(document.getElementById('payload').textContent.trim()),c=>c.charCodeAt(0));
 const unpacked=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
 const p=JSON.parse(unpacked);
 for(const id of ['three-source','meta-source','mourner-topology']){const el=document.createElement('script');el.type='text/plain';el.id=id;el.textContent=p[id];document.body.appendChild(el);}
 const url=URL.createObjectURL(new Blob([p.entry],{type:'text/javascript'}));
 try{await import(url);}finally{URL.revokeObjectURL(url);}
}catch(e){const el=document.getElementById('error');el.textContent='Ошибка запуска: '+e.message;el.style.display='grid';throw e;}
</script></body></html>"""
html=header+'<script type="text/plain" id="payload">'+packed+'</script>'+loader
(p/'art-demo.html').write_text(html,encoding='utf-8')
print('COMPACT_BYTES',len(html.encode('utf-8')))
