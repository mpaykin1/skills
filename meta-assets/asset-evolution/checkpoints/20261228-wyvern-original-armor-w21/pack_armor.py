import pathlib,struct,zlib,zstandard as z,numpy as np,json,hashlib
r=pathlib.Path('.');pred=np.fromfile('/tmp/w21-armor-pred.bin',dtype='<u4').reshape(-1,16);k=len(pred);C=z.ZstdCompressor(level=19);rows=[]
for n in ['Ironback','Needlewing','Crownback','Reedclaw']:
 b=zlib.decompress((r/'../w10/recipes'/f'{n}.scute.deflate').read_bytes());a=np.frombuffer(b[48:],dtype='<u4').reshape(-1,16);count=len(a);diff=a[:k].astype('i8')-pred.astype('i8');assert np.max(np.abs(diff))<=8
 # exact signed ULP residuals; tail stores original W14 XOR columns against previous record.
 tail=a[k:].copy();tail[0]=a[k]^a[k-1];tail[1:]=a[k+1:]^a[k:-1];tail[:,0]=a[k:,0]-a[k-1:-1,0]
 packedTail=tail.T.copy().view('u1').reshape(16,len(tail),4).transpose(0,2,1).copy().tobytes()
 raw=struct.pack('<4I',0x31324353,k,count,zlib.crc32(b))+b[:48]+diff.T.astype('i1').tobytes()+packedTail;c=C.compress(raw);old=(r/'../w14/recipes'/f'{n}.scuteSpec.zst').read_bytes();(r/f'{n}.scute21.zst').write_bytes(c)
 rec={'name':n,'records':count,'generated':k,'exactPredictedFields':int((diff==0).sum()),'fields':int(diff.size),'maxSignedBitResidual':int(np.abs(diff).max()),'oldPackedBytes':len(old),'newPackedBytes':len(c),'sourceRawBytes':len(b),'sourceRawSHA':hashlib.sha256(b).hexdigest(),'packedSHA':hashlib.sha256(c).hexdigest()};rows.append(rec);print(rec)
(r/'armor-proof.json').write_text(json.dumps(rows,indent=2))
