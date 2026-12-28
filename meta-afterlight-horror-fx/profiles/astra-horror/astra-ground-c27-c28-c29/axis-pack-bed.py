"""Lossless float32 + per-slab uint16. No simplification or position quantization."""
import base64,gzip,json,struct,hashlib
from pathlib import Path as P
p=P(__file__).resolve().parent;q=json.loads((p/'axis-milled-floor.json').read_text());buf=bytearray(struct.pack('<H',len(q)))
for m in q:
 v=m['p'];ix=m['ix'];buf.extend(struct.pack('<iHH',-1 if m['id']=='foundation'else m['id'],len(v),len(ix)));buf.extend(b''.join(struct.pack('<3f',*a) for a in v));buf.extend(struct.pack('<'+'H'*len(ix),*ix))
blob=gzip.compress(buf,compresslevel=9,mtime=0);(p/'axis-bed-stock.mjs').write_text("export const MILLED='"+base64.b64encode(blob).decode()+"';\n")
(p/'axis-bed-size.json').write_text(json.dumps(dict(uncompressed=len(buf),compressed=len(blob),originalVertexCount=sum(len(v['p'])for v in q),decodedSHA=hashlib.sha256(buf).hexdigest()),indent=2))
