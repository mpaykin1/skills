#!/usr/bin/env python3
"""ma-08: открытый код в пакетах — только с закреплённой версией и проверенной лицензией.

Ищет в пакетах подключения с CDN (jsdelivr, unpkg, esm.sh, cdnjs, skypack) и проверяет:
  O1  версия закреплена точно (three@0.187.0, r128); без версии, latest, ^, ~, x — ошибка;
  O2  библиотека@версия есть в tools/oss_licenses.json;
  O3  лицензия из разрешённых (MIT, BSD, Apache-2.0, ISC, 0BSD, Zlib, CC0, Unlicense, Python-2.0).
Лицензии берутся из npm (registry.npmjs.org, бесплатно) только командой --update и записываются в
tools/oss_licenses.json; проверка (--check, шаг skill-check) работает без сети.

Запуск:
  python3 tools/oss_check.py            # отчёт
  python3 tools/oss_check.py --check    # код 1 при ошибках O1–O3
  python3 tools/oss_check.py --update   # дописать лицензии новых библиотек из npm
"""
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REG = ROOT / 'tools' / 'oss_licenses.json'
TEXT = {'.js', '.mjs', '.cjs', '.html', '.htm', '.md', '.py', '.json', '.css', '.ts'}
SKIP = {'node_modules', '.git', '__pycache__'}
ALLOWED = {'MIT', 'MIT-0', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', 'ISC', '0BSD', 'Zlib',
           'CC0-1.0', 'Unlicense', 'Python-2.0', 'BlueOak-1.0.0'}
CDNJS_NPM = {'three.js': 'three'}  # имя на cdnjs → имя в npm, где отличается
NAME = r'(@[\w.-]+/[\w.-]+|[\w.-]+)'
PATTERNS = [
    ('npm', re.compile(r'https://cdn\.jsdelivr\.net/npm/' + NAME + r'(?:@([^/\s"\'`?)]*))?')),
    ('npm', re.compile(r'https://unpkg\.com/' + NAME + r'(?:@([^/\s"\'`?)]*))?')),
    ('npm', re.compile(r'https://esm\.sh/(?:v\d+/)?' + NAME + r'(?:@([^/\s"\'`?)]*))?')),
    ('npm', re.compile(r'https://cdn\.skypack\.dev/' + NAME + r'(?:@([^/\s"\'`?)]*))?')),
    ('cdnjs', re.compile(r'https://cdnjs\.cloudflare\.com/ajax/libs/([\w.-]+)/([^/\s"\'`?)]+)')),
]
EXACT = re.compile(r'^(\d+\.\d+\.\d+(?:-[\w.]+)?|r\d+)$')


def scan(root=ROOT):
    """[(lib, version|None, file)] — каждое подключение с CDN в пакетах."""
    found = []
    for f in sorted((root / 'packages').rglob('*')):
        if not f.is_file() or f.suffix.lower() not in TEXT or SKIP & set(f.parts):
            continue
        text = f.read_text(encoding='utf-8', errors='ignore')
        for kind, rx in PATTERNS:
            for m in rx.finditer(text):
                lib, ver = m.group(1), m.group(2)
                if kind == 'cdnjs':
                    lib = CDNJS_NPM.get(lib, lib)
                if lib in ('npm', 'gh', 'v'):  # служебные пути CDN, не библиотека
                    continue
                found.append((lib, ver or None, str(f.relative_to(root))))
    return found


def npm_version(lib, ver):
    """r128 у three — это 0.128.0 в npm."""
    m = re.fullmatch(r'r(\d+)', ver or '')
    return f'0.{m.group(1)}.0' if m and lib == 'three' else ver


def license_ok(expr):
    """SPDX: «A OR B» — хватает одной разрешённой, «A AND B» — нужны все."""
    e = expr.strip()
    while e.startswith('(') and e.endswith(')'):
        e = e[1:-1].strip()
    if ' OR ' in e:
        return any(license_ok(x) for x in e.split(' OR '))
    if ' AND ' in e:
        return all(license_ok(x) for x in e.split(' AND '))
    return e in ALLOWED


def problems(found, reg):
    out = []
    for lib, ver, f in found:
        if not ver or not EXACT.match(ver):
            out.append(f'O1 {f}: {lib}@{ver or "—"} — версия не закреплена точно')
            continue
        key = f'{lib}@{ver}'
        lic = reg.get(key)
        if lic is None:
            out.append(f'O2 {f}: {key} нет в tools/oss_licenses.json (python3 tools/oss_check.py --update)')
        elif not license_ok(lic):
            out.append(f'O3 {f}: {key} — лицензия {lic} не из разрешённых')
    return sorted(set(out))


def fetch_license(lib, ver):
    url = f'https://registry.npmjs.org/{lib.replace("/", "%2F")}/{npm_version(lib, ver)}'
    with urllib.request.urlopen(url, timeout=20) as r:
        d = json.loads(r.read())
    lic = d.get('license')
    if isinstance(lic, dict):
        lic = lic.get('type')
    return str(lic or 'UNKNOWN')


def main(argv):
    reg = json.loads(REG.read_text(encoding='utf-8')) if REG.exists() else {}
    found = scan()
    if '--update' in argv:
        for lib, ver, _ in found:
            key = f'{lib}@{ver}'
            if ver and EXACT.match(ver) and key not in reg:
                try:
                    reg[key] = fetch_license(lib, ver)
                except Exception as e:
                    print(f'нет ответа npm для {key}: {e}')
        REG.write_text(json.dumps(dict(sorted(reg.items())), ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    errs = problems(found, reg)
    libs = sorted({f'{a}@{b}' for a, b, _ in found})
    print(f'Открытый код с CDN: {len(found)} подключений, {len(libs)} библиотек@версий, ошибок {len(errs)}.')
    for e in errs:
        print(' ', e)
    print('OSS CHECK: ' + ('FAIL' if errs else 'PASS'))
    return 1 if errs and '--check' in argv else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
