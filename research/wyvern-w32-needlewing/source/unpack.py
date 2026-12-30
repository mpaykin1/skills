from pathlib import Path
import json,zstandard as z,zlib,hashlib,re
P=Path('.');p=Path('../wyvern-w30/Needlewing-W30.html');b=p.read_bytes();s=b.decode('ascii')
sha=lambda x:hashlib.sha256(x).hexdigest();alpha=bytes(i for i in range(128)if i not in(0,13,60));lookup={v:k for k,v in enumerate(alpha)}
def dec(st,n):
 o=bytearray()
 for i in range(0,len(st),7):
  v=0
  for c in st[i:i+7]:v=v*125+lookup[c]
  o.extend(v.to_bytes(6,'big'))
 assert not any(o[n:]);return bytes(o[:n])
p0=s.index('let packed=');p1=s.index(';const checks=',p0);d=json.loads(s[p0+len('let packed='):p1]);c=json.JSONDecoder().raw_decode(s[p1+len(';const checks='):])[0];parts=json.loads(s.split('const parts125=',1)[1].split(';',1)[0]);checks=[None]*len(parts); names=[None]*len(parts)
for k,v in d.items():
 if v is None or k=='recipes':continue
 for i,id in enumerate(v if isinstance(v,list) else[v]):
  if id is not None:checks[id]=c[k][i];names[id]=k+('-'+str(i)if isinstance(v,list)else'')
q=int(re.search(r';let q=(\d+);let boot=',s)[1]);boot=int(re.search(r';let boot=(\d+);',s)[1]);checks[q]=c['runtime'][0];checks[boot]=c['bootstrap'][0];names[q]='runtime';names[boot]='bootstrap';tag='<script id="w26-data" type="application/octet-stream">';i=s.index(tag)+len(tag);j=s.index('</script>',i);t=b[i:j];segments=[dec(t[o:o+l],checks[k][1])for k,(o,l)in enumerate(parts)]
assert all(zlib.crc32(v)==checks[k][2]for k,v in enumerate(segments))
for k,v in enumerate(segments):
 Path(f'seg-{k}-{names[k]}.bin').write_bytes(v)
 print(k,names[k],len(v),v[:8].hex())
raw=z.ZstdDecompressor().decompress(segments[q]);jobs=json.loads(s.split(';const jobs=',1)[1].split(';const runtimeCheck=',1)[0]);runtimecheck=json.loads(s.split(';const runtimeCheck=',1)[1].split(';let q=',1)[0]);off=0
for k,ii,cod,n,crc in jobs:
 v=raw[off:off+n];off+=n;assert zlib.crc32(v)==crc;Path(f'job-{k}-{ii}.bin').write_bytes(v);print('job',k,ii,cod,n)
r=raw[off:];assert [len(r),zlib.crc32(r)]==runtimecheck;Path('runtime.js').write_bytes(r)
Path('jobs.json').write_text(json.dumps(jobs,indent=2));Path('meta.json').write_text(json.dumps({'packed':d,'checks':c,'parts':parts,'names':names,'q':q,'boot':boot,'runtimeCheck':runtimecheck},indent=2))
print('runtime source',len(r),sha(r))
