#!/usr/bin/env python3
"""Exact source intake. No maps/audio, no other models. Run in a new directory; never overwrite source."""
from pathlib import Path
import hashlib,urllib.request,json
ROOT=Path(__file__).resolve().parent
BASE='https://raw.githubusercontent.com/snowmaker/grip-school/c06633712730102292b171cd53f78c47ededa55e/'
R=json.loads((ROOT/'source-receipt.json').read_text())
BASIS='web/assets/basis-r180/'
files=[(x['file'],BASE+x['path'],x['gitBlob'],x['bytes'],x['sha256']) for x in R['files']]
files.extend([('basis_transcoder.js',BASE+BASIS+'basis_transcoder.js','6f02a4ac8504ea07512bd1106e7fe98012aecd6a',57529,'8478b5b6d6b74e7d3082b89f6417321d8d1dc0307f2b30d4484bb11b441696a1'),('basis_transcoder.wasm',BASE+BASIS+'basis_transcoder.wasm','bc64682561438128604ac550da774f8cc6617460',527333,'6cf17dc889352c42e9acf8897107978d127005fe3386c36a0e3845e27967630a'),('three.min.js','https://raw.githubusercontent.com/mrdoob/three.js/r160/build/three.min.js','0c2f4ba351000d47f413873d8bb9c1a2f18cb37a',669884,'170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa')])
for n,url,git,size,sha in files:
 with urllib.request.urlopen(url,timeout=90) as f:b=f.read()
 assert len(b)==size and hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()==git and hashlib.sha256(b).hexdigest()==sha, n
 with (ROOT/n).open('xb') as f:f.write(b)
 print(n,size,sha)
