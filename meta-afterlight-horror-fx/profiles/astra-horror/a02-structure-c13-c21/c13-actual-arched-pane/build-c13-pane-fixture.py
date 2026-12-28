"""Recreate C13 actual source pane inventory and closed-glass candidate CPU tests."""
from pathlib import Path
p=Path.cwd();src=(p/'test-current-combined.mjs').read_text()
key="const input=JSON.parse(fs.readFileSync('base-source-receipt.json'))"
assert src.count(key)==1
base=src.split(key,1)[0]
(p/'test-c13-pane-inventory.mjs').write_text(base+(p/'c13-pane-inventory-tail.part').read_text())
(p/'test-c13-pane.mjs').write_text(base+(p/'audit-c13-pane-tail.part').read_text())
