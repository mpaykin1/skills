import json,pathlib,zstandard,hashlib
p=pathlib.Path('recipes');j=json.loads((p/'morph-receipt.json').read_text())
for r in j:
 n=r['name'];raw=(p/(n+'.morph-map.raw')).read_bytes();z=zstandard.ZstdCompressor(level=19).compress(raw);assert zstandard.ZstdDecompressor().decompress(z)==raw;(p/(n+'.morph-map.zst')).write_bytes(z);r['zstdBytes']=len(z);r['zstdSHA']=hashlib.sha256(z).hexdigest();print(r)
(p/'morph-receipt.json').write_text(json.dumps(j,indent=2))
