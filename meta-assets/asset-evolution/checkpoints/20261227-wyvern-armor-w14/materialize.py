from pathlib import Path
import hashlib,json,base64,zstandard
r=Path(__file__).parent/'recipes';rows=json.loads((r/'receipt.json').read_text())
for a in rows:
 for ext in ['extras.deflate','scute14.zst','scuteSpec.zst']:
  f=r/(a['name']+'.'+ext)
  parts=sorted(r.glob(f.name+'.b64.part*'))
  assert parts
  b=base64.b64decode(''.join(x.read_text() for x in parts));f.write_bytes(b)
  if ext=='scute14.zst':
   z=zstandard.ZstdDecompressor().decompress(b)
   assert hashlib.sha256(z).hexdigest()==a['newMapRawSHA'];(r/(a['name']+'.scute14.raw')).write_bytes(z)
  assert hashlib.sha256(b).hexdigest()==a['payloadSHA'][ext]
print('All W14 exact source armor payloads recovered and SHA verified')
