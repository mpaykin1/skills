from pathlib import Path as P
import json,zstandard as z,zlib,hashlib,re,gzip
H=lambda b:hashlib.sha256(b).hexdigest()
alpha=bytes(i for i in range(128) if i not in (0,13,60));lookup={v:k for k,v in enumerate(alpha)}
def decode(st,n):
 assert len(st)==((n+5)//6)*7
 o=bytearray()
 for i in range(0,len(st),7):
  v=0
  for c in st[i:i+7]:v=v*125+lookup[c]
  assert v<2**48;o.extend(v.to_bytes(6,'big'))
 assert not any(o[n:]);return bytes(o[:n])
def parse(b):
 s=b.decode('ascii');p0=s.index('let packed=');p1=s.index(';const checks=',p0);d=json.loads(s[p0+len('let packed='):p1]);checks0=json.JSONDecoder().raw_decode(s[p1+len(';const checks='):])[0]
 parts=json.loads(s.split('const parts125=',1)[1].split(';',1)[0]);checks=[None]*len(parts)
 for k,v in d.items():
  if v is None or k=='recipes':continue
  for i,id in enumerate(v if isinstance(v,list) else [v]):
   if id is not None:checks[id]=checks0[k][i]
 q=int(re.search(r';let q=(\d+);let boot=',s)[1]);boot=int(re.search(r';let boot=(\d+);',s)[1]);checks[q]=checks0['runtime'][0];checks[boot]=checks0['bootstrap'][0]
 tag='<script id="w26-data" type="application/octet-stream">';i=s.index(tag)+len(tag);j=s.index('</script>',i);body=b[i:j];expectedOff=0;segments=[]
 for k,(off,n) in enumerate(parts):
  assert off==expectedOff and checks[k][0]==n
  raw=decode(body[off:off+n],checks[k][1]);assert zlib.crc32(raw)==checks[k][2];expectedOff+=n;segments.append(raw)
 assert expectedOff==len(body)
 jobs=json.loads(s.split(';const jobs=',1)[1].split(';const runtimeCheck=',1)[0]);rcheck=json.loads(s.split(';const runtimeCheck=',1)[1].split(';let q=',1)[0])
 return dict(parts=parts,segments=segments,bootstrap=gzip.decompress(segments[boot]),runtime=z.ZstdDecompressor().decompress(segments[q]),jobs=jobs,rcheck=rcheck,packed=d,tagOffset=i)
a=P('../wyvern-w33/Needlewing-W33.html').read_bytes();b=P('Needlewing-W34.html').read_bytes();old=parse(a);new=parse(b);assert old['packed']==new['packed'] and old['jobs']==new['jobs'] and old['rcheck']==new['rcheck']
changed=[i for i,(x,y) in enumerate(zip(old['segments'],new['segments']))if x!=y];assert changed==[9,10] and new['bootstrap'].startswith(old['bootstrap']) and new['bootstrap']==P('bootstrap-w34.raw').read_bytes()
assert new['runtime']==P('runtime-w34.raw').read_bytes() and old['runtime']==P('../wyvern-w33/needlewing-private/seg-9-runtime.bin.raw').read_bytes()
assert old['segments'][1]==new['segments'][1] and old['segments'][0]==new['segments'][0]
# Actual exact model recipe, original geometry, all texture segments and W33 vessel/boot source preserved.
P('actual-packed-runtime.bin').write_bytes(new['segments'][9]);P('actual-packed-bootstrap.raw').write_bytes(new['bootstrap']);P('actual-packed-jobs.json').write_text(json.dumps({'jobs':new['jobs'],'runtimeCheck':new['rcheck']},indent=2))
negative=[]
for name,index in [('geometry',0),('runtime',9),('bootstrap',10)]:
 mut=bytearray(b);i=new['tagOffset']+new['parts'][index][0];mut[i]=1 if mut[i]!=1 else 2
 try:parse(bytes(mut))
 except (AssertionError,ValueError,KeyError,UnicodeError):negative.append(name)
 else:raise RuntimeError('malformed package accepted')
r={'sourceSHA':H(a),'candidateSHA':H(b),'changedSegments':changed,'unchangedSegments':9,'sameGeometryCompressed':True,'sameW33VesselRecipeCompressed':True,'sameOtherTextureSegments':True,'sameJobsManifest':True,'sameOriginalRuntimeCheck':True,'oldBootstrapPrefixExact':True,'newRawContainerSHA':H(new['runtime']),'actualPackedRuntimeSHA':H(new['segments'][9]),'outerMalformedRejected':negative}
P('independent-pack-receipt.json').write_text(json.dumps(r,indent=2));print(r)
