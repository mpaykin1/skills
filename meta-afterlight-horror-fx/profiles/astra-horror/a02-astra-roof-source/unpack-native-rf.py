"""Reconstitute the lossless native-canvas stream if it was stored as GitHub-friendly parts."""
from pathlib import Path
import hashlib,json,subprocess,sys
p=Path(__file__).resolve().parent
meta=json.loads((p/'native-evidence-index.json').read_text())
for item in meta['split']:
 dest=p/item['file']
 with dest.open('wb')as out:
  for a in item['parts']:
   b=(p/a['name']).read_bytes();assert hashlib.sha256(b).hexdigest()==a['sha256'];out.write(b)
 assert hashlib.sha256(dest.read_bytes()).hexdigest()==item['sha256']
print('Verified and assembled',len(meta['split']),'streams.')
if len(sys.argv)>1:subprocess.run([sys.executable,'pack-native-rf.py','--decode',sys.argv[1]],cwd=p,check=True)
