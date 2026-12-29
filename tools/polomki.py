#!/usr/bin/env python3
"""ЖУРНАЛ ПОЛОМОК — собирает красные прогоны GitHub Actions и то, чем их починили.

Нужен, чтобы накопить пары «поломка → лечение» и на них сделать бота-ремонтника.
Файлы: tools/polomki/zhurnal.jsonl (одна строка — одна упавшая работа, старые строки не теряются),
       tools/polomki/SVODKA.md (виды поломок по частоте), tools/polomki/lechenie.json (вид → причина, лечение, можно ли боту).

    python3 tools/polomki.py                 дописать новое и пересчитать сводку (нужен gh с доступом на чтение)
    python3 tools/polomki.py --check         проверить журнал без сети (код 1 — ошибка)
    python3 tools/polomki.py --selftest      проверка самого сборщика без сети
Чинить этот сборщик ничего не умеет: он только читает и записывает. Только стандартная библиотека Python.
"""
import collections, concurrent.futures as cf, json, os, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent / 'polomki'
LOG, SUM, CURE = ROOT / 'zhurnal.jsonl', ROOT / 'SVODKA.md', ROOT / 'lechenie.json'
REPO = os.environ.get('GITHUB_REPOSITORY', 'mpaykin1/skills')
NOISE = re.compile(r'^(PASS|OK)\b|^ИТОГ: PASS|^##\[(group|endgroup)|^shell:|^env:|^\s*$|\x1b\[')
BAD = re.compile(r'^S\d .+|^\S*(Error|Exception)\b.*:|ОШИБКА |FAIL|Error\b|error:|Exception|✘|Traceback|not found|denied|timed? ?out|No such file|cannot|AssertionError', re.I)
SECRET = re.compile(r'gh[pousr]_\w{20,}|github_pat_\w+|sk-[\w-]{20,}|AIza[\w-]{30,}|xox[abp]-[\w-]+|Bearer\s+\S+', re.I)


def gh(path, raw=False, pages=False):
    p = subprocess.run(['gh', 'api', *(['--paginate', '--slurp'] if pages else []), path], capture_output=True, timeout=180)
    if p.returncode:
        raise RuntimeError(p.stderr.decode('utf8', 'replace')[:200])
    t = p.stdout.decode('utf8', 'replace')
    return t if raw else json.loads(t)


def signature(text):
    """Последние значимые строки перед первым ##[error] без времени, цветов и секретов."""
    lines = [re.sub(r'^\ufeff?\d{4}-\d\d-\d\dT[\d:.]+Z ?', '', l) for l in text.splitlines()]
    end = next((i for i, l in enumerate(lines) if l.startswith('##[error]')), len(lines))
    start = max((i for i, l in enumerate(lines[:end]) if l.startswith('##[endgroup]')), default=-1) + 1
    part = [l.strip() for l in lines[start:end] if not NOISE.search(l)]
    tail = lines[end][9:].strip() if end < len(lines) else ''
    if tail and not re.match(r'Process completed with exit code', tail):
        part.append(tail)
    hit = [l for l in part if BAD.search(l) and not re.match(r'Traceback|ОШИБКИ \S+ — ', l)]
    if any(l.startswith('Traceback') for l in part): hit = hit[::-1]  # у Python причина — в последней строке
    hit = hit or part[-3:] or [tail or 'пустой лог']
    return [SECRET.sub('***', l)[:240] for l in hit[:3]]


def kind(row, cures):
    s = row['step'] + '\n' + '\n'.join(row['said'])
    return next((k for k, c in cures.items() if re.search(c['uznat'], s, re.I | re.S)), 'ne-razobrano')


def load():
    return [json.loads(l) for l in LOG.read_text('utf8').splitlines() if l.strip()] if LOG.exists() else []


def collect(known):
    runs = [r for p in gh(f'repos/{REPO}/actions/runs?status=failure&per_page=100', pages=True) for r in p['workflow_runs']]
    fresh = [r for r in runs if r['id'] not in known]

    def one(r):
        out = []
        for j in gh(f"repos/{REPO}/actions/runs/{r['id']}/jobs?filter=latest&per_page=100")['jobs']:
            if j['conclusion'] not in ('failure', 'timed_out'):
                continue
            step = next((s['name'] for s in j['steps'] if s['conclusion'] in ('failure', 'timed_out')), 'до первого шага')
            try:
                said = signature(gh(f"repos/{REPO}/actions/jobs/{j['id']}/logs", raw=True))
            except RuntimeError:
                said = ['лог уже удалён']
            out.append(dict(run=r['id'], job=j['id'], date=r['created_at'], workflow=r['name'], branch=r['head_branch'], sha=r['head_sha'], step=step, said=said, url=j['html_url']))
        return out
    rows, lost = [], 0
    with cf.ThreadPoolExecutor(8) as ex:
        for f in [ex.submit(one, r) for r in fresh]:
            try:
                rows += f.result()
            except Exception as e:  # прогон не прочитался — не теряем остальные, возьмём в следующий раз
                lost += 1; print('  не прочитан прогон:', str(e)[:120])
    return rows, lost


def cured(rows):
    """Лечение: первый зелёный прогон той же проверки на той же ветке после поломки."""
    need = {r['branch'] for r in rows if not r.get('cured')}
    green = collections.defaultdict(list)

    def ask(b):
        from urllib.parse import quote
        return gh(f'repos/{REPO}/actions/runs?status=success&per_page=100&branch={quote(b, safe="")}')['workflow_runs']
    with cf.ThreadPoolExecutor(8) as ex:
        for runs in ex.map(ask, [b for b in need if b]):
            for g in runs:
                green[g['name'], g['head_branch']].append((g['created_at'], g['head_sha'], g['html_url']))
    for r in rows:
        if r.get('cured'):
            continue
        after = sorted(g for g in green[r['workflow'], r['branch']] if g[0] > r['date'])
        if after:
            same = after[0][1] == r['sha']
            r['cured'] = dict(sha=after[0][1], url=after[0][2], how='повторный запуск без правок' if same else 'правка', diff=None if same else f"https://github.com/{REPO}/compare/{r['sha'][:12]}...{after[0][1][:12]}")


def summary(rows, cures):
    G = collections.defaultdict(list)
    for r in rows:
        G[r['kind']].append(r)
    done = sum(1 for r in rows if r.get('cured'))
    out = ['# Поломки проверок', '', f'Собирает `tools/polomki.py`, руками не править. В журнале {len(rows)} поломок, из них {done} потом позеленели.', '',
           '| Вид | Раз | Позеленело | Последний раз | Причина | Лечение | Бот |', '|---|---|---|---|---|---|---|']
    esc = lambda s: str(s).replace('|', '\\|').replace('\n', ' ')
    for k, L in sorted(G.items(), key=lambda x: -len(x[1])):
        c = cures.get(k, {}); last = max(L, key=lambda r: r['date'])
        out.append(f"| {k} | {len(L)} | {sum(1 for r in L if r.get('cured'))} | [{last['date'][:10]}]({last['url']}) | {esc(c.get('prichina', 'разобрать'))} | {esc(c.get('lechenie', '—'))} | {esc(c.get('bot', 'нет'))} |")
    rest = collections.Counter((r['workflow'], r['step'], r['said'][0]) for r in G.get('ne-razobrano', []))
    if rest:
        out += ['', '## Ещё не разобрано', ''] + [f'- {n}× {esc(w)} → {esc(s)}: `{t.replace("`", chr(39))[:150]}`' for (w, s, t), n in rest.most_common(25)]
    return '\n'.join(out) + '\n'


def check(rows, cures):
    bad = []
    seen = set()
    for r in rows:
        if r['job'] in seen: bad.append(f"повтор {r['job']}")
        seen.add(r['job'])
        if r.get('kind') != kind(r, cures): bad.append(f"вид устарел {r['job']}")
        if any(SECRET.search(s) for s in r['said']): bad.append(f"похоже на секрет {r['job']}")
    for k, c in cures.items():
        re.compile(c['uznat'])
        if c.get('bot') not in ('да', 'нет', 'предложить'): bad.append(f'{k}: bot = да / нет / предложить')
    if not SUM.exists() or SUM.read_text('utf8') != summary(rows, cures): bad.append('SVODKA.md не совпадает с журналом')
    return bad


def selftest():
    t = '2026-01-01T00:00:00.1Z ##[group]Run x\n2026-01-01T00:00:00.1Z ##[endgroup]\n2026-01-01T00:00:00.1Z PASS a\n2026-01-01T00:00:00.1Z ОШИБКА: нет файла ghp_abcdefghijklmnopqrstuvwxyz\n2026-01-01T00:00:00.1Z ##[error]Process completed with exit code 1.'
    s = signature(t); assert s == ['ОШИБКА: нет файла ***'], s
    assert signature('##[error]The job has exceeded the maximum execution time') == ['The job has exceeded the maximum execution time']
    c = {'a': dict(uznat='нет файла', bot='нет')}
    assert kind(dict(step='x', said=s), c) == 'a' and kind(dict(step='x', said=['y']), c) == 'ne-razobrano'
    print('SELFTEST: PASS')


def main():
    if '--selftest' in sys.argv: return selftest()
    cures, rows = json.loads(CURE.read_text('utf8')), load()
    if '--check' in sys.argv:
        bad = check(rows, cures); print('\n'.join(bad[:20]) or f'ЖУРНАЛ: PASS ({len(rows)} поломок)'); sys.exit(bool(bad))
    new, lost = collect({r['run'] for r in rows}); rows += new; cured(rows)
    for r in rows: r['kind'] = kind(r, cures)
    rows.sort(key=lambda r: (r['date'], r['job']))
    LOG.write_text(''.join(json.dumps(r, ensure_ascii=False, sort_keys=True) + '\n' for r in rows), 'utf8'); SUM.write_text(summary(rows, cures), 'utf8')
    print(f'Новых поломок: {len(new)}, всего: {len(rows)}, не прочитано: {lost}, не разобрано: {sum(r["kind"] == "ne-razobrano" for r in rows)}')


if __name__ == '__main__':
    main()
