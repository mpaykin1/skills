#!/usr/bin/env python3
"""Самопроверка tools/catalog_index.py (раздел index в catalog.json) на маленьком искусственном репозитории.
Каждая ловушка (сломанный путь, дубль имени, забытый скил, скил без шапки) должна давать FAIL."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

TOOL = Path(__file__).resolve().parent / 'catalog_index.py'


def skill(root, rel, name, desc='Use when testing.', body='x'):
    p = root / rel / 'SKILL.md'
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(f'---\nname: {name}\ndescription: {desc}\n---\n{body}\n', encoding='utf-8')
    return p


def run(root, *args):
    r = subprocess.run([sys.executable, str(TOOL), '--root', str(root), *args], capture_output=True, text=True)
    return r.returncode, r.stdout


def fresh():
    root = Path(tempfile.mkdtemp())
    skill(root, 'packages/alpha/skills/alpha', 'alpha')
    skill(root, 'packages/alpha/skills/shared-guard', 'shared-guard', body='short')
    skill(root, 'packages/beta/skills/shared-guard', 'shared-guard', body='much longer copy ' * 20)
    skill(root, 'meta-assets/projects/gamma/skills/gamma', 'gamma')
    (root / 'catalog.json').write_text(json.dumps({'schema': 'meta-skills/1', 'packages': [{'name': 'alpha'}]}), encoding='utf-8')
    assert run(root)[0] == 0
    return root


def main():
    ok = True

    def expect(title, cond, out=''):
        nonlocal ok
        print(('OK  ' if cond else 'FAIL ') + title)
        if not cond:
            print(out)
            ok = False

    root = fresh()
    code, out = run(root, '--check')
    expect('чистый реестр проходит', code == 0 and 'ИТОГ: PASS' in out, out)
    data = json.loads((root / 'catalog.json').read_text(encoding='utf-8'))
    expect('пакеты каталога не тронуты', data['packages'] == [{'name': 'alpha'}], data)
    names = [s['name'] for s in data['index']]
    expect('одно имя — одна строка', names == ['alpha', 'gamma', 'shared-guard'], names)
    sg = next(s for s in data['index'] if s['name'] == 'shared-guard')
    expect('главная копия — самая полная', sg['path'].startswith('packages/beta/') and len(sg['copies']) == 1, sg)

    root = fresh()
    skill(root, 'packages/delta/skills/delta', 'delta')
    code, out = run(root, '--check')
    expect('забытый новый скил → R5', code == 1 and 'R5' in out, out)

    root = fresh()
    data = json.loads((root / 'catalog.json').read_text(encoding='utf-8'))
    data['index'][0]['path'] = 'packages/nope/skills/nope/SKILL.md'
    (root / 'catalog.json').write_text(json.dumps(data), encoding='utf-8')
    code, out = run(root, '--check')
    expect('сломанный путь → R3', code == 1 and 'R3' in out, out)

    root = fresh()
    data = json.loads((root / 'catalog.json').read_text(encoding='utf-8'))
    data['index'].append(dict(data['index'][0]))
    (root / 'catalog.json').write_text(json.dumps(data), encoding='utf-8')
    code, out = run(root, '--check')
    expect('дубль имени → R4', code == 1 and 'R4' in out, out)

    root = fresh()
    (root / 'packages/eps/skills/eps').mkdir(parents=True)
    (root / 'packages/eps/skills/eps/SKILL.md').write_text('без шапки\n', encoding='utf-8')
    code, out = run(root, '--check')
    expect('скил без шапки → R1', code == 1 and 'R1' in out, out)

    root = fresh()
    skill(root, 'packages/zeta/skills/zeta', 'Zeta_Bad')
    code, out = run(root, '--check')
    expect('плохое имя → R2', code == 1 and 'R2' in out, out)

    print('ИТОГ: PASS' if ok else 'ИТОГ: FAIL')
    return 0 if ok else 1


if __name__ == '__main__':
    raise SystemExit(main())
