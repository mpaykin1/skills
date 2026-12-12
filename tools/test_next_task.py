#!/usr/bin/env python3
"""Тест tools/next_task.py и tools/task_guard.py на временной доске (ma-07)."""
import datetime as dt
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import next_task as nt  # noqa: E402
import task_guard as tg  # noqa: E402

ok = True


def check(name, cond):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name)
    ok = ok and cond


B = {'tasks': [
    {'id': 'a-01', 'status': 'ГОТОВО', 'pkg': 'x', 'what': 'первая'},
    {'id': 'a-02', 'status': 'СВОБОДНА', 'pkg': 'x', 'what': 'ChatGPT: выгрузить список'},
    {'id': 'a-03', 'status': 'СВОБОДНА', 'pkg': 'x', 'what': 'третья. Зависит от a-01 и a-02.'},
    {'id': 'a-04', 'status': 'БРОШЕНА', 'pkg': 'y', 'what': 'четвёртая'},
    {'id': 'a-05', 'status': 'СВОБОДНА', 'pkg': 'y', 'what': 'пятая. Зависит от a-01…a-02.', 'after': []},
    {'id': 'a-06', 'status': 'СВОБОДНА', 'pkg': 'y', 'what': 'шестая', 'after': ['a-01']},
    {'id': 'a-07', 'status': 'В РАБОТЕ', 'pkg': 'y', 'what': 'седьмая'},
]}
known = {t['id']: t['status'] for t in B['tasks']}
check('диапазон a-01…a-02', nt.deps_of(B['tasks'][4], known) == ['a-01', 'a-02'])
check('Claude: a-06, затем брошенная a-04', [t['id'] for t in nt.available(B, 'claude')] == ['a-06', 'a-04'])
check('ChatGPT получает свою a-02 первой', nt.available(B, 'chatgpt')[0]['id'] == 'a-02')
check('фильтр пакета', [t['id'] for t in nt.available(B, 'claude', 'x')] == [])
check('кто исполнитель', nt.owner_of('Codex: долго') == 'codex' and nt.owner_of('просто') is None)

now = dt.datetime(2026, 12, 12, 21, 0, tzinfo=dt.timezone.utc)
fresh, old = now - dt.timedelta(minutes=5), now - dt.timedelta(minutes=90)
f, w = tg.judge('[a-01] ещё раз', 50, B, [], now)
check('Q1 готовая задача', len(f) == 1 and f[0].startswith('Q1'))
f, w = tg.judge('[a-06] делаю', 50, B, [{'number': 40, 'title': '[a-06] тоже', 'updated_at': fresh}], now)
check('Q2 двойная работа', len(f) == 1 and 'PR #40' in f[0])
f, w = tg.judge('[a-06] делаю', 50, B, [{'number': 40, 'title': '[a-06] брошен', 'updated_at': old}], now)
check('Q2 брошенный ранний PR не держит', f == [])
f, w = tg.judge('[add-os][a-03] x', 50, B, [], now)
check('Q3 метка и Q4 зависимость — только предупреждения', f == [] and len(w) == 2)
f, w = tg.judge('без задачи', 50, B, [], now)
check('PR без [ID] проходит', f == [] and w == [])

print('ИТОГ:', 'PASS' if ok else 'FAIL')
sys.exit(0 if ok else 1)
