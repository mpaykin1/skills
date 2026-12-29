#!/usr/bin/env python3
"""Собирает ACHIEVEMENTS.md — постоянный список всех достижений (скилы, игры, боты) для GPT.

Источники: catalog.json (скилы), achievements/inventory.json (игры и сцены из артефактов Claude,
боты, что ещё не выложено), achievements/checks.json (журнал проверок раз в 4 дня).
Запуск: python3 tools/achievements_build.py          — перезаписать ACHIEVEMENTS.md
        python3 tools/achievements_build.py --check  — ошибка, если файл устарел или ссылки битые
"""
import json, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
GH = 'https://github.com/mpaykin1/'

def link(path):
    repo, _, p = path.partition(':')
    if not p:
        repo, p = 'skills', repo
    return f'[{repo}/{p}]({GH}{repo}/blob/main/{p})'

def build():
    cat = json.loads((ROOT / 'catalog.json').read_text('utf-8'))
    inv = json.loads((ROOT / 'achievements/inventory.json').read_text('utf-8'))
    checks = json.loads((ROOT / 'achievements/checks.json').read_text('utf-8'))
    pk = {p['name']: p for p in cat['packages']}
    desc = {}
    for e in cat['index']:
        desc.setdefault(e['package'], (e['name'], e['description'], e['path']))
    L = []
    w = L.append
    w('# ДОСТИЖЕНИЯ — скилы, игры и боты (одна ссылка навсегда)')
    w('')
    w('Постоянный адрес: https://github.com/mpaykin1/skills/blob/main/ACHIEVEMENTS.md — каждая проверка (раз в 4 дня) обновляет этот же файл. '
      'Файл собирается `python3 tools/achievements_build.py` из `catalog.json`, `achievements/inventory.json` и `achievements/checks.json`; руками не править.')
    w('')
    w('## Как GPT учится по этому списку')
    w('1. Перед любой работой прочитай правила: ' + link('meta6:AGENTS.md') + ' и ' + link('AGENTS.md') + ' (раздел «ОБЩАЯ БИБЛИОТЕКА СКИЛОВ»).')
    w('2. Найди скил под задачу в разделе «Скилы» и выполняй его SKILL.md вместе с файлами рядом.')
    w('3. Чтобы повторить приём из игры, открой её исходник в разделе «Игры и сцены»: это точная копия артефакта Claude (index.html и файлы рядом, `meta.json` — версия и отпечатки sha256). Бери код как есть (правило REUSE), не пересказывай по памяти.')
    w('4. Боты-проверщики — в разделе «Боты»: запускай их после каждой правки игры (0 ошибок, снимки экрана).')
    w('5. Научился новому — дополни скил через PR в mpaykin1/skills (AGENTS.md, п. 2–4). Не создавай второй список: этот файл — один.')
    w('')
    w('Общие правила для всех игр: ' + ', '.join(link(x) for x in [
        'GAME_IMPROVEMENT_RULES.md', 'ASCII_OPTIMIZATION_RULES.md', 'meta6:graf.md',
        'meta6-lab:automation/uluchshatel/PRAVILA.md']) + '.')
    w('')
    w(f'## Скилы ({len(pk)} пакетов, {len(cat["index"])} SKILL.md)')
    w('')
    w('| Скил | Когда использовать | SKILL.md |')
    w('|---|---|---|')
    for name in sorted(pk):
        n, d, p = desc.get(name, (name, '', pk[name].get('skill', '')))
        d = ' '.join(d.split())
        if len(d) > 180:
            d = d[:177].rstrip() + '…'
        w(f'| {name} | {d.replace("|", "/")} | {link(p)} |')
    w('')
    games = inv['artifacts']
    w(f'## Игры и сцены из артефактов Claude ({len(games)})')
    w('')
    w('Новые сверху. «Источник» — где лежит точный код. «Учиться» — подходящий скил.')
    w('')
    w('| Название | Вид | Канал | Обновлено | Источник | Учиться |')
    w('|---|---|---|---|---|---|')
    for g in sorted(games, key=lambda g: g['updated_at'], reverse=True):
        learn = ', '.join(g.get('skills', [])) or '—'
        w(f"| {g['title'].replace('|','/')} | {g['kind']} | {g.get('channel') or '—'} | {g['updated_at'][:10]} | {link(g['path'])} | {learn} |")
    w('')
    w(f'## Боты ({len(inv["bots"])})')
    w('')
    for b in inv['bots']:
        w(f"- **{b['name']}:** {b['what']} — {link(b['path'])}")
    w('')
    w('## Ещё не на GitHub')
    w('')
    for x in inv['missing']:
        w(f"- **{x['name']}:** {x['why']}")
    w('')
    w('## Журнал проверок')
    w('')
    w('| Дата | Добавлено | Коммит |')
    w('|---|---|---|')
    for c in checks:
        w(f"| {c['date']} | {c['added']} | {c.get('note','')} |")
    w('')
    return '\n'.join(L)

def main(argv):
    text = build()
    out = ROOT / 'ACHIEVEMENTS.md'
    if '--check' in argv:
        inv = json.loads((ROOT / 'achievements/inventory.json').read_text('utf-8'))
        bad = [g['path'] for g in inv['artifacts'] if g['path'].startswith('achievements/') and not (ROOT / g['path']).exists()]
        if bad:
            print('нет файлов:', bad); return 1
        if not out.exists() or out.read_text('utf-8') != text:
            print('ACHIEVEMENTS.md устарел: запусти python3 tools/achievements_build.py'); return 1
        print('ACHIEVEMENTS.md в порядке'); return 0
    out.write_text(text, 'utf-8')
    print('записано', out)
    return 0

if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
