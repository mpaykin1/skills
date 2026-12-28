from pathlib import Path
import re,gzip,hashlib,json
import sys
r=Path(sys.argv[1]).resolve()
p=r/'Violet8-SafeUnified.html';s=p.read_text()
alphabet=''.join(chr(i) for i in range(33,127) if i not in (34,92,60));lookup={c:i for i,c in enumerate(alphabet)}
def encode(src):
 b=n=0;out=[]
 for x in src:
  b|=x<<n;n+=8
  if n>13:
   v=b&8191
   if v>88:b>>=13;n-=13
   else:v=b&16383;b>>=14;n-=14
   out.extend((alphabet[v%91],alphabet[v//91]))
 if n:
  out.append(alphabet[b%91])
  if n>7 or b>90:out.append(alphabet[b//91])
 return ''.join(out)
def decode(s):
 v=-1;b=n=0;a=bytearray()
 for c in s:
  x=lookup[c]
  if v<0:v=x
  else:
   v+=x*91;b|=v<<n;n+=13 if (v&8191)>88 else 14
   while n>7:a.append(b&255);b>>=8;n-=8
   v=-1
 if v>=0:a.append((b|v<<n)&255)
 return bytes(a)
ms=list(re.finditer(r'globalScript\("([^"]*)"\);',s));assert len(ms)==3
start=ms[1].end();end=s.index('const X_BAG=');forge=s[start:end].encode();assert len(forge)==43464
enc=encode(gzip.compress(forge,compresslevel=9,mtime=0));assert gzip.decompress(decode(enc))==forge
out=s[:start]+'\nglobalScript("'+enc+'");\n'+s[end:]
m2=list(re.finditer(r'globalScript\("([^"]*)"\);',out));assert len(m2)==4
assert m2[0].group(1)==ms[0].group(1) and m2[1].group(1)==ms[1].group(1) and m2[3].group(1)==ms[2].group(1)
assert gzip.decompress(decode(m2[2].group(1)))==forge
assert s[end:] == out[out.index('const X_BAG='):]
assert s[:start]==out[:start]
outp=r/'Violet8-SafeUnified-Transport.html';outp.write_text(out)
receipt={'status':'CPU_EXACT_SOURCE_TRANSPORT_CANDIDATE','baselineBytes':3936919,'pacedBytes':len(s.encode()),'candidateBytes':len(out.encode()),'deltaAgainstBaseline':len(out.encode())-3936919,'forgeSourceBytes':len(forge),'forgeEncodedBytes':len(enc),'forgeExactSHA':hashlib.sha256(forge).hexdigest(),'candidateSHA':hashlib.sha256(out.encode()).hexdigest(),'exactThreeDracoFullDrawXBagAndDecodedForge':True,'nativeProof':'PENDING_EXCLUSIVE_SLOT','not1MB':True}
(r/'transport-source-receipt.json').write_text(json.dumps(receipt,indent=2));print(json.dumps(receipt,indent=2))
