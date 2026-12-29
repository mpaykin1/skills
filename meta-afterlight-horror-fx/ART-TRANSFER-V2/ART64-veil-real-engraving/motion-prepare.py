#!/usr/bin/env python3
import hashlib,json,sys
from pathlib import Path
a,b,o=Path(sys.argv[1]),Path(sys.argv[2]),Path(sys.argv[3])
sha=lambda v:hashlib.sha256(v).hexdigest()
src=a.read_bytes();cand=b.read_text()
assert sha(src)=='7c58c8dfa22e8e8765d9c5a5865cf2ef50887b1bdbde8e900ff31a99eb43dc90'
assert sha(cand.encode())=='4b5958b74fabd0c09308e846c6c282fed83123137cc24e04a6d86caefbfb3cea'
key='const PILLAR_COLLISION=true,';assert cand.count(key)==1
off=cand.replace(key,'const PILLAR_COLLISION=false,')
assert sha(off.encode())=='7277b2646f4530a979f7e70b597722c10e7a22e7f65a0c8657bb5961a00f196d'
o.mkdir(parents=True,exist_ok=True);(o/'QA-Off.html').write_text(off)
(o/'build.json').write_text(json.dumps(dict(sourceSHA256=sha(src),candidateSHA256=sha(cand.encode()),qaOffSHA256=sha(off.encode()))))
