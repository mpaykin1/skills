from pathlib import Path
import hashlib,json,gzip,base64
p=Path('.');sha=lambda b:hashlib.sha256(b).hexdigest()
names=['cable-native-proof-on.json','cable-native-proof-off,reon,r13.json','cable-native-proof-hq,portrait.json','cable-native-proof-portrait.json']
if (p/'cable-unbatched-proof.json').exists():names+=['cable-unbatched-proof.json']
if (p/'cable-full-masonry-proof.json').exists():names+=['cable-full-masonry-proof.json']
if (p/'cable-native-proof-hq.json').exists():names+=['cable-native-proof-hq.json']
rows=[]
for n in names:
 raw=(p/n).read_bytes();packed=gzip.compress(raw,mtime=0);enc=base64.b64encode(packed);f=n+'.gz.b64';(p/f).write_bytes(enc)
 rows.append({'raw':n,'rawSHA256':sha(raw),'rawBytes':len(raw),'compressed':f,'gzipSHA256':sha(packed),'gzipBytes':len(packed),'encodedSHA256':sha(enc),'encodedBytes':len(enc)})
(p/'native-proof-index.json').write_text(json.dumps({'scope':'Lossless exact native JSON receipts; raw private artwork and user screenshots not included','files':rows},indent=2))
print(json.dumps(rows,indent=2))
