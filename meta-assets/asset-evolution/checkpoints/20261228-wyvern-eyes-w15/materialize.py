from pathlib import Path
import base64,hashlib,json,zstandard
r=Path(__file__).parent/'recipes';rows=json.loads((r/'receipt.json').read_text())
for a in rows:
 k=a['name']+'-'+a['mesh']
 for ext in ['spec.deflate','map.zst']:
  f=r/(k+'.'+ext);p=sorted(r.glob(f.name+'.b64.part*'));assert p;data=base64.b64decode(''.join(x.read_text() for x in p));assert hashlib.sha256(data).hexdigest()==a['payloadSHA'][ext];f.write_bytes(data)
  if ext=='map.zst':
   raw=zstandard.ZstdDecompressor().decompress(data);assert hashlib.sha256(raw).hexdigest()==a['mapRawSHA'];(r/(k+'.map.raw')).write_bytes(raw)
print('All W15 exact eye source specs/maps restored and SHA verified')
