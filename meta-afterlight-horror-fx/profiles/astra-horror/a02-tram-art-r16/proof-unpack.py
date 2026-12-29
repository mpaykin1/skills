from pathlib import Path
import hashlib,json,gzip,base64
p=Path('.');sha=lambda b:hashlib.sha256(b).hexdigest()
j=json.loads((p/'native-proof-index.json').read_text())
for r in j['files']:
 enc=(p/r['compressed']).read_bytes();assert len(enc)==r['encodedBytes'] and sha(enc)==r['encodedSHA256']
 gz=base64.b64decode(enc,validate=True);assert len(gz)==r['gzipBytes'] and sha(gz)==r['gzipSHA256']
 raw=gzip.decompress(gz);assert len(raw)==r['rawBytes'] and sha(raw)==r['rawSHA256']
 dst=p/r['raw']
 if dst.exists():assert dst.read_bytes()==raw
 else:dst.write_bytes(raw)
 print(r['raw'],len(raw),sha(raw))
