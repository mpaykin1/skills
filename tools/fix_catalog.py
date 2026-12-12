#!/usr/bin/env python3
"""Пересчитывает catalog.json из настоящих файлов (правило П3: каталог из файлов, не вручную).

Для каждой папки packages/<имя>:
  files  = реальное число файлов (без node_modules, __pycache__, .git);
  skills = все SKILL.md пакета (главный skill остаётся первым);
  version = версия из plugin.json или .codex-plugin/plugin.json, если она есть;
  пакета нет в каталоге — добавляется запись (status: "source snapshot");
  index  = одна строка на скил (name, description, path) — общая библиотека Claude и ChatGPT (tools/catalog_index.py).
Записи без папки НЕ удаляются: это пропавший пакет, его нужно выложить (ошибка S1 остаётся видна).
Запуск: python3 tools/fix_catalog.py [--check]   (--check: только сказать, нужен ли пересчёт; код 1 — нужен)
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from check_skills import PKGS, ROOT, files_of, frontmatter  # noqa: E402
import catalog_index  # noqa: E402  раздел index — общая библиотека для Claude и ChatGPT


def plugin_version(pkg):
    for p in (pkg / 'plugin.json', pkg / '.codex-plugin' / 'plugin.json'):
        if p.exists():
            try:
                v = json.loads(p.read_text(encoding='utf-8')).get('version')
                if v:
                    return str(v)
            except Exception:
                pass
    return None


def main(argv):
    path = ROOT / 'catalog.json'
    before = path.read_text(encoding='utf-8')
    cat = json.loads(before)
    entries = {p['name']: p for p in cat.get('packages', [])}
    for pkg in sorted(p for p in PKGS.iterdir() if p.is_dir()):
        files = list(files_of(pkg))
        skill_mds = sorted(str(f.relative_to(ROOT)) for f in files if f.name == 'SKILL.md')
        e = entries.get(pkg.name)
        if e is None:
            main_skill = next((s for s in skill_mds if f'/skills/{pkg.name}/SKILL.md' in s), skill_mds[0] if skill_mds else None)
            fm = frontmatter((ROOT / main_skill).read_text(encoding='utf-8', errors='ignore')) if main_skill else {}
            e = {'name': pkg.name, 'version': (fm or {}).get('version') or '0.0.0', 'files': 0,
                 'skill': main_skill, 'excluded': [], 'status': 'source snapshot', 'skills': []}
            cat.setdefault('packages', []).append(e)
            entries[pkg.name] = e
        e['files'] = len(files)
        main_skill = e.get('skill')
        e['skills'] = ([main_skill] if main_skill in skill_mds else []) + [s for s in skill_mds if s != main_skill]
        if 'additional_skills' in e:
            e['additional_skills'] = [s for s in e['additional_skills'] if s not in e['skills'] and (ROOT / s).exists()]
            if not e['additional_skills']:
                del e['additional_skills']
        v = plugin_version(pkg)
        if v:
            e['version'] = v
    catalog_index.apply(cat, catalog_index.collect(ROOT)[0])
    after = json.dumps(cat, ensure_ascii=False, indent=2) + '\n'
    changed = after != before
    if '--check' in argv:
        print('catalog.json нужно пересчитать' if changed else 'catalog.json совпадает с файлами')
        return 1 if changed else 0
    if changed:
        path.write_text(after, encoding='utf-8')
    print('catalog.json пересчитан' if changed else 'catalog.json уже совпадает с файлами')
    return 0


if __name__ == '__main__':
    raise SystemExit(main(sys.argv[1:]))
