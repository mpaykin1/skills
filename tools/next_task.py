#!/usr/bin/env python3
"""ma-07: раздача задач — следующая задача с доски для Claude, ChatGPT или Codex.

Задачи берут ТОЛЬКО с доски (tools/doska.json, её пересчитывает board.yml каждые 10 минут).
Подходит задача СВОБОДНА (потом БРОШЕНА), у которой все зависимости ГОТОВО. Зависимости —
поле "after": [ID] в tools/tasks_extra.json или ID после слов «Зависит от» в тексте задачи
(«ma-06…ma-09» = ma-06, ma-07, ma-08, ma-09). Задача для одного исполнителя начинается с
«ChatGPT:», «Claude:» или «Codex:» — другим её не выдаём.

Запуск:
  python3 tools/next_task.py --me claude                 # следующая задача
  python3 tools/next_task.py --me chatgpt --pkg "общие"  # только в этом пакете
  python3 tools/next_task.py --me codex --all            # все доступные по порядку
Взял задачу — сразу ветка work/<ID> (доска покажет В РАБОТЕ), PR с [ID] в названии.
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WHO = {'claude': 'claude', 'chatgpt': 'chatgpt', 'gpt': 'chatgpt', 'codex': 'codex'}
ORDER = {'СВОБОДНА': 0, 'БРОШЕНА': 1}


def owner_of(what):
    m = re.match(r'\s*(Claude|ChatGPT|GPT|Codex)\s*:', what or '', re.I)
    return WHO[m.group(1).lower()] if m else None


def expand(a, b):
    """ma-06…ma-09 → [ma-06, ma-07, ma-08, ma-09]."""
    ma, mb = re.match(r'(.*?)(\d+)$', a), re.match(r'(.*?)(\d+)$', b)
    if not (ma and mb) or ma.group(1) != mb.group(1):
        return [a, b]
    w = len(ma.group(2))
    return [f'{ma.group(1)}{i:0{w}d}' for i in range(int(ma.group(2)), int(mb.group(2)) + 1)]


def deps_of(task, known):
    deps = list(task.get('after') or [])
    m = re.search(r'Зависит от (.+?)(?:\.|$)', task.get('what') or '')
    if m:
        part = m.group(1)
        for a, b in re.findall(r'([a-z0-9-]+)\s*(?:…|\.\.\.)\s*([a-z0-9-]+)', part):
            deps += expand(a, b)
        deps += re.findall(r'[a-z0-9]+(?:-[a-z0-9]+)+', part)
    return [d for d in dict.fromkeys(deps) if d in known and d != task['id']]


def available(board, me, pkg=None):
    tasks = board['tasks']
    status = {t['id']: t['status'] for t in tasks}
    out = []
    for i, t in enumerate(tasks):
        if t['status'] not in ORDER:
            continue
        own = owner_of(t.get('what'))
        if own and own != me:
            continue
        if pkg and pkg.lower() not in (t.get('pkg') or '').lower():
            continue
        if any(status[d] != 'ГОТОВО' for d in deps_of(t, status)):
            continue
        out.append((ORDER[t['status']], i, t))
    return [t for _, _, t in sorted(out, key=lambda x: (x[0], x[1]))]


def merge_after(board, extra_path=ROOT / 'tools' / 'tasks_extra.json'):
    """Поле after из tasks_extra.json (на доске его нет)."""
    if extra_path.exists():
        after = {t['id']: t.get('after') for t in json.loads(extra_path.read_text(encoding='utf-8')) if t.get('after')}
        for t in board['tasks']:
            if t['id'] in after:
                t['after'] = after[t['id']]
    return board


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument('--me', required=True, choices=sorted(WHO))
    ap.add_argument('--pkg')
    ap.add_argument('--all', action='store_true')
    a = ap.parse_args(argv)
    board = merge_after(json.loads((ROOT / 'tools' / 'doska.json').read_text(encoding='utf-8')))
    found = available(board, WHO[a.me], a.pkg)
    if not found:
        print('Свободных задач для тебя нет: все взяты, готовы или ждут зависимостей.')
        return 0
    for t in (found if a.all else found[:1]):
        print(f"{t['id']} [{t['status']}] {t.get('pkg', '')}\n  {t.get('what', '')}\n  ветка: work/{t['id']}  ·  PR: «[{t['id']}] …»")
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
