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
  python3 tools/version_sync.py --check-text # код 1, если текст скила у ChatGPT ≠ SKILL.md здесь (ma-11)

ma-11 — ОТПЕЧАТОК ТЕКСТА. Версий у ChatGPT нет (его каталог их не показывает), поэтому сверяем сам текст.
У каждого скила в "skills" ChatGPT пишет sha256 полного текста своего SKILL.md:
  {"name": "grange", ..., "skills": [{"name": "grange", "sha256": "<64 hex>"}]}
Отпечаток = sha256 текста в UTF-8 с переводами строк \n (\r\n → \n), без других изменений —
та же функция text_hash() ниже. Совпал отпечаток = на GitHub ровно тот текст, которым пользуется ChatGPT.
Нет файла списка — так и пишет, код 0. Каталог руками не править: версии в репозитории меняются
только в самих пакетах (plugin.json / SKILL.md), catalog.json пересчитывает fix_catalog.py.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INV = ROOT / 'inventory' / 'gpt_plugins.json'
REPORT = ROOT / 'inventory' / 'VERSION_SYNC.md'


def norm(s):
    return re.sub(r'[\s_]+', '-', str(s).strip().lower())


HEX64 = re.compile(r'^[0-9a-f]{64}$')


def text_hash(text):
    """Отпечаток полного текста SKILL.md (ma-11): sha256 UTF-8, переводы строк приведены к \n."""
    if isinstance(text, bytes):
        text = text.decode('utf-8', errors='replace')
    return hashlib.sha256(text.replace('\r\n', '\n').replace('\r', '\n').encode('utf-8')).hexdigest()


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
        for j, sk in enumerate(p.get('skills') or []):
            h = sk.get('sha256') if isinstance(sk, dict) else None
            if h is not None and not HEX64.match(str(h)):
                errors.append(f'plugins[{i}].skills[{j}]: sha256 не 64 hex-символа')
    return plugins, errors


def repo_skills(root=ROOT):
    """{(норм.пакет, норм.скил): (путь, отпечаток)} для всех packages/*/skills/*/SKILL.md."""
    out = {}
    for f in sorted((root / 'packages').glob('*/skills/*/SKILL.md')):
        out[(norm(f.parts[-4]), norm(f.parent.name))] = (str(f.relative_to(root)), text_hash(f.read_bytes()))
    return out


def compare_text(plugins, cat, skills):
    """ma-11: текст каждого скила ChatGPT (sha256) против SKILL.md в репозитории."""
    names = catalog_names(cat)
    res = {'text_same': [], 'text_diff': [], 'missing': [], 'no_hash': 0}
    for p in plugins:
        if p.get('excluded'):
            continue
        pkg = None
        for cand in [p['name']] + list(p.get('aliases') or []):
            pkg = names.get(norm(cand))
            if pkg:
                break
        for sk in p.get('skills') or []:
            h = sk.get('sha256') if isinstance(sk, dict) else None
            if not h:
                res['no_hash'] += 1
                continue
            key = (norm(pkg or p['name']), norm(sk.get('name', '')))
            got = skills.get(key)
            if not got:
                res['missing'].append((p['name'], sk.get('name', '')))
            elif got[1] == h:
                res['text_same'].append((p['name'], sk['name']))
            else:
                res['text_diff'].append((p['name'], sk['name'], got[0]))
    return res


def drifted_copies(skills):
    """Один и тот же скил в нескольких пакетах с разным текстом — непонятно, какой копией пользуется ChatGPT."""
    by = {}
    for (pkg, sk), (path, h) in skills.items():
        by.setdefault(sk, []).append((path, h))
    return sorted((sk, [p for p, _ in v]) for sk, v in by.items() if len({h for _, h in v}) > 1)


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


def render_text(tr, drift):
    out = ['## Текст скилов: ChatGPT ↔ GitHub (ma-11)', '',
           f'Совпал текст: {len(tr["text_same"])}. Текст разный: {len(tr["text_diff"])}. '
           f'Нет на GitHub: {len(tr["missing"])}. Без отпечатка sha256: {tr["no_hash"]}.', '']
    if tr['text_diff']:
        out += ['### Текст разный — выложить полный текст из ChatGPT или обновить копию в ChatGPT', '']
        out += [f'- {a} / {b}: `{c}`' for a, b, c in tr['text_diff']] + ['']
    if tr['missing']:
        out += ['### Скил есть у ChatGPT, файла на GitHub нет', '']
        out += [f'- {a} / {b}' for a, b in tr['missing']] + ['']
    if drift:
        out += ['### Один скил в нескольких пакетах с разным текстом', '']
        out += [f'- {sk}: ' + ', '.join(f'`{p}`' for p in paths) for sk, paths in drift] + ['']
    return '\n'.join(out)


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
    skills = repo_skills()
    tr = compare_text(plugins, cat, skills)
    if '--check-text' in argv:
        bad = len(tr['text_diff']) + len(tr['missing'])
        print(render_text(tr, []))
        print('TEXT SYNC: ' + ('FAIL' if bad or errors else 'PASS') + f' (совпало {len(tr["text_same"])}, '
              f'разный текст {len(tr["text_diff"])}, нет на GitHub {len(tr["missing"])}, без sha256 {tr["no_hash"]})')
        return 1 if bad or errors else 0
    text = render(compare(plugins, cat), len(plugins)) + '\n' + render_text(tr, drifted_copies(skills))
    print(text)
    if '--write' in argv:
        REPORT.write_text(text + '\n', encoding='utf-8')
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
