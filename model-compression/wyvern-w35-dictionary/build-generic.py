from pathlib import Path as P
import argparse
import gzip,hashlib,json,zlib,zstandard as z,re
a=argparse.ArgumentParser();a.add_argument('--source',required=True);a.add_argument('--expect-sha',required=True);a.add_argument('--token',required=True,help='token transport prefix with .raw and .zst');a.add_argument('--out',required=True);a=a.parse_args();prefix=P(a.token);outPath=P(a.out);src=P(a.source).read_bytes();assert hashlib.sha256(src).hexdigest()==a.expect_sha;s=src.decode('ascii')
sha=lambda b:hashlib.sha256(b).hexdigest();dump=lambda x:json.dumps(x,separators=(',',':'),ensure_ascii=False)
alpha=bytes(i for i in range(128)if i not in (0,13,60));rv={v:k for k,v in enumerate(alpha)}
def dec(st,n):
 assert len(st)==((n+5)//6)*7;o=bytearray()
 for i in range(0,len(st),7):
  v=0
  for c in st[i:i+7]:v=v*125+rv[c]
  assert v<2**48;o.extend(v.to_bytes(6,'big'))
 assert not any(o[n:]);return bytes(o[:n])
def enc(b):
 p=b+bytes((-len(b))%6);s=bytearray(len(p)//6*7)
 for k in range(0,len(p),6):
  n=int.from_bytes(p[k:k+6],'big');j=k//6*7+6
  for i in range(7):n,r=divmod(n,125);s[j-i]=alpha[r]
 return bytes(s)
def one(s,a,b):assert s.count(a)==1,(a[:80],s.count(a));return s.replace(a,b)
tag='<script id="w26-data" type="application/octet-stream">';start=s.index(tag)+len(tag);end=s.index('</script>',start);body=src[start:end];p0=s.index('let packed=');p1=s.index(';const checks=',p0);packed=json.loads(s[p0+len('let packed='):p1]);c=json.JSONDecoder().raw_decode(s[p1+len(';const checks='):])[0];oldC=json.loads(json.dumps(c));parts=json.loads(s.split('const parts125=',1)[1].split(';',1)[0]);checks=[None]*len(parts)
for k,v in packed.items():
 if v is None or k=='recipes':continue
 for i,id in enumerate(v if isinstance(v,list)else[v]):
  if id is not None:checks[id]=c[k][i]
q=int(re.search(r';let q=(\d+);let boot=',s)[1]);boot=int(re.search(r';let boot=(\d+);',s)[1]);checks[q]=c['runtime'][0];checks[boot]=c['bootstrap'][0]
seg=[dec(body[o:o+n],checks[i][1])for i,(o,n)in enumerate(parts)];assert all(zlib.crc32(x)==checks[i][2]for i,x in enumerate(seg));old=seg[:]
old_boot=gzip.decompress(seg[boot]);assert old_boot.find(b'W34restoreRuntime')>=0
old_raw=z.ZstdDecompressor().decompress(seg[q]);assert old_raw[:4]==b'W34N'
codec=P('restore-tokens.mjs').read_text().replace('export function','function');append=("\n\n(()=>{\n"+codec+"\nwindow.W35restoreTokens=restoreW35Tokens;\n})();\n").encode()
new_boot=old_boot+append;assert new_boot.startswith(old_boot);seg[boot]=gzip.compress(new_boot,compresslevel=9,mtime=0)
seg[q]=prefix.with_suffix('.zst').read_bytes();assert z.ZstdDecompressor().decompress(seg[q])==prefix.with_suffix('.raw').read_bytes()
for i in [q,boot]:checks[i][:]=[len(enc(seg[i])),len(seg[i]),zlib.crc32(seg[i])]
newParts=[];blob=bytearray()
for x in seg:w=enc(x);newParts.append([len(blob),len(w)]);blob.extend(w)
assert all(dec(bytes(blob[o:o+n]),len(seg[k]))==seg[k]for k,(o,n)in enumerate(newParts))
tail=s[end:];tail=one(tail,'const parts125='+dump(parts)+';','const parts125='+dump(newParts)+';');tail=one(tail,';const checks='+dump(oldC),';const checks='+dump(c))
a='const coded=window.W20decompress(packed);delete window.W20decompress;const w34Proof={};'
b=f'const w35Coded=window.W20decompress(packed);delete window.W20decompress;const w35Proof={{}};const coded=window.W35restoreTokens(w35Coded,crc32Bytes,{zlib.crc32(old_raw)},w35Proof);window.__w35TokenProof=w35Proof;delete window.W35restoreTokens;const w34Proof={{}};'
tail=one(tail,a,b);out=src[:start]+blob+tail.encode('ascii');outPath.write_bytes(out)
assert all(x==y for i,(x,y) in enumerate(zip(seg,old))if i not in (q,boot)) ; markers=[m for m in [b'<!-- Tailfin-derived procedural source',b'<!-- Tailfin MIT source notice'] if m in src];assert len(markers)==1 and src[src.index(markers[0]):]==out[out.index(markers[0]):]
assert len(out)<len(src), (len(out),len(src))
r={'sourceSHA':sha(src),'candidateSHA':sha(out),'before':len(src),'after':len(out),'save':len(src)-len(out),'changedSegments':[q,boot],'unchangedSegments':9,'oldRuntimeCompressedBytes':len(old[q]),'newRuntimeCompressedBytes':len(seg[q]),'oldBootstrapCompressedBytes':len(old[boot]),'newBootstrapCompressedBytes':len(seg[boot]),'oldBootstrapPrefixExact':True,'oldW34RawCRC':zlib.crc32(old_raw),'oldW34RawSHA':sha(old_raw),'originalNoticesExact':True,'originalModelRetained':True,'originalJobsManifestUnchanged':True,'originalRuntimeCheckUnchanged':True}
outPath.with_suffix('.receipt.json').write_text(json.dumps(r,indent=2));print(r)
