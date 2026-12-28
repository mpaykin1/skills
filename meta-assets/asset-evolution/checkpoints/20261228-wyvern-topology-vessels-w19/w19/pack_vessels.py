import pathlib,struct,zstandard as z,numpy as np,json,hashlib
r=pathlib.Path('.');b=pathlib.Path('../w8/proc/vessels.q16.bin').read_bytes();a=list(struct.iter_unpack('<B6h',b));hist={};prev=(0,0);refs=[];coords=[];rs=[];ws=[];ids=[]
def wp(k,r):return 28507 if k else min(32767,((36864+45*r)*32767+51200)//102400)
for i,row in enumerate(a):
 k,ax,ay,bx,by,rad,w=row;j=hist.get((ax,ay));ref=i-j if j is not None else 0;refs.append(ref)
 if not ref:coords.extend([ax-prev[0],ay-prev[1]])
 coords.extend([bx-ax,by-ay]);hist[(bx,by)]=i;prev=(bx,by)
 pr=a[i-ref][5] if ref else a[i-1][5] if i else 0;rs.append(rad-pr);ws.append(w-wp(k,rad));ids.append(k)
def plane(v,signed=False):
 if signed:v=[(x<<1)^(x>>31) for x in v]
 assert all(0<=x<=65535 for x in v)
 return np.asarray(v,dtype='<u2').view(np.uint8).reshape(-1,2).T.copy().tobytes()
raw=struct.pack('<III',0x39315657,len(a),len(coords))+bytes(ids)+plane(refs)+plane(coords,1)+plane(rs,1)+plane(ws,1)
c=z.ZstdCompressor(level=19).compress(raw);(r/'vessels19.zst').write_bytes(c)
sha=lambda b:hashlib.sha256(b).hexdigest()
j={'sourceRawBytes':len(b),'sourceRawSHA':sha(b),'previousDeflateBytes':pathlib.Path('../w8/proc/vessels.q16.deflate').stat().st_size,'previousDeflateSHA':sha(pathlib.Path('../w8/proc/vessels.q16.deflate').read_bytes()),'rawTransformedBytes':len(raw),'newPackedBytes':len(c),'newPackedSHA':sha(c),'segments':len(a),'branchReferences':sum(x>0 for x in refs),'maxLookback':max(refs),'coordinateCount':len(coords)}
(r/'vessel-proof.json').write_text(json.dumps(j,indent=2));print(j)
