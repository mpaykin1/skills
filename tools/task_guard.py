#!/usr/bin/env python3
"""ma-07: защита качества раздачи — шаг skill-check для каждого PR.

Для каждого [ID] в названии PR:
  Q1  задача уже ГОТОВО на доске — повторная работа, FAIL;
  Q2  тот же [ID] в названии другого открытого PR — двойная работа, FAIL (кроме более раннего брошенного: 60+ минут без изменений);
  Q3  ID нет на доске — предупреждение (метка, а не задача);
  Q4  у задачи не готовы зависимости — предупреждение.
Без сети, токена или номера PR — предупреждение и код 0 (как TASK LOCK).
Переменные: PR_NUMBER, PR_TITLE, GITHUB_REPOSITORY, GH_TOKEN.
"""
import datetime as dt
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import next_task  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
STALE_MIN = 60
IDS = re.compile(r'\[([a-z0-9-]+)\]')


def judge(title, number, board, others, now):
    """others: [{number, title, updated_at(datetime)}] — открытые PR. → (fails, warns)."""
    status = {t['id']: t['status'] for t in board['tasks']}
    byid = {t['id']: t for t in board['tasks']}
    fails, warns = [], []
    for tid in dict.fromkeys(IDS.findall(title)):
        if tid not in status:
            warns.append(f'Q3 [{tid}] нет на доске — это метка, не задача')
            continue
        if status[tid] == 'ГОТОВО':
            fails.append(f'Q1 [{tid}] уже ГОТОВО на доске — возьми другую: python3 tools/next_task.py --me <ты>')
        for o in others:
            if o['number'] != number and tid in IDS.findall(o['title']):
                stale = (now - o['updated_at']).total_seconds() > STALE_MIN * 60
                if not (stale and o['number'] < number):
                    fails.append(f'Q2 [{tid}] уже делает PR #{o["number"]} — двойная работа')
        bad = [d for d in next_task.deps_of(byid[tid], status) if status[d] != 'ГОТОВО']
        if bad:
            warns.append(f'Q4 [{tid}] ждёт зависимостей: {", ".join(bad)}')
    return fails, warns


def open_prs(repo, token):
    out, url = [], f'https://api.github.com/repos/{repo}/pulls?state=open&per_page=100'
    while url:
        req = urllib.request.Request(url, headers={'Authorization': f'Bearer {token}', 'Accept': 'application/vnd.github+json'})
        with urllib.request.urlopen(req, timeout=30) as r:
            for p in json.loads(r.read()):
                out.append({'number': p['number'], 'title': p['title'],
                            'updated_at': dt.datetime.fromisoformat(p['updated_at'].replace('Z', '+00:00'))})
            m = re.search(r'<([^>]+)>;\s*rel="next"', r.headers.get('Link', ''))
            url = m.group(1) if m else None
    return out


def main():
    title, number = os.environ.get('PR_TITLE', ''), os.environ.get('PR_NUMBER', '')
    repo, token = os.environ.get('GITHUB_REPOSITORY', ''), os.environ.get('GH_TOKEN', '')
    if not (title and number.isdigit()):
        print('TASK GUARD: пропуск — нет PR_TITLE/PR_NUMBER')
        return 0
    board = next_task.merge_after(json.loads((ROOT / 'tools' / 'doska.json').read_text(encoding='utf-8')))
    try:
        others = open_prs(repo, token) if repo and token else []
    except Exception as e:
        print(f'TASK GUARD: предупреждение — GitHub API недоступен ({e}), Q2 не проверен')
        others = []
    fails, warns = judge(title, int(number), board, others, dt.datetime.now(dt.timezone.utc))
    for w in warns:
        print('  предупреждение:', w)
    for f in fails:
        print('  ', f)
    print('TASK GUARD: ' + ('FAIL' if fails else 'PASS'))
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main())
