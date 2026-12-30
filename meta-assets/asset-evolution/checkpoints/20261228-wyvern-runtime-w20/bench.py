import pathlib,struct,zstandard as z,numpy as np
C=z.ZstdCompressor(level=19)
def scan(q,c,signed=False):
 ty={1:'u1',2:'<u2',4:'<u4'};w=len(q)//c; # infer columns by explicit caller tuple
def variants(q,cols,w):
 d=np.frombuffer(q,dtype={1:'u1',2:'<u2',4:'<u4'}[w]).reshape(-1,cols);out={}
 for mode in ['raw','xor','delta']:
  x=d.copy()
  if mode=='xor':x[1:]=d[1:]^d[:-1]
  if mode=='delta':x[1:]=d[1:]-d[:-1]
  for kind in ['row','col','planes']:
   y=x if kind=='row' else x.T.copy()
   if kind=='planes':y=y.view('u1').reshape(cols,len(d),w).transpose(0,2,1).copy()
   b=y.tobytes();out[mode+kind]=len(C.compress(b))
 return sorted(out.items(),key=lambda v:v[1])
b=pathlib.Path('../w14/recipes/Ironback.scute14.raw').read_bytes();_,p,n,g,m=struct.unpack_from('<5I',b);N,F,S,E,M=struct.unpack_from('<5I',b,20);at=40; G=N-F;print('prefix',N,F,S,E,M)
parts=[('oldmap',M,1,1),('skin',S*20,5,4),('exceptions',E*24,6,4),('colors',G*6,3,2),('normals',G*6,3,2),('uv',G*4,2,2),('map',m,1,1),('seam',(n+7)//8,1,1),('pd',g*3,3,1),('ud',g*2,2,1),('nd',g*6,3,2),('cd',g*6,3,2),('joints',n*4,4,1),('weights',n*16,4,4)]
for name,l,c,w in parts:
 q=b[at:at+l];at+=l;print(name,len(q),len(C.compress(q)),variants(q,c,w)[:3],flush=True)
assert at==len(b)
