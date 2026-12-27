#!/usr/bin/env python3
"""Extract selected original path descriptors from the exact user-provided Violet5 HTML."""
import gzip, hashlib, json, struct, sys
from pathlib import Path
SOURCE_SHA='923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b'
ALPH=''.join(chr(i) for i in range(33,127) if i not in (34,92,60))
def decode91(s):
 v=-1;b=n=0;out=bytearray()
 for c in s:
  x=ALPH.index(c)
  if v<0:v=x;continue
  v+=x*91;b|=v<<n;n+=13 if (v&8191)>88 else 14
  while n>7:out.append(b&255);b>>=8;n-=8
  v=-1
 if v>=0:out.append((b|v<<n)&255)
 return bytes(out)
def unpack_x(entry):
 z=gzip.decompress(decode91(entry['path']));codec=entry.get('xCodec');
 if codec not in ('fp','fp24'):return z
 wide=4 if codec=='fp' else 3;n,c=struct.unpack_from('<II',z);f=(len(z)-8-c)//wide
 assert 8+c+f*wide==len(z)
 out=bytearray(struct.pack('<I',n));i=8;j=0
 for _ in range(n):
  tag=z[i];i+=1;out.append(tag)
  if tag==0:
   k,nrings=z[i:i+2];i+=2;out.extend((k,nrings));count=2+4*k
  elif tag==1:
   out.extend(z[i:i+2]);i+=2;count=11
  elif tag==2:count=8
  elif tag==3:count=9
  else:raise ValueError('bad path tag')
  for _ in range(count):
   assert j<f
   if wide==3:out.append(0)
   for plane in range(wide):out.append(z[8+c+plane*f+j])
   j+=1
 assert i==8+c and j==f
 return bytes(out)
def unpack_records(data):
 n,=struct.unpack_from('<I',data);offset=4;records=[]
 def u():
  nonlocal offset
  a=data[offset];offset+=1;return a
 def f():
  nonlocal offset
  a,=struct.unpack_from('<f',data,offset);offset+=4;return round(a,5)
 def vec():return [f(),f(),f()]
 for _ in range(n):
  t=u()
  if t==0:
   k,nrings=u(),u();phase,rough=f(),f();points=[vec() for _ in range(k)];radii=[f() for _ in range(k)];records.append(['generic',points,radii,nrings,phase,rough])
  elif t==1:
   k,nrings=u(),u();records.append(['branch',vec(),vec(),vec(),k,f(),nrings,f()])
  elif t==2:records.append(['vine',vec(),f(),f(),f(),f(),f()])
  elif t==3:records.append(['weavevine',vec(),f(),f(),f(),f(),f(),f()])
  else:raise ValueError('unknown tag')
 assert offset==len(data)
 return records
if __name__=='__main__':
 src=Path(sys.argv[1]);out=Path(sys.argv[2]);assert hashlib.sha256(src.read_bytes()).hexdigest()==SOURCE_SHA
 s=src.read_text();i=s.index('"DATA":')+len('"DATA":');data,_=json.JSONDecoder().raw_decode(s[i:]); ids=[0,4,8,11]
 items=[]
 for idx in ids:
  item=data[2*idx];recs=unpack_records(unpack_x(item));points=[]
  for r in recs:
   if r[0]=='generic':points.extend(r[1])
   elif r[0]=='branch':points.extend([r[1],r[2]])
  bounds=[[min(p[j] for p in points),max(p[j] for p in points)] for j in range(3)]
  items.append({'source_id':item['name'],'source_sha256':hashlib.sha256(item['path'].encode()).hexdigest(),'bounds_zup':bounds,'records':recs})
 out.write_text(json.dumps({'source_sha256':SOURCE_SHA,'models':items},separators=(',',':'))+'\n')
 print('models',len(items),'records',[len(x['records']) for x in items], 'bytes',out.stat().st_size, 'bounds',[x['bounds_zup'] for x in items])
