from pathlib import Path
import re,collections,zstandard as z,struct,time,json,hashlib
raw=Path('seg-9-runtime.bin.raw').read_bytes();rt=Path('runtime.js').read_bytes();base=len(Path('seg-9-runtime.bin').read_bytes());print('base',base,len(raw),len(rt),'nonascii',sum(x>=128 for x in rt))
jobs=json.load(open('jobs.json'));off=0;txt=[];binary=[]
for name,idx,kind,n,crc in jobs:
 v=raw[off:off+n];off+=n
 if all(x in (9,10,13) or 32<=x<=126 for x in v):txt.append((name,v))
 else:binary.append((name,v))
txt.append(('runtime',rt));print('text',[(n,len(v))for n,v in txt],'binary',[(n,len(v))for n,v in binary])
# All text segments in original order and preserve binary interleaving on restore.
t=b''.join(v for n,v in txt);b=b''.join(v for n,v in binary)
comp=lambda x:z.ZstdCompressor(level=20).compress(x)
print('split direct',len(comp(t))+len(comp(b)),len(comp(t+b)))
def varint(x):
 q=bytearray()
 while x>=128:q.append((x&127)|128);x>>=7
 q.append(x);return q
for patt in [rb'[A-Za-z_$][A-Za-z0-9_$]*',rb'[A-Za-z_$][A-Za-z0-9_$]*|[0-9]+',rb'[A-Za-z_$][A-Za-z0-9_$]*|[0-9]+|[^A-Za-z0-9_$\s]+',rb'[A-Za-z_$][A-Za-z0-9_$]*|[0-9]+(?:\.[0-9]+)?',rb'[A-Za-z_$][A-Za-z0-9_$]*|[0-9]+|[\s]+|.',rb'[A-Za-z_$][A-Za-z0-9_$]*|[0-9]+(?:\.[0-9]+)?|[^A-Za-z0-9_$\s]+|[\s]+']:
 print('pattern',patt)
 m=list(re.finditer(patt,t));freq=collections.Counter(x.group()for x in m)
 # Frequency sort, cap dictionary. Separate raw literals from ID stream; lengths encode gap.
 for cut in [128,512,2048,8192,65535]:
  order=[x for x,n in freq.most_common(cut) if n>1];ids={x:i+1 for i,x in enumerate(order)}
  d=b''.join(varint(len(x))+x for x in order);i0=0;idsbuf=bytearray();gaps=bytearray();lit=bytearray();count=0
  for x in m:
   q=ids.get(x.group())
   if q is None:continue
   gap=t[i0:x.start()];i0=x.end();idsbuf.extend(varint(q));gaps.extend(varint(len(gap)));lit.extend(gap);count+=1
  gap=t[i0:];gaps.extend(varint(len(gap)));lit.extend(gap)
  packed=struct.pack('<IIIII',len(d),len(idsbuf),len(gaps),len(lit),len(b))+d+idsbuf+gaps+lit+b
  # contiguous streams vs separate Zstd allows context adaptation. Exact combined only.
  s=len(comp(packed)); sep=sum(len(comp(x)) for x in [d,idsbuf,gaps,lit,b])+20
  print(cut,count,len(packed),s,sep,'save',base-min(s,sep),flush=True)
