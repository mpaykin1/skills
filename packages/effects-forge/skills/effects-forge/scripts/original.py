#!/usr/bin/env python3
"""Исходный код эффектов Mayhem City. original.py — список; original.py shots-04 — код; original.py --find muzzle — поиск."""
import json, sys, pathlib
sys.stdout.reconfigure(encoding='utf-8')
R = pathlib.Path(__file__).resolve().parent.parent / 'references/original'
cat = {e['id']: e for e in json.loads((R / 'catalog.json').read_text('utf-8'))}
src = (R / 'MayhemCity-original.html').read_text('utf-8').split('\n'); a = sys.argv[1:]
if not a: [print(i, '—', e['name'], *e['source_lines']) for i, e in cat.items()]
elif a[0] == '--find' and len(a) > 1: [print(f'{i}: {l.strip()[:200]}') for i, l in enumerate(src, 1) if a[1].lower() in l.lower()]
elif a[0] in cat: s, e = cat[a[0]]['source_lines']; print('\n'.join(src[s - 1:e]))
else: sys.exit('нет такого ID: ' + a[0])
