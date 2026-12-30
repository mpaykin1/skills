from pathlib import Path as P
import numpy as np,struct,json,hashlib,zlib,zstandard as z
D=np.dtype([('kind','u1'),('v','<i2',(6,))]);orig=P('vessels-original-records.bin').read_bytes();src=P('vessels-js-source-records.bin').read_bytes();a=np.frombuffer(orig,D);b=np.frombuffer(src,D);assert np.array_equal(a['kind'],b['kind'])
d=a['v'].astype(int)-b['v'].astype(int);fix=[(int(i),int(j),int(d[i,j]))for i,j in np.argwhere(d!=0)];assert len(fix)==15 and max(abs(v)for i,j,v in fix)==1
m=json.load(open('meta.json'))['packed']['recipes'];st=json.load(open('js-vessel-state-receipt.json'));tables=P('numpy-ziggurat-tables.bin').read_bytes();old=P('seg-1-vessels.bin.raw').read_bytes()
# W33 vessel recipe: exact table and original 4 PCG64 initial+final state, bounded sparse int16 correction.
head=struct.pack('<4sIIIIIII',b'WV33',4,len(a),len(fix),len(tables),zlib.crc32(tables),zlib.crc32(orig),zlib.crc32(old))
rows=[]
for i,p in enumerate(m['panels']):
 init,inc=map(int,m['initial'][str(p['seed'])]);end,endinc=map(int,p['state']);assert inc==endinc
 q=st['states'][i];assert int(q['state'])==end
 rows.append(struct.pack('<II',p['seed'],p['segments'])+init.to_bytes(16,'little')+inc.to_bytes(16,'little')+end.to_bytes(16,'little')+struct.pack('<BI',q['has_uint32'],q['uinteger']))
raw=head+b''.join(rows)+tables+b''.join(struct.pack('<HBb',i,j,d)for i,j,d in fix)
assert len(raw)==32+4*61+6144+15*4
P('vessel-recipe-w33.raw').write_bytes(raw);c=z.ZstdCompressor(level=20).compress(raw);assert z.ZstdDecompressor().decompress(c)==raw
P('vessel-recipe-w33.zst').write_bytes(c)
r={'sourceDrawRecords':len(a),'sourceRawExactPythonJS':True,'sourceRawSHA':hashlib.sha256(src).hexdigest(),'oldFlatRecordsSHA':hashlib.sha256(orig).hexdigest(),'oldWV19RawSHA':hashlib.sha256(old).hexdigest(),'oldWV19RawCRC':zlib.crc32(old),'flatRecordsCRC':zlib.crc32(orig),'residualCount':len(fix),'maxResidual':1,'fixes':fix,'recipeRawBytes':len(raw),'recipeCompressedBytes':len(c),'priorCompressedVessels':P('seg-1-vessels.bin').stat().st_size,'tablesCRC':zlib.crc32(tables)}
P('vessel-recipe-receipt.json').write_text(json.dumps(r,indent=2));print(r)
