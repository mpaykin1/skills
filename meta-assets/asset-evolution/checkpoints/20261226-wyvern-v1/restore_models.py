"""Reassemble both published GLBs without altering their bytes."""
import hashlib
from pathlib import Path
from variant_delta import restore
ROOT=Path(__file__).resolve().parent
def read_parts(folder,pattern):return b''.join(x.read_bytes() for x in sorted((ROOT/folder).glob(pattern)))
a=read_parts('parts','ironback.glb.part-*')
d=read_parts('delta-parts','needlewing.delta.part-*')
assert hashlib.sha256(a).hexdigest()=='eed62c37ae4a2d83fd6a5acd4aa6bd067f0d5f8c24d57814a5d02a0a521874f1'
assert hashlib.sha256(d).hexdigest()=='5a8d53c2e7425c9a8432f71f3147eb136e079c1ff7b930b50aefc941bc5338aa'
b=restore(a,d)
assert hashlib.sha256(b).hexdigest()=='3522d652bf95374643bf6fdac100139e6d704bbaa89919fb124b8ea9c0eae078'
out=ROOT/'restored';out.mkdir(exist_ok=True)
(out/'Ironback-Meshopt-Lossless.glb').write_bytes(a)
(out/'Needlewing-Meshopt-Lossless.glb').write_bytes(b)
print('Both models restored and SHA-256 verified')
