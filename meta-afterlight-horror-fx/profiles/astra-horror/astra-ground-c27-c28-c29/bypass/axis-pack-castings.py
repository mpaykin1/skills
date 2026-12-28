from pathlib import Path as P
import json,base64,struct
p=P(__file__).resolve().parent;chosen=json.loads((p/'axis-chosen-packing.json').read_text());assert len(chosen)==len(json.loads((p/"axis-support-shoe-rail.json").read_text())["missing"]), "a physical low station remains unsupported"
b=bytearray([len(chosen)])
for r in chosen:
 tag=int(r['id'].split()[-1]);b.extend(struct.pack('<HBB',tag,len(r['p']),len(r['ix'])));b.extend(b''.join(struct.pack('<3f',*v)for v in r['p']));b.extend(bytes(r['ix']))
(p/'axis-cast-recipe.mjs').write_text("export const CAST='"+base64.b64encode(b).decode()+"';\n")
