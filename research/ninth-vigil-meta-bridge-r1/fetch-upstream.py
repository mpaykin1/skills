"""Fetch only the exact licensed upstream technical sources needed for the CPU test.
No game audiovisual assets or audio/music modules are fetched.
Run from the source-only bridge directory; writes ../upstream unless --dest is set.
"""
import argparse, concurrent.futures, hashlib, json
from pathlib import Path
from urllib.request import urlopen
p=argparse.ArgumentParser();p.add_argument('--dest',type=Path,default=Path('../upstream'));args=p.parse_args()
m=json.loads((Path(__file__).parent/'upstream-provenance.json').read_text())
base='https://raw.githubusercontent.com/iamlukethedev/The-Ninth-Vigil/'+m['commit']+'/'
# Deliberate allowlist: exact ESM source closure for tests and LICENSE.
need={'LICENSE','package.json','src/core/EventBus.js','src/core/Rand.js',
      'src/chars/Bestiary.js','src/chars/monsters/AnimKit.js','src/chars/monsters/MonsterMaterials.js',
      'src/chars/monsters/Species.js','src/chars/monsters/Rigs.js','src/chars/monsters/RigKit.js',
      'src/chars/monsters/Clips.js','src/game/ai/Agent.js','src/game/ai/Archetypes.js','src/game/ai/Brain.js',
      'src/game/AI.js','src/game/ai/NavGrid.js','src/game/ai/Steering.js','src/game/ai/Perception.js','src/game/ai/PackDirector.js','src/game/ai/Boss.js','src/combat/physics/World.js','src/combat/physics/Broadphase.js','src/combat/physics/Shapes.js'}
rows=[r for r in m['source_only'] if r['path'] in need];assert {r['path'] for r in rows}==need
def fetch(r):
    path=r['path'];out=args.dest/path
    with urlopen(base+path, timeout=30) as f: data=f.read()
    assert len(data)==r['size'] and hashlib.sha256(data).hexdigest()==r['sha256'],path
    assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\x00'+data).hexdigest()==r['git_blob'],path
    out.parent.mkdir(parents=True,exist_ok=True)
    if out.exists() and out.read_bytes()!=data:raise RuntimeError('Refuse overwrite different existing '+str(out))
    out.write_bytes(data)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as x:list(x.map(fetch,rows))
print(f'{len(rows)} pinned MIT technical files, exact git blob + SHA-256.')
