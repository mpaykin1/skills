"""Generate both exact C09 CPU tests from the previous combined C10 fixture."""
from pathlib import Path
p=Path.cwd()
s=(p/'test-current-combined.mjs').read_text()
sentinel="const input=JSON.parse(fs.readFileSync('base-source-receipt.json'))"
assert s.count(sentinel)==1
base=s.split(sentinel,1)[0]
(p/'test-c09-structural-audit.mjs').write_text(base+(p/'c09-structural-audit-tail.part').read_text())
(p/'test-c09-seat.mjs').write_text(base+(p/'audit-c09-seat-tail.part').read_text())
