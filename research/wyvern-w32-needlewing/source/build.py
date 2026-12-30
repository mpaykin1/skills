from pathlib import Path
import json,zstandard as z,zlib,hashlib,re,gzip
P=Path('.');p=Path('../wyvern-w30/Needlewing-W30.html');b=p.read_bytes();s=b.decode('ascii')
sha=lambda x:hashlib.sha256(x).hexdigest();dump=lambda x:json.dumps(x,separators=(',',':'),ensure_ascii=False)
alpha=bytes(i for i in range(128) if i not in (0,13,60));lookup={v:k for k,v in enumerate(alpha)}
def dec(st,n):
 assert len(st)==((n+5)//6)*7
 o=bytearray()
 for i in range(0,len(st),7):
  v=0
  for c in st[i:i+7]:v=v*125+lookup[c]
  assert v<2**48;o.extend(v.to_bytes(6,'big'))
 assert not any(o[n:]);return bytes(o[:n])
def enc(b):
 p=b+bytes((-len(b))%6);s=bytearray(len(p)//6*7)
 for k in range(0,len(p),6):
  n=int.from_bytes(p[k:k+6],'big');j=k//6*7+6
  for i in range(7):n,r=divmod(n,125);s[j-i]=alpha[r]
 return bytes(s)
def one(s,a,b):
 assert s.count(a)==1,(a[:100],s.count(a))
 return s.replace(a,b)
p0=s.index('let packed=');p1=s.index(';const checks=',p0);d=json.loads(s[p0+len('let packed='):p1]);c=json.JSONDecoder().raw_decode(s[p1+len(';const checks='):])[0];parts=json.loads(s.split('const parts125=',1)[1].split(';',1)[0]);checks=[None]*len(parts)
for k,v in d.items():
 if v is None or k=='recipes':continue
 for i,id in enumerate(v if isinstance(v,list) else [v]):
  if id is not None:checks[id]=c[k][i]
q=int(re.search(r';let q=(\d+);let boot=',s)[1]);boot=int(re.search(r';let boot=(\d+);',s)[1]);checks[q]=c['runtime'][0];checks[boot]=c['bootstrap'][0]
tag='<script id="w26-data" type="application/octet-stream">';i=s.index(tag)+len(tag);j=s.index('</script>',i);t=b[i:j]
segments=[dec(t[o:o+l],checks[k][1]) for k,(o,l) in enumerate(parts)]
assert all(zlib.crc32(x)==checks[k][2] for k,x in enumerate(segments))
oldmap=segments[d['morphMap']];oldruntime=segments[q];raw=z.ZstdDecompressor().decompress(oldruntime);jobs=json.loads(s.split(';const jobs=',1)[1].split(';const runtimeCheck=',1)[0]);runtimecheck=json.loads(s.split(';const runtimeCheck=',1)[1].split(';let q=',1)[0]);off=0;data=[]
for k,ii,cod,n,crc in jobs:
 v=raw[off:off+n];off+=n;assert len(v)==n and zlib.crc32(v)==crc;data.append(v)
r=raw[off:];assert [len(r),zlib.crc32(r)]==runtimecheck
# Keep exact embedded main renderer; only the morph worker and source precision descriptor change.
newjobs=json.loads(json.dumps(jobs));
for k,job in enumerate(newjobs):
 if job[0]=='morphSpec':data[k]=(P/'source-payload-w32-spec.json').read_bytes()
 if job[0]=='morphWorkerGz':data[k]=(P/'worker-bundle.js').read_bytes()
 job[3]=len(data[k]);job[4]=zlib.crc32(data[k])
newruntimecheck=[len(r),zlib.crc32(r)]
co=z.ZstdCompressor(level=20)
segments[d['morphMap']]=co.compress((P/'source-payload-w32.raw').read_bytes());segments[q]=co.compress(b''.join(data)+r)
# Optional Blood gzip packing is allowed only for existing gzip bootstrap, with exact decoded payload.
old_boot=segments[boot];blood_boot=(P/'bootstrap-candidate.gz').read_bytes();br=json.loads((P/'blood-bootstrap-receipt.json').read_text());assert gzip.decompress(old_boot)==gzip.decompress(blood_boot)==(P/'bootstrap.raw').read_bytes()
selected_boot=br['selected']=='blood' and br['candidate_valid'] and len(blood_boot)<len(old_boot)
if selected_boot:segments[boot]=blood_boot
changed=[d['morphMap'],q]+([boot] if selected_boot else [])
for k in changed:
 ck=checks[k];ck[:]=[len(enc(segments[k])),len(segments[k]),zlib.crc32(segments[k])]
newparts=[];blob=bytearray()
for seg in segments:code=enc(seg);newparts.append([len(blob),len(code)]);blob.extend(code)
assert all(dec(bytes(blob[o:o+n]),len(segments[k]))==segments[k] for k,(o,n) in enumerate(newparts))
cc=json.JSONDecoder().raw_decode(s[p1+len(';const checks='):])[0] # old fresh
pre=s[:i];tail=s[j:]
tail=one(tail,'const parts125='+dump(parts)+';','const parts125='+dump(newparts)+';')
tail=one(tail,';const checks='+dump(cc),';const checks='+dump(c))
tail=one(tail,';const jobs='+dump(jobs),';const jobs='+dump(newjobs))
tail=one(tail,';const runtimeCheck='+dump(runtimecheck),';const runtimeCheck='+dump(newruntimecheck))
out=pre.encode('ascii')+blob+tail.encode('ascii')
(P/'Needlewing-W32.html').write_bytes(out);receipt={'source':sha(b),'candidate':sha(out),'before':len(b),'after':len(out),'save':len(b)-len(out),'old_map':len(oldmap),'new_map':len(segments[d['morphMap']]),'old_runtime':len(oldruntime),'new_runtime':len(segments[q]),'changed_segments':changed,'bootstrap_old':len(old_boot),'bootstrap_new':len(segments[boot]),'bootstrap_blood_selected':selected_boot,'bootstrap_decoded_sha':sha(gzip.decompress(segments[boot])),'old_job_count':len(jobs),'new_job_count':len(newjobs),'new_runtime_sha':sha(r),'new_map_raw_sha':sha((P/'source-payload-w32.raw').read_bytes())}
(P/'build-receipt.json').write_text(json.dumps(receipt,indent=2));print(receipt)
