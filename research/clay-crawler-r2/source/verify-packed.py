from pathlib import Path
import gzip,zlib,hashlib,json,re
P=Path.cwd();s=(P/'ClayCrawler2.html').read_text();body=(P/'viewer.js').read_bytes();receipt=json.load(open('pack.json'))
alpha=''.join(chr(c)for c in range(33,127)if chr(c)not in '"\\<');rev={c:i for i,c in enumerate(alpha)}
def decode(text):
 a=bytearray();j=b=n=0;v=-1
 for c in text:
  x=rev[c]
  if v<0:v=x
  else:
   v+=x*91;b|=v<<n;n+=13 if v&8191>88 else 14
   while n>=8:a.append(b&255);b>>=8;n-=8
   v=-1
 if v>=0:a.append((b|v<<n)&255)
 return bytes(a)
payload=s.split('const packed="',1)[1].split('";',1)[0];raw=decode(payload);assert len(raw)==receipt['gzipBytes'] and zlib.crc32(raw)==receipt['gzipCRC']
assert gzip.decompress(raw)==body and zlib.crc32(body)==receipt['decodedCRC'] and hashlib.sha256(body).hexdigest()==receipt['payloadSHA']
old=(P.parent/'clay-multilegged-r1/ClayCrawler1.html').read_bytes()
assert hashlib.sha256(old).hexdigest()=='a27edfd199f1f159ed0da7507fe1d5840b5ebaed42797a3109616a818c8a9df3'
assert hashlib.sha256((P/'ClayCrawler2.html').read_bytes()).hexdigest()==receipt['sha']
neg=0
for bad in [payload[:90]+('!' if payload[90]!='!' else '#')+payload[91:],payload[:-1]]:
 x=decode(bad)
 if len(x)!=receipt['gzipBytes'] or zlib.crc32(x)!=receipt['gzipCRC']:neg+=1
 else:raise RuntimeError('invalid base91 accepted')
r={'oldSHA':hashlib.sha256(old).hexdigest(),'oldBytes':len(old),'newSHA':receipt['sha'],'newBytes':receipt['bytes'],'saving':len(old)-receipt['bytes'],'decodedEqual':True,'malformedRejected':neg,'sourceOwnerHTMLSHA':hashlib.sha256((P.parent/'clay-volume-r3/ClayVolume3.html').read_bytes()).hexdigest(),'sourceModelModuleSHA':hashlib.sha256((P.parent/'clay-volume-r3/model-r3.mjs').read_bytes()).hexdigest()}
(P/'pack-verify-receipt.json').write_text(json.dumps(r,indent=2));print(r)
