"""Create C30 actual prebatch test alongside the already pinned C10 work files."""
from pathlib import Path
p=Path.cwd()
s=(p/'test-current-combined.mjs').read_text()
sentinel="const input=JSON.parse(fs.readFileSync('base-source-receipt.json'))"
assert s.count(sentinel)==1
(p/'test-quay-remnants.mjs').write_text(s.split(sentinel,1)[0]+(p/'audit-quay-remnants-tail.part').read_text())
