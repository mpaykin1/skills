import pathlib as p,json,gzip,base64,hashlib,zstandard,sys
root=p.Path(__file__).resolve().parent.parent
def gz(path):return gzip.compress(path.read_bytes(),9,mtime=0)
def s(b):return base64.b64encode(b).decode()
name=sys.argv[1] if len(sys.argv)>1 else 'Ironback';assert name in ('Ironback','Needlewing','Crownback','Reedclaw');model=name+'-Animated-Atlas'
worker=(root/'../w8/proc/replay-q16.mjs').read_text().replace('export function generateMaterial','function generateMaterial')+'''
self.onmessage=async e=>{try{const {recipes,seg}=e.data;const data=new Uint8Array(await new Response(new Blob([seg]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());for(let index=0;index<4;index++){const m=generateMaterial(index,recipes,data);self.postMessage({index,...m},[m.albedo.buffer,m.normal.buffer,m.rough.buffer])}self.postMessage({done:true})}catch(err){self.postMessage({error:err.message})}};
'''
horn=(root/'../w9/generate_horn.mjs').read_text().replace('export function ','function ')+'''
async function dec(b){return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}
self.onmessage=async e=>{try{const t=performance.now();const [a,b]=await Promise.all([dec(e.data.spec),dec(e.data.map)]);const r=decodeFullMapping(b,JSON.parse(new TextDecoder().decode(a)));self.postMessage({a:r,ms:performance.now()-t},Object.values(r).map(v=>v.buffer))}catch(err){self.postMessage({error:err.message})}};
'''
scute=(root/'../w10/generate_scute.mjs').read_text().replace('export function ','function ')+"""
async function dec(b){return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}
self.onmessage=async e=>{try{const t=performance.now();const [a,b]=await Promise.all([dec(e.data.spec),dec(e.data.map)]);const r=decodeMapping(b,decodeSpec(a));self.postMessage({a:r,ms:performance.now()-t},Object.values(r).map(v=>v.buffer))}catch(err){self.postMessage({error:err.message})}};
"""
scutezip=gzip.compress(scute.encode(),9,mtime=0);scuteSpec=(root/'../w10/recipes'/f'{name}.scute.deflate').read_bytes();scuteMap=(root/'../w10/recipes'/f'{name}.scute-map.deflate').read_bytes()
hide=(root/'../w12/source-tables.mjs').read_text().replace('export const ','const ')+(root/'../w12/generate_hide.mjs').read_text().replace("import {SECTIONS,FACE} from './source-tables.mjs';","").replace('export function ','function ').replace('export const ','const ')+'''
async function dec(b){return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())};
self.onmessage=async e=>{try{const t=performance.now();const s=await dec(e.data.spec),m=new Uint8Array(e.data.map);const a=decodeMapping(m,JSON.parse(new TextDecoder().decode(s)));self.postMessage({a,ms:performance.now()-t},Object.values(a).map(v=>v.buffer))}catch(err){self.postMessage({error:err.message})}};
'''
hidezip=gzip.compress(hide.encode(),9,mtime=0);hideSpec=(root/'../w12/recipes'/f'{name}.hide.deflate').read_bytes();hideMap=(root/'../w12/recipes'/f'{name}.hide-map.zst').read_bytes()
sail=(root/'source-tables.mjs').read_text().replace('export const ','const ')+(root/'generate_sail.mjs').read_text().replace("import {SECTIONS} from './source-tables.mjs';",'').replace('export function ','function ')+"""
async function dec(b){return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())};
self.onmessage=async e=>{try{const t=performance.now(),spec=JSON.parse(new TextDecoder().decode(await dec(e.data.spec))),a=decodeSail(new Uint8Array(e.data.map),spec);self.postMessage({a,ms:performance.now()-t},Object.values(a).map(v=>v.buffer))}catch(err){self.postMessage({error:err.message})}};
"""
sailzip=gzip.compress(sail.encode(),9,mtime=0);sailSpec=(root/'recipes'/f'{name}.sail.deflate').read_bytes();sailMap=(root/'recipes'/f'{name}.sail-map.zst').read_bytes()
morph=(root/'morph_predict.mjs').read_text().replace('export const ','const ').replace('export function ','function ')+"""
async function dec(b){return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())};
self.onmessage=async e=>{try{const t=performance.now(),spec=JSON.parse(new TextDecoder().decode(await dec(e.data.spec))),arrays=decodeMorphSet(new Uint8Array(e.data.map),spec,new Uint32Array(e.data.mapping));self.postMessage({arrays,ms:performance.now()-t},arrays.map(x=>x.buffer))}catch(err){self.postMessage({error:err.message})}};
"""
morphzip=gzip.compress(morph.encode(),9,mtime=0);morphSpec=(root/'recipes'/f'{name}.morph.deflate').read_bytes();morphMap=(root/'recipes'/f'{name}.morph-map.zst').read_bytes()
geometry=zstandard.ZstdCompressor(level=19).compress((root/'proc-models/geometry'/f'{model}.bin').read_bytes());js=gz(root/'proc-models'/f'{model}.gltf');script=gz(root/'offline/runtime.bundle.js');workerzip=gzip.compress(worker.encode(),9,mtime=0);hornzip=gzip.compress(horn.encode(),9,mtime=0);segments=(root/'../w8/proc/vessels.q16.deflate').read_bytes()
recipe=(root/'../w9/recipes-q13'/f'{name}.recipe.deflate').read_bytes();mapping=(root/'../w9/recipes-q13'/f'{name}.map.deflate').read_bytes();rec=json.loads((root/'../w8/proc/recipes.json').read_text())
data={'geometryZstd':s(geometry),'jsonGz':s(js),'workerGz':s(workerzip),'hornWorkerGz':s(hornzip),'hornSpec':s(recipe),'hornMap':s(mapping),'vessels':s(segments),'recipes':rec,'scuteWorkerGz':s(scutezip),'scuteSpec':s(scuteSpec),'scuteMap':s(scuteMap),'hideWorkerGz':s(hidezip),'hideSpec':s(hideSpec),'hideMap':s(hideMap),'sailWorkerGz':s(sailzip),'sailSpec':s(sailSpec),'sailMap':s(sailMap),'morphWorkerGz':s(morphzip),'morphSpec':s(morphSpec),'morphMap':s(morphMap)}
html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>html,body{margin:0;overflow:hidden;background:#303840;touch-action:none}canvas{display:block;touch-action:none}</style><script>window.EMBEDDED_MODEL='+json.dumps(data,separators=(',',':'))+';let q="'+s(script)+'";(async()=>{const a=Uint8Array.from(atob(q),c=>c.charCodeAt(0));const text=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).text();const script=document.createElement("script");script.textContent=text;document.head.appendChild(script)})().catch(e=>{document.body.dataset.error=e.message;console.error(e)});</script>'
out=root/'offline'/f'{name}-W13-Exact-Sail-Morphs.html';out.write_text(html)
receipt={'morphWorkerGzip':len(morphzip),'morphSpec':len(morphSpec),'morphMap':len(morphMap),'sailWorkerGzip':len(sailzip),'sailSpec':len(sailSpec),'sailMap':len(sailMap),'hideWorkerGzip':len(hidezip),'hideSpec':len(hideSpec),'hideMap':len(hideMap),'scuteWorkerGzip':len(scutezip),'scuteSpec':len(scuteSpec),'scuteMap':len(scuteMap),'geometryZstd':len(geometry),'jsonGzip':len(js),'workerGzip':len(workerzip),'hornWorkerGzip':len(hornzip),'hornRecipe':len(recipe),'hornMapping':len(mapping),'vesselDeflate':len(segments),'recipeJson':len(json.dumps(rec,separators=(',',':')).encode()),'engineGzip':len(script),'offlineHtmlBytes':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()}
(root/'offline'/f'{name}-size.json').write_text(json.dumps(receipt,indent=2));print(receipt)
