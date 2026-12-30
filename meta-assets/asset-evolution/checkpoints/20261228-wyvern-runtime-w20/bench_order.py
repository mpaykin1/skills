import pathlib,struct,zstandard as z,numpy as np,zlib
C=z.ZstdCompressor(level=19)
b=pathlib.Path('../w14/recipes/Ironback.scute14.raw').read_bytes();_,p,n,g,m=struct.unpack_from('<5I',b);N,F,S,E,M=struct.unpack_from('<5I',b,20);at=40; G=N-F
def indices(q,n):
 a=[];k=0;i=0
 for _ in range(n):
  x=0;s=0
  while True:
   v=q[i];i+=1;x|=(v&127)<<s
   if not(v&128):break
   s+=7
  if x:
   x-=1;k+=(x>>1)^-(x&1);a.append(k)
 assert i==len(q)
 return np.array(a)
map=indices(b[at:at+M],N);assert len(map)==G
spec=zlib.decompress(pathlib.Path('../w10/recipes/Ironback.scute.deflate').read_bytes());starts=np.frombuffer(spec[48:],dtype='<u4').reshape(-1,16)[:,0];shape=np.searchsorted(starts,map,side='right')-1;local=map-starts[shape]
orders={'source':np.argsort(map,kind='stable'),'local':np.lexsort((shape,local))}
# actual source export order grouped local vertex and exact raw field; invert deterministically.
at+=M+S*20+E*24
for name,l,c,w in [('colors',G*6,3,2),('normals',G*6,3,2),('uv',G*4,2,2)]:
 q=b[at:at+l];at+=l;d=np.frombuffer(q,dtype='<u2').reshape(-1,c);res=[]
 for on,o in orders.items():
  a=d[o]
  for mode in ['raw','xor','delta']:
   x=a.copy()
   if mode=='xor':x[1:]=a[1:]^a[:-1]
   if mode=='delta':x[1:]=a[1:]-a[:-1]
   for kind in ['row','col','planes']:
    y=x if kind=='row' else x.T.copy()
    if kind=='planes':y=y.view('u1').reshape(c,len(d),w).transpose(0,2,1).copy()
    res.append((on,mode,kind,len(C.compress(y.tobytes()))))
 print(name,len(C.compress(q)),sorted(res,key=lambda v:v[-1])[:8],flush=True)
