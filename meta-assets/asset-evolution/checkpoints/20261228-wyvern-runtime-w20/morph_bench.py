import pathlib,zstandard as z,zlib,json,numpy as np
C=z.ZstdCompressor(level=19);r=pathlib.Path('../w16/recipes');name='Ironback';spec=json.loads(zlib.decompress((r/f'{name}.morph16.deflate').read_bytes()));old=(r/f'{name}.morph16-map.zst').read_bytes();raw=z.ZstdDecompressor().decompress(old);n=spec['count'];f=spec['fallbackMapLength'];a=np.frombuffer(raw[f:f+n*36],dtype='u1').reshape(n,36);prefix=raw[:f];hi=raw[f+n*36:];print('original',len(old),len(raw),len(prefix),len(hi),flush=True)
def test(name,b):print(name,len(b),len(C.compress(prefix+b+hi)),flush=True)
test('raw',a.tobytes());test('transposed',a.T.copy().tobytes())
for k in (3,6,9,12,18):
 test('group'+str(k),a.reshape(n,36//k,k).transpose(1,0,2).copy().tobytes())
for k in (1,3,6,12,36):
 arr=a.reshape(n,36//k,k).transpose(1,0,2).copy()
 # split flags from low value; pack flag bits and low bits independently 
 bit=np.packbits((arr>=128).ravel(),bitorder='little').tobytes();low=(arr&127).tobytes();test('splitFlags'+str(k),bit+low)
 # low bitplanes (1 bpp) 
 planes=b''.join(np.packbits(((arr>>i)&1).ravel(),bitorder='little').tobytes() for i in range(8));test('planes'+str(k),planes)
