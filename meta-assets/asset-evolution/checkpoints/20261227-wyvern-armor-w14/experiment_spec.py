import numpy as np,zlib,zstandard,pathlib,json
r=pathlib.Path('.');out=[]
for name in ['Ironback','Needlewing','Crownback','Reedclaw']:
 b=zlib.decompress((r/'../w10/recipes'/f'{name}.scute.deflate').read_bytes());v=np.frombuffer(b[48:],dtype='<u4').reshape(-1,16)
 variants={'rawZstd':b,'bytePlanes':b[:48]+v.T.copy().view('u1').reshape(16,len(v),4).transpose(0,2,1).copy().tobytes()}
 d=v.copy();d[1:]=v[1:]^v[:-1];d[1:,0]=v[1:,0]-v[:-1,0];variants['xorPlanes']=b[:48]+d.T.copy().view('u1').reshape(16,len(v),4).transpose(0,2,1).copy().tobytes()
 d=v.copy();d[2:]=v[2:]^v[:-2];d[1:,0]=v[1:,0]-v[:-1,0];variants['xor2Planes']=b[:48]+d.T.copy().view('u1').reshape(16,len(v),4).transpose(0,2,1).copy().tobytes()
 o={k:len(zstandard.ZstdCompressor(level=19).compress(x)) for k,x in variants.items()};o['oldDeflate']=(r/'../w10/recipes'/f'{name}.scute.deflate').stat().st_size;o['name']=name;print(o);out.append(o)
(r/'spec-experiment.json').write_text(json.dumps(out,indent=2))
