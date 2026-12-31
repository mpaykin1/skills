from pathlib import Path as P
import json,zstandard as z,zlib
s=P('Needlewing-W34.html').read_bytes();text=s.decode('ascii');dump=lambda x:json.dumps(x,separators=(',',':'));alpha=bytes(i for i in range(128)if i not in (0,13,60))
def enc(b):
 p=b+bytes((-len(b))%6);out=bytearray(len(p)//6*7)
 for k in range(0,len(p),6):
  n=int.from_bytes(p[k:k+6],'big');j=k//6*7+6
  for i in range(7):n,r=divmod(n,125);out[j-i]=alpha[r]
 return bytes(out)
tag='<script id="w26-data" type="application/octet-stream">';start=text.index(tag)+len(tag);end=text.index('</script>',start);body=s[start:end];parts=json.loads(text.split('const parts125=',1)[1].split(';',1)[0]);c=json.JSONDecoder().raw_decode(text.split(';const checks=',1)[1])[0];old=json.loads(json.dumps(c));k=9;raw=bytearray(P('runtime-w34.raw').read_bytes())
# Corrupt exact restored-runtime CRC only; valid compressed frame and outer segment CRC.
raw[12]^=1
new=z.ZstdCompressor(level=19).compress(raw);encoded=enc(new);c['runtime'][0][:]=[len(encoded),len(new),zlib.crc32(new)];blob=bytearray();np=[]
for i,(o,n) in enumerate(parts):
 v=encoded if i==k else body[o:o+n];np.append([len(blob),len(v)]);blob.extend(v)
tail=text[end:];a='const parts125='+dump(parts)+';';b=';const checks='+dump(old);assert tail.count(a)==tail.count(b)==1;tail=tail.replace(a,'const parts125='+dump(np)+';').replace(b,';const checks='+dump(c))
P('Needlewing-W34-corrupt-runtime.html').write_bytes(s[:start]+blob+tail.encode('ascii'))
