"""Deduplicate GLB resource buffers across variants, restoring exact target bytes."""
import hashlib, gzip, json, struct, sys
from pathlib import Path
def sha(b):return hashlib.sha256(b).digest()
def ranges(b):
 n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);o=28+n
 r=[]
 for v in j['bufferViews']:
  x=v.get('extensions',{}).get('EXT_meshopt_compression',v)
  if x.get('buffer')==0:r.append((o+x.get('byteOffset',0),x['byteLength']))
 return sorted(set(r))
def make(a,b):
 index={}
 for o,n in ranges(a):index[(n,sha(a[o:o+n]))]=o
 out=bytearray(b'MAD1'+sha(a)+sha(b));last=0
 def literal(raw):
  if raw:out.extend(struct.pack('<BI',1,len(raw)));out.extend(raw)
 for o,n in ranges(b):
  if o<last:raise ValueError('overlapping ranges')
  literal(b[last:o]);raw=b[o:o+n];key=(n,sha(raw))
  if key in index:out.extend(struct.pack('<BII',0,index[key],n))
  else:literal(raw)
  last=o+n
 literal(b[last:]);return gzip.compress(out,mtime=0,compresslevel=9)
def restore(a,p):
 d=gzip.decompress(p)
 if d[:4]!=b'MAD1' or d[4:36]!=sha(a):raise ValueError('wrong base')
 out=bytearray();i=68
 while i<len(d):
  op,n=struct.unpack_from('<BI',d,i);i+=5
  if op==0:
   length=struct.unpack_from('<I',d,i)[0];i+=4;out.extend(a[n:n+length])
  elif op==1:out.extend(d[i:i+n]);i+=n
  else:raise ValueError('bad opcode')
 if sha(out)!=d[36:68]:raise ValueError('output hash mismatch')
 return bytes(out)
if __name__=='__main__':
 mode,base,other,output=sys.argv[1:]
 a=Path(base).read_bytes();b=Path(other).read_bytes()
 result=make(a,b) if mode=='pack' else restore(a,b)
 if mode=='pack':assert restore(a,result)==b
 Path(output).write_bytes(result)
