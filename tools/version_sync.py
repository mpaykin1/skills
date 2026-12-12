#!/usr/bin/env python3
"""MA-06 / ma-06: сверка версий скилов — список плагинов ChatGPT (владельца) против catalog.json.

Внутри репозитория версии уже сверяет check_skills.py (S2: catalog.json = plugin.json = SKILL.md).
Этот скрипт сверяет то, чего в репозитории нет: список плагинов, которые видит ChatGPT у владельца.

Список кладёт ChatGPT файлом inventory/gpt_plugins.json (полный, со всех страниц):
  {"exported_at": "2026-12-12", "source": "ChatGPT", "plugins": [
     {"name": "Grange", "version": "0.1.12", "aliases": ["grange-gif"], "excluded": false, "reason": ""}, ...]}
Имя сравнивается без регистра, пробелы и _ = дефис; совпадение по имени пакета, по имени скила из index
или по aliases. excluded: true — плагин сознательно не выкладывается (reason обязателен).

Запуск:
  python3 tools/version_sync.py              # отчёт в консоль
  python3 tools/version_sync.py --write      # ещё и inventory/VERSION_SYNC.md
  python3 tools/version_sync.py --check      # код 1, если файл списка испорчен (для skill-check)
Нет файла списка — так и пишет, код 0. Каталог руками не править: версии в репозитории меняются
только в самих пакетах (plugin.json / SKILL.md), catalog.json пересчитывает fix_catalog.py.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INV = ROOT / 'inventory' / 'gpt_plugins.json'
REPORT = ROOT / 'inventory' / 'VERSION_SYNC.md'


def norm(s):
    return re.sub(r'[\s_]+', '-', str(s).strip().lower())


def load_inventory(path=INV):
    """Возвращает (plugins, errors). Нет файла — ([], [])."""
    if not path.exists():
        return None, []
    try:
        data = json.loads(path.read_text(encoding='utf-8'))
    except Exception as e:
        return [], [f'{path.name}: не JSON ({e})']
    plugins = data.get('plugins') if isinstance(data, dict) else None
    if not isinstance(plugins, list):
        return [], [f'{path.name}: нет списка "plugins"']
    errors, seen = [], set()
    for i, p in enumerate(plugins):
        if not isinstance(p, dict) or not str(p.get('name', '')).strip():
            errors.append(f'plugins[{i}]: нет name')
            continue
        n = norm(p['name'])
        if n in seen:
            errors.append(f'plugins[{i}]: {p["name"]} повторяется')
        seen.add(n)
        if p.get('excluded') and not str(p.get('reason', '')).strip():
            errors.append(f'plugins[{i}]: {p["name"]} excluded без reason')
        if 'aliases' in p and not isinstance(p['aliases'], list):
            errors.append(f'plugins[{i}]: aliases должен быть списком')
    return plugins, errors


def catalog_names(cat):
    """{норм.имя: имя пакета} — пакеты и все скилы из index."""
    names = {}
    for p in cat.get('packages', []):
        names[norm(p['name'])] = p['name']
    for s in cat.get('index', []):
        pkg = s.get('package') or (s.get('path', '').split('/')[1] if s.get('path', '').startswith('packages/') else None)
        if pkg:
            names.setdefault(norm(s.get('name', '')), pkg)
    return names


def compare(plugins, cat):
    versions = {p['name']: str(p.get('version') or '') for p in cat.get('packages', [])}
    names = catalog_names(cat)
    res = {'same': [], 'diff': [], 'gpt_only': [], 'github_only': [], 'excluded': []}
    matched = set()
    for p in plugins:
        if p.get('excluded'):
            res['excluded'].append((p['name'], p.get('reason', '')))
            continue
        pkg = None
        for cand in [p['name']] + list(p.get('aliases') or []):
            pkg = names.get(norm(cand))
            if pkg:
                break
        if not pkg:
            res['gpt_only'].append((p['name'], str(p.get('version') or '')))
            continue
        matched.add(pkg)
        gv, cv = str(p.get('version') or ''), versions.get(pkg, '')
        (res['same'] if gv == cv else res['diff']).append((p['name'], pkg, gv, cv))
    res['github_only'] = sorted((n, v) for n, v in versions.items() if n not in matched)
    return res


def render(res, total):
    out = [f'# Сверка версий: ChatGPT ↔ GitHub (ma-06)', '',
           f'Плагинов у ChatGPT: {total}. Совпали: {len(res["same"])}. Разные версии: {len(res["diff"])}. '
           f'Только у ChatGPT: {len(res["gpt_only"])}. Только на GitHub: {len(res["github_only"])}. '
           f'Исключены: {len(res["excluded"])}.', '']
    if res['diff']:
        out += ['## Разные версии (новее — выложить или обновить пакет)', '', '| ChatGPT | пакет | у ChatGPT | на GitHub |', '|---|---|---|---|']
        out += [f'| {a} | `{b}` | {c} | {d} |' for a, b, c, d in res['diff']] + ['']
    if res['gpt_only']:
        out += ['## Только у ChatGPT (выложить пакетом по П1–П10)', '']
        out += [f'- {a} {b}'.rstrip() for a, b in res['gpt_only']] + ['']
    if res['github_only']:
        out += ['## Только на GitHub (проверить имя или aliases)', '']
        out += [f'- `{a}` {b}'.rstrip() for a, b in res['github_only']] + ['']
    if res['excluded']:
        out += ['## Исключены', ''] + [f'- {a}: {b}' for a, b in res['excluded']] + ['']
    return '\n'.join(out)


def main(argv):
    cat = json.loads((ROOT / 'catalog.json').read_text(encoding='utf-8'))
    plugins, errors = load_inventory()
    for e in errors:
        print('ОШИБКА:', e)
    if '--check' in argv:
        print('VERSION SYNC: ' + ('FAIL' if errors else 'PASS') + (' (списка от ChatGPT ещё нет)' if plugins is None else ''))
        return 1 if errors else 0
    if plugins is None:
        print(f'Списка от ChatGPT нет: {INV.relative_to(ROOT)}. Его выгружает ChatGPT (задача ma-06-gpt).')
        return 0
    text = render(compare(plugins, cat), len(plugins))
    print(text)
    if '--write' in argv:
        REPORT.write_text(text + '\n', encoding='utf-8')
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
