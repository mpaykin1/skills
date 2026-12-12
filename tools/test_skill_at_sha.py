#!/usr/bin/env python3
"""Self-test of tools/skill_at_sha.py (os-01): resolve a skill from catalog.json index at a fixed commit SHA."""
import json, subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import skill_at_sha as s

FAIL = []
def ok(cond, msg):
    print(('OK   ' if cond else 'FAIL ') + msg)
    if not cond:
        FAIL.append(msg)

def git(repo, *a):
    return subprocess.check_output(['git', '-C', repo, *a], text=True).strip()

with tempfile.TemporaryDirectory() as d:
    git(d, 'init', '-q')
    git(d, 'config', 'user.email', 't@t'); git(d, 'config', 'user.name', 't')
    sk = Path(d, 'packages/demo/skills/demo/SKILL.md'); sk.parent.mkdir(parents=True)
    sk.write_text('---\nname: demo\ndescription: test\n---\n')
    cat = {'packages': [{'name': 'demo', 'version': '1.0.0', 'skill': 'packages/demo/skills/demo/SKILL.md',
                         'skills': ['packages/demo/skills/demo/SKILL.md']}],
           'index': [{'name': 'demo', 'description': 'test', 'path': 'packages/demo/skills/demo/SKILL.md',
                      'package': 'demo', 'copies': []}]}
    Path(d, 'catalog.json').write_text(json.dumps(cat))
    git(d, 'add', '-A'); git(d, 'commit', '-qm', 'one')
    sha = git(d, 'rev-parse', 'HEAD')
    r = s.resolve_at(d, 'demo', sha)
    ok(r['commit'] == sha and r['path'].endswith('demo/SKILL.md') and r['version'] == '1.0.0', 'resolves name -> path at the pinned SHA')
    ok(r['url'].endswith(sha + '/packages/demo'), 'url is pinned to the same SHA')
    # a later commit must not change what the old SHA returns
    sk.write_text('---\nname: demo\ndescription: changed\n---\n'); git(d, 'commit', '-qam', 'two')
    ok(s.resolve_at(d, 'demo', sha)['tree'] == r['tree'], 'old SHA still reads the old tree')
    for bad, why in (('nope', 'absent skill'), ('../x', 'unsafe name')):
        try:
            s.resolve_at(d, bad, sha); ok(False, why + ' rejected')
        except ValueError:
            ok(True, why + ' rejected')
    try:
        s.resolve_at(d, 'demo', 'main'); ok(False, 'branch name instead of SHA rejected')
    except ValueError:
        ok(True, 'branch name instead of SHA rejected')

print('ИТОГ:', 'FAIL' if FAIL else 'PASS')
sys.exit(1 if FAIL else 0)
