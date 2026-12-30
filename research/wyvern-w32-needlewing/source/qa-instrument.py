from pathlib import Path
import json,zstandard as z,zlib,re,hashlib
dump=lambda x:json.dumps(x,separators=(',',':'),ensure_ascii=False)
alpha=bytes(i for i in range(128) if i not in (0,13,60));rv={v:k for k,v in enumerate(alpha)}
def dec(st,n):
 o=bytearray()
 for i in range(0,len(st),7):
  v=0
  for c in st[i:i+7]:v=v*125+rv[c]
  o.extend(v.to_bytes(6,'big'))
 assert not any(o[n:]);return bytes(o[:n])
def enc(b):
 p=b+bytes((-len(b))%6);s=bytearray(len(p)//6*7)
 for k in range(0,len(p),6):
  n=int.from_bytes(p[k:k+6],'big');j=k//6*7+6
  for i in range(7):n,r=divmod(n,125);s[j-i]=alpha[r]
 return bytes(s)
def one(s,a,b):assert s.count(a)==1;return s.replace(a,b)
for name,p in [('source',Path('../wyvern-w30/Needlewing-W30.html')),('candidate',Path('Needlewing-W32.html'))]:
 b=p.read_bytes();s=b.decode('ascii');tag='<script id="w26-data" type="application/octet-stream">';i=s.index(tag)+len(tag);j=s.index('</script>',i);txt=b[i:j];d=json.loads(s.split('let packed=',1)[1].split(';const checks=',1)[0]);c=json.JSONDecoder().raw_decode(s.split(';const checks=',1)[1])[0];parts=json.loads(s.split('const parts125=',1)[1].split(';',1)[0]);ck=json.loads(json.dumps(c));checks=[None]*len(parts)
 for k,v in d.items():
  if v is None or k=='recipes':continue
  for ii,id in enumerate(v if isinstance(v,list) else [v]):
   if id is not None:checks[id]=ck[k][ii]
 q=int(re.search(r';let q=(\d+);let boot=',s)[1]);boot=int(re.search(r';let boot=(\d+);',s)[1]);checks[q]=ck['runtime'][0];checks[boot]=ck['bootstrap'][0]
 seg=[dec(txt[o:o+l],checks[k][1])for k,(o,l)in enumerate(parts)];assert all(zlib.crc32(x)==checks[k][2]for k,x in enumerate(seg))
 raw=z.ZstdDecompressor().decompress(seg[q]);jobs=json.loads(s.split(';const jobs=',1)[1].split(';const runtimeCheck=',1)[0]);rc=json.loads(s.split(';const runtimeCheck=',1)[1].split(';let q=',1)[0]);off=sum(x[3]for x in jobs);r=raw[off:];assert [len(r),zlib.crc32(r)]==rc
 t=r.decode();t=one(t,'window.testRender=',Path('qa-hook.js').read_text()+'window.testRender=');rn=t.encode();rcn=[len(rn),zlib.crc32(rn)];seg[q]=z.ZstdCompressor(level=15).compress(raw[:off]+rn);checks[q][:]=[len(enc(seg[q])),len(seg[q]),zlib.crc32(seg[q])]
 new=[];blob=bytearray()
 for v in seg:e=enc(v);new.append([len(blob),len(e)]);blob.extend(e)
 tail=s[j:];tail=one(tail,'const parts125='+dump(parts)+';','const parts125='+dump(new)+';');tail=one(tail,';const checks='+dump(c),';const checks='+dump(ck));tail=one(tail,';const runtimeCheck='+dump(rc),';const runtimeCheck='+dump(rcn))
 out=b[:i]+blob+tail.encode('ascii');Path('qa-'+name+'.html').write_bytes(out);print(name,hashlib.sha256(b).hexdigest(),hashlib.sha256(out).hexdigest(),len(out))
