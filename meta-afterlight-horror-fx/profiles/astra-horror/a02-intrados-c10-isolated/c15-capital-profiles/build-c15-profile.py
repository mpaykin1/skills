"""Generate the C15 exact current-prebatch fixture without changing the original combined source.
Place this file, audit-capital-profile-tail.part and capital-profile-source.mjs beside the existing
C10 fixture build-current-cpu.py and its exact dependencies. First rebuild test-current-combined.mjs
using the previously published C10 build script if needed.
"""
from pathlib import Path
p=Path.cwd()
s=(p/'test-current-combined.mjs').read_text()
sentinel="const input=JSON.parse(fs.readFileSync('base-source-receipt.json'))"
assert s.count(sentinel)==1
(p/'test-capital-profile.mjs').write_text(s.split(sentinel,1)[0]+(p/'audit-capital-profile-tail.part').read_text())
