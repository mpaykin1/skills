from pathlib import Path
import json,zlib,zstandard as z,hashlib,re,time
P=Path.cwd();sha=lambda a:hashlib.sha256(a).hexdigest();b=Path('NeonCityR21.html').read_bytes();assert sha(b)=='1a957ff190abb61ce8c4a399f45d67f0cd6aac841184b457ce70beef13614cf1'
flag=b'<script id="exact-sourcepack" type="application/octet-stream">';start=b.index(flag)+len(flag);end=b.index(b'</script>',start);su=b[end:];n=int(re.search(rb"unpack125\(document.getElementById\('exact-sourcepack'\)\.textContent,(\d+)\)",su)[1]);alpha=bytes(k for k in range(128)if k not in(0,13,60));lookup={v:i for i,v in enumerate(alpha)}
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
  for j in range(6,-1,-1):v,q=divmod(v,125);a[j]=alpha[q]
  out.extend(a)
 return bytes(out)
raw=z.ZstdDecompressor().decompress(unpack(b[start:end],n));assert len(raw)==19622604 and zlib.crc32(raw)==1911645825
prefix=18053331;assert sha(raw[:prefix])=='c71d0e524209f7769c90ccd400d2456b41c02e595e7e94fb6295e28b64653337' and raw[prefix:]==Path('runtime-min.js').read_bytes()
payload=raw[:prefix]+Path('runtime-R22-min.js').read_bytes();assert payload[:prefix]==raw[:prefix];best=None;opts={}
for level in [19,22]:
 t=time.monotonic();p=z.ZstdCompressor(level=level).compress(payload);opts[level]=len(p);print(level,len(p),time.monotonic()-t,flush=True)
 if best is None or len(p)<len(best):best=p;lv=level
assert z.ZstdDecompressor().decompress(best)==payload and unpack(pack(best),len(best))==best
crc=zlib.crc32(payload)
def ch(s,a,b):assert s.count(a)==1,(a[:50],s.count(a));return s.replace(a,b)
su=ch(su,f'crc32(p)!=={1911645825}'.encode(),f'crc32(p)!=={crc}'.encode());su=ch(su,f'.textContent,{n})'.encode(),f'.textContent,{len(best)})'.encode());su=ch(su,f'p.length!=={len(raw)}'.encode(),f'p.length!=={len(payload)}'.encode())
out=b[:start]+pack(best)+su+b'\n<!-- Bloodshot MIT source-derived oval sweep, pinned 7c64a94110ee9d2d0caf14271bce71fd6f809d46\n'+Path('Bloodshot-LICENSE').read_bytes()+b'\n-->\n';Path('NeonCityR22.html').write_bytes(out)
rec={'parentR21':sha(b),'candidate':sha(out),'bytes':len(out),'deltaBytes':len(out)-len(b),'sourcePrefixBytes':prefix,'sourcePrefixSHA':sha(raw[:prefix]),'sourcePrefixExact':True,'originalRuntimeSHA':sha(raw[prefix:]),'newRuntimeSHA':sha(payload[prefix:]),'rawCRC':crc,'rawBytes':len(payload),'packedBytes':len(best),'level':lv,'options':opts,'coverageOriginal':'307/349 zone source geometry exactly unchanged','newWireCount':len(json.load(open('wire-accepted.json')))}
Path('build-receipt.json').write_text(json.dumps(rec,indent=2));print(rec)
