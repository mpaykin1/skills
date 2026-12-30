from pathlib import Path
import subprocess,hashlib,gzip,base64,json
p=Path(__file__).resolve().parent
subprocess.run(['python',str(p/'patch-stage.py')],cwd=p,check=True)
es=p/'deps/esbuild-bin/package/bin/esbuild';three=p/'deps/three/package/build/three.module.js'
for f,out in [('app-pilot.mjs','bundle-pilot.js'),('app-baseline.mjs','bundle-baseline.js')]:
 subprocess.run([str(es),str(p/f),'--bundle','--alias:three='+str(three),'--minify','--format=iife','--legal-comments=inline','--outfile='+str(p/'results'/out)],check=True)
title='Wild Spiral — Material Studies'
license=(p/'upstream/LICENSE').read_text()+'\nThird-party Three.js:\n'+(p/'deps/three/package/LICENSE').read_text()
assert '-->' not in license
prefix='<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>'+title+'</title><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#a3b17e;touch-action:none}canvas{display:block;width:100%;height:100%;touch-action:none}</style></head><body><!-- '+license+' --><canvas id=scene></canvas>'
suffix='</body></html>'
sha=lambda b:hashlib.sha256(b).hexdigest()
pilot=(p/'results/bundle-pilot.js').read_bytes();baseline=(p/'results/bundle-baseline.js').read_bytes()
assert b'</script' not in pilot.lower() and b'</script' not in baseline.lower()
for mode,b in [('HQ',pilot),('Source-Baseline',baseline)]:
 f=p/'results'/('Wild-Spiral-'+mode+'.html');f.write_bytes((prefix+'<script>').encode()+b+('</script>'+suffix).encode())
packed=gzip.compress(pilot,compresslevel=9,mtime=0);assert gzip.decompress(packed)==pilot
loader='<script>const packed="'+base64.b64encode(packed).decode()+'";(async()=>{if(typeof DecompressionStream!=="function")throw Error("This browser cannot decode the standalone compact file; open the HQ edition.");const a=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));const bytes=new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());if(bytes.length!=='+str(len(pilot))+')throw Error("Corrupt standalone bundle");const s=document.createElement("script");s.textContent=new TextDecoder().decode(bytes);document.head.append(s)})().catch(e=>{document.body.dataset.error=e.message;document.body.textContent=e.message;console.error(e)})</script>'
f=p/'results/Wild-Spiral-Compact.html';f.write_text(prefix+loader+suffix)
proof={'pilotBundleBytes':len(pilot),'pilotBundleSHA256':sha(pilot),'baselineBundleSHA256':sha(baseline),'packedGzipBytes':len(packed),'packedGzipSHA256':sha(packed),'decompressedByteExact':True,'files':{}}
for f in (p/'results').glob('*.html'):proof['files'][f.name]={'bytes':f.stat().st_size,'sha256':sha(f.read_bytes())}
(p/'results/build-proof.json').write_text(json.dumps(proof,indent=2)+'\n');print(proof)
