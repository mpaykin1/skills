from pathlib import Path
import hashlib,json,gzip,base64
p=Path('.');sha=lambda b:hashlib.sha256(b).hexdigest()
names=['native-city-depth-'+m+'.json' for m in ('on','off','reon','hq','portrait')]
rows=[]
for n in names:
 raw=(p/n).read_bytes();gz=gzip.compress(raw,mtime=0);enc=base64.b64encode(gz);f=n+'.gz.b64';(p/f).write_bytes(enc)
 rows.append({'raw':n,'rawSHA256':sha(raw),'rawBytes':len(raw),'compressed':f,'gzipSHA256':sha(gz),'gzipBytes':len(gz),'encodedSHA256':sha(enc),'encodedBytes':len(enc)})
(p/'native-proof-index.json').write_text(json.dumps({'scope':'Exact lossless native JSON receipts, no private artwork/owner screenshot images published','files':rows},indent=2))
print('raw',sum(r['rawBytes']for r in rows),'gzip',sum(r['gzipBytes']for r in rows))
