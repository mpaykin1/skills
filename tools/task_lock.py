#!/usr/bin/env python3
"""TASK LOCK (os-02): один файл — один открытый PR за раз.

Запускается в skill-check.yml на каждом PR. Валит PR, если любой его файл уже правит
более ранний открытый PR в ту же базовую ветку, в котором был коммит за последние
LEASE_MIN минут. Брошенные PR (без коммитов дольше LEASE_MIN) файлы не держат.
Файлы робота (catalog.json, доски) не считаются — их пересчитывают сторожа.

Бесплатно: только GitHub REST с токеном Actions. Нет токена или сети — предупреждение, не провал.
Локально: GH_TOKEN=… GITHUB_REPOSITORY=mpaykin1/skills PR_NUMBER=123 python3 tools/task_lock.py
"""
import datetime as dt
import json
import os
import sys
import urllib.request

LEASE_MIN = 60
GENERATED = {'catalog.json', 'tools/DOSKA.md', 'tools/doska.json', 'conveyor/DOSKA.md'}


def parse(ts):
    return dt.datetime.fromisoformat(ts.replace('Z', '+00:00'))


def find_locks(me, others, now, lease_min=LEASE_MIN):
    """me/others: {'number', 'base', 'created', 'last_commit', 'files'}; times are datetimes.
    Returns [(file, other_number, minutes_since_commit)] for files held by an earlier active PR."""
    mine = set(me['files']) - GENERATED
    out = []
    for o in others:
        if o['number'] == me['number'] or o['base'] != me['base']:
            continue
        if (o['created'], o['number']) >= (me['created'], me['number']):
            continue  # блокирует только тот, кто начал раньше
        age = (now - o['last_commit']).total_seconds() / 60
        if age > lease_min:
            continue  # брошен — файлы свободны
        for f in sorted(mine & set(o['files'])):
            out.append((f, o['number'], int(age)))
    return out


def api(path, token):
    req = urllib.request.Request('https://api.github.com' + path, headers={
        'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json',
        'User-Agent': 'skills-task-lock'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())


def pages(path, token):
    out, page = [], 1
    while page <= 30:
        sep = '&' if '?' in path else '?'
        chunk = api(f'{path}{sep}per_page=100&page={page}', token)
        out += chunk
        if len(chunk) < 100:
            break
        page += 1
    return out


def load_pr(repo, pr, token):
    commits = pages(f'/repos/{repo}/pulls/{pr["number"]}/commits', token)
    last = max((c['commit']['committer']['date'] for c in commits), default=pr['created_at'])
    files = [f['filename'] for f in pages(f'/repos/{repo}/pulls/{pr["number"]}/files', token)]
    return {'number': pr['number'], 'base': pr['base']['ref'], 'created': parse(pr['created_at']),
            'last_commit': parse(last), 'files': files}


def main():
    token, repo, num = os.environ.get('GH_TOKEN'), os.environ.get('GITHUB_REPOSITORY'), os.environ.get('PR_NUMBER')
    if not (token and repo and num):
        print('TASK LOCK: нет GH_TOKEN / GITHUB_REPOSITORY / PR_NUMBER — проверка пропущена')
        return 0
    try:
        me_raw = api(f'/repos/{repo}/pulls/{num}', token)
        me = load_pr(repo, me_raw, token)
        others = [load_pr(repo, p, token) for p in pages(f'/repos/{repo}/pulls?state=open', token)
                  if p['number'] != me['number'] and p['base']['ref'] == me['base']
                  and (parse(p['created_at']), p['number']) < (me['created'], me['number'])]
    except Exception as e:  # сеть или лимит API — не блокируем работу
        print(f'TASK LOCK: GitHub API недоступен ({e.__class__.__name__}) — проверка пропущена')
        return 0
    locks = find_locks(me, others, dt.datetime.now(dt.timezone.utc))
    if not locks:
        print(f'TASK LOCK: PASS — файлы PR #{num} не правит ни один более ранний активный PR')
        return 0
    print('TASK LOCK: FAIL — эти файлы уже правит более ранний открытый PR:')
    for f, n, age in locks:
        print(f'  {f} — PR #{n} (последний коммит {age} мин назад)')
    print('Что делать: дождись слияния того PR и влей main в свою ветку, либо возьми другую задачу.'
          f' Брошенный PR (нет коммитов {LEASE_MIN}+ минут) файлы не держит.')
    return 1


if __name__ == '__main__':
    sys.exit(main())
