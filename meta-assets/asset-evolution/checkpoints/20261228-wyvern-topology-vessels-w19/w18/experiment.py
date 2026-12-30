import numpy as np,zstandard as z,pathlib,json
D=pathlib.Path('scratch');C=z.ZstdCompressor(level=19);res=[]
for p in sorted(D.glob('*.raw')):
 a=np.fromfile(p,dtype='<u4' if p.stem=='Osteoderms' else '<u2').astype(np.int32).reshape(-1,3);old=p.with_suffix('.old').read_bytes();tri=p.with_suffix('.tri').read_bytes()
 x=a.reshape(-1);d={}
 def test(k,b):d[k]=len(C.compress(b))
 test('old',old);test('triWithoutRotations',tri)
 test('raw',a.astype('<u4').tobytes());test('rawColumns',a.T.astype('<u4').tobytes())
 for lag in [1,2,3,4,6,12,18,24,32,64]:
  delta=x.copy();delta[lag:]-=x[:-lag]; zz=((delta<<1)^(delta>>31)).astype('<u4')
  test('delta'+str(lag),zz.tobytes());test('deltaPlanes'+str(lag),zz.view(np.uint8).reshape(-1,4).T.copy().tobytes())
 # local triangle base index lag, offsets within triangle
 for lag in (1,2,4,8,16):
  q=a.copy();q[:,1:]-=a[:,:1];q[lag:,0]-=a[:-lag,0];zz=((q<<1)^(q>>31)).astype('<u4')
  test('triangleBase'+str(lag),zz.T.copy().tobytes())
  test('triangleBasePlanes'+str(lag),zz.T.copy().view(np.uint8).reshape(-1,4).T.copy().tobytes())
 print(p.stem,len(old),sorted(d.items(),key=lambda x:x[1])[:8],flush=True);res.append({'mesh':p.stem,'sizes':d})
json.dump(res,open('benchmark.json','w'),indent=2)
