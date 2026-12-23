#!/usr/bin/env python3
"""Самопроверка check_skills.py: собирает маленький поддельный репозиторий с каждой ошибкой S1–S9
и проверяет, что каждая поймана, а чистый пакет проходит. Запуск: python3 tools/test_check_skills.py"""
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent


def skill(name, desc='Делает игру.', extra=''):
    return f'---\nname: {name}\ndescription: {desc}\n---\n{extra}\n'


def build(root):
    P = root / 'packages'
    files = {
        # чистый пакет
        'good/plugin.json': json.dumps({'version': '1.0.0'}),
        'good/skills/good/SKILL.md': skill('good', extra='Запусти `scripts/run.py`.'),
        'good/skills/good/scripts/run.py': 'print(1)\n',
        'good/skills/good/demo.html': '<script type="module" src="./app.js"></script>',
        'good/skills/good/app.js': "import {a} from './lib.js'; console.log(a)\n",
        'good/skills/good/lib.js': 'export const a = 1\n',
        'good/skills/good/parts/.fragments': 'части одного файла\n',              # S6 не для частей
        'good/skills/good/parts/02-zapusk.js': 'return 1\n',
        # пакет со всеми ошибками
        'bad/plugin.json': json.dumps({'version': '2.0.0'}),                         # S2 версия
        'bad/skills/bad/SKILL.md': skill('Bad_Name', 'x' * 1100, 'См. `scripts/missing.py`.'),  # S3 + S5
        'bad/skills/bad/app.js': "import {b} from './vendor/gone.js'\nfetch('./assets/model.glb')\nconst M = {url: './models/hero.vrm'}\n",  # S4 ×2
        'bad/skills/bad/index.html': '<script type="module" src="/src/main.js"></script>',  # S7
        'bad/skills/bad/broken.py': 'def f(:\n',                                      # S6
        'bad/skills/bad/conf.json': '{oops}',                                         # S6
        'bad/skills/bad/key.txt': 'token ghp_' + 'A' * 36,                            # S8 секрет
        'bad/skills/extra/SKILL.md': skill('extra'),                                  # S1 не в каталоге
        'bad/skills/shared/SKILL.md': skill('shared', 'Другая версия.'),               # S9
        'orphan/skills/orphan/SKILL.md': skill('orphan'),                             # S1 нет в каталоге
        'orphan/skills/shared/SKILL.md': skill('shared'),                             # S9 (пара к bad)
    }
    for rel, text in files.items():
        f = P / rel
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(text, encoding='utf-8')
    (P / 'bad/skills/bad/big.glb').write_bytes(b'version https://git-lfs.github.com/spec/v1\noid sha256:00\n')  # S8 LFS
    cat = {'schema': 1, 'packages': [
        {'name': 'good', 'version': '1.0.0', 'files': 8, 'skill': 'packages/good/skills/good/SKILL.md',
         'skills': ['packages/good/skills/good/SKILL.md']},
        {'name': 'bad', 'version': '1.0.0', 'files': 99, 'skill': 'packages/bad/skills/bad/SKILL.md',
         'skills': ['packages/bad/skills/bad/SKILL.md', 'packages/bad/skills/shared/SKILL.md']},
        {'name': 'ghost', 'version': '1.0.0', 'skill': 'packages/ghost/skills/ghost/SKILL.md'},  # S1 нет папки
    ]}
    (root / 'catalog.json').write_text(json.dumps(cat), encoding='utf-8')
    (root / 'tools').mkdir()
    shutil.copy(HERE / 'check_skills.py', root / 'tools/check_skills.py')


def main():
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        build(root)
        out = root / 'r.json'
        code = subprocess.run([sys.executable, str(root / 'tools/check_skills.py'), '--json', str(out)],
                              capture_output=True, text=True).returncode
        rep = json.loads(out.read_text(encoding='utf-8'))
        got = {k: {e['code'] for e in v} for k, v in rep.items()}
        want = {'bad': {'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9'}, 'orphan': {'S1', 'S9'}, 'ghost': {'S1'}}
        fails = []
        if code != 1:
            fails.append(f'код выхода {code}, нужен 1')
        if rep.get('good'):
            fails.append(f'чистый пакет помечен: {rep["good"]}')
        for k, codes in want.items():
            miss = codes - got.get(k, set())
            if miss:
                fails.append(f'{k}: не пойманы {sorted(miss)}')
        bad_msgs = [e['msg'] for e in rep.get('bad', [])]
        for need in ('vendor/gone.js', 'assets/model.glb', 'models/hero.vrm', 'broken.py', 'conf.json', 'Git LFS', 'секрет'):
            if not any(need in m for m in bad_msgs):
                fails.append(f'bad: нет сообщения про «{need}»')
        # режим PR: старые ошибки не валят, новая — валит
        code2 = subprocess.run([sys.executable, str(root / 'tools/check_skills.py'), '--baseline', str(out)],
                               capture_output=True, text=True).returncode
        if code2 != 0:
            fails.append(f'--baseline без новых ошибок: код {code2}, нужен 0')
        (root / 'packages/good/skills/good/app.js').write_text("import {a} from './nope.js'\n", encoding='utf-8')
        r3 = subprocess.run([sys.executable, str(root / 'tools/check_skills.py'), 'good', '--baseline', str(out)],
                            capture_output=True, text=True)
        if r3.returncode != 1 or 'nope.js' not in r3.stdout:
            fails.append('--baseline: новая ошибка не поймана')
    print('SELFTEST', 'FAIL\n  ' + '\n  '.join(fails) if fails else 'PASS (S1–S9, чистый пакет, режим PR)')
    return 1 if fails else 0


if __name__ == '__main__':
    raise SystemExit(main())
