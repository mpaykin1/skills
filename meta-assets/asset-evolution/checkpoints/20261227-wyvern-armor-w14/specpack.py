import pathlib as p,numpy as np,zlib,zstandard,json,hashlib
r=p.Path('.');rows=json.loads((r/'recipes/receipt.json').read_text())
for o in rows:
 n=o['name'];old=(r/'../w10/recipes'/f'{n}.scute.deflate').read_bytes();b=zlib.decompress(old);v=np.frombuffer(b[48:],dtype='<u4').reshape(-1,16)
 d=v.copy();d[1:]=v[1:]^v[:-1];d[1:,0]=v[1:,0]-v[:-1,0]
 data=b[:48]+d.T.copy().view('u1').reshape(16,len(v),4).transpose(0,2,1).copy().tobytes()
 z=zstandard.ZstdCompressor(level=19).compress(data);(r/'recipes'/f'{n}.scuteSpec.zst').write_bytes(z);o.update({'oldScuteSpecBytes':len(old),'newScuteSpecBytes':len(z),'oldScuteSpecRawSHA':hashlib.sha256(b).hexdigest(),'newScuteSpecZstdSHA':hashlib.sha256(z).hexdigest()})
(r/'recipes/receipt.json').write_text(json.dumps(rows,indent=2))
