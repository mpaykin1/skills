from pathlib import Path
P=Path
import json,zstandard as z,zlib,hashlib,re,gzip
H=lambda b:hashlib.sha256(b).hexdigest()
alpha=bytes(i for i in range(128) if i not in (0,13,60));lookup={v:k for k,v in enumerate(alpha)}
def decode(st,n):
 assert len(st)==((n+5)//6)*7
 o=bytearray()
 for i in range(0,len(st),7):
  v=0
  for c in st[i:i+7]:v=v*125+lookup[c]
  assert v<2**48
  o.extend(v.to_bytes(6,'big'))
 assert not any(o[n:]);return bytes(o[:n])
def parse(b):
 s=b.decode('ascii');p0=s.index('let packed=');p1=s.index(';const checks=',p0)
 d=json.loads(s[p0+len('let packed='):p1]);checks0=json.JSONDecoder().raw_decode(s[p1+len(';const checks='):])[0]
 parts=json.loads(s.split('const parts125=',1)[1].split(';',1)[0]);checks=[None]*len(parts)
 for k,v in d.items():
  if v is None or k=='recipes':continue
  for i,id in enumerate(v if isinstance(v,list) else [v]):
   if id is not None:checks[id]=checks0[k][i]
 q=int(re.search(r';let q=(\d+);let boot=',s)[1]);boot=int(re.search(r';let boot=(\d+);',s)[1]);checks[q]=checks0['runtime'][0];checks[boot]=checks0['bootstrap'][0]
 tag='<script id="w26-data" type="application/octet-stream">';i=s.index(tag)+len(tag);j=s.index('</script>',i);body=b[i:j];expectedOff=0;segments=[]
 for k,(off,n) in enumerate(parts):
  assert off==expectedOff and checks[k][0]==n
  raw=decode(body[off:off+n],checks[k][1]);assert zlib.crc32(raw)==checks[k][2]
  expectedOff+=n;segments.append(raw)
 assert expectedOff==len(body)
 runtime=z.ZstdDecompressor().decompress(segments[q]);jobs=json.loads(s.split(';const jobs=',1)[1].split(';const runtimeCheck=',1)[0]);rcheck=json.loads(s.split(';const runtimeCheck=',1)[1].split(';let q=',1)[0]);off=0;jobData={}
 for name,idx,kind,n,crc in jobs:
  v=runtime[off:off+n];assert len(v)==n and zlib.crc32(v)==crc;off+=n;jobData[(name,idx,kind)]=v
 main=runtime[off:];assert [len(main),zlib.crc32(main)]==rcheck
 return dict(parts=parts,segments=segments,bootstrap=gzip.decompress(segments[boot]),jobData=jobData,main=main,packed=d,tagOffset=i)

a=P('../Needlewing-W32.html').read_bytes();b=P('../Needlewing-W33.html').read_bytes();old=parse(a);new=parse(b)
assert old['packed']==new['packed'];changed=[i for i,(x,y)in enumerate(zip(old['segments'],new['segments']))if x!=y];assert changed==[1,10]
assert old['main']==new['main'] and old['jobData']==new['jobData'] and old['segments'][9]==new['segments'][9]
assert new['bootstrap'].startswith(old['bootstrap']) and new['bootstrap']==P('bootstrap-w33.raw').read_bytes()
assert z.ZstdDecompressor().decompress(new['segments'][1])==P('vessel-recipe-w33.raw').read_bytes()
assert z.ZstdDecompressor().decompress(old['segments'][1])==P('seg-1-vessels.bin.raw').read_bytes()
negatives=[]
for name,index in [('payload',0),('recipe',1),('bootstrap',10)]:
 mut=bytearray(b);i=new['tagOffset']+new['parts'][index][0];mut[i]=1 if mut[i]!=1 else 2
 try:parse(bytes(mut))
 except (AssertionError,ValueError,KeyError,UnicodeError):negatives.append(name)
 else:raise RuntimeError('malformed package accepted')
r={'sourceSHA':H(a),'candidateSHA':H(b),'sameRenderer':True,'sameAll16Jobs':len(old['jobData'])==16,'sameEntireCompressedRuntime':True,'changedSegments':changed,'unchangedSegments':9,'oldBootstrapPrefixExact':True,'oldWV19SHA':H(z.ZstdDecompressor().decompress(old['segments'][1])),'recipeSHA':H(z.ZstdDecompressor().decompress(new['segments'][1])),'malformedRejected':negatives}
P('w33-independent-pack-receipt.json').write_text(json.dumps(r,indent=2));print(r)
