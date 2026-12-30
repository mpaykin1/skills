from pathlib import Path
import json,re,gzip,zlib,hashlib
p=Path(__file__).parent;x=(p/'Tide4.html').read_bytes();r=json.loads((p/'pack-receipt.json').read_text());s=re.search(rb'var packed="([^"]*)";',x)[1].decode()
alpha=''.join(chr(i)for i in range(33,127)if chr(i)not in '"\\<');tab={c:i for i,c in enumerate(alpha)};b=n=0;out=bytearray();v=-1
for c in s:
 q=tab[c]
 if v<0:v=q
 else:
  v+=q*91;b|=v<<n;n+=13 if (v&8191)>88 else 14
  while n>=8:out.append(b&255);b>>=8;n-=8
  v=-1
if v>=0:out.append((b|v<<n)&255)
raw=gzip.decompress(out);original=re.search(rb'<script>([\s\S]*?)</script>',(p/'source/Tideline-Standalone.html').read_bytes())[1]
assert raw==original and zlib.crc32(out)==r['packed_crc32'] and hashlib.sha256(raw).hexdigest()==r['payload_sha256'] and hashlib.sha256(x).hexdigest()==r['output_sha256']
print(json.dumps({'exact':True,'bytes':len(x),'decoded':len(raw),'compressed':len(out),'sha':r['output_sha256']}))
