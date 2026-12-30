from pathlib import Path
import gzip,zlib,hashlib,json,ctypes as C,sys
P=Path.cwd();body=(P/'viewer.js').read_bytes()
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
base='''<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"><title>META AstroReef</title><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#06222d;color:#eee9df;font:14px system-ui;touch-action:none}canvas{display:block;width:100vw;height:100dvh;touch-action:none}#boot,#error{position:fixed;inset:0;display:grid;place-items:center;padding:2rem;text-align:center;background:#092630;color:#bde9e6;z-index:10;font:18px system-ui}#error{display:none;z-index:12}#controls{position:fixed;display:none;left:0;right:0;bottom:max(12px,env(safe-area-inset-bottom));justify-content:center;flex-wrap:wrap;gap:5px;padding:0 7px;pointer-events:none;z-index:4}button{pointer-events:auto;border:1px solid #5bbac0a0;background:#092b32dd;color:#ead6c6;border-radius:6px;padding:8px 10px;font:12px system-ui}button.active{background:#17616b;color:#fff4da}#title{position:absolute;left:12px;top:max(9px,env(safe-area-inset-top));font:11px system-ui;letter-spacing:.13em;opacity:.75;pointer-events:none}</style></head><body><canvas aria-label="Живой мягкий коралл"></canvas><div id="title">META · ASTROBOTANY</div><div id="status" style="position:absolute;left:12px;top:32px;z-index:4;color:#b6d4cb;font:12px system-ui;pointer-events:none"></div><div id="controls"><button data-variant="0" class="active">Гвоздика</button><button data-variant="1">Веер</button><button id="seed">Seed</button><button data-lod="0">HQ</button><button data-lod="1" class="active">LOD 1</button><button data-lod="2">LOD 2</button><button id="auto">AUTO</button><button id="pulse">Пульс</button><button id="reset">Камера</button><button id="pause">Ⅱ</button></div><div id="boot" role="status">Создание живого коралла…<noscript>Для 3D нужен JavaScript.</noscript></div><div id="error" role="alert"></div>'''
loader=r'''<script>(function(){
const el=document.getElementById('boot'),err=document.getElementById('error');let ended=false,timer=0;
function fail(e){if(ended)return;ended=true;clearTimeout(timer);el.style.display='none';err.style.display='grid';err.textContent='Не удалось открыть модель: '+String(e&&e.message||e);document.documentElement.dataset.boot='ERROR';window.__multiFailure=String(e&&e.message||e)}
function poll(){if(ended)return;if(window.__multiFailure||err.style.display==='grid'){fail(window.__multiFailure||err.textContent);return}if(window.__multiReady&&window.__frames>0){ended=true;clearTimeout(timer);el.style.display='none';document.documentElement.dataset.boot='READY'}else setTimeout(poll,100)}
const alpha=Array.from({length:94},(_,i)=>String.fromCharCode(i+33)).filter(c=>c!=='"'&&c!=='\\'&&c!=='<').join(''),rev=new Int16Array(128).fill(-1);for(let i=0;i<91;i++)rev[alpha.charCodeAt(i)]=i;
function decode(s){let a=new Uint8Array(Math.ceil(s.length*7/8)),j=0,b=0,n=0,v=-1;for(let c of s){let x=rev[c.charCodeAt(0)];if(x<0||x===undefined)throw Error('packed alphabet');if(v<0)v=x;else{v+=x*91;b|=v<<n;n+=(v&8191)>88?13:14;while(n>=8){a[j++]=b&255;b>>>=8;n-=8}v=-1}}if(v>=0)a[j++]=(b|v<<n)&255;return a.subarray(0,j)}
function crc(a){let c=0xffffffff;for(let x of a){c^=x;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
const packed="PACKED";
window.addEventListener('error',e=>{if(!window.__multiReady)fail(e.error||e.message)});window.addEventListener('unhandledrejection',e=>{if(!window.__multiReady)fail(e.reason)});timer=setTimeout(()=>fail('превышено время запуска'),90000);
requestAnimationFrame(()=>setTimeout(async()=>{try{let x=decode(packed);if(x.length!==COMPRESSED||crc(x)!==GZCRC)throw Error('повреждён HTML-файл');let a;if('DecompressionStream'in window&&!location.hash.includes('fallback'))a=new Uint8Array(await new Response(new Blob([x]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());else a=window.__clayGunzip(x);if(a.byteLength!==RAW||crc(a)!==RAWCRC)throw Error('неверная распаковка');if(ended)return;el.textContent='Выращивание коралла и полипов…';let sc=document.createElement('script');sc.textContent=new TextDecoder().decode(a);document.head.appendChild(sc);poll()}catch(e){fail(e)}},0));})();</script>'''
# Replace longer placeholders first, payload last to prevent accidental token collisions.
for k,v in [('COMPRESSED',len(gz)),('GZCRC',zlib.crc32(gz)),('RAWCRC',zlib.crc32(body)),('RAW',len(body))]:loader=loader.replace(k,str(v))
loader=loader.replace('PACKED',packed)
fb=(P/'fallback.js').read_text()
license_files=['Three-LICENSE','FFLATE-LICENSE','LICENSE','THIRD_PARTY.md']
notices='\n<!-- Original licensed code notices:\n'+'\n'.join(Path(x).read_text().replace('--','- -')for x in license_files)+'\nOriginal owner ABYSS GLOW whale skeleton GLB embedded byte-identically; private authorized asset, not redistributed as public source. Original new coral geometry generated from pinned MIT source and host topology/attachment adaptation. fflate MIT fallback.\n-->'
base=base.replace('META · ASTROBOTANY','META · '+sys.argv[1]);data=(base+'<script>'+fb+'</script>'+loader+'</body></html>'+notices).encode()
(P/(sys.argv[1]+'.html')).write_bytes(data);r={'bytes':len(data),'bundleBytes':len(body),'gzipBytes':len(gz),'payloadSHA':hashlib.sha256(body).hexdigest(),'sha':hashlib.sha256(data).hexdigest(),'gzipCRC':zlib.crc32(gz),'decodedCRC':zlib.crc32(body)};Path(sys.argv[1]+'-pack.json').write_text(json.dumps(r,indent=2));print(r,flush=True)
