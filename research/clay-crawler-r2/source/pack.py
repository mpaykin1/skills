from pathlib import Path
import gzip,zlib,hashlib,json,sys,os
P=Path.cwd();body=(P/'viewer.js').read_bytes()
# Optional exact offline Blood candidate, compare full standalone HTML sizes.
sys.path.insert(0,str(P.parent/'blood-atlas-pilot'))
from pack_compare import select,exact_gzip
python_gz=gzip.compress(body,compresslevel=9,mtime=0)
blood_gz,blood_receipt=select(body,str(P.parent/'blood-atlas-pilot/atlas'),9)
alpha=''.join(chr(c)for c in range(33,127)if chr(c)not in '"\\<');assert len(alpha)==91
def pack91(gz):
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
 return ''.join(out)
base='''<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"><title>Clay Morph</title><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#171419;color:#eee9df;font:14px system-ui;touch-action:none}canvas{display:block;width:100vw;height:100dvh;touch-action:none}#boot,#error{position:fixed;inset:0;display:grid;place-items:center;padding:2rem;text-align:center;background:#211a1a;color:#e6c6a0;z-index:10;font:18px system-ui}#error{display:none;z-index:12}#controls{position:fixed;display:none;left:0;right:0;bottom:max(12px,env(safe-area-inset-bottom));justify-content:center;flex-wrap:wrap;gap:5px;padding:0 7px;pointer-events:none;z-index:4}button{pointer-events:auto;border:1px solid #8c7165a0;background:#261e20cc;color:#ead6c6;border-radius:6px;padding:8px 10px;font:12px system-ui}button.active{background:#845a42;color:#fff4da}#title{position:absolute;left:12px;top:max(9px,env(safe-area-inset-top));font:11px system-ui;letter-spacing:.13em;opacity:.75;pointer-events:none}</style></head><body><canvas aria-label="Анимированный монстр"></canvas><div id="title">CLAY MORPH · LIVING SCULPTURE</div><div id="controls"><button data-count="4" class="active">4 ноги</button><button data-count="6">6 ног</button><button data-action="idle">Стойка</button><button data-action="walk" class="active">Ходьба</button><button data-action="run">Бег</button><button data-action="attack">Атака</button><button data-action="jump">Прыжок</button><button id="prints" class="active">Отпечатки</button><button id="reset">Камера</button><button id="pause">Ⅱ</button></div><div id="boot" role="status">Загрузка исходного монстра…<noscript>Для 3D нужен JavaScript.</noscript></div><div id="error" role="alert"></div>'''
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
fb=(P/'fallback.js').read_text()
license_files=['Three-LICENSE','FFLATE-LICENSE','../clay-volume-r3/upstream/LICENSE','../clay-volume-r3/upstream/fnl/LICENSE']
notices='\n<!-- Original licensed code notices:\n'+'\n'.join(Path(x).read_text().replace('--','- -')for x in license_files)+'\nOriginal owner Clay Volume 3 source with Claymation MIT and FastNoiseLite MIT notices; source geometry remains in prior original.\n-->'
def envelope(gz):
 assert exact_gzip(gz,body)
 code=loader
 for k,v in [('COMPRESSED',len(gz)),('GZCRC',zlib.crc32(gz)),('RAWCRC',zlib.crc32(body)),('RAW',len(body))]:code=code.replace(k,str(v))
 code=code.replace('PACKED',pack91(gz))
 return (base+'<script>'+fb+'</script>'+code+'</body></html>'+notices).encode()
p_data=envelope(python_gz);b_data=envelope(blood_gz)
choose=blood_receipt['selected']=='blood' and len(b_data)<len(p_data)
data=b_data if choose else p_data;gz=blood_gz if choose else python_gz
(P/'ClayCrawler2.html').write_bytes(data)
r={'bytes':len(data),'bundleBytes':len(body),'gzipBytes':len(gz),'payloadSHA':hashlib.sha256(body).hexdigest(),'sha':hashlib.sha256(data).hexdigest(),'gzipCRC':zlib.crc32(gz),'decodedCRC':zlib.crc32(body),'pythonEnvelopeBytes':len(p_data),'candidateEnvelopeBytes':len(b_data),'bloodSelected':choose,'blood':blood_receipt}
Path('pack.json').write_text(json.dumps(r,indent=2));print(r,flush=True)
