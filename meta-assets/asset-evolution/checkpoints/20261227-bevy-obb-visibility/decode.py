import re,pathlib,gzip,hashlib,json
alphabet=''.join(chr(i) for i in range(33,127) if i not in (34,92,60))
lookup={c:i for i,c in enumerate(alphabet)}
def decode(s):
 v=-1;b=n=0;a=bytearray()
 for c in s:
  x=lookup[c]
  if v<0:v=x
  else:
   v+=x*91;b|=v<<n;n+=13 if (v&8191)>88 else 14
   while n>7:a.append(b&255);b>>=8;n-=8
   v=-1
 if v>=0:a.append((b|v<<n)&255)
 return bytes(a)
def encode(src):
 b=n=0;out=[]
 for x in src:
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
for src in pathlib.Path('.').glob('Violet[56]*.html'):
 s=src.read_text();matches=list(re.finditer(r'globalScript\("([^"]*)"\);',s))
 print(src.name, len(matches))
 for i,m in enumerate(matches):
  d=gzip.decompress(decode(m.group(1)));assert encode(decode(m.group(1)))==m.group(1)
  name=src.stem+f'.script{i}.js';pathlib.Path(name).write_bytes(d)
  print(i,len(d),name,hashlib.sha256(d).hexdigest(),d[:150])
