import numpy as np,zstandard as z,zlib,pathlib
C=z.ZstdCompressor(level=19);b=zlib.decompress(pathlib.Path('../w10/recipes/Ironback.scute.deflate').read_bytes());a=np.frombuffer(b[48:],dtype='<u4').reshape(-1,16);n=len(a)
def planes(x):return x.T.copy().view('u1').reshape(16,n,4).transpose(0,2,1).copy().tobytes()
def test(k,x):print(k,len(C.compress(b[:48]+planes(x))),flush=True)
raw=a.copy();raw[1:,0]-=a[:-1,0];test('raw',raw)
for lag in range(1,17):
 x=a.copy();x[lag:]=a[lag:]^a[:-lag];x[1:,0]=a[1:,0]-a[:-1,0];test('xor'+str(lag),x)
for lag in [1,2,3,4,5,6,8,12,16]:
 x=a.astype('i8');# signed monotone float bit-order mapping
 v=np.where(x&0x80000000,0xffffffff^x,x^0x80000000)
 d=v.copy();d[lag:]-=v[:-lag];d=((d<<1)^(d>>63)).astype('<u4');d[:lag]=a[:lag];d[1:,0]=a[1:,0]-a[:-1,0];test('delta'+str(lag),d)
