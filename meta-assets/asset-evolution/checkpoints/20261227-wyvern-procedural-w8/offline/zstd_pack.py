import zstandard as z,pathlib as p,hashlib,json
results=[]
for f in sorted(p.Path('../quant85/geometry').glob('*.bin')):
 b=f.read_bytes();out=z.ZstdCompressor(level=19).compress(b);p.Path(f.stem+'.zst').write_bytes(out)
 results.append({'name':f.stem,'bytes':len(b),'zstd':len(out),'sha256':hashlib.sha256(b).hexdigest()})
p.Path('zstd-receipt.json').write_text(json.dumps(results,indent=2))
