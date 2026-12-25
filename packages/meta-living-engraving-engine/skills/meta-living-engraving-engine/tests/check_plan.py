#!/usr/bin/env python3
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
plan=(root/'reference/PLAN-RU.md').read_text()
status=json.loads((root/'reference/STATUS.json').read_text())
ids=re.findall(r'^\| ([AGWMQ]\d\d) \|',plan,re.M)
assert len(ids)==len(set(ids))==59
assert set(ids)==set(status['stages'])
assert status['next'] in ids
assert all(v in {'pending','candidate','verified','blocked','partial'} for v in status['stages'].values())
for f in ['runtime/engrave.js','runtime/demo.js','scripts/build_demo.py','reference/SOURCES.md','SKILL.md']:
 assert (root/f).is_file()
print('PASS 59 unique stages, coverage, state, source, runtime and packaging route')
