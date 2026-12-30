import base64,json,gzip,struct,numpy as np
from pathlib import Path
for file in list(Path('baseline').glob('*-asset.mjs')):
 if file.name=='selected-asset.mjs':continue
 a=json.loads(file.read_text()[len('export default '):]);orig=0;new=0
 for k,v in a['regions'].items():
  raw=base64.b64decode(v);nv,ni=struct.unpack('<II',raw[:8]);off=8;blocks=[]
  for cnt,dt,dims in [(nv*3,'<i2',3),(nv*3,'i1',3),(nv*2,'<i2',2),(ni,'<u2',1)]:
   z=np.frombuffer(raw,dtype=dt,count=cnt,offset=off).reshape(-1,dims);off+=z.nbytes
   dz=np.diff(z,axis=0,prepend=np.zeros((1,dims),dtype=z.dtype)).astype(z.dtype)
   # transpose bytes by significance and channel: reversible modulo differences
   packed=dz.view('u1').reshape(-1,dims,z.dtype.itemsize).transpose(2,1,0).copy().tobytes()
   blocks.append(packed)
  out=raw[:8]+b''.join(blocks);orig+=len(gzip.compress(raw));new+=len(gzip.compress(out))
  a['regions'][k]=base64.b64encode(out).decode()
 dest=Path(file.name)
 dest.write_text('export default '+json.dumps(a,separators=(',',':')))
 print(file,orig,new,round((1-new/orig)*100,2))
