from pathlib import Path
import gzip,zlib,hashlib,json,base64,sys,re,struct
P=Path.cwd();runtime=(P/'viewer.js').read_bytes();asset=(P/'IndianHouse-Lossless.glb').read_bytes();body=struct.pack('<4sII',b'IH01',len(asset),len(runtime))+asset+runtime
alpha=''.join(chr(c)for c in range(33,127)if chr(c)not in '"\\<');assert len(alpha)==91
def encode(data):
 b=n=0;out=[]
 for x in data:
  b|=x<<n;n+=8
  if n>13:
   v=b&8191
   if v>88:b>>=13;n-=13
   else:v=b&16383;b>>=14;n-=14
   out.extend((alpha[v%91],alpha[v//91]))
 if n:
  out.append(alpha[b%91])
  if n>7 or b>90:out.append(alpha[b//91])
 return ''.join(out)
def decode(s):
 rev={c:i for i,c in enumerate(alpha)};v=-1;b=n=0;out=bytearray()
 for c in s:
  x=rev[c]
  if v<0:v=x
  else:
   v+=x*91;b|=v<<n;n+=13 if v&8191>88 else 14
   while n>=8:out.append(b&255);b>>=8;n-=8
   v=-1
 if v>=0:out.append((b|v<<n)&255)
 return bytes(out)
base='''<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"><title>IndianHouse1</title><style>
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#252a31;color:#efece7;font:14px system-ui}body{display:grid;grid-template-rows:minmax(0,1fr) auto}canvas{display:block;width:100%;height:100%;min-height:0;touch-action:none}#boot,#error{position:fixed;inset:0;display:grid;place-items:center;padding:2rem;text-align:center;background:#252a31;color:#eee;z-index:10;font:18px system-ui}#error{display:none;z-index:12}footer{padding:7px 10px max(7px,env(safe-area-inset-bottom));background:#171c21;color:#efece7;font:11px system-ui;text-align:center;line-height:1.4}footer a{color:#d8c4a0}#credit{font-weight:600;font-size:13px}#controls{margin-top:4px;display:flex;justify-content:center;gap:5px;flex-wrap:wrap}button{border:1px solid #8c7165a0;background:#242b32;color:#fff;padding:5px 10px;border-radius:5px}
</style></head><body><canvas aria-label="Статическая 3D модель старого индийского дома"></canvas><footer><div id="credit">Indian House Old · bhagathartworks · CC BY 4.0</div><div><a id="author" href="https://sketchfab.com/bhagathartworks">Автор</a> · <a id="source" href="https://sketchfab.com/3d-models/indian-house-old-3beb064c1ae841c5beb556b5aa267036">Оригинал</a> · <a href="https://creativecommons.org/licenses/by/4.0/">Лицензия</a> · Сжатие без потерь · Статическая модель</div><div id="controls"><button id="near">Ближе</button><button id="far">Дальше</button><button id="reset">Камера</button></div></footer><div id="boot" role="status">Загрузка оригинальной модели…<noscript>Нужен JavaScript.</noscript></div><div id="error" role="alert"></div>'''
loader=r'''<script>(function(){
const el=document.getElementById('boot'),err=document.getElementById('error');let ended=false,timer=0;
function fail(e){if(ended)return;ended=true;clearTimeout(timer);el.style.display='none';err.style.display='grid';err.textContent='Не удалось открыть модель: '+String(e&&e.message||e);document.documentElement.dataset.boot='ERROR';window.__assetError=String(e&&e.message||e)}
function poll(){if(ended)return;if(window.__assetError||err.style.display==='grid'){fail(window.__assetError||err.textContent);return}if(window.__assetReady&&window.__assetFrames>0){ended=true;clearTimeout(timer);el.style.display='none';document.documentElement.dataset.boot='READY'}else setTimeout(poll,100)}
const alpha=Array.from({length:94},(_,i)=>String.fromCharCode(i+33)).filter(c=>c!=='"'&&c!=='\\'&&c!=='<').join(''),rev=new Int16Array(128).fill(-1);for(let i=0;i<91;i++)rev[alpha.charCodeAt(i)]=i;
function decode(s){let a=new Uint8Array(Math.ceil(s.length*7/8)),j=0,b=0,n=0,v=-1;for(let c of s){let x=rev[c.charCodeAt(0)];if(x<0||x===undefined)throw Error('packed alphabet');if(v<0)v=x;else{v+=x*91;b|=v<<n;n+=(v&8191)>88?13:14;while(n>=8){a[j++]=b&255;b>>>=8;n-=8}v=-1}}if(v>=0)a[j++]=(b|v<<n)&255;return a.subarray(0,j)}
const crcTable=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);crcTable[i]=c>>>0}
function crc(a){let c=0xffffffff;for(let x of a)c=(c>>>8)^crcTable[(c^x)&255];return(c^0xffffffff)>>>0}window.__assetCRC=crc;
const packed="PACKED";
window.addEventListener('error',e=>{if(!window.__assetReady)fail(e.error||e.message)});window.addEventListener('unhandledrejection',e=>{if(!window.__assetReady)fail(e.reason)});timer=setTimeout(()=>fail('превышено время запуска'),90000);
requestAnimationFrame(()=>setTimeout(async()=>{try{let x=decode(packed);if(x.length!==COMPRESSED||crc(x)!==GZCRC)throw Error('повреждён HTML-файл');let a;if('DecompressionStream'in window&&!location.hash.includes('fallback')){window.__assetDecodeRoute='native-gzip';a=new Uint8Array(await new Response(new Blob([x]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}else{window.__assetDecodeRoute='fflate';a=window.__clayGunzip(x)}if(a.byteLength!==RAW||crc(a)!==RAWCRC)throw Error('неверная распаковка');if(ended)return;el.textContent='Загрузка исходной геометрии…';let h=new DataView(a.buffer,a.byteOffset,a.byteLength);if(a.length<12||h.getUint32(0,true)!==825247817)throw Error('asset envelope');let bl=h.getUint32(4,true),sl=h.getUint32(8,true);if(bl!==3809752||sl<1||12+bl+sl!==a.length)throw Error('asset envelope length');window.__assetBytes=a.buffer.slice(a.byteOffset+12,a.byteOffset+12+bl);let sc=document.createElement('script');sc.textContent=new TextDecoder().decode(a.subarray(12+bl));document.head.appendChild(sc);poll()}catch(e){fail(e)}},0));})();</script>'''
fb=(P/'fallback.js').read_text();license_files=['Three-LICENSE','FFLATE-LICENSE','Meshoptimizer-LICENSE']
notices='\n<!-- Original licensed code notices:\n'+'\n'.join(Path(x).read_text().replace('--','- -')for x in license_files)+'\nIndian House Old by bhagathartworks, CC BY 4.0. https://sketchfab.com/3d-models/indian-house-old-3beb064c1ae841c5beb556b5aa267036 ; https://creativecommons.org/licenses/by/4.0/ . Changes: lossless meshopt transport, parent-group viewer presentation, no source geometry/material/texture changes.\n-->'
def pack(data):
 gz=gzip.compress(data,compresslevel=9,mtime=0);assert gzip.decompress(gz)==data;packed=encode(gz);assert decode(packed)==gz
 l=loader
 for k,v in [('COMPRESSED',len(gz)),('GZCRC',zlib.crc32(gz)),('RAWCRC',zlib.crc32(data)),('RAW',len(data))]:l=l.replace(k,str(v))
 l=l.replace('PACKED',packed)
 out=(base+'<script>'+fb+'</script>'+l+'</body></html>'+notices).encode()
 return out,{'bytes':len(out),'rawEnvelopeBytes':len(data),'runtimeBytes':len(runtime),'assetBytes':len(asset),'gzipBytes':len(gz),'base64AlternativePayloadBytes':len(base64.b64encode(gz)),'base91PayloadBytes':len(packed),'payloadSHA':hashlib.sha256(data).hexdigest(),'sha':hashlib.sha256(out).hexdigest(),'gzipCRC':zlib.crc32(gz),'decodedCRC':zlib.crc32(data)}
out,r=pack(body);assert len(out)<5*1024*1024 and len(out)<json.load(open('pre-raw-pack.json'))['bytes'];r['assetSHA']=hashlib.sha256(asset).hexdigest();r['runtimeSHA']=hashlib.sha256(runtime).hexdigest();r['preRawHTMLBytes']=json.load(open('pre-raw-pack.json'))['bytes']
(P/'IndianHouse1.html').write_bytes(out);Path('pack.json').write_text(json.dumps(r,indent=2));print(r)
# Real inner GLB corrupt: mutate one actual compact GLB stream byte in
# the raw envelope, recompute valid outer CRCs, keep original inner CRC.
i=12+150000;mut=bytearray(body);mut[i]^=1;bad,rb=pack(bytes(mut))
(P/'IndianHouse1-InnerCorrupt.html').write_bytes(bad);Path('negative-inner-receipt.json').write_text(json.dumps({'mutatedEnvelopeOffset':i,'mutatedAssetOffset':i-12,'originalByte':body[i],'mutantByte':mut[i],**rb},indent=2))
# Actual outer transport corruption; no CRC update.
m=re.search(rb'const packed="([^"]+)";',out);assert m
i=m.start(1)+50;bad=bytearray(out);bad[i]=33 if bad[i]!=33 else 34
(P/'IndianHouse1-OuterCorrupt.html').write_bytes(bad);Path('negative-outer-receipt.json').write_text(json.dumps({'mutatedOffset':i,'sha':hashlib.sha256(bad).hexdigest()},indent=2))
