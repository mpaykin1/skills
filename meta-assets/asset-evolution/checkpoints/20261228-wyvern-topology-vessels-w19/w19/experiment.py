import pathlib,struct,zlib,zstandard as z,numpy as np,json
p=pathlib.Path('../w8/proc/vessels.q16.bin');b=p.read_bytes();a=np.array(list(struct.iter_unpack('<B6h',b)),dtype=np.int32)
C=z.ZstdCompressor(level=19)
def size(x):return len(C.compress(x))
def zz(x):return ((x<<1)^(x>>31)).astype('<u2')
def planes(x):return x.view(np.uint8).reshape(-1,2).T.copy().tobytes()
print('old',len(zlib.compress(b,9)),size(b))
# record path as actual source consecutive chain: start reference to most recent exact endpoint (x,y); otherwise delta vs previous endpoint.
hist={};refs=[];coords=[];prev=(0,0);lastR=0;weights=[];rs=[];idx=[]
for i,row in enumerate(a):
 k,ax,ay,bx,by,r,w=map(int,row);start=(ax,ay);j=hist.get(start);ref= (i-j) if j is not None and i-j<65535 else 0;refs.append(ref)
 if ref==0:coords.extend([ax-prev[0],ay-prev[1]])
 coords.extend([bx-ax,by-ay]);hist[(bx,by)]=i;prev=(bx,by);rs.append(r-lastR);lastR=r
 pred=28507 if k else min(32767,round((.36+r/1024*.45)*32767));weights.append(w-pred);idx.append(k)
# direct quantization delta if start not ref; varint reference and coordinate channel.
def encvar(x):
 o=bytearray()
 for v in x:
  v=int(v)
  while v>=128:o.append((v&127)|128);v>>=7
  o.append(v)
 return bytes(o)
def zig(x):return (x<<1)^(x>>31)
arrs=[('ref',np.array(refs,dtype='<u2'),refs),('coords',zz(np.array(coords,dtype=np.int32)),[zig(v) for v in coords]),('radius',zz(np.array(rs,dtype=np.int32)),[zig(v) for v in rs]),('weight',zz(np.array(weights,dtype=np.int32)),[zig(v) for v in weights])]
print('references',sum(v>0 for v in refs),len(refs),'maxref',max(refs), 'coord range',min(coords),max(coords),'radius',min(rs),max(rs),'weight',min(weights),max(weights))
for n,v,var in arrs:print(n,[(k,len(d),size(d)) for k,d in [('raw',v.tobytes()),('planes',planes(v)),('var',encvar(var))]])
for method in ['var','planes','raw']:
 parts=[bytes(idx)]
 for n,v,var in arrs:parts.append(encvar(var) if method=='var' else planes(v) if method=='planes' else v.tobytes())
 print(method,sum(len(d) for d in parts),size(b''.join(parts)),sum(size(d) for d in parts))
