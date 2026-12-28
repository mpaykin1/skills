#!/usr/bin/env python3
"""Fetch only the exact open-source rendering runtime, in a new working directory. No scene/media."""
from pathlib import Path
import urllib.request,hashlib
p=Path(__file__).resolve().parent/'three.min.js'
b=urllib.request.urlopen('https://raw.githubusercontent.com/mrdoob/three.js/r160/build/three.min.js',timeout=60).read()
assert len(b)==669884
assert hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()=='0c2f4ba351000d47f413873d8bb9c1a2f18cb37a'
assert hashlib.sha256(b).hexdigest()=='170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa'
with p.open('xb') as f:f.write(b)
print(p.name,len(b))
