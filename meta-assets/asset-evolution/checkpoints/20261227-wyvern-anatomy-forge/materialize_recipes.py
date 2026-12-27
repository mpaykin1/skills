from pathlib import Path
import hashlib,base64,zlib,json
root=Path(__file__).resolve().parent
proof={x['name']:x['sha256'] for x in json.loads((root/'compile-proof.json').read_text())}
for src in sorted(root.glob('*.recipe.deflate.b64')):
    name=src.name.split('.')[0];data=zlib.decompress(base64.b64decode(src.read_text()))
    assert hashlib.sha256(data).hexdigest()==proof[name]
    (root/(name+'.recipe.json')).write_bytes(data)
    print(name,len(data))
