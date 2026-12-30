import numpy as np,json,zstandard as z,zlib,hashlib,sys
from pathlib import Path
p=Path(sys.argv[1]) if len(sys.argv)>1 else Path('../wyvern-w31');out=Path(sys.argv[2]) if len(sys.argv)>2 else Path('.');out.mkdir(parents=True,exist_ok=True);meta=json.load(open(p/'source-payload-exact-spec.json'));raw=(p/'source-payload-exact.raw').read_bytes();o=0;sections=[]
for n in meta['sizes']:sections.append(raw[o:o+n]);o+=n
tail=raw[o:];P=np.fromfile(p/'gen/pos.bin','<u4');Q=np.fromfile(p/'w6/accessor-36.bin','<u4');X=np.frombuffer(sections[1],'<u1').reshape(4,-1).T.copy().reshape(-1).view('<u4');assert np.array_equal(P^X,Q)
diff=(Q-P).view(np.int32).reshape(-1,3).T.copy()
def varint(arr):
 out=bytearray()
 for n in arr.astype(np.int64).ravel():
  v=int((n<<1)^(n>>31))
  while v>=128:out.append((v&127)|128);v>>=7
  out.append(v)
 return bytes(out)
def decode(b,n):
 p=0;out=[]
 for _ in range(n):
  u=0;s=0
  while True:
   x=b[p];p+=1;u|=(x&127)<<s;s+=7
   if x<128:break
  out.append((u>>1)^-(u&1))
 assert p==len(b)
 return np.array(out,dtype=np.int32)
pos=varint(diff);assert np.array_equal((P+decode(pos,len(P)).reshape(3,-1).T.ravel().view(np.uint32)),Q)
B=np.frombuffer(sections[4],'<u4').reshape(meta['frames'],-1,16);M=B.transpose(2,1,0).copy().view(np.uint8).reshape(-1,4).T.copy().tobytes();C=np.frombuffer(M,'u1').reshape(4,-1).T.copy().reshape(-1).view('<u4').reshape(16,B.shape[1],B.shape[0]).transpose(2,1,0);assert np.array_equal(B,C)
new=sections.copy();new[1]=pos;new[4]=M
m={**meta,'sizes':[len(x)for x in new],'positionCodec':'signed-ulp-delta-component-varint','poseCodec':'component-joint-phase-byteplanes','sourcePoseCRC':zlib.crc32(sections[4]),'sourcePositionResidualCRC':zlib.crc32(pos)}
payload=b''.join(new)+tail
(out/'source-payload-w32.raw').write_bytes(payload);(out/'source-payload-w32-spec.json').write_text(json.dumps(m,separators=(',',':')))
co=z.ZstdCompressor(level=20)
r={'sourceRaw':len(raw),'newRaw':len(payload),'oldCompressed':len(co.compress(raw)),'newCompressed':len(co.compress(payload)),'positionOldBytes':len(sections[1]),'positionNewBytes':len(pos),'positionOldCompressed':len(co.compress(sections[1])),'positionNewCompressed':len(co.compress(pos)),'poseOldCompressed':len(co.compress(sections[4])),'poseNewCompressed':len(co.compress(M)),'sourcePositionCRC':m['sourcePositionCRC'],'sourcePoseCRC':m['sourcePoseCRC'],'sourcePositionExact':True,'sourcePoseExact':True}
(out/'precision-receipt.json').write_text(json.dumps(r,indent=2));print(r)
