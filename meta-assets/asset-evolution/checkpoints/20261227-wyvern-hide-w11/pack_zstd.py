"""Lossless entropy repack of Hide semantic mapping only; source geometry stays unchanged."""
from pathlib import Path
import json,zlib,zstandard as z,hashlib
root=Path(__file__).resolve().parent;out=[]
for p in sorted((root/'recipes').glob('*.hide-map.deflate')):
    raw=zlib.decompress(p.read_bytes());packed=z.ZstdCompressor(level=19).compress(raw);assert z.ZstdDecompressor().decompress(packed)==raw
    dst=p.with_suffix('.zst');dst.write_bytes(packed)
    out.append({'name':p.name.split('.')[0],'deflate':p.stat().st_size,'zstd':len(packed),'raw':len(raw),'rawSHA256':hashlib.sha256(raw).hexdigest(),'zstdSHA256':hashlib.sha256(packed).hexdigest(),'exact':True})
(root/'recipes'/'zstd-receipt.json').write_text(json.dumps(out,indent=2));print(out)
