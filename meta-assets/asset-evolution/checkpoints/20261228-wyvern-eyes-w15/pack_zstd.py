import pathlib as p,json,zstandard,hashlib
r=p.Path('recipes');a=json.loads((r/'receipt.json').read_text())
for x in a:
 key=x['name']+'-'+x['mesh'];q=r/(key+'.map.raw');b=q.read_bytes();z=zstandard.ZstdCompressor(level=19).compress(b);q.with_suffix('.zst').write_bytes(z);x.update({'mapZstdBytes':len(z),'mapRawSHA':hashlib.sha256(b).hexdigest(),'mapZstdSHA':hashlib.sha256(z).hexdigest()});print(key,x['oldPackedBytes'],'->',len(z)+x['specBytes'],'raw fallback',x['raw'])
(r/'receipt.json').write_text(json.dumps(a,indent=2))
