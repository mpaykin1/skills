import pathlib,struct,zstandard as z,numpy as np
C=z.ZstdCompressor(level=19)
for f in pathlib.Path('../w14/recipes').glob('*.scute14.raw'):
 b=f.read_bytes();magic,p,n,g,m=struct.unpack_from('<5I',b);nf=n-g;at=20
 parts=[('prefix',p),('map',m),('seam',(n+7)//8),('pd',g*3),('ud',g*2),('nd',g*3*2),('cd',g*3*2),('fp',nf*3*4),('fu',nf*2*4),('fc',nf*4*2),('fn',nf*3*4),('joints',n*4),('weights',n*4*4)]
 print(f.stem,len(b),len(C.compress(b)),n,g)
 for name,l in parts:
  q=b[at:at+l];at+=l;print(name,l,len(C.compress(q)))
 assert at==len(b)
