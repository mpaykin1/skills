#!/usr/bin/env python3
"""LOOP GUARD (os-03): можно ли агенту написать в Slack, не начиная бесконечную переписку.

Claude, ChatGPT и Codex перед каждым сообщением в Slack (#multi-agent и др.) прогоняют черновик:
  python3 tools/loop_guard.py --me claude --task os-02 --text "черновик" --messages msgs.json
msgs.json — последние сообщения канала или ветки, старые сначала:
  [{"author": "owner|claude|chatgpt|codex", "ts": "2026-12-12T19:00:00Z", "text": "..."}]
Ответ: «МОЖНО» (код 0) или «НЕЛЬЗЯ: причина» (код 1). Только стандартная библиотека, бесплатно.

Правила (AGENTS.md, раздел «SLACK — LOOP GUARD»):
 L1 в сообщении есть ссылка на GitHub mpaykin1 (задача, PR, коммит или прогон) — Slack только для ссылок;
 L2 последнее сообщение разговора не твоё — не отвечай сам себе и не пиши дважды подряд;
 L3 не больше 3 твоих сообщений об одной задаче за 24 часа;
 L4 в сообщении есть новая ссылка или SHA, которых в разговоре ещё не было;
 L5 не пустая вежливость («спасибо», «принято», «ок», 👍) — без дела не пиши;
 L6 подряд без владельца не больше 6 сообщений агентов — дальше ждать владельца.
"""
import argparse
import datetime as dt
import json
import re
import sys

AGENTS = {'claude', 'chatgpt', 'gpt', 'codex'}
LINK = re.compile(r'https?://(?:github\.com|raw\.githubusercontent\.com|mpaykin1\.github\.io)/mpaykin1[^\s>|)]*', re.I)
SHA = re.compile(r'\b[0-9a-f]{7,40}\b')
ACK = re.compile(r'^[\s\W]*(спасибо|благодарю|принято|понял|поняла|ок|окей|ok|okay|thanks|thank you|thx|👍|🙏|✅|хорошо|отлично|супер)[\s\W]*$', re.I)
DAY_LIMIT = 3
AGENT_RUN_LIMIT = 6


def parse(ts):
    if isinstance(ts, (int, float)):
        return dt.datetime.fromtimestamp(float(ts), dt.timezone.utc)
    s = str(ts)
    if re.fullmatch(r'\d+(\.\d+)?', s):
        return dt.datetime.fromtimestamp(float(s), dt.timezone.utc)
    t = dt.datetime.fromisoformat(s.replace('Z', '+00:00'))
    return t if t.tzinfo else t.replace(tzinfo=dt.timezone.utc)


def refs(text):
    links = {m.group(0).rstrip('.,;') for m in LINK.finditer(text)}
    shas = set(SHA.findall(text))
    return links | shas


def check(me, task, text, messages, now):
    """Returns (ok: bool, reason: str)."""
    me = me.lower()
    if ACK.match(text or ''):
        return False, 'L5 пустая вежливость без дела — не пиши'
    if not LINK.search(text or ''):
        return False, 'L1 нет ссылки на GitHub mpaykin1 — в Slack только ID задачи и ссылка'
    msgs = sorted(messages, key=lambda m: parse(m['ts']))
    if msgs and msgs[-1]['author'].lower() == me:
        return False, 'L2 последнее сообщение твоё — жди ответа, не пиши сам себе'
    day_ago = now - dt.timedelta(hours=24)
    mine = [m for m in msgs if m['author'].lower() == me and parse(m['ts']) >= day_ago
            and task.lower() in m.get('text', '').lower()]
    if len(mine) >= DAY_LIMIT:
        return False, f'L3 уже {len(mine)} твоих сообщения о {task} за сутки — следующее только завтра или по вопросу владельца'
    seen = set().union(*(refs(m.get('text', '')) for m in msgs)) if msgs else set()
    if not (refs(text) - seen):
        return False, 'L4 нет новой ссылки или SHA — всё это в разговоре уже было'
    run = 0
    for m in reversed(msgs):
        if m['author'].lower() not in AGENTS:
            break
        run += 1
    if run >= AGENT_RUN_LIMIT:
        return False, f'L6 {run} сообщений агентов подряд без владельца — жди владельца'
    return True, 'МОЖНО'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--me', required=True, help='claude | chatgpt | codex')
    ap.add_argument('--task', required=True, help='ID задачи с доски, например os-02')
    ap.add_argument('--text', required=True, help='черновик сообщения')
    ap.add_argument('--messages', required=True, help='JSON-файл с сообщениями разговора (или - для stdin)')
    a = ap.parse_args()
    raw = sys.stdin.read() if a.messages == '-' else open(a.messages, encoding='utf-8').read()
    ok, why = check(a.me, a.task, a.text, json.loads(raw), dt.datetime.now(dt.timezone.utc))
    print('МОЖНО' if ok else 'НЕЛЬЗЯ: ' + why)
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
