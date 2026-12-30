from pathlib import Path
import re,gzip,hashlib,zlib,json,argparse
ap=argparse.ArgumentParser(description='Lossless direct-HTML packer for existing inline bundle with loading/error DOM; adapt ready predicate explicitly.')
ap.add_argument('input',type=Path);ap.add_argument('output',type=Path);ap.add_argument('--ready-window',default='__tideline',help='Existing window property set only after real runtime is initialized')
a=ap.parse_args();assert re.fullmatch(r'[A-Za-z_$][A-Za-z0-9_$]*',a.ready_window), 'invalid ready property'
p=a.input
raw=p.read_bytes()
assert a.input.resolve()!=a.output.resolve(),"preserve original file"
for selector in (b'id="loading"',b'id="error"',b'loading-word'):assert selector in raw, "source loading/error markup must already exist"
m=re.search(rb'<script>([\s\S]*?)</script>',raw)
assert m and raw.count(b'<script>')==1
payload=m.group(1)
from zopfli_gzip import compress
packed=compress(payload,8)
assert gzip.decompress(packed)==payload
alphabet=''.join(chr(i) for i in range(33,127) if chr(i) not in '"\\<')
assert len(alphabet)==91
def encode91(data):
 b=n=0;out=[]
 for x in data:
  b|=x<<n;n+=8
  if n>13:
   v=b&8191
   if v>88:b>>=13;n-=13
   else:v=b&16383;b>>=14;n-=14
   out.extend((alphabet[v%91],alphabet[v//91]))
 if n:
  out.append(alphabet[b%91])
  if n>7 or b>90:out.append(alphabet[b//91])
 return ''.join(out)
packed91=encode91(packed)
# ASCII alphabet excludes backslash, double quote and '<' so the payload
# cannot terminate either the string or script; exact packed bytes CRC.
assert not set(packed91)&set('"\\<')
s='''<script>
(function(){
var loading=document.getElementById("loading"), word=loading.querySelector(".loading-word"), err=document.getElementById("error");
var errorText=err.querySelector("p"), errorTitle=err.querySelector("h2");
var stage="HTML",failed=false,watch=null;
function mark(t){stage=t;document.documentElement.dataset.tideBoot=t;word.textContent=t;}
function fail(e){if(failed)return;failed=true;clearTimeout(watch);document.documentElement.dataset.tideBoot="ERROR";errorTitle.textContent="Не удалось открыть 3D";errorText.textContent=stage+": "+String(e && e.message || e);err.classList.add("show");loading.classList.add("done");}
window.addEventListener("error",function(e){if(!window.__tideline)fail(e.error||e.message);});
window.addEventListener("unhandledrejection",function(e){if(!window.__tideline)fail(e.reason);});
if(typeof DecompressionStream!=="function"){fail("В этой версии просмотрщика нет DecompressionStream");return;}
var alphabet=Array.from({length:94},function(_,i){return String.fromCharCode(i+33)}).filter(function(c){return c!=='"'&&c!=='\\\\'&&c!=='<'}).join("");
var reverse=new Int16Array(128).fill(-1);
for(var i=0;i<91;i++)reverse[alphabet.charCodeAt(i)]=i;
function decode91(s){var a=new Uint8Array(Math.ceil(s.length*7/8)),j=0,b=0,n=0,v=-1;
 for(var i=0;i<s.length;i++){var c=s.charCodeAt(i),x=c<128?reverse[c]:-1;if(x<0)throw Error("invalid packed alphabet");
 if(v<0)v=x;else{v+=x*91;b|=v<<n;n+=(v&8191)>88?13:14;while(n>=8){a[j++]=b&255;b>>>=8;n-=8}v=-1}}
 if(v>=0)a[j++]=(b|v<<n)&255;return a.subarray(0,j)}
function crc(a){var c=0xffffffff;for(var i=0;i<a.length;i++){c^=a[i];for(var k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
var packed="'''+packed91+'''";
var expected=EXPECTED_LEN,expectedRaw=EXPECTED_RAW,expectedCRC=EXPECTED_CRC;
mark("HTML открыт · подготовка");
watch=setTimeout(function(){if(!window.__tideline || !loading.classList.contains("done"))fail("Превышено время запуска");},25000);
requestAnimationFrame(function(){setTimeout(function(){
 if(failed)return;
 try{mark("Распаковка");var data=decode91(packed);if(data.length!==expected||crc(data)!==expectedCRC)throw Error("Повреждён HTML-файл");
 new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer().then(function(buf){
 if(failed)return;if(buf.byteLength!==expectedRaw)throw Error("Неверный размер распаковки");
 mark("Запуск 3D");var elm=document.createElement("script");elm.textContent=new TextDecoder().decode(buf);document.head.appendChild(elm);
 var n=0;function ready(){if(failed)return;if(window.__tideline&&loading.classList.contains("done")){clearTimeout(watch);document.documentElement.dataset.tideBoot="READY";return;}if(err.classList.contains("show")){fail("WebGL не запустился");return;}if(n++<100) setTimeout(ready,150);}
 ready();
 }).catch(fail);
 }catch(e){fail(e);}
},0);});
})();
</script>'''
s=s.replace('window.__tideline','window.'+a.ready_window).replace('EXPECTED_LEN',str(len(packed))).replace('EXPECTED_RAW',str(len(payload))).replace('EXPECTED_CRC',str(zlib.crc32(packed)))
out=raw[:m.start()]+s.encode('utf8')+raw[m.end():]
a.output.write_bytes(out)
print(json.dumps({'input':len(raw),'output':len(out),'compressed':len(packed),'payload':len(payload),'payload_sha256':hashlib.sha256(payload).hexdigest(),'packed_crc32':zlib.crc32(packed),'output_sha256':hashlib.sha256(out).hexdigest()}))
