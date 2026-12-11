#!/usr/bin/env python3
"""Проверка пакетов скилов перед публикацией на GitHub (mpaykin1/skills).

Запуск из корня репозитория:
    python3 tools/check_skills.py                 # все пакеты
    python3 tools/check_skills.py grange music-skill   # только эти
    python3 tools/check_skills.py --json report.json   # ещё и машинный отчёт
    python3 tools/check_skills.py --baseline main.json # только новые ошибки (для PR)

Ловит ошибки, которые уже были при выгрузке скилов из ChatGPT:
  S1  пакет есть в папке, но нет в catalog.json (или наоборот), пути в каталоге не существуют
  S2  число файлов или версия в catalog.json не совпадают с пакетом (plugin.json, SKILL.md)
  S3  SKILL.md без шапки, без name/description, слишком длинное описание, плохое имя
  S4  код или страница ссылается на файл, которого нет в пакете (import, src, href, url(), fetch, .glb, .png …)
  S5  SKILL.md называет файл (scripts/…, templates/…, references/…), которого нет
  S6  синтаксическая ошибка в .py, .js, .mjs, .json
  S7  страница ссылается на /src/… от корня сайта (нужна сборка), а сборки (package.json со scripts.build) рядом нет
  S8  в пакете похоже на секрет (токен, ключ), заглушка Git LFS вместо файла, файл больше 50 МБ
  S9  два разных SKILL.md с одним и тем же name
Только стандартная библиотека Python; node нужен для проверки синтаксиса JS (если его нет — S6 для JS пропускается с пометкой).
Код выхода 1, если есть хоть одна ошибка.
"""
import json
import os
import re
import shutil
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PKGS = ROOT / 'packages'
TEXT_EXT = {'.js', '.mjs', '.cjs', '.html', '.htm', '.css', '.json', '.md', '.py', '.txt', '.yml', '.yaml', '.glsl', '.frag', '.vert'}
SKIP_DIRS = {'node_modules', '.git', '__pycache__'}
REF_PATTERNS = [
    r'''\bimport\s+(?:[\w*{}\s,$]+\s+from\s+)?['"](\.{1,2}/[^'"]+)['"]''',
    r'''\bimport\(\s*['"](\.{1,2}/[^'"]+)['"]''',
    r'''\bfrom\s+['"](\.{1,2}/[^'"]+)['"]''',
    r'''\b(?:src|href)\s*=\s*['"]((?:\.{1,2}/|[\w-]+/)[^'"#?:]+)['"]''',
    r'''url\(\s*['"]?((?:\.{1,2}/)[^'")#?]+)['"]?\s*\)''',
    r'''\b(?:fetch|load|loadAsync|Image|Audio)\(\s*['"]((?:\.{1,2}/|[\w-]+/)[^'"#?:]+\.(?:glb|gltf|png|jpe?g|webp|gif|json|mp3|ogg|wav|bin|ktx2|hdr|js|mjs|css|svg))['"]''',
    # любой путь к ассету в строке кода, даже в переменной или списке: url: './models/x.glb'
    r'''['"`](\.{1,2}/[^'"`\s$]+\.(?:glb|gltf|vrm|fbx|obj|bbmodel|png|jpe?g|webp|gif|mp3|ogg|wav|bin|ktx2|hdr|wasm))['"`]''',
]
ABS_SRC = re.compile(r'''(?:src|href)\s*=\s*['"](/src/[^'"]+)['"]''')
SKILL_MD_PATHS = re.compile(r'`((?:scripts|templates|references|assets|examples|vendor|bin|tools)/[^`\s*<>{}]+\.\w{1,5})`')
SECRET = re.compile(r'(ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|sk-[A-Za-z0-9]{32,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----)')
NAME_RE = re.compile(r'^[a-z0-9][a-z0-9-]{0,63}$')


def files_of(pkg):
    for dp, dns, fns in os.walk(pkg):
        dns[:] = [d for d in dns if d not in SKIP_DIRS]
        for fn in fns:
            yield Path(dp) / fn


def frontmatter(text):
    if not text.startswith('---'):
        return None
    end = text.find('\n---', 3)
    if end < 0:
        return None
    head, fm, key = text[3:end], {}, None
    for line in head.splitlines():
        m = re.match(r'^([A-Za-z_][\w-]*):\s*(.*)$', line)
        if m:
            key = m.group(1)
            fm[key] = m.group(2).strip().strip('"\'')
            if fm[key] in ('>', '|', '>-', '|-'):
                fm[key] = ''
        elif key and line.startswith((' ', '\t')):
            fm[key] = (fm[key] + ' ' + line.strip()).strip()
    return fm


def exists_ref(base, ref):
    ref = ref.split('?')[0].split('#')[0]
    if not ref or '${' in ref or '{{' in ref or ref.startswith(('http', '//', 'data:', 'blob:')):
        return True
    p = (base / ref).resolve()
    return p.exists() or Path(str(p) + '.js').exists() or (p / 'index.js').exists()


def check_package(pkg, cat_entry, node):
    errs = []
    add = lambda code, msg: errs.append((code, msg))
    rel = lambda p: str(Path(p).relative_to(pkg))
    all_files = list(files_of(pkg))
    # S1/S2 — каталог
    if cat_entry is None:
        add('S1', 'пакета нет в catalog.json')
    else:
        for key in ('skill',):
            if cat_entry.get(key) and not (ROOT / cat_entry[key]).exists():
                add('S1', f'catalog.json {key}: нет файла {cat_entry[key]}')
        for p in (cat_entry.get('skills') or []) + (cat_entry.get('additional_skills') or []):
            if not (ROOT / p).exists():
                add('S1', f'catalog.json: нет файла {p}')
        listed = set(cat_entry.get('skills') or []) | set(cat_entry.get('additional_skills') or []) | {cat_entry.get('skill')}
        for f in all_files:
            if f.name == 'SKILL.md' and f.relative_to(ROOT).as_posix() not in listed:
                add('S1', f'SKILL.md не записан в catalog.json: {rel(f)}')
        if isinstance(cat_entry.get('files'), int) and cat_entry['files'] != len(all_files):
            add('S2', f'catalog.json files={cat_entry["files"]}, в пакете {len(all_files)}')
        versions = {}
        for pj in (pkg / 'plugin.json', pkg / '.codex-plugin' / 'plugin.json'):
            if pj.exists():
                try:
                    versions[str(pj.relative_to(pkg))] = json.loads(pj.read_text(encoding='utf-8')).get('version')
                except Exception:
                    pass
        main = ROOT / cat_entry['skill'] if cat_entry.get('skill') else None
        if main and main.exists():
            fm = frontmatter(main.read_text(encoding='utf-8', errors='ignore')) or {}
            if fm.get('version'):
                versions['SKILL.md'] = fm['version']
        for src, v in versions.items():
            if v and cat_entry.get('version') and str(v) != str(cat_entry['version']):
                add('S2', f'версия: catalog.json {cat_entry["version"]}, {src} {v}')
    names = []
    for f in all_files:
        r = rel(f)
        try:
            size = f.stat().st_size
        except OSError:
            continue
        if size > 50 * 1024 * 1024:
            add('S8', f'файл больше 50 МБ: {r}')
        if f.suffix.lower() not in TEXT_EXT:
            if size < 300:
                head = f.read_bytes()[:60]
                if head.startswith(b'version https://git-lfs'):
                    add('S8', f'заглушка Git LFS вместо файла: {r}')
            continue
        text = f.read_text(encoding='utf-8', errors='ignore')
        if SECRET.search(text):
            add('S8', f'похоже на секрет: {r}')
        # S3/S5 — SKILL.md
        if f.name == 'SKILL.md':
            fm = frontmatter(text)
            if fm is None:
                add('S3', f'нет шапки --- name/description ---: {r}')
            else:
                n, d = fm.get('name', ''), fm.get('description', '')
                if not n:
                    add('S3', f'нет name: {r}')
                elif not NAME_RE.match(n):
                    add('S3', f'имя «{n}» не kebab-case до 64 знаков: {r}')
                if not d:
                    add('S3', f'нет description: {r}')
                elif len(d) > 1024:
                    add('S3', f'description {len(d)} знаков (максимум 1024): {r}')
                if '<' in d or '>' in d:
                    add('S3', f'в description угловые скобки: {r}')
                if n:
                    names.append((n, f))
            for m in SKILL_MD_PATHS.finditer(text):
                p = m.group(1)
                if not ((f.parent / p).exists() or (pkg / p).exists()):
                    add('S5', f'{r} называет файл {p}, его нет')
        # S4 — ссылки на файлы
        if f.suffix.lower() in {'.js', '.mjs', '.cjs', '.html', '.htm', '.css'}:
            for pat in REF_PATTERNS:
                for m in re.finditer(pat, text):
                    ref = m.group(1)
                    if not exists_ref(f.parent, ref):
                        add('S4', f'{r} → нет файла {ref}')
            if f.suffix.lower() in {'.html', '.htm'}:
                for m in ABS_SRC.finditer(text):
                    pj = next((p / 'package.json' for p in [f.parent, *f.parent.parents] if (p / 'package.json').exists()), None)
                    build = False
                    if pj:
                        try:
                            build = 'build' in json.loads(pj.read_text(encoding='utf-8')).get('scripts', {})
                        except Exception:
                            pass
                    if not build:
                        add('S7', f'{r} → {m.group(1)} от корня сайта, а package.json со сборкой рядом нет')
        # S6 — синтаксис
        if f.suffix == '.json':
            try:
                json.loads(text)
            except Exception as e:
                add('S6', f'JSON не читается: {r} ({str(e)[:60]})')
        elif f.suffix == '.py':
            try:
                compile(text, str(f), 'exec')
            except SyntaxError as e:
                add('S6', f'Python: {r} строка {e.lineno}')
        elif f.suffix in {'.js', '.mjs', '.cjs'} and node and 'vendor' not in f.parts:
            pr = subprocess.run([node, '--check', str(f)], capture_output=True, text=True)
            if pr.returncode:
                line = next((l for l in pr.stderr.splitlines() if 'Error' in l), 'ошибка')
                add('S6', f'JS: {r} ({line[:70]})')
    # убрать повторы
    seen, out = set(), []
    for e in errs:
        if e not in seen:
            seen.add(e)
            out.append(e)
    return out, names


def role_variant_signature(f):
    # Only explicit producer/consumer/quality labels in frontmatter and title.
    # The rest of the document must match; same-package collisions remain errors.
    text = f.read_text(encoding='utf-8')
    parts = text.split('---', 2)
    if len(parts) != 3 or parts[0].strip():
        return None
    role = re.search(r'(?m)^description: .* Role: (producer|consumer|quality)\.$', parts[1])
    if not role:
        return None
    title = re.search(r'(?m)^# .+ — (producer|consumer|quality)$', parts[2])
    if not title or title.group(1) != role.group(1):
        return None
    parts[1] = re.sub(r'(?m)(^description: .* Role: )(producer|consumer|quality)(\.$)', r'\1ROLE\3', parts[1])
    parts[2] = re.sub(r'(?m)(^# .+ — )(producer|consumer|quality)$', r'\1ROLE', parts[2])
    return '---'.join(parts)


def main(argv):
    json_out = baseline = None
    if '--baseline' in argv:
        i = argv.index('--baseline')
        baseline = json.loads(Path(argv[i + 1]).read_text(encoding='utf-8'))
        argv = argv[:i] + argv[i + 2:]
    if '--json' in argv:
        i = argv.index('--json')
        json_out = argv[i + 1]
        argv = argv[:i] + argv[i + 2:]
    node = shutil.which('node')
    catalog = json.loads((ROOT / 'catalog.json').read_text(encoding='utf-8'))
    cat = {p['name']: p for p in catalog.get('packages', [])}
    dirs = sorted(p.name for p in PKGS.iterdir() if p.is_dir())
    wanted = argv or dirs
    report, all_names = {}, defaultdict(list)
    for name in wanted:
        pkg = PKGS / name
        if not pkg.is_dir():
            report[name] = [('S1', 'папки packages/' + name + ' нет')]
            continue
        errs, names = check_package(pkg, cat.get(name), node)
        report[name] = errs
        for n, f in names:
            all_names[n].append(f)
    if not argv:
        for n in cat:
            if n not in dirs:
                report.setdefault(n, []).append(('S1', 'есть в catalog.json, папки packages/' + n + ' нет'))
    # S9 — одинаковые имена с разным текстом
    for n, fs in all_names.items():
        texts = {f.read_bytes() for f in fs}
        if len(fs) > 1 and len(texts) > 1:
            signatures = [role_variant_signature(f) for f in fs]
            if len({f.relative_to(PKGS).parts[0] for f in fs}) == len(fs) and None not in signatures and len(set(signatures)) == 1:
                continue
            for f in fs:
                pkg = f.relative_to(PKGS).parts[0]
                report.setdefault(pkg, []).append(('S9', f'«{n}»: {len(fs)} копий, {len(texts)} разных версий — эта копия {f.relative_to(PKGS)}'))
    if baseline is not None:
        # режим PR: валят только НОВЫЕ ошибки, которых не было в основной ветке
        old = {(k, e['code'], re.sub(r'\d+', '#', e['msg'])) for k, v in baseline.items() for e in v}
        now = {(k, c, re.sub(r'\d+', '#', m)) for k, v in report.items() for c, m in v}
        checked = set(report)
        fixed = sorted((k, e['code'], e['msg']) for k, v in baseline.items() if k in checked for e in v
                       if (k, e['code'], re.sub(r'\d+', '#', e['msg'])) not in now)
        report = {k: [(c, m) for c, m in v if (k, c, re.sub(r'\d+', '#', m)) not in old] for k, v in report.items()}
        print('Режим PR: показаны только новые ошибки (старые из основной ветки не считаются).')
        print(f'ИСПРАВЛЕНО по сравнению с основной веткой: {len(fixed)}')
        for k, c, m in fixed[:200]:
            print(f'   + {k} {c} {m}')
    bad = {k: v for k, v in report.items() if v}
    print(f'Пакетов: {len(report)}, с ошибками: {len(bad)}, ошибок: {sum(len(v) for v in bad.values())}' + ('' if node else ' (node нет — синтаксис JS не проверен)'))
    for k in sorted(report):
        v = report[k]
        print(f'\n{"OK " if not v else "ОШИБКИ"} {k}' + (f' — {len(v)}' if v else ''))
        for code, msg in v:
            print(f'   {code} {msg}')
    if json_out:
        Path(json_out).write_text(json.dumps({k: [{'code': c, 'msg': m} for c, m in v] for k, v in report.items()}, ensure_ascii=False, indent=1), encoding='utf-8')
    return 1 if bad else 0


if __name__ == '__main__':
    try:
        raise SystemExit(main(sys.argv[1:]))
    except BrokenPipeError:  # вывод обрезан через head — не ошибка проверки
        sys.stderr.close()
        raise SystemExit(0)
