"""Independent readback actual packed HTML; no browser, no reconstruction of source."""
from pathlib import Path
import re,gzip,zlib,struct,json,hashlib
sha=lambda x:hashlib.sha256(x).hexdigest()
alpha=bytes(c for c in range(33,127)if c not in (34,92,60));index={c:i for i,c in enumerate(alpha)}
def unpack(file):
 b=Path(file).read_bytes();m=re.search(rb'const packed="([^"]+)";',b);assert m;s=m[1];vals=[index[x]for x in s];acc=bits=0;out=bytearray()
 for i in range(0,len(vals)-1,2):
  v=vals[i]+91*vals[i+1];acc|=v<<bits;bits+=13 if (v&8191)>88 else 14
  while bits>=8:out.append(acc&255);acc>>=8;bits-=8
 if len(vals)%2:out.append((acc | vals[-1]<<bits)&255)
 expected=re.search(rb'if\(x.length!==(\d+)\|\|crc\(x\)!==(\d+)\)',b);assert expected
 rawExpected=re.search(rb'if\(a.byteLength!==(\d+)\|\|crc\(a\)!==(\d+)\)',b);assert rawExpected
 actual=bytes(out);ok=len(actual)==int(expected[1]) and zlib.crc32(actual)==int(expected[2])
 if not ok:return{'fileSHA':sha(b),'outerValid':False,'actualCompressedCRC':zlib.crc32(actual),'expectedCompressedCRC':int(expected[2])}
 raw=gzip.decompress(actual);assert len(raw)==int(rawExpected[1]) and zlib.crc32(raw)==int(rawExpected[2])
 magic,bl,sl=struct.unpack_from('<4sII',raw);assert magic==b'IH01' and 12+bl+sl==len(raw)
 asset=raw[12:12+bl];runtime=raw[12+bl:]
 return {'fileSHA':sha(b),'outerValid':True,'rawSHA':sha(raw),'assetSHA':sha(asset),'runtimeSHA':sha(runtime),'assetCRC':zlib.crc32(asset),'runtimeBytes':len(runtime),'assetBytes':len(asset),'exactAsset':asset==Path('IndianHouse-Lossless.glb').read_bytes()}
r={name:unpack(name)for name in ['IndianHouse1.html','IndianHouse1-OuterCorrupt.html','IndianHouse1-InnerCorrupt.html']}
a=r['IndianHouse1.html'];o=r['IndianHouse1-OuterCorrupt.html'];i=r['IndianHouse1-InnerCorrupt.html']
assert a['outerValid'] and a['exactAsset'] and a['runtimeSHA']==sha(Path('viewer.js').read_bytes());assert not o['outerValid'];assert i['outerValid'] and not i['exactAsset'] and i['assetCRC']!=a['assetCRC'] and i['runtimeSHA']==a['runtimeSHA']
Path('cpu-envelope-receipt.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
