#!/usr/bin/env python3
"""Self-test of tools/loop_guard.py (os-03) on made-up Slack conversations."""
import datetime as dt, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from loop_guard import check

FAIL = []
def ok(cond, msg):
    print(('OK   ' if cond else 'FAIL ') + msg)
    if not cond:
        FAIL.append(msg)

now = dt.datetime(2026, 12, 12, 20, 0, tzinfo=dt.timezone.utc)
at = lambda h: (now - dt.timedelta(hours=h)).isoformat()
PR = 'https://github.com/mpaykin1/skills/pull/'
owner = {'author': 'owner', 'ts': at(2), 'text': 'Claude, сделай os-02'}

r = check('claude', 'os-02', f'os-02 готово {PR}223', [owner], now)
ok(r[0], 'answer to the owner with a new link is allowed')
ok(not check('claude', 'os-02', 'os-02 готово', [owner], now)[0], 'L1 no GitHub link is denied')
ok(not check('claude', 'os-02', 'Спасибо!', [owner], now)[0], 'L5 bare thanks is denied')
ok(not check('claude', 'os-02', f'os-02 {PR}224', [owner, {'author': 'claude', 'ts': at(1), 'text': f'os-02 {PR}223'}], now)[0],
   'L2 writing right after own message is denied')
ok(not check('claude', 'os-02', f'os-02 {PR}223', [owner, {'author': 'chatgpt', 'ts': at(1), 'text': f'видел {PR}223'}], now)[0],
   'L4 repeating an already posted link is denied')
three = [{'author': 'claude', 'ts': at(h), 'text': f'os-02 {PR}{h}'} for h in (5, 4, 3)]
mixed = [three[0], {'author': 'chatgpt', 'ts': at(4.5), 'text': 'x'}, three[1], {'author': 'owner', 'ts': at(3.5), 'text': 'y'}, three[2], {'author': 'chatgpt', 'ts': at(1), 'text': 'z'}]
ok(not check('claude', 'os-02', f'os-02 {PR}999', mixed, now)[0], 'L3 fourth message on one task within 24h is denied')
old = [dict(m, ts=at(30)) for m in three] + [{'author': 'chatgpt', 'ts': at(1), 'text': 'z'}]
ok(check('claude', 'os-02', f'os-02 {PR}999', old, now)[0], 'L3 messages older than 24h do not count')
pingpong = [{'author': a, 'ts': at(6 - i), 'text': f'os-03 {PR}{300 + i}'} for i, a in enumerate(['chatgpt', 'claude'] * 3)]
ok(not check('chatgpt', 'os-03', f'os-03 {PR}999', pingpong, now)[0], 'L6 six agent messages in a row without the owner is denied')
ok(check('chatgpt', 'os-04', f'os-04 {PR}999', pingpong[:5] + [dict(owner, ts=at(1.5))] + pingpong[5:], now)[0],
   'L6 an owner message in between resets the run')
ok(check('claude', 'os-02', f'os-02 {PR}1', [], now)[0], 'empty conversation with a link is allowed')

print('ИТОГ:', 'FAIL' if FAIL else 'PASS')
sys.exit(1 if FAIL else 0)
