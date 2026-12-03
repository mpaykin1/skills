#!/usr/bin/env python3
"""Доска задач ремонта скилов для параллельных чатов ChatGPT: tools/DOSKA.md + tools/doska.json.

Задачи берутся из двух мест:
  1) ошибки check_skills.py (S1–S9), разбитые на маленькие куски: один пакет + одна папка, или один общий подскил;
  2) tools/tasks_extra.json — задачи, которых проверка не видит (выложить новый пакет, проверить демо…).
Статус задачи:
  ГОТОВО    — ошибки исчезли из проверки, или слит PR с [ID] в заголовке (для задач из tasks_extra.json);
  В РАБОТЕ  — есть ветка work/<ID>… или черновой PR с [ID], последний коммит моложе 15 минут;
  БРОШЕНА   — ветка/черновой PR есть, но 15 минут без коммитов: следующий чат продолжает её по NEXT.md;
  СДАНА     — PR с [ID] переведён из черновика (ready for review): ждёт проверки и слияния Claude;
  СВОБОДНА  — никто не взял.
Состояние веток и PR читается через GitHub API (переменная GH_TOKEN); без неё все незакрытые задачи — СВОБОДНА.
Запуск: python3 tools/make_board.py
"""
import datetime as dt
import json
import os
import re
import subprocess
import sys
import urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / 'tools'
REPO = os.environ.get('GITHUB_REPOSITORY', 'mpaykin1/skills')
STALE_MIN = 15  # чат ChatGPT живёт ~7 минут: 15 минут без коммита = брошена
WHAT = {
    'S1': 'записать пакет в каталог / выложить пропавший пакет',
    'S3': 'исправить шапку SKILL.md (name, description до 1024 знаков, без < >)',
    'S4': 'выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а)',
    'S5': 'выложить файлы, которые называет SKILL.md, или исправить ссылку на верную',
    'S6': 'исправить синтаксическую ошибку',
    'S7': 'сделать страницу без сборки (пути ./…) или добавить package.json со scripts.build',
    'S8': 'убрать секрет / заменить заглушку LFS настоящим файлом / уменьшить файл',
}


def slug(s, n=60):
    s = re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
    return s[:n].rstrip('-')


def tasks_from_checks():
    out = TOOLS / '.board-report.json'
    subprocess.run([sys.executable, str(TOOLS / 'check_skills.py'), '--json', str(out)], capture_output=True, text=True)
    rep = json.loads(out.read_text(encoding='utf-8'))
    out.unlink()
    tasks = {}
    s9 = defaultdict(set)
    for pkg, errs in rep.items():
        groups = defaultdict(list)
        for e in errs:
            code, msg = e['code'], e['msg']
            if code == 'S9':
                m = re.match(r'«([^»]+)»: .*эта копия (\S+)', msg)
                if m:
                    s9[m.group(1)].add(m.group(2))
                continue
            if code in ('S4', 'S5'):
                m = re.search(r'(\S+) (?:→ нет файла|называет файл) (\S+)', msg)
                src = m.group(1) if m else ''
                parts = Path(src).parts
                where = '/'.join(parts[:3]) if len(parts) > 3 else '/'.join(parts[:-1])
                groups[(code, where)].append(msg)
            else:
                groups[(code, '')].append(msg)
        for (code, where), msgs in groups.items():
            tid = slug(f'{code}-{pkg}-{where}' if where else f'{code}-{pkg}')
            tasks[tid] = {'id': tid, 'pkg': pkg, 'code': code, 'what': WHAT.get(code, code),
                          'details': sorted(msgs)[:40], 'more': max(0, len(msgs) - 40), 'source': 'check'}
    for name, copies in s9.items():
        tid = slug(f'S9-{name}')
        tasks[tid] = {'id': tid, 'pkg': '(общий подскил)', 'code': 'S9',
                      'what': f'свести общий подскил «{name}» к одной версии во всех {len(copies)} копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)',
                      'details': sorted(copies), 'more': 0, 'source': 'check'}
    return tasks


def tasks_extra():
    p = TOOLS / 'tasks_extra.json'
    if not p.exists():
        return {}
    out = {}
    for t in json.loads(p.read_text(encoding='utf-8')):
        t = dict(t, source='extra', more=0)
        t.setdefault('details', [])
        out[t['id']] = t
    return out


def gh(path):
    token = os.environ.get('GH_TOKEN') or os.environ.get('GITHUB_TOKEN')
    if not token:
        return None
    items, url = [], f'https://api.github.com/repos/{REPO}/{path}'
    while url:
        req = urllib.request.Request(url, headers={'Authorization': f'Bearer {token}', 'Accept': 'application/vnd.github+json'})
        with urllib.request.urlopen(req, timeout=30) as r:
            data = json.loads(r.read())
            items += data if isinstance(data, list) else [data]
            m = re.search(r'<([^>]+)>;\s*rel="next"', r.headers.get('Link', ''))
            url = m.group(1) if m else None
    return items


def activity():
    """{id: {'branches': [...], 'open_pr': n|None, 'merged': bool, 'last': datetime|None}}"""
    act = defaultdict(lambda: {'branches': [], 'open_pr': None, 'ready': False, 'merged': False, 'last': None})
    try:
        refs = gh('git/matching-refs/heads/work/')
    except Exception as e:
        print(f'GitHub API недоступен: {e}')
        refs = None
    if refs is None:
        return act, False
    now = dt.datetime.now(dt.timezone.utc)
    for r in refs:
        name = r['ref'].removeprefix('refs/heads/')
        tid = re.sub(r'\.r\d+$', '', name.removeprefix('work/'))
        a = act[tid]
        a['branches'].append(name)
        try:
            c = gh(f'commits/{r["object"]["sha"]}')[0]
            when = dt.datetime.fromisoformat(c['commit']['committer']['date'].replace('Z', '+00:00'))
            a['last'] = max(a['last'] or when, when)
        except Exception:
            a['last'] = a['last'] or now
    for pr in gh('pulls?state=all&per_page=100&sort=updated&direction=desc') or []:
        for tid in re.findall(r'\[([a-z0-9-]+)\]', pr['title']):
            a = act[tid]
            if pr.get('merged_at'):
                a['merged'] = True
            elif pr['state'] == 'open':
                a['open_pr'] = pr['number']
                a['ready'] = a['ready'] or not pr.get('draft')
                when = dt.datetime.fromisoformat(pr['updated_at'].replace('Z', '+00:00'))
                a['last'] = max(a['last'] or when, when)
    return act, True


def main():
    tasks = tasks_from_checks()
    extra = tasks_extra()
    tasks.update({k: v for k, v in extra.items() if k not in tasks})
    act, online = activity()
    now = dt.datetime.now(dt.timezone.utc)
    prev = {}
    pj = TOOLS / 'doska.json'
    if pj.exists():
        prev = {t['id']: t for t in json.loads(pj.read_text(encoding='utf-8')).get('tasks', [])}
    rows = []
    for tid, t in sorted(tasks.items(), key=lambda kv: (kv[1]['code'], kv[0])):
        a = act.get(tid) if online else None
        if t['source'] == 'extra' and a and a['merged']:
            status = 'ГОТОВО'
        elif a and a['open_pr'] and a['ready']:
            status = 'СДАНА'
        elif a and (a['branches'] or a['open_pr']):
            fresh = a['last'] and (now - a['last']).total_seconds() < STALE_MIN * 60
            status = 'В РАБОТЕ' if fresh else 'БРОШЕНА'
        else:
            status = 'СВОБОДНА'
        t = dict(t, status=status, branches=(a or {}).get('branches', []), pr=(a or {}).get('open_pr'))
        rows.append(t)
    # задачи из проверки, которые исчезли с прошлой доски, — исправлены
    done_check = [p for k, p in prev.items() if p.get('source') == 'check' and k not in tasks]
    for p in done_check:
        rows.append(dict(p, status='ГОТОВО', details=[], more=0))
    order = {'БРОШЕНА': 0, 'СВОБОДНА': 1, 'В РАБОТЕ': 2, 'СДАНА': 3, 'ГОТОВО': 4}
    rows.sort(key=lambda r: (order[r['status']], r['code'], r['id']))
    count = defaultdict(int)
    for r in rows:
        count[r['status']] += 1
    stamp = now.strftime('%Y-%m-%d %H:%M UTC')
    pj.write_text(json.dumps({'updated': stamp, 'counts': count, 'tasks': rows}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    md = [f'# Доска задач ремонта скилов — {stamp}', '',
          'Обновляется сама (сторож board.yml: каждые 10 минут и после каждого слияния; чаты всё равно проверяют ветки сами). Как брать задачу — промпт в [PROMPT_REMONT.md](PROMPT_REMONT.md).', '',
          ' · '.join(f'{k}: {count.get(k, 0)}' for k in order), '',
          '| ID | статус | пакет | что сделать | ветка / PR |', '|---|---|---|---|---|']
    for r in rows:
        link = ', '.join(r['branches']) + (f' PR #{r["pr"]}' if r.get('pr') else '')
        md.append(f'| `{r["id"]}` | {r["status"]} | {r["pkg"]} | {r["what"]} | {link or "—"} |')
    md += ['', '## Подробности открытых задач', '']
    for r in rows:
        if r['status'] == 'ГОТОВО':
            continue
        md.append(f'### `{r["id"]}` — {r["status"]}')
        md.append(f'{r["pkg"]}: {r["what"]}')
        md += [f'- {d}' for d in r['details']]
        if r.get('more'):
            md.append(f'- … и ещё {r["more"]} (полный список: `python3 tools/check_skills.py {r["pkg"]}`)')
        md.append('')
    (TOOLS / 'DOSKA.md').write_text('\n'.join(md) + '\n', encoding='utf-8')
    print(f'Доска: {dict(count)}' + ('' if online else ' (без GitHub API — статусы веток не прочитаны)'))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
