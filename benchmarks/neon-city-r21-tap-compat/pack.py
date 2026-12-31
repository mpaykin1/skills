from pathlib import Path
import json,zlib,zstandard as z,hashlib,re
P=Path.cwd();sha=lambda a:hashlib.sha256(a).hexdigest();b=Path('../neon-city-r22-recovery/NeonCityR21.html').read_bytes();assert sha(b)=='1a957ff190abb61ce8c4a399f45d67f0cd6aac841184b457ce70beef13614cf1'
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
prefix=18053331;rt=raw[prefix:];assert sha(raw[:prefix])=='c71d0e524209f7769c90ccd400d2456b41c02e595e7e94fb6295e28b64653337' and sha(rt)=='8de33519811832f0d4bb1741b5ecf54d2127215faf68bc8c61c27b668e4974a0'
patches=[(b'function u0(T,O,t0){if(!D2||!l2||!neonEnabled)return null;',b'function u0(T,O,t0,neonEnabled){if(!D2||!l2||!neonEnabled)return null;'),(b'G2=N.zonePick(M1,i2,N2||h2||j1||Z1||K1?(N2||h2||j1||Z1||K1).distance:400)',b'G2=N.zonePick(M1,i2,N2||h2||j1||Z1||K1?(N2||h2||j1||Z1||K1).distance:400,E)'),(b'housingPick:(p,p0)=>N.zonePick(p,P0(p0),400)',b'housingPick:(p,p0)=>N.zonePick(p,P0(p0),400,E)')]
def ch(s,a,b):assert s.count(a)==1,(a[:50],s.count(a));return s.replace(a,b)
new=rt
for old,after in patches:new=ch(new,old,after)
back=new
for old,after in patches:back=ch(back,after,old)
assert back==rt
Path('runtime-old.js').write_bytes(rt);Path('runtime-new.js').write_bytes(new)
payload=raw[:prefix]+new
opts={}
for lv in [19,22]:
 p=z.ZstdCompressor(level=lv).compress(payload);opts[lv]=len(p)
 print(lv,len(p),flush=True)
 if lv==19 or len(p)<len(best):best=p;level=lv
assert z.ZstdDecompressor().decompress(best)==payload and unpack(pack(best),len(best))==best
crc=zlib.crc32(payload);su=ch(su,f'crc32(p)!=={1911645825}'.encode(),f'crc32(p)!=={crc}'.encode());su=ch(su,f'.textContent,{n})'.encode(),f'.textContent,{len(best)})'.encode());su=ch(su,f'p.length!=={len(raw)}'.encode(),f'p.length!=={len(payload)}'.encode())
out=b[:start]+pack(best)+su;Path('NeonCityR21Tap.html').write_bytes(out)
rec={'parent':sha(b),'candidate':sha(out),'bytes':len(out),'oldBytes':len(b),'deltaBytes':len(out)-len(b),'prefixBytes':prefix,'prefixSHA':sha(raw[:prefix]),'originalRuntimeSHA':sha(rt),'newRuntimeSHA':sha(new),'runtimeDelta':len(new)-len(rt),'patches':[[x.decode(),y.decode()] for x,y in patches],'inverseExact':True,'rawCRC':crc,'rawBytes':len(payload),'packedBytes':len(best),'level':level,'options':opts}
Path('build-receipt.json').write_text(json.dumps(rec,indent=2));print(rec,flush=True)
