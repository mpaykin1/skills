from pathlib import Path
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
a=Path('../wyvern-w30/Needlewing-W30.html').read_bytes();b=Path('Needlewing-W32.html').read_bytes();old=parse(a);new=parse(b)
assert old['packed']==new['packed']
changed=[i for i,(x,y) in enumerate(zip(old['segments'],new['segments'])) if x!=y]
assert changed==[8,9,10]
assert old['bootstrap']==new['bootstrap']==Path('bootstrap.raw').read_bytes()
assert old['main']==new['main']
jchanged=[k[0] for k in old['jobData'] if old['jobData'][k]!=new['jobData'][k]]
assert set(jchanged)=={'morphSpec','morphWorkerGz'}
assert z.ZstdDecompressor().decompress(new['segments'][8])==Path('source-payload-w32.raw').read_bytes()
assert new['jobData'][('morphSpec',-1,'d')]==Path('source-payload-w32-spec.json').read_bytes()
assert new['jobData'][('morphWorkerGz',-1,'g')]==Path('worker-bundle.js').read_bytes()
mut=bytearray(b);i=new['tagOffset'];mut[i]=1 if mut[i]!=1 else 2
negatives=0
bootmut=bytearray(b);k=new['tagOffset']+new['parts'][10][0]+7;bootmut[k]=1 if bootmut[k]!=1 else 2
for bad in [bytes(mut),b[:i]+b[i+1:],bytes(bootmut)]:
 try:parse(bad)
 except (AssertionError,ValueError,KeyError,UnicodeError):negatives+=1
 else:raise RuntimeError('corrupted package accepted')
r={'sourceSHA':H(a),'candidateSHA':H(b),'before':len(a),'after':len(b),'segmentsChanged':changed,'unchangedSegments':8,'changedJobs':jchanged,'unchangedJobs':14,'bootstrapSHA':H(new['bootstrap']),'mainRendererSHA':H(new['main']),'newMapSHA':H(z.ZstdDecompressor().decompress(new['segments'][8])),'malformedRejected':negatives}
Path('pack-verify-receipt.json').write_text(json.dumps(r,indent=2));print(r)
