from pathlib import Path
import base64,zlib,json,hashlib
import zstandard as zstd
r=Path(__file__).parent/'recipes'
for item in json.loads((r/'zstd-receipt.json').read_text()):
 n=item['name'];prefix=r/n
 for suffix in ['.hide.deflate','.hide-map.zst']:
  f=Path(str(prefix)+suffix);parts=sorted(r.glob(f.name+'.b64.part*'));f.write_bytes(base64.b64decode(''.join(p.read_text() for p in parts)))
 raw=zstd.ZstdDecompressor().decompress(Path(str(prefix)+'.hide-map.zst').read_bytes());assert hashlib.sha256(raw).hexdigest()==item['rawSHA256'];Path(str(prefix)+'.hide-map.deflate').write_bytes(zlib.compress(raw,9))
