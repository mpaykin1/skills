import pathlib,zstandard,json
r=pathlib.Path('recipes');j=json.loads((r/'receipt.json').read_text())
for a in j:
 p=r/(a['name']+'.scute14.raw');z=zstandard.ZstdCompressor(level=19).compress(p.read_bytes());p.with_suffix('.zst').write_bytes(z);a['newMapZstdBytes']=len(z);a['newTotalBytes']=len(z)+a['extraSpecBytes'];print(a['name'],a['oldMapBytes'],a['newTotalBytes'],a['generated'],a['raw'])
(r/'receipt.json').write_text(json.dumps(j,indent=2))
