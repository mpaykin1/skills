from pathlib import Path
import gzip,hashlib,json,base64,os
r=Path(__file__).resolve().parent;old=Path(os.environ['IVW_R4_SOURCE']).resolve();three=Path(os.environ['THREE_JS']).read_bytes();assert hashlib.sha256(three).hexdigest()=='170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa';z=gzip.compress(three,compresslevel=9,mtime=0);alphabet=''.join(chr(i) for i in range(33,127) if chr(i) not in '<\\"');assert len(alphabet)==91

def encode(a):
 b=0;n=0;out=[]
 for c in a:
  b|=c<<n;n+=8
  if n>13:
   v=b&8191
   if v>88:b>>=13;n-=13
   else:v=b&16383;b>>=14;n-=14
   out.extend((alphabet[v%91],alphabet[v//91]))
 if n:
  out.append(alphabet[b%91])
  if n>7 or b>90:out.append(alphabet[b//91])
 return ''.join(out)
def decode(txt):
 a=[];v=-1;b=n=0
 for c in txt:
  x=alphabet.index(c)
  if v<0:v=x;continue
  v+=x*91;b|=v<<n;n+=13 if v&8191>88 else 14
  while n>7:a.append(b&255);b>>=8;n-=8
  v=-1
 if v>=0:a.append((b|v<<n)&255)
 return bytes(a)
enc=encode(z);assert decode(enc)==z and gzip.decompress(z)==three
license='''MIT InfiniteGarden code math derived from matbcontrol / InfiniteGarden commit 4167853c7f426b74feb8c0b3e60aa8f3cf36f271 (no original Unity game level/assets used). Copyright (c) 2026 matbcontrol. Full MIT license:\n'''+(old/'LICENSE-InfiniteGarden').read_text()+'\n\nThree.js r160 full MIT license:\n'+(old/'LICENSE-Three').read_text(); assert '-->' not in license
head='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,height=device-height,initial-scale=1,user-scalable=no"><title>Сложенная обсерватория — смена гравитации</title><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#b6d0d3}canvas{display:block;width:100%;height:100%;touch-action:none}#failure{position:fixed;inset:0;display:none;align-items:center;justify-content:center;padding:20px;color:#102d42;font:14px system-ui}</style></head><body><canvas id="view" aria-label="Бесконечная трехмерная обсерватория"></canvas><div id="failure" role="alert"></div><!-- '+license+' -->'
code='\n'.join((old/n).read_text() for n in ['world-core-r2.js','render-shaders.js','geometry-render.js'])+'\n'+(r/'gravity-core.js').read_text();s=(r/'runtime-gravity-r7.js').read_text().replace('ENGINE_ALPHABET',json.dumps(alphabet)).replace('ENGINE_BYTES',str(len(z))).replace('LIGHT_BYTES',json.dumps(base64.b64encode((old/'static-light-r2.bin').read_bytes()).decode('ascii')));assert '</script' not in code and '</script' not in s
out=(head+'<script type="application/octet-stream" id="engine">'+enc+'</script><script>'+code+'\n'+s+'</script></body></html>').encode();p=r/'Folded-Observatory-Gravity-R7.html';p.open('xb').write(out);rec={'htmlBytes':len(out),'htmlSHA256':hashlib.sha256(out).hexdigest(),'engineSourceSHA256':hashlib.sha256(three).hexdigest(),'engineRawBytes':len(three),'engineGzipBytes':len(z),'originalProceduralGeometry':True,'noHiddenRuntimeNetwork':True,'lightBytes':(old/'static-light-r2.bin').stat().st_size,'runtime': 'Same R4 source geometry and shading, actual camera-capsule fixed 60Hz gravity route between two orthogonal source faces, no portal or humanoid'};(r/'build-receipt-gravity-r7.json').open('x').write(json.dumps(rec,indent=2));print(rec)
