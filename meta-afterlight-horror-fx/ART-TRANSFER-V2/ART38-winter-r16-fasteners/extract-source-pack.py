from pathlib import Path
import hashlib,json
p=Path('/tmp/infinite-winter-r15-art14/WinterInfinity-R15.html');b=p.read_bytes()
assert hashlib.sha256(b).hexdigest()=='41dbfcf4373af3fcdbb1fdebb3a22e6a4b5b8b5b5e968fa1338be7c0b5180bd9'
s=b.decode();start=s.index('const WINTER_CAGE_PACK=')+len('const WINTER_CAGE_PACK=');end=s.index(';',start)
pack=s[start:end];assert len(json.loads(pack))==6;Path('source-pack.json').write_text(pack)
print('Original private R15 pack extracted exact, SHA',hashlib.sha256(pack.encode()).hexdigest())
