from pathlib import Path
import re,zlib,zstandard as z,json,hashlib
b=Path('NeonCityR22.html').read_bytes();flag=b'<script id="exact-sourcepack" type="application/octet-stream">';i=b.index(flag)+len(flag);j=b.index(b'</script>',i);s=b[j:];n=int(re.search(rb"unpack125\(document.getElementById\('exact-sourcepack'\)\.textContent,(\d+)\)",s)[1]);alpha=bytes(k for k in range(128)if k not in(0,13,60));lookup={v:i for i,v in enumerate(alpha)}
p=bytearray()
for k in range(0,j-i,7):
 v=0
 for x in b[i+k:i+k+7]:v=v*125+lookup[x]
 p.extend(v.to_bytes(6,'big'))
raw=z.ZstdDecompressor().decompress(p[:n]);crc=zlib.crc32(raw);assert len(raw)==19707359 and crc==4172578206
def pack(a):
 a=a+b'\0'*((-len(a))%6);o=bytearray()
 for k in range(0,len(a),6):
  v=int.from_bytes(a[k:k+6],'big');q=[0]*7
  for t in range(6,-1,-1):v,r=divmod(v,125);q[t]=alpha[r]
  o.extend(q)
 return bytes(o)
for name,pos,validouter in [('raw',raw.index(b'__r22WireCreate([',18053331)+17,False),('gi',18053331-2530944+100,True)]:
 r=bytearray(raw);r[pos]^=1;assert zlib.crc32(r)!=crc;c=z.ZstdCompressor(level=9).compress(r);assert z.ZstdDecompressor().decompress(c)==r
 t=s.replace(f'.textContent,{n})'.encode(),f'.textContent,{len(c)})'.encode())
 if validouter:t=t.replace(f'crc32(p)!=={crc}'.encode(),f'crc32(p)!=={zlib.crc32(r)}'.encode())
 o=b[:i]+pack(c)+t;Path(f'negative-{name}.html').write_bytes(o);print(name,pos,len(o),hashlib.sha256(o).hexdigest())
