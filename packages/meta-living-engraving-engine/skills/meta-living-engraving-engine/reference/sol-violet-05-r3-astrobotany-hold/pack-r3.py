from pathlib import Path
import gzip,zlib,hashlib,json,ctypes as C,sys
P=Path.cwd()
original=(P/'original/Violet-Forest-HQ.html').read_text()
assert hashlib.sha256(original.encode()).hexdigest()=='5a05ee4b8162f3cc766d79580009f18c0e070416f7a054966d5ede9bfe2fb7ab'
payload=original.split('<script>',1)[1].rsplit('</script>',1)[0]
scene=(P/'original/scene.js').read_text()
assert scene in payload
bridge=(P/'bridge-runtime.js').read_text()
mode='true' if sys.argv[1]=='VioletForest3' else 'false'
payload=payload.replace(scene,'window.VIOLET_COMPACT='+mode+';\n'+bridge+'\n'+scene+'\nwindow.__multiReady=!!(window.violetForest&&window.violetForest.frames>0);window.__frames=window.violetForest?.frames||0;',1)
body=payload.encode()

gz=gzip.compress(body,compresslevel=9,mtime=0)
assert gzip.decompress(gz)==body
alpha=''.join(chr(c)for c in range(33,127)if chr(c)not in '"\\<');assert len(alpha)==91
b=n=0;out=[]
for x in gz:
 b|=x<<n;n+=8
 if n>13:
  v=b&8191
  if v>88:b>>=13;n-=13
  else:v=b&16383;b>>=14;n-=14
  out.extend((alpha[v%91],alpha[v//91]))
if n:
 out.append(alpha[b%91])
 if n>7 or b>90:out.append(alpha[b//91])
packed=''.join(out)
original=(P/'original/Violet-Forest-HQ.html').read_text()
originalHead=original.split('<script>',1)[0]
base=originalHead.replace('Violet · Переплетённый лес','Violet · Лес R3')
base=base.replace('</style>','#boot,#error{position:fixed;inset:0;display:grid;place-items:center;padding:2rem;text-align:center;background:#171a24;color:#d9eee3;z-index:10;font:18px system-ui}#error{display:none;z-index:12}</style>')
base+='<div id="boot" role="status">Загрузка леса…<noscript>Для 3D нужен JavaScript.</noscript></div><div id="error" role="alert"></div>'
loader=r'''<script>(function(){
const el=document.getElementById('boot'),err=document.getElementById('error');let ended=false,timer=0;
function fail(e){if(ended)return;ended=true;clearTimeout(timer);el.style.display='none';err.style.display='grid';err.textContent='Не удалось открыть модель: '+String(e&&e.message||e);document.documentElement.dataset.boot='ERROR';window.__multiFailure=String(e&&e.message||e)}
function poll(){if(ended)return;if(window.__multiFailure||err.style.display==='grid'){fail(window.__multiFailure||err.textContent);return}if(window.__multiReady&&window.__frames>0){ended=true;clearTimeout(timer);el.style.display='none';document.documentElement.dataset.boot='READY'}else setTimeout(poll,100)}
const alpha=Array.from({length:94},(_,i)=>String.fromCharCode(i+33)).filter(c=>c!=='"'&&c!=='\\'&&c!=='<').join(''),rev=new Int16Array(128).fill(-1);for(let i=0;i<91;i++)rev[alpha.charCodeAt(i)]=i;
function decode(s){let a=new Uint8Array(Math.ceil(s.length*7/8)),j=0,b=0,n=0,v=-1;for(let c of s){let x=rev[c.charCodeAt(0)];if(x<0||x===undefined)throw Error('packed alphabet');if(v<0)v=x;else{v+=x*91;b|=v<<n;n+=(v&8191)>88?13:14;while(n>=8){a[j++]=b&255;b>>>=8;n-=8}v=-1}}if(v>=0)a[j++]=(b|v<<n)&255;return a.subarray(0,j)}
function crc(a){let c=0xffffffff;for(let x of a){c^=x;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
const packed="PACKED";
window.addEventListener('error',e=>{if(!window.__multiReady)fail(e.error||e.message)});window.addEventListener('unhandledrejection',e=>{if(!window.__multiReady)fail(e.reason)});timer=setTimeout(()=>fail('превышено время запуска'),90000);
requestAnimationFrame(()=>setTimeout(async()=>{try{let x=decode(packed);if(x.length!==COMPRESSED||crc(x)!==GZCRC)throw Error('повреждён HTML-файл');let a;if('DecompressionStream'in window&&!location.hash.includes('fallback'))a=new Uint8Array(await new Response(new Blob([x]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());else a=window.__clayGunzip(x);if(a.byteLength!==RAW||crc(a)!==RAWCRC)throw Error('неверная распаковка');if(ended)return;el.textContent='Создание новой анатомии…';let sc=document.createElement('script');sc.textContent=new TextDecoder().decode(a);document.head.appendChild(sc);poll()}catch(e){fail(e)}},0));})();</script>'''
# Replace longer placeholders first, payload last to prevent accidental token collisions.
for k,v in [('COMPRESSED',len(gz)),('GZCRC',zlib.crc32(gz)),('RAWCRC',zlib.crc32(body)),('RAW',len(body))]:loader=loader.replace(k,str(v))
loader=loader.replace('PACKED',packed)
fb=(P/'fallback.js').read_text()
license_files=['Three-LICENSE','FFLATE-LICENSE','Astrobotany-LICENSE','Astrobotany-THIRD_PARTY.md','Bloodshot-LICENSE']
notices='\n<!-- Original licensed code notices:\n'+'\n'.join(Path(x).read_text().replace('--','- -')for x in license_files)+'\nfflate MIT and meshoptimizer MIT (Copyright 2016-2022 Arseny Kapoulkine), embedded decoder from Three.js. Original Astrobotany Grove model supplied by owner, not redistributed as public source.\n-->'
data=(base+'<script>'+fb+'</script>'+loader+'</body></html>'+notices).encode()
(P/(sys.argv[1]+'.html')).write_bytes(data);r={'bytes':len(data),'bundleBytes':len(body),'gzipBytes':len(gz),'payloadSHA':hashlib.sha256(body).hexdigest(),'sha':hashlib.sha256(data).hexdigest(),'gzipCRC':zlib.crc32(gz),'decodedCRC':zlib.crc32(body)};Path(sys.argv[1]+'-pack.json').write_text(json.dumps(r,indent=2));print(r,flush=True)
