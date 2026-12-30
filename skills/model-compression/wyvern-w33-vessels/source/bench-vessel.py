from pathlib import Path
import struct,collections,numpy as np,zstandard as z,itertools
p=Path('seg-1-vessels.bin.raw').read_bytes();old=len(Path('seg-1-vessels.bin').read_bytes());magic,t,n=struct.unpack_from('<III',p);assert magic==959534679 and len(p)==12+7*t+2*n
a=12;kind=p[a:a+t];a+=t
def plane(k):
 global a
 s=np.frombuffer(p[a:a+2*k],np.uint8).reshape(2,k);a+=2*k
 return s[0].astype(np.uint16)|(s[1].astype(np.uint16)<<8)
ref=plane(t);coord=plane(n);dep=plane(t);rad=plane(t);assert a==len(p)
print(t,n,old)
for name,x in [('ref',ref),('coord',coord),('dep',dep),('rad',rad)]:
 print(name,'unique',len(np.unique(x)),'zero',np.count_nonzero(x==0),'range',x.min(),x.max(),'percentiles',np.percentile(x,[25,50,90,95,99]),'entropy',sum(-v*np.log2(v)for v in np.unique(x,return_counts=True)[1]/len(x)))
comp=lambda x:z.ZstdCompressor(level=20).compress(x)
def packv(x):
 b=bytearray()
 for k in x:
  k=int(k)
  while k>=128:b.append((k&127)|128);k>>=7
  b.append(k)
 return bytes(b)
def px(x):
 return x.astype('<u2').view(np.uint8).reshape(-1,2).T.copy().tobytes()
def p1(x):return x.astype('<u2').tobytes()
def delta(x):
 d=np.diff(x.astype(np.int32),prepend=0);return ((d<<1)^(d>>31)).astype(np.uint32)
def xor(x):
 x=x.astype(np.uint16);return x^np.roll(x,1) if x[0]==x[-1] else x^np.r_[0,x[:-1]]
def packbits(x,bits):
 y=np.asarray(x,dtype=np.uint16)
 return np.packbits(((y[:,None]>>np.arange(bits))&1).astype(np.uint8).reshape(-1),bitorder='little').tobytes()
def sparse(x):
 m=x!=0;return np.packbits(m,bitorder='little').tobytes()+packv(x[m])
for kindname,x in [('ref',ref),('coord',coord),('dep',dep),('rad',rad)]:
 opts={'plane':px(x),'interleaved':p1(x),'varint':packv(x),'delta-varint':packv(delta(x)),'xor-varint':packv(xor(x)),'sparse':sparse(x),'bitpacked':packbits(x,int(x.max()).bit_length())}
 rows=sorted((len(comp(b)),len(b),k)for k,b in opts.items())
 print(kindname,rows)
