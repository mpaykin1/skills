#!/usr/bin/env python3
"""Prepare the exact private CPU negative switch; publish no derived game."""
import hashlib,json,sys
from pathlib import Path
a,b,o=Path(sys.argv[1]),Path(sys.argv[2]),Path(sys.argv[3])
sha=lambda bytes:hashlib.sha256(bytes).hexdigest()
src=a.read_bytes();cand=b.read_text()
assert sha(src)=='7c58c8dfa22e8e8765d9c5a5865cf2ef50887b1bdbde8e900ff31a99eb43dc90'
assert sha(cand.encode())=='5113b8ff788b2f2b92c8adf087b1916a833bc57bcf4f01c12b3640dbe00b1899'
key='const PILLAR_COLLISION=true,'
assert cand.count(key)==1
off=cand.replace(key,'const PILLAR_COLLISION=false,')
assert sha(off.encode())=='22b9926335c372a45f4fb51eac182e18a4dc0f98c0d245f1ca16bfd6f12bbca6'
o.mkdir(parents=True,exist_ok=True);(o/'QA-Off.html').write_text(off)
(o/'build.json').write_text(json.dumps(dict(sourceSHA256=sha(src),candidateSHA256=sha(cand.encode()),qaOffSHA256=sha(off.encode()))))
