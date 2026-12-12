#!/usr/bin/env python3
"""Self-test of tools/task_lock.py (os-02) on made-up PRs, no network."""
import datetime as dt, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from task_lock import find_locks, LEASE_MIN

FAIL = []
def ok(cond, msg):
    print(('OK   ' if cond else 'FAIL ') + msg)
    if not cond:
        FAIL.append(msg)

now = dt.datetime(2026, 12, 12, 20, 0, tzinfo=dt.timezone.utc)
m = lambda x: now - dt.timedelta(minutes=x)
def pr(n, files, created, commit, base='main'):
    return {'number': n, 'base': base, 'created': m(created), 'last_commit': m(commit), 'files': files}

me = pr(10, ['packages/a/SKILL.md', 'catalog.json'], 5, 1)
ok(find_locks(me, [pr(9, ['packages/a/SKILL.md'], 30, 10)], now) == [('packages/a/SKILL.md', 9, 10)], 'earlier active PR on the same file locks it')
ok(find_locks(me, [pr(9, ['packages/b/SKILL.md'], 30, 10)], now) == [], 'different files do not lock')
ok(find_locks(me, [pr(9, ['packages/a/SKILL.md'], 300, LEASE_MIN + 5)], now) == [], 'abandoned PR (no commit for the lease) does not lock')
ok(find_locks(me, [pr(11, ['packages/a/SKILL.md'], 1, 0)], now) == [], 'a later PR does not lock an earlier one')
ok(find_locks(me, [pr(9, ['catalog.json', 'tools/DOSKA.md'], 30, 1)], now) == [], 'robot files (catalog, board) never lock')
ok(find_locks(me, [pr(9, ['packages/a/SKILL.md'], 30, 1, base='lab/x')], now) == [], 'PR into another base branch does not lock')
ok(find_locks(me, [me], now) == [], 'PR does not lock itself')

print('ИТОГ:', 'FAIL' if FAIL else 'PASS')
sys.exit(1 if FAIL else 0)
