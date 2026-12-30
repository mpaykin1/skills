from pathlib import Path
import json,base64,hashlib
r=Path(__file__).resolve().parent
for m in r.rglob('*.zst.manifest.json'):
 j=json.loads(m.read_text());b=base64.b64decode(''.join((r/p).read_text() for p in j['parts']));assert len(b)==j['bytes'] and hashlib.sha256(b).hexdigest()==j['sha256'];(r/j['path']).write_bytes(b)
