from pathlib import Path
import json,re,zlib,zstandard as z
p=Path.cwd();b=(p/'NeonCityR19GI.html').read_bytes();meta=json.load(open('build-receipt.json'));flag=b'<script id="exact-sourcepack" type="application/octet-stream">';start=b.index(flag)+len(flag);end=b.index(b'</script>',start);su=b[end:];n=min(meta['packedOptions'].values());alphabet=bytes(k for k in range(128) if k not in (0,13,60));lookup={v:i for i,v in enumerate(alphabet)}
def unpack(s,n):
 out=bytearray()
 for k in range(0,len(s),7):
  v=0
  for x in s[k:k+7]:v=v*125+lookup[x]
  out.extend(v.to_bytes(6,'big'))
 return bytes(out[:n])
def pack(s):
 out=bytearray();s=s+b'\0'*((-len(s))%6)
 for k in range(0,len(s),6):
  v=int.from_bytes(s[k:k+6],'big');a=[0]*7
  for j in range(6,-1,-1):v,q=divmod(v,125);a[j]=alphabet[q]
  out.extend(a)
 return bytes(out)
raw=z.ZstdDecompressor().decompress(unpack(b[start:end],n));assert zlib.crc32(raw)==meta['newRawCRC'];atlas=(p/'dynamic-basis-private.bin').read_bytes();i=raw.index(atlas);assert raw.count(atlas)==1
r=bytearray(raw);r[i+1024]^=1;assert zlib.crc32(r[i:i+len(atlas)])!=meta['dynamicBasisCRC']
bad=z.ZstdCompressor(level=3).compress(r);assert z.ZstdDecompressor().decompress(bad)==r
def ch(s,a,b):assert s.count(a)==1;return s.replace(a,b)
su=ch(su,f'.textContent,{n})'.encode(),f'.textContent,{len(bad)})'.encode());su=ch(su,f'crc32(p)!=={meta["newRawCRC"]}'.encode(),f'crc32(p)!=={zlib.crc32(r)}'.encode())
(p/'corrupt-dynamic-gi.html').write_bytes(b[:start]+pack(bad)+su)
