#!/usr/bin/env python3
"""ОБЩАЯ БИБЛИОТЕКА СКИЛОВ — раздел "index" в catalog.json для Claude, ChatGPT и Codex.

Библиотека одна — этот репозиторий, каталог один — catalog.json. Раздел "index" в нём:
одна строка на скил — имя, когда использовать (description из шапки SKILL.md), путь.
Собирается из настоящих SKILL.md; вручную не правят (правило П3: каталог из файлов).
tools/fix_catalog.py вызывает этот модуль сам, а на main его каждые 10 минут запускает
GitHub Actions (board.yml), так что добавил SKILL.md — через несколько минут он в каталоге.

Где ищутся скилы:
  packages/<пакет>/skills/<скил>/SKILL.md
  meta-assets/projects/<проект>/skills/<скил>/SKILL.md

Одно имя — одна строка. Если одинаковый скил лежит в нескольких пакетах (копии),
главной считается копия из пакета с тем же именем, иначе самая полная (самый большой файл);
остальные пути записаны в "copies". Новые копии не создавать — ссылаться на главную.

Запуск из корня репозитория:
    python3 tools/catalog_index.py            # пересобрать раздел index в catalog.json
    python3 tools/catalog_index.py --check    # только проверить (код 1 — есть ошибки)

Проверка (--check) ловит:
  R1  SKILL.md без шапки --- или без name / description
  R2  имя не в формате a-z0-9- (до 64 знаков) или не совпадает с именем папки
  R3  в index путь к файлу, которого нет
  R4  в index одно имя записано дважды
  R5  SKILL.md есть в папках, но нет в index
  R6  index в catalog.json не совпадает с тем, что собирается из файлов
Только стандартная библиотека Python.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GLOBS = ('packages/*/skills/*/SKILL.md', 'meta-assets/projects/*/skills/*/SKILL.md')
NAME_RE = re.compile(r'^[a-z0-9][a-z0-9-]{0,63}$')


def frontmatter(text):
    """Шапка между первыми строками ---. Понимает простые ключи и многострочные > / |."""
    if not text.startswith('---'):
        return None
    end = text.find('\n---', 3)
    if end < 0:
        return None
    fm, key = {}, None
    for line in text[3:end].splitlines():
        m = re.match(r'^([A-Za-z_][\w-]*):\s*(.*)$', line)
        if m:
            key = m.group(1)
            val = m.group(2).strip()
            fm[key] = '' if val in ('>', '|', '>-', '|-') else val.strip('"\'')
        elif key and line.startswith((' ', '\t')):
            fm[key] = (fm[key] + ' ' + line.strip()).strip()
    return fm


def skill_files(root):
    seen = set()
    for g in GLOBS:
        for p in sorted(root.glob(g)):
            if p.is_file() and p not in seen:
                seen.add(p)
                yield p


def owner_of(rel):
    parts = rel.split('/')
    return parts[1] if len(parts) > 1 else ''


def collect(root):
    """Возвращает (entries, errors). entries — по одному на имя, отсортированы по имени."""
    errors, by_name = [], {}
    for p in skill_files(root):
        rel = p.relative_to(root).as_posix()
        text = p.read_text(encoding='utf-8', errors='ignore')
        fm = frontmatter(text)
        if fm is None:
            errors.append(('R1', f'{rel}: нет шапки --- name/description ---'))
            continue
        name, desc = fm.get('name', '').strip(), ' '.join(fm.get('description', '').split())
        if not name or not desc:
            errors.append(('R1', f'{rel}: в шапке нет name или description'))
            continue
        if not NAME_RE.match(name):
            errors.append(('R2', f'{rel}: имя «{name}» — только a-z, 0-9 и дефис, до 64 знаков'))
        if name != p.parent.name:
            errors.append(('R2', f'{rel}: name «{name}» не совпадает с папкой «{p.parent.name}»'))
        by_name.setdefault(name, []).append({'path': rel, 'description': desc, 'size': len(text.encode('utf-8'))})
    entries = []
    for name in sorted(by_name):
        copies = by_name[name]
        same_pkg = [c for c in copies if owner_of(c['path']) == name]
        main = same_pkg[0] if same_pkg else sorted(copies, key=lambda c: (-c['size'], c['path']))[0]
        e = {'name': name, 'description': main['description'], 'path': main['path'], 'package': owner_of(main['path'])}
        others = sorted(c['path'] for c in copies if c is not main)
        if others:
            e['copies'] = others
        entries.append(e)
    return entries, errors


def apply(cat, entries):
    """Кладёт раздел index в словарь каталога (остальные ключи не трогает)."""
    cat['index_about'] = ('Общая библиотека скилов для Claude, ChatGPT и Codex: одна строка на скил '
                          '(name, description = когда использовать, path). Собирается tools/catalog_index.py '
                          'из SKILL.md, вручную не править. Как пользоваться и добавлять — AGENTS.md.')
    cat['index'] = entries
    return cat


def validate(root, cat, entries):
    """Проверяет раздел index каталога: пути есть, имена не повторяются, все скилы записаны, совпадает с файлами."""
    errs = []
    index = cat.get('index')
    if not isinstance(index, list):
        return [('R5', 'в catalog.json нет раздела index — запусти python3 tools/catalog_index.py')]
    names, listed = set(), set()
    for s in index:
        n = s.get('name')
        if n in names:
            errs.append(('R4', f'index: имя «{n}» записано дважды'))
        names.add(n)
        for p in [s.get('path')] + list(s.get('copies', [])):
            if not p or not (root / p).is_file():
                errs.append(('R3', f'index: «{n}» → нет файла {p}'))
            listed.add(p)
    for p in skill_files(root):
        rel = p.relative_to(root).as_posix()
        if rel not in listed:
            errs.append(('R5', f'{rel}: скила нет в index'))
    if index != entries:
        errs.append(('R6', 'index не совпадает с файлами — запусти python3 tools/fix_catalog.py'))
    return errs


def main(argv):
    root = Path(argv[argv.index('--root') + 1]).resolve() if '--root' in argv else ROOT
    path = root / 'catalog.json'
    before = path.read_text(encoding='utf-8') if path.exists() else '{"packages": []}'
    cat = json.loads(before)
    entries, errors = collect(root)
    if '--check' in argv:
        errors += validate(root, cat, entries)
        copies = sum(len(e.get('copies', [])) for e in entries)
        print(f'Общая библиотека: скилов {len(entries)}, копий {copies}, ошибок {len(errors)}')
        for code, msg in errors:
            print(f'  {code} {msg}')
        print('ИТОГ: PASS' if not errors else 'ИТОГ: FAIL')
        return 1 if errors else 0
    after = json.dumps(apply(cat, entries), ensure_ascii=False, indent=2) + '\n'
    if after != before:
        path.write_text(after, encoding='utf-8')
    print(f'index в catalog.json: {len(entries)} скилов' + (' (пересобран)' if after != before else ' (без изменений)'))
    for code, msg in errors:
        print(f'  {code} {msg}')
    return 1 if errors else 0


if __name__ == '__main__':
    raise SystemExit(main(sys.argv[1:]))
