from pathlib import Path as P
import json,zstandard as z,zlib
src=P('Needlewing-W34.html').read_bytes();s=src.decode('ascii');dump=lambda x:json.dumps(x,separators=(',',':'),ensure_ascii=False);alpha=bytes(i for i in range(128)if i not in (0,13,60));rv={v:k for k,v in enumerate(alpha)}
def dec(x,n):
 o=bytearray()
 for i in range(0,len(x),7):
  v=0
  for c in x[i:i+7]:v=v*125+rv[c]
  assert v<2**48;o.extend(v.to_bytes(6,'big'))
 assert not any(o[n:]);return bytes(o[:n])
def enc(b):
 p=b+bytes((-len(b))%6);s=bytearray(len(p)//6*7)
 for k in range(0,len(p),6):
  n=int.from_bytes(p[k:k+6],'big');j=k//6*7+6
  for i in range(7):n,r=divmod(n,125);s[j-i]=alpha[r]
 return bytes(s)
def one(s,a,b):assert s.count(a)==1;return s.replace(a,b)
tag='<script id="w26-data" type="application/octet-stream">';start=s.index(tag)+len(tag);end=s.index('</script>',start);body=src[start:end];parts=json.loads(s.split('const parts125=',1)[1].split(';',1)[0]);c=json.JSONDecoder().raw_decode(s.split(';const checks=',1)[1])[0];old=json.loads(json.dumps(c));k=1;o,n=parts[k];ck=c['vessels'][0];data=dec(body[o:o+n],ck[1]);assert zlib.crc32(data)==ck[2]
raw=bytearray(z.ZstdDecompressor().decompress(data));raw[24]^=1 # CRC for reconstructed actual draw records; preserve valid recipe shape.
new=z.ZstdCompressor(level=20).compress(raw);encoded=enc(new);ck[:]=[len(encoded),len(new),zlib.crc32(new)];blob=bytearray();np=[]
for i,(o,n)in enumerate(parts):
 v=encoded if i==k else body[o:o+n];np.append([len(blob),len(v)]);blob.extend(v)
tail=one(s[end:],'const parts125='+dump(parts)+';','const parts125='+dump(np)+';');tail=one(tail,';const checks='+dump(old),';const checks='+dump(c));P('Needlewing-W34-corrupt-recipe.html').write_bytes(src[:start]+blob+tail.encode('ascii'))
