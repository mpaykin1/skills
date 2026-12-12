#!/usr/bin/env python3
"""Тест tools/version_sync.py на временных данных (ma-06)."""
import json
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import version_sync as vs  # noqa: E402

CAT = {'packages': [{'name': 'grange', 'version': '0.1.12'}, {'name': 'music-skill', 'version': '0.22.0'},
                    {'name': 'meta-finish-fast', 'version': '1.2.0'}],
       'index': [{'name': 'meta-finish', 'path': 'packages/meta-finish-fast/skills/meta-finish/SKILL.md'}]}
ok = True


def check(name, cond):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name)
    ok = ok and cond


plugins = [{'name': 'Grange', 'version': '0.1.12'},                      # то же, другой регистр
           {'name': 'Music Skill', 'version': '0.23.0'},                 # пробел = дефис, версия новее
           {'name': 'Finish', 'version': '1.2.0', 'aliases': ['meta finish']},  # через alias и index
           {'name': 'Secret tool', 'version': '1.0', 'excluded': True, 'reason': 'личное'},
           {'name': 'Brand new', 'version': '0.1.0'}]
r = vs.compare(plugins, CAT)
check('совпало 2 (регистр, alias→index)', len(r['same']) == 2)
check('разная версия music-skill', r['diff'] == [('Music Skill', 'music-skill', '0.23.0', '0.22.0')])
check('только у ChatGPT: Brand new', r['gpt_only'] == [('Brand new', '0.1.0')])
check('только на GitHub: пусто', r['github_only'] == [])
check('исключён с причиной', r['excluded'] == [('Secret tool', 'личное')])
check('отчёт с числами', 'Разные версии: 1' in vs.render(r, len(plugins)))

with tempfile.TemporaryDirectory() as d:
    p = Path(d) / 'gpt_plugins.json'
    check('нет файла → None', vs.load_inventory(p) == (None, []))
    p.write_text('{oops', encoding='utf-8')
    check('битый JSON → ошибка', vs.load_inventory(p)[1] != [])
    p.write_text(json.dumps({'plugins': [{'name': 'a'}, {'name': 'A'}, {'name': 'b', 'excluded': True}]}), encoding='utf-8')
    errs = vs.load_inventory(p)[1]
    check('повтор имени и excluded без reason', len(errs) == 2)

print('ИТОГ:', 'PASS' if ok else 'FAIL')
sys.exit(0 if ok else 1)
