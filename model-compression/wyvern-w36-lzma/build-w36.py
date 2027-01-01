from pathlib import Path as P
import json,subprocess,sys,hashlib,struct,lzma,zstandard as z,zlib,gzip,re
# Use exact verified W35 self-contained input; independent raw bytes and slot checks.
import argparse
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


sha=lambda b:hashlib.sha256(b).hexdigest();dump=lambda b:json.dumps(b,separators=(',',':'))
opts={0: (2097152, 3, 0, 0), 1: (2097152, 2, 1, 2), 2: (2097152, 3, 0, 0), 3: (2097152, 2, 2, 1), 4: (2097152, 3, 0, 0), 5: (2097152, 2, 1, 2), 6: (2097152, 3, 0, 0), 7: (2097152, 3, 0, 0), 8: (1048576, 3, 0, 2), 9: (2097152, 3, 0, 0)}
parser=argparse.ArgumentParser();parser.add_argument('--source',required=True);parser.add_argument('--expect-sha',required=True);parser.add_argument('--out',required=True);args=parser.parse_args();expected={P(args.source).stem:args.expect_sha}
alpha=bytes(i for i in range(128) if i not in (0,13,60))
def enc(b):
 p=b+bytes((-len(b))%6);a=bytearray(len(p)//6*7)
 for k in range(0,len(p),6):
  v=int.from_bytes(p[k:k+6],'big');j=k//6*7+6
  for i in range(7):v,q=divmod(v,125);a[j-i]=alpha[q]
 return bytes(a)
here=P(__file__).resolve().parent
def exact_crlf(name,blob):
 b=(here/name).read_bytes().replace(b'\r\n',b'\n').replace(b'\n',b'\r\n')
 assert hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()==blob
 return b
up=exact_crlf('lzma-upstream.js','b20f6db520ac6b6b0c3fb237965a06affe2d989a');license=exact_crlf('LZMA-LICENSE.txt','7418466552ce66b3b1390d17e707332ff0bd9fb3');code=(here/'bounded-lzma.js').read_bytes()
append=b'\n(()=>{\n'+up+b'\n'+code+b'\nwindow.W36decodeLzma=w36DecodeLzma;window.W36stored=w36Stored;\n})();\n'
for name,expect in expected.items():
 s=P(args.source).read_bytes();assert sha(s)==expect;h=s.decode('ascii');old=parse(s);seg=old['segments'][:];assert len(seg)==11;parts=old['parts'];packed=old['packed'];p1=h.index(';const checks=');oldC=json.JSONDecoder().raw_decode(h[p1+len(';const checks='):])[0];c=json.loads(json.dumps(oldC));checks=[None]*len(parts);slots={}
 for k,v in packed.items():
  if v is None or k=='recipes':continue
  for j,id in enumerate(v if isinstance(v,list)else[v]):
   if id is not None:checks[id]=c[k][j];slots[id]=[k,j if isinstance(v,list)else -1]
 q=9;boot=10;checks[q]=c['runtime'][0];checks[boot]=c['bootstrap'][0]
 manifest=[];rows=[]
 for i in range(10):
  raw=z.ZstdDecompressor().decompress(seg[i]);assert len(raw)<=2000000
  ds,lc,lp,pb=opts[i];a=lzma.compress(raw,format=lzma.FORMAT_ALONE,filters=[dict(id=lzma.FILTER_LZMA1,preset=9|lzma.PRESET_EXTREME,dict_size=ds,lc=lc,lp=lp,pb=pb)])
  a=a[:5]+struct.pack('<Q',len(raw))+a[13:];assert lzma.decompress(a,format=lzma.FORMAT_ALONE)==raw
  if len(a)>=len(seg[i]) and i!=q:continue
  rows.append({'seg':i,'old':len(seg[i]),'new':len(a),'rawBytes':len(raw),'rawSHA':sha(raw),'rawCRC':zlib.crc32(raw)});seg[i]=a
  if i!=q:manifest.append(slots[i]+[len(raw),zlib.crc32(raw)])
 assert rows[-1]['seg']==9 and sum(x[2]for x in manifest)<=8000000
 seg[boot]=gzip.compress(old['bootstrap']+append,compresslevel=9,mtime=0)
 for i,x in enumerate(seg):checks[i][:]=[len(enc(x)),len(x),zlib.crc32(x)]
 newparts=[];body=bytearray()
 for x in seg:
  w=enc(x);newparts.append([len(body),len(w)]);body.extend(w)
 tag='<script id="w26-data" type="application/octet-stream">';start=h.index(tag)+len(tag);end=h.index('</script>',start);tail=h[end:]
 def one(a,b):
  global tail
  assert tail.count(a)==1;tail=tail.replace(a,b)
 one('const parts125='+dump(parts)+';','const parts125='+dump(newparts)+';')
 one(';const checks='+dump(oldC),';const checks='+dump(c))
 key='document.head.appendChild(loader);const w33Recipe='
 inject='document.head.appendChild(loader);const w36Rows='+dump(manifest)+';let w36Bytes=0;for(const [key,index,n,crc] of w36Rows){const model=window.EMBEDDED_MODEL;const b=Uint8Array.from(atob(index<0?model[key]:model[key][index]),x=>x.charCodeAt(0));const raw=window.W36decodeLzma(b,n,crc,crc32Bytes);w36Bytes+=raw.length;if(w36Bytes>8000000)throw Error("W36 total output limit");const wrapped=w22B64(window.W36stored(raw));if(index<0)model[key]=wrapped;else model[key][index]=wrapped;}const w33Recipe='
 one(key,inject)
 row=rows[-1];one('const w35Coded=window.W20decompress(packed);delete window.W20decompress;',f'const w35Coded=window.W36decodeLzma(packed,{row["rawBytes"]},{row["rawCRC"]},crc32Bytes);window.__w36Proof={{segments:w36Rows.length+1,decodedBytes:w36Bytes+w35Coded.length,exact:true}};delete window.W36decodeLzma;delete window.W36stored;delete window.W20decompress;')
 out=s[:start]+body+tail.encode('ascii')+b'\n<!-- js-lzma MIT pinned commit 3060ba8a5b5e6f4e7276d937b5e214979bf9f52b; source Git blob b20f6db520ac6b6b0c3fb237965a06affe2d989a\n'+license+b'\n-->\n'
 assert len(out)<len(s);file=P(args.out);file.write_bytes(out);r={'name':name,'parent':expect,'candidate':sha(out),'before':len(s),'after':len(out),'saved':len(s)-len(out),'segments':rows,'allPythonDecodedExact':True,'native':'HOLD'};P(args.out+'.receipt.json').write_text(json.dumps(r,indent=2));print({k:v for k,v in r.items()if k!='segments'},flush=True)
