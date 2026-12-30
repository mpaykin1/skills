from pathlib import Path as P
import gzip,hashlib,json,zlib,zstandard as z,re
src=P('../Needlewing-W32.html').read_bytes();assert hashlib.sha256(src).hexdigest()=='af28a50c3662e7870fc4b0aa7c071891a7bfba3a168583320e1edded1fd8eff7';s=src.decode('ascii')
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
assert packed['vessels']==1 and boot==10
old_boot=gzip.decompress(seg[boot]);assert sha(old_boot)=='0d0ce6dc486f3dd071d40438a12098cb3dcb401e2a4445b0c15e376aa6a12690'
# Preserve original fzstd bootstrap source exactly as a prefix, append our scoped source replay.
gen=P('vessel-generator.mjs').read_text().replace('export ','');restore=P('vessel-restore.mjs').read_text();restore=re.sub(r"(?m)^import .*\n",'',restore).replace('export ','')
append=("\n\n(()=>{\n"+gen+"\n"+restore+"\nwindow.W33restoreVessels=source=>{const proof={};const exact=restoreWV33(source,proof);window.__w33VesselProof=proof;return rawZstd(exact)};\n})();\n").encode()
new_boot=old_boot+append;P('bootstrap-w33.raw').write_bytes(new_boot);assert new_boot.startswith(old_boot)
seg[boot]=gzip.compress(new_boot,compresslevel=9,mtime=0);assert gzip.decompress(seg[boot])==new_boot
seg[1]=P('vessel-recipe-w33.zst').read_bytes();assert z.ZstdDecompressor().decompress(seg[1])==P('vessel-recipe-w33.raw').read_bytes()
for i in [1,boot]:checks[i][:]=[len(enc(seg[i])),len(seg[i]),zlib.crc32(seg[i])]
newParts=[];blob=bytearray()
for x in seg:w=enc(x);newParts.append([len(blob),len(w)]);blob.extend(w)
assert all(dec(bytes(blob[o:o+n]),len(seg[k]))==seg[k]for k,(o,n)in enumerate(newParts))
tail=s[end:];tail=one(tail,'const parts125='+dump(parts)+';','const parts125='+dump(newParts)+';');tail=one(tail,';const checks='+dump(oldC),';const checks='+dump(c))
# Existing packed vessel segment CRC has already passed checked91 in to64(). Restore it before main runtime.
insert='const w33Recipe=Uint8Array.from(atob(window.EMBEDDED_MODEL.vessels),x=>x.charCodeAt(0));window.EMBEDDED_MODEL.vessels=w22B64(window.W33restoreVessels(window.W20decompress(w33Recipe)));delete window.W33restoreVessels;'
tail=one(tail,'document.head.appendChild(loader);const packed=', 'document.head.appendChild(loader);'+insert+'const packed=')
license=P('upstream/numpy-LICENSE.txt').read_text();assert '--' not in license
tail+='\n<!-- NumPy v2.3.5 PCG64 and Ziggurat source adaptation; BSD-3-Clause\n'+license+'\n-->\n'
out=src[:start]+blob+tail.encode('ascii');P('../Needlewing-W33.html').write_bytes(out)
assert seg[9]==old[9] and all(x==y for i,(x,y)in enumerate(zip(seg,old))if i not in (1,10))
r={'sourceSHA':sha(src),'candidateSHA':sha(out),'before':len(src),'after':len(out),'save':len(src)-len(out),'changedSegments':[1,10],'unchangedSegments':9,'runtimeCompressedSHA':sha(seg[9]),'runtimeRawSHA':sha(z.ZstdDecompressor().decompress(seg[9])),'originalRendererSHA':sha(P('runtime.js').read_bytes()),'oldVesselsCompressed':len(old[1]),'newRecipeCompressed':len(seg[1]),'oldBootstrapCompressed':len(old[10]),'newBootstrapCompressed':len(seg[10]),'newBootstrapRawSHA':sha(new_boot),'oldBootstrapPrefixExact':True,'oldBootstrapPrefixSHA':sha(old_boot),'noChangedRendererJobs':True,'newRecipeSHA':sha(seg[1]),'numPyLicenseSHA':sha(license.encode()),'originalW32Retained':True}
P('build-w33-receipt.json').write_text(json.dumps(r,indent=2));print(r)
