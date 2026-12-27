import pathlib as p,json,gzip,base64,hashlib
root=p.Path(__file__).resolve().parent.parent
def gz(path):return gzip.compress(path.read_bytes(),9,mtime=0)
def s(b):return base64.b64encode(b).decode()
model='Ironback-Animated-Atlas'
worker=(root/'proc/replay-q16.mjs').read_text().replace('export function generateMaterial','function generateMaterial')+'''
self.onmessage=async e=>{try{const {recipes,seg}=e.data;const data=new Uint8Array(await new Response(new Blob([seg]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());for(let index=0;index<4;index++){const m=generateMaterial(index,recipes,data);self.postMessage({index,...m},[m.albedo.buffer,m.normal.buffer,m.rough.buffer])}self.postMessage({done:true})}catch(err){self.postMessage({error:err.message})}};
'''
geometry=(root/'offline'/f'{model}.zst').read_bytes();js=gz(root/'final-proc'/f'{model}.gltf');script=gz(root/'offline/runtime-zstd.bundle.js');workerzip=gzip.compress(worker.encode(),9,mtime=0);segments=(root/'proc/vessels.q16.deflate').read_bytes()
rec=json.loads((root/'proc/recipes.json').read_text())
data={'geometryZstd':s(geometry),'jsonGz':s(js),'workerGz':s(workerzip),'vessels':s(segments),'recipes':rec}
html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>html,body{margin:0;overflow:hidden;background:#303840;touch-action:none}canvas{display:block;touch-action:none}</style><script>window.EMBEDDED_MODEL='+json.dumps(data,separators=(',',':'))+';let q="'+s(script)+'";(async()=>{const a=Uint8Array.from(atob(q),c=>c.charCodeAt(0));const text=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).text();const script=document.createElement("script");script.textContent=text;document.head.appendChild(script)})().catch(e=>{document.body.dataset.error=e.message;console.error(e)});</script>'
out=root/'offline/Ironback-W8-Zstd.html';out.write_text(html)
receipt={'geometryZstd':len(geometry),'jsonGzip':len(js),'workerGzip':len(workerzip),'vesselDeflate':len(segments),'recipeJson':len(json.dumps(rec,separators=(',',':')).encode()),'engineGzip':len(script),'offlineHtmlBytes':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()}
(root/'offline/size-zstd.json').write_text(json.dumps(receipt,indent=2));print(receipt)
