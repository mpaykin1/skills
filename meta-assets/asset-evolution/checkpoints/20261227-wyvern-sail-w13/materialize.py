from pathlib import Path
import base64,zlib,json,hashlib,zstandard
r=Path(__file__).parent/'recipes';sha=lambda b:hashlib.sha256(b).hexdigest()
for kind in ['sail','morph']:
 for name in ['Ironback','Needlewing','Crownback','Reedclaw']:
  for suffix in [f'.{kind}.deflate',f'.{kind}-map.zst']:
   f=r/(name+suffix);parts=sorted(r.glob(f.name+'.b64.part*'));assert parts;f.write_bytes(base64.b64decode(''.join(p.read_text() for p in parts)))
  z=(r/f'{name}.{kind}-map.zst').read_bytes();raw=zstandard.ZstdDecompressor().decompress(z)
  if kind=='sail':
   p=next(x for x in json.loads((r/'zstd-receipt.json').read_text()) if x['name']==name);assert sha(raw)==p['rawSHA256'];(r/f'{name}.sail-map.deflate').write_bytes(zlib.compress(raw,9))
  else:
   p=next(x for x in json.loads((r/'morph-receipt.json').read_text()) if x['name']==name);assert sha(raw)==p['rawSHA'] and sha(z)==p['zstdSHA'];(r/f'{name}.morph-map.raw').write_bytes(raw)
print('All source Sail/morph recipes restored and raw SHA verified')
