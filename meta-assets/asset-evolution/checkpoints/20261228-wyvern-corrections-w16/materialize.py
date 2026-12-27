from pathlib import Path
import base64,hashlib,json,zstandard
r=Path(__file__).parent/'recipes';rows=json.loads((r/'receipt.json').read_text())
for a in rows:
 n=a['name']
 for ext in ['morph16.deflate','morph16-map.zst']:
  f=r/(n+'.'+ext);parts=sorted(r.glob(f.name+'.b64.part*'));assert parts;b=base64.b64decode(''.join(p.read_text() for p in parts));assert hashlib.sha256(b).hexdigest()==a['payloadSHA'][ext];f.write_bytes(b)
  if ext.endswith('.zst'):assert hashlib.sha256(zstandard.ZstdDecompressor().decompress(b)).hexdigest()==a['newRawSHA']
print('All W16 source-compatible exact correction streams recovered, compressed + raw SHA verified')
