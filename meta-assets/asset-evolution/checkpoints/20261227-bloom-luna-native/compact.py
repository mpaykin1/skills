import pathlib,numpy as np,json,hashlib
r=pathlib.Path(__file__).parent
p=json.loads((r/'exact/parts.json').read_text())
o=r/'q16';o.mkdir(exist_ok=True)
for i,x in enumerate(p):
 a=np.fromfile(r/'exact'/f'{i}.v','<f4').reshape(-1,9)
 v=np.zeros((len(a),10),dtype='<i2')
 v[:,:3]=np.rint(a[:,:3]*16384).astype(np.int16)
 assert np.max(np.abs(v[:,:3]/16384-a[:,:3]))<=1/32768
 v[:,3:6]=np.rint(a[:,3:6]*16384).astype(np.int16)
 v[:,6:9]=np.rint(a[:,6:9]*4096).astype(np.int16)
 b=v[:,:9].astype('f4');b[:,:6]/=16384;b[:,6:9]/=4096
 x['maxAbsDelta']=np.max(np.abs(a-b),axis=0).tolist()
 x['packedVertexSha256']=hashlib.sha256(v.tobytes()).hexdigest()
 x['decodedVertexSha256']=hashlib.sha256(b.tobytes()).hexdigest()
 (o/f'{i}.v').write_bytes(v.tobytes())
 (o/f'{i}.i').write_bytes((r/'exact'/f'{i}.i').read_bytes())
(o/'parts.json').write_text(json.dumps(p,indent=2))
