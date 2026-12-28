from pathlib import Path
import re,gzip,hashlib,sys,shutil
p=Path(sys.argv[1]).resolve();o=Path(sys.argv[2]).resolve();o.mkdir(parents=True,exist_ok=True)
raw=p.read_bytes();assert hashlib.sha256(raw).hexdigest()=='923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b'
s=raw.decode();a=''.join(chr(i) for i in range(33,127) if i not in (34,92,60));lookup={c:i for i,c in enumerate(a)}
def dec(s):
 v=-1;b=n=0;r=bytearray()
 for c in s:
  x=lookup[c]
  if v<0:v=x
  else:
   v+=x*91;b|=v<<n;n+=13 if (v&8191)>88 else 14
   while n>7:r.append(b&255);b>>=8;n-=8
   v=-1
 if v>=0:r.append((b|v<<n)&255)
 return gzip.decompress(r)
m=list(re.finditer(r'globalScript\("([^"]*)"\);',s));assert len(m)==3
(o/'Violet5-Atlas-Slim.html').write_bytes(raw)
for i,k in enumerate(m):
 d=dec(k.group(1));(o/f'Violet5-Atlas-Slim.script{i}.js').write_bytes(d)
 print(i,len(d),hashlib.sha256(d).hexdigest())
