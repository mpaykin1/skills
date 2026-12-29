"""Recover exact rejected R1 privately, not a new candidate or public artifact."""
import hashlib,sys
from pathlib import Path
src,dst=map(Path,sys.argv[1:3])
sha=lambda s:hashlib.sha256(s).hexdigest()
b=src.read_bytes();assert sha(b)=='9c6ec4a935934a63c8f5e12870c496f22d67ed9d59111793068a5627518ec417'
s=b.decode();assert s.count('.17825+.10850*seed')==1
x=s.replace('.17825+.10850*seed','.115+.070*seed').encode()
assert sha(x)=='21113fda76b83b092ef8fe6134ef740e77cea6881a3b1b37dd3f344812be4831'
if src.resolve()==dst.resolve() or dst.exists():raise SystemExit('Use unused separate private path')
dst.write_bytes(x);print('Exact rejected R1 restored as separate private file, not accepted')

