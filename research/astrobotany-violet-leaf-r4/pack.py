from pathlib import Path as P
import gzip,zlib,hashlib,json,re
sha=lambda x:hashlib.sha256(x).hexdigest()
source=P('r2-payload.js').read_bytes()
assert sha(source)=='65c8ef7efb26483013786def34a6a4d2253c0592bd9c3bc24cdd842b65244d5e'
adapter=P('leaf-adapter.js').read_bytes();raw=source+b'\n'+adapter
gz=gzip.compress(raw,compresslevel=9,mtime=0);assert gzip.decompress(gz)==raw
alpha=''.join(chr(c) for c in range(33,127) if chr(c) not in '"\\<');assert len(alpha)==91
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
head=P('R2-Compact.html').read_text().split('<script>',1)[0].replace('<title>Violet · Переплетённый лес</title>','<title>Violet Forest 4</title>')
head+='''<style>#astroBoot,#astroError{position:fixed;inset:0;display:grid;place-items:center;background:#151225;color:#e2dce8;font:18px system-ui;z-index:12;text-align:center;padding:20px}#astroError{display:none;z-index:13}#astroUI{display:none;position:fixed;left:8px;right:8px;bottom:10px;gap:5px;flex-wrap:wrap;justify-content:center;pointer-events:none}#astroUI button{pointer-events:auto;background:#201b35;color:#ebdff4;border:1px solid #9b7baf;border-radius:5px;padding:6px 9px;font:12px system-ui}#astroUI button[aria-pressed=true]{background:#694d78}</style><div id="astroBoot" role="status">Загрузка леса Violet…<noscript>Для 3D необходим JavaScript.</noscript></div><div id="astroError" role="alert"></div><nav id="astroUI"><button data-astro-mode="0">Оригинал</button><button data-astro-mode="1">Живые жилки</button><button data-astro-mode="2">Осень</button><button data-astro-lod="-1">Авто</button><button data-astro-lod="0">HQ</button><button data-astro-lod="1">LOD1</button><button data-astro-lod="2">LOD2</button></nav>'''
loader=r'''<script>(()=>{const boot=document.querySelector('#astroBoot'),err=document.querySelector('#astroError'),ui=document.querySelector('#astroUI');let done=false;function fail(e){if(done)return;done=true;boot.style.display='none';err.style.display='grid';err.textContent='Не удалось открыть лес: '+String(e&&e.message||e);document.documentElement.dataset.boot='ERROR'}const timer=setTimeout(()=>fail('превышено время загрузки'),90000);window.addEventListener('error',e=>{if(!done)fail(e.error||e.message)});window.addEventListener('unhandledrejection',e=>{if(!done)fail(e.reason)});const alphabet=ALPHA,rev=new Int16Array(128).fill(-1);for(let q=0;q<alphabet.length;q++)rev[alphabet.charCodeAt(q)]=q;const packed="PACKED";function decode(s){let b=0,n=0,v=-1,j=0,out=new Uint8Array(Math.ceil(s.length*7/8));for(const ch of s){let x=rev[ch.charCodeAt(0)];if(x<0)throw Error('packed alphabet');if(v<0)v=x;else{v+=x*91;b|=v<<n;n+=(v&8191)>88?13:14;while(n>=8){out[j++]=b&255;b>>>=8;n-=8}v=-1}}if(v>=0)out[j++]=(b|v<<n)&255;return out.subarray(0,j)}let table=Uint32Array.from({length:256},(_,x)=>{for(let i=0;i<8;i++)x=(x>>>1)^((x&1)?0xedb88320:0);return x});function crc(a){let c=0xffffffff;for(let x of a)c=(c>>>8)^table[(c^x)&255];return(c^0xffffffff)>>>0}requestAnimationFrame(()=>setTimeout(async()=>{try{let b=decode(packed);if(b.length!==GZSIZE||crc(b)!==GZCRC)throw Error('повреждён HTML-файл');const native='DecompressionStream'in window&&!location.hash.includes('fallback');let a=native?new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):window.__clayGunzip(b);window.__astroRoute=native?'native-gzip':'fflate';if(a.length!==RAWSIZE||crc(a)!==RAWCRC)throw Error('ошибка распаковки');if(crc(a.subarray(0,SOURCESIZE))!==SOURCECRC)throw Error('source CRC integrity');if(crc(a.subarray(SOURCESIZE+1))!==ADAPTERCRC)throw Error('adapter CRC integrity');if(done)return;boot.textContent='Выращивание леса…';let s=document.createElement('script');window.VIOLET_COMPACT=true;s.textContent=new TextDecoder().decode(a);document.head.append(s);if(!window.__astroLeafReady||!window.violetForest?.frames)throw Error('не создан первый кадр');if(done)return;done=true;clearTimeout(timer);boot.style.display='none';ui.style.display='flex';document.documentElement.dataset.boot='READY'}catch(e){fail(e)}},0));})();</script>'''
vals={'ALPHA':json.dumps(alpha),'GZSIZE':str(len(gz)),'GZCRC':str(zlib.crc32(gz)),'RAWSIZE':str(len(raw)),'RAWCRC':str(zlib.crc32(raw)),'SOURCESIZE':str(len(source)),'SOURCECRC':str(zlib.crc32(source)),'ADAPTERCRC':str(zlib.crc32(adapter))}
for k,v in vals.items():loader=loader.replace(k,v)
loader=loader.replace('PACKED',packed)
notice='\n<!-- Original source licenses:\n'+'\n'.join(P(n).read_text().replace('--','- -') for n in ['Three-LICENSE','FFLATE-LICENSE','LICENSE','THIRD_PARTY.md'])+'\nPrivate Violet exact source R2 retained. Astrobotany mathematical leaf brush only.\n-->'
fb=P('fallback.js').read_text();html=(head+'<script>'+fb+'</script>'+loader+'</html>'+notice).encode()
P('VioletForest4.html').write_bytes(html)
# True original payload corruption in a second artifact with valid gzip/outer raw CRC; inner source unchanged guard.
mut=bytearray(raw);mut[600000]^=1;mg=gzip.compress(mut,compresslevel=9,mtime=0)
def encode(g):
 b=n=0;o=[]
 for x in g:
  b|=x<<n;n+=8
  if n>13:
   v=b&8191
   if v>88:b>>=13;n-=13
   else:v=b&16383;b>>=14;n-=14
   o.extend((alpha[v%91],alpha[v//91]))
 if n:
  o.append(alpha[b%91])
  if n>7 or b>90:o.append(alpha[b//91])
 return ''.join(o)
innerloader=loader.replace('b.length!=='+str(len(gz)),'b.length!=='+str(len(mg))).replace('crc(b)!=='+str(zlib.crc32(gz)),'crc(b)!=='+str(zlib.crc32(mg))).replace('crc(a)!=='+str(zlib.crc32(raw)),'crc(a)!=='+str(zlib.crc32(mut))).replace(packed,encode(mg))
inner=(head+'<script>'+fb+'</script>'+innerloader+'</html>'+notice).encode();P('VioletForest4-InnerCorrupt.html').write_bytes(inner)
outer=html.replace(('const packed="'+packed[:24]).encode(),('const packed="'+alpha[(alpha.index(packed[0])+1)%91]+packed[1:24]).encode(),1);assert outer!=html;P('VioletForest4-OuterCorrupt.html').write_bytes(outer)
rec={'candidateBytes':len(html),'candidateSHA':sha(html),'payloadSHA':sha(raw),'sourceSHA':sha(source),'sourceBytes':len(source),'adapterSHA':sha(adapter),'sourcePrefixExact':raw[:len(source)]==source,'gzipBytes':len(gz),'gzipCRC':zlib.crc32(gz),'rawCRC':zlib.crc32(raw),'sourceCRC':zlib.crc32(source),'adapterCRC':zlib.crc32(adapter),'innerSHA':sha(inner),'innerActualSourceCRC':zlib.crc32(mut[:len(source)]),'outerSHA':sha(outer)}
P('pack-receipt.json').write_text(json.dumps(rec,indent=2));print(rec)
