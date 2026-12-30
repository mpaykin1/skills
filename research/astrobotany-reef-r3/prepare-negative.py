from pathlib import Path
import hashlib,json
p=Path('AstroReef3.html');b=p.read_bytes();m=json.loads(Path('AstroReef3-pack.json').read_text());assert hashlib.sha256(b).hexdigest()==m['sha']
mark=b'const packed="';k=b.index(mark)+len(mark)+100;r=bytearray(b);r[k]=126 if b[k]!=126 else 125;assert r!=b;Path('corrupt.html').write_bytes(r)
