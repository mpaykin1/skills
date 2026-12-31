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
import os
src=P(os.environ.get('W34_SOURCE_HTML','../wyvern-w33/Needlewing-W33.html')).read_bytes();assert H(src)=='2bc8f74d31b28268f859de276c033a1505b95b536438892515980c3cb64b359b'
D=P(os.environ.get('W34_SOURCE_DIR','source-w33'));D.mkdir(exist_ok=True)
r=parse(src);assert H(r['runtime'])=='e6c53273a202f6a112ac892f6fb88e8cfde6297f9ad9e12a454d4da4c500bbb2'
names=['geometryZstd','vessels','scuteSpec','eyeMaps-0','eyeMaps-1','scuteMap','hideMap','sailMap','morphMap','runtime','bootstrap']
for i,(name,b) in enumerate(zip(names,r['segments'])):
 (D/f'seg-{i}-{name}.bin').write_bytes(b)
 if 2<=i<=8:(D/f'seg-{i}-{name}.bin.raw').write_bytes(z.ZstdDecompressor().decompress(b))
(D/'seg-9-runtime.bin.raw').write_bytes(r['runtime']);(D/'bootstrap-w33.raw').write_bytes(r['bootstrap']);(D/'vessel-recipe-w33.zst').write_bytes(r['segments'][1]);(D/'jobs.json').write_text(json.dumps(r['jobs'],indent=2));(D/'meta.json').write_text(json.dumps({'packed':r['packed'],'runtimeCheck':r['rcheck']},indent=2))
off=0
for n,i,k,l,c in r['jobs']:
 b=r['runtime'][off:off+l];off+=l;assert len(b)==l and zlib.crc32(b)==c;(D/f'job-{n}-{i}.bin').write_bytes(b)
main=r['runtime'][off:];assert [len(main),zlib.crc32(main)]==r['rcheck'];(D/'runtime.js').write_bytes(main)
print('exact W33 local recovery',D,H(main))
