from pathlib import Path
import json,zlib,zstandard as z,hashlib,re,time
P=Path.cwd();sha=lambda a:hashlib.sha256(a).hexdigest();b=Path('../neon-city-r21-tap-compat/NeonCityR21Tap.html').read_bytes();assert sha(b)=='ad82fa050c648ba4e553f4a2251ee91996ddcc4aa6b7edc31fdb899e06b0674d'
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
raw=z.ZstdDecompressor().decompress(unpack(b[start:end],n));assert len(raw)==19622620 and zlib.crc32(raw)==4150091765
prefix=18053331;assert sha(raw[:prefix])=='c71d0e524209f7769c90ccd400d2456b41c02e595e7e94fb6295e28b64653337' and raw[prefix:]==Path('runtime-min.js').read_bytes()
alphaRaw=Path('peel-alpha.bin').read_bytes();assert len(alphaRaw)==21760 and zlib.crc32(alphaRaw)==1102745265
payload=raw[:prefix]+alphaRaw+Path('runtime-R24.js').read_bytes();assert payload[:prefix]==raw[:prefix];best=None;opts={}
for level in [19,22]:
 t=time.monotonic();p=z.ZstdCompressor(level=level).compress(payload);opts[level]=len(p);print(level,len(p),time.monotonic()-t,flush=True)
 if best is None or len(p)<len(best):best=p;lv=level
assert z.ZstdDecompressor().decompress(best)==payload and unpack(pack(best),len(best))==best
crc=zlib.crc32(payload)
def ch(s,a,b):assert s.count(a)==1,(a[:50],s.count(a));return s.replace(a,b)
su=ch(su,f'crc32(p)!=={4150091765}'.encode(),f'crc32(p)!=={crc}'.encode());su=ch(su,f'.textContent,{n})'.encode(),f'.textContent,{len(best)})'.encode());su=ch(su,f'p.length!=={len(raw)}'.encode(),f'p.length!=={len(payload)}'.encode())
su=ch(su,b'const source=new TextDecoder().decode(p.subarray(offset));',b'window.__facadePeelRaw=p.slice(offset,offset+21760);offset+=21760;if(crc32(window.__facadePeelRaw)!==1102745265)throw Error("facade peel integrity");const source=new TextDecoder().decode(p.subarray(offset));')
out=b[:start]+pack(best)+su+b'\n<!-- Material Maker MIT source-derived two-sided dilate/bevel layered chip stratum, pinned bc8ed144edba4229d50913ad485664b7bc40b6af\n'+Path('upstream/LICENSE.md').read_bytes()+b'\n-->\n';Path('NeonCityR24.html').write_bytes(out)
rec={'parentR21TapCompat':sha(b),'candidate':sha(out),'bytes':len(out),'deltaBytes':len(out)-len(b),'sourcePrefixBytes':prefix,'sourcePrefixSHA':sha(raw[:prefix]),'sourcePrefixExact':True,'originalRuntimeSHA':sha(raw[prefix:]),'newRuntimeSHA':sha(payload[prefix+21760:]),'rawCRC':crc,'rawBytes':len(payload),'packedBytes':len(best),'level':lv,'options':opts,'coverageOriginal':'307/349 zone source geometry exactly unchanged','newPeelAlphaBytes':21760}
Path('build-receipt.json').write_text(json.dumps(rec,indent=2));print(rec)
