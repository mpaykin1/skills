"""Inventory exact encoded payloads and evaluate reversible data transforms; no source asset alteration."""
from pathlib import Path
import gzip,hashlib,re,json,io,struct,numpy as np,collections
from PIL import Image
A=''.join(chr(i)for i in range(33,127)if i not in[34,92,60]);L={c:i for i,c in enumerate(A)}
def b91d(s):
 v=-1;b=n=0;o=bytearray()
 for c in s:
  u=L[c]
  if v<0:v=u
  else:
   v+=u*91;b|=v<<n;n+=13 if v&8191>88 else 14
   while n>7:o.append(b&255);b>>=8;n-=8
   v=-1
 if v>=0:o.append((b|v<<n)&255)
 return bytes(o)
def b91e(s):
 b=n=0;o=[]
 for v in s:
  b|=v<<n;n+=8
  if n>13:
   x=b&8191
   if x>88:b>>=13;n-=13
   else:x=b&16383;b>>=14;n-=14
   o.extend((A[x%91],A[x//91]))
 if n:o.append(A[b%91]);o.extend([A[b//91]]if n>7 or b>90 else [])
 return ''.join(o)
def gun(s):return gzip.decompress(b91d(s))
def pack(v):return b91e(gzip.compress(v,compresslevel=9,mtime=0))
def split_path(raw):
 d=memoryview(raw);n=struct.unpack_from('<I',d)[0];i=4;ctrl=bytearray();floats=bytearray();prev=None
 for j in range(n):
  t=d[i];ctrl.append(t);i+=1
  if t==0:
   k=d[i];ctrl.extend(d[i:i+2]);i+=2;m=2+4*k
  elif t==1:ctrl.extend(d[i:i+2]);i+=2;m=11
  elif t==2:m=8
  elif t==3:m=9
  else:raise ValueError(t)
  floats.extend(d[i:i+4*m]);i+=4*m
 assert i==len(raw)
 f=np.frombuffer(floats,dtype=np.uint8).reshape(-1,4)
 # Byte planes isolate low mantissa and high exponent/sign; exact original IEEE float bytes.
 p=f.T.copy().tobytes()
 return struct.pack('<II',n,len(ctrl))+ctrl+p
def join_path(raw):
 n,k=struct.unpack_from('<II',raw);ctrl=memoryview(raw)[8:8+k];f=np.frombuffer(raw[8+k:],dtype=np.uint8).reshape(4,-1).T.copy().tobytes();o=bytearray(struct.pack('<I',n));i=j=0
 for _ in range(n):
  t=ctrl[i];o.append(t);i+=1
  if t==0:q=ctrl[i];o.extend(ctrl[i:i+2]);i+=2;m=2+4*q
  elif t==1:o.extend(ctrl[i:i+2]);i+=2;m=11
  elif t==2:m=8
  elif t==3:m=9
  else:raise ValueError(t)
  o.extend(f[j:j+m*4]);j+=m*4
 assert i==len(ctrl)and j==len(f)
 return bytes(o)
def terrain_transform(raw,mode):
 a=np.frombuffer(raw,dtype='<i4').astype(np.int64);z=((a<<1)^(a>>63)).astype(np.uint32)
 if mode=='planes':return np.frombuffer(raw,dtype=np.uint8).reshape(-1,4).T.copy().tobytes()
 if mode=='zigzagplanes':return z.view(np.uint8).reshape(-1,4).T.copy().tobytes()
 if mode=='zigzag17':return np.packbits(((z[:,None]>>np.arange(17,dtype=np.uint32))&1).astype(np.uint8).T.ravel(),bitorder='little').tobytes()
 if mode=='zigzagvarint':
  o=bytearray()
  for x in z:
   x=int(x)
   while x>=128:o.append((x&127)|128);x>>=7
   o.append(x)
  return bytes(o)
 if mode=='zigzag16split':
  # Low two byte planes plus upper residual bitplane.
  lo=z.astype(np.uint16).view(np.uint8).reshape(-1,2).T.copy().tobytes();hi=np.packbits((z>>16).astype(np.uint8),bitorder='little').tobytes();return lo+hi
 raise ValueError(mode)
def terrain_inverse(raw,mode,n):
 if mode=='planes':return np.frombuffer(raw,dtype=np.uint8).reshape(4,-1).T.copy().tobytes()
 if mode=='zigzagplanes':z=np.frombuffer(raw,dtype=np.uint8).reshape(4,-1).T.copy().view('<u4').ravel()
 elif mode=='zigzag17':z=(np.unpackbits(np.frombuffer(raw,dtype=np.uint8),bitorder='little')[:17*n].reshape(17,n).astype(np.uint32)*((1<<np.arange(17,dtype=np.uint32))[:,None])).sum(axis=0,dtype=np.uint32)
 elif mode=='zigzag16split':
  lo=np.frombuffer(raw[:2*n],dtype=np.uint8).reshape(2,n).T.copy().view('<u2').ravel().astype(np.uint32);hi=np.unpackbits(np.frombuffer(raw[2*n:],dtype=np.uint8),bitorder='little')[:n].astype(np.uint32);z=lo|(hi<<16)
 elif mode=='zigzagvarint':
  z=[];q=b=0
  for x in raw:
   q|=(x&127)<<b
   if x&128:b+=7
   else:z.append(q);q=b=0
  z=np.asarray(z,dtype=np.uint32)
 else:raise ValueError(mode)
 return ((z>>1).astype(np.int32)^-(z&1).astype(np.int32)).astype('<i4').tobytes()
def obj(s,k):
 m=re.search(r'const '+k+r'=(.*?);\n',s);assert m;return json.loads(m.group(1)),m
def sha(x):return hashlib.sha256(x).hexdigest()
if __name__=='__main__':
 s=Path('mobile-rollback.html').read_text();assert sha(s.encode())=='4a6278dbb67106f23f67abb73f75d8c7be80d6858218e458b78176e363d46a78';D,_=obj(s,'DATA');C,_=obj(s,'CFG');H,_=obj(s,'W_HERO');M,_=obj(s,'W_MOTION')
 inv=[]
 def rec(v,path=''):
  if isinstance(v,dict):
   for k,x in v.items():rec(x,path+'/'+k)
  elif isinstance(v,list):
   for i,x in enumerate(v):rec(x,path+'/'+str(i))
  elif isinstance(v,str) and v.startswith('=Bh!!!!!'):
   raw=gun(v);inv.append({'path':path,'encoded':len(v),'gzip':len(b91d(v)),'raw':len(raw),'sha256':sha(raw)})
 for k,v in [('DATA',D),('CFG',C),('W_HERO',H),('W_MOTION',M)]:rec(v,k)
 forest=[]
 for e in D:
  raw=gun(e['path']);x=split_path(raw);assert join_path(x)==raw;z=pack(x);plain=pack(raw)
  forest.append({'name':e['name'],'old':len(e['path']),'split':len(z),'plain9':len(plain),'raw_sha':sha(raw)})
 ter=gun(C['terrainM']['height']);t=[]
 for mode in ['planes','zigzagplanes','zigzag17','zigzagvarint','zigzag16split']:
  x=terrain_transform(ter,mode);assert terrain_inverse(x,mode,len(ter)//4)==ter;z=pack(x);t.append({'mode':mode,'encoded':len(z),'raw':len(x)})
 jsons={}
 for k in ['VSTATIC_DEPTH','W_GROUND','W_BOUNDS','W_MOTION','CFG','DATA','W_HERO']:
  _,m=obj(s,k);v=m.group(1).encode();jsons[k]={'old':len(v),'gzip91':len(pack(v))}
 # All payloads are already individually compressed; quantify actual redundancy.
 seen={};dup=[]
 for r in inv:
  if r['sha256']in seen:dup.append([seen[r['sha256']],r['path']])
  else:seen[r['sha256']]=r['path']
 out={'original':len(s.encode()),'payloads':inv,'duplicate_raw_payloads':dup,'forest':forest,'terrain':{'original':len(C['terrainM']['height']),'modes':t},'json_compression':jsons}
 Path('inventory-X.json').write_text(json.dumps(out,indent=2));print('inventory',len(inv),'payload bytes',sum(r['encoded']for r in inv),'duplicate',len(dup));print('forest',sum(x['old']for x in forest),sum(min(x['old'],x['split'],x['plain9'])for x in forest));print('terrain',out['terrain']);print('json',jsons)
