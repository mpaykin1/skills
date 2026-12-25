#!/usr/bin/env python3
"""Бот-проверка Кузницы звука по цифрам (ушами не слушает).
python3 scripts/check.py <папка от bot.mjs> [--etalon etalon.wav]
Проверяет: верх (>2 кГц), громкость по слуху (кривая A), клиппинг, тишину, обрезанный хвост,
разнообразие (соседние звуки одного вида не похожи, одинаковых пар нет). Только numpy."""
import sys, os, json, wave, numpy as np
d = sys.argv[1]; meta = json.load(open(os.path.join(d, 'recipes.json')))
SHOTS = {'pistol', 'rifle', 'sniper', 'heavy', 'shotgun', 'burst', 'range'}
def read(p):
    w = wave.open(p); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768; return x, sr
def aw(f):  # кривая A (IEC 61672), линейная по мощности
    f2 = np.maximum(f, 1.0) ** 2
    ra = (12194 ** 2 * f2 ** 2) / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))
    return (ra / 0.7943) ** 2
def stft(x, n=1024, h=256):
    if len(x) < n: x = np.pad(x, (0, n - len(x)))
    fr = np.lib.stride_tricks.sliding_window_view(x, n)[::h] * np.hanning(n); return np.abs(np.fft.rfft(fr, axis=1)) ** 2
EDGES = [0, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 16000]
def desc(x, sr):
    S = stft(x); f = np.fft.rfftfreq(1024, 1 / sr); tot = S.sum() + 1e-12
    bands = np.array([S[:, (f >= a) & (f < b)].sum() / tot for a, b in zip(EDGES, EDGES[1:])])
    e = S.sum(1); sl = np.array_split(e, 8); env = np.array([s.sum() for s in sl]); env = env / (env.sum() + 1e-12)
    # огибающая в дБ по 30 мс: ритм и хвост
    k = max(1, int(0.03 * sr / 256)); ee = 10 * np.log10(np.convolve(e, np.ones(k) / k, 'same') + 1e-12); ee -= ee.max()
    drop = lambda dd: (np.argmax(ee[np.argmax(ee):] < -dd) * 256 / sr) if (ee[np.argmax(ee):] < -dd).any() else len(x) / sr
    hi = S[:, f >= 2000].sum() / tot
    la = 10 * np.log10(max(1e-12, np.convolve((S * aw(f)).sum(1) / (1024 * 1024 / 8), np.ones(6) / 6, 'same').max()))
    return dict(bands=bands, env=env, hi=hi, la=la, d20=drop(20), d40=drop(40), dur=len(x) / sr, peak=float(np.abs(x).max()), endlvl=float(20 * np.log10(np.sqrt(np.mean(x[-int(0.05 * sr):] ** 2)) / (np.abs(x).max() + 1e-9) + 1e-9)))
def dist(a, b):
    return float(np.sqrt(np.mean((np.sqrt(a['bands']) - np.sqrt(b['bands'])) ** 2) * 6 + np.mean((np.sqrt(a['env']) - np.sqrt(b['env'])) ** 2) * 4 + (np.log(a['dur'] / b['dur']) / 3) ** 2 + ((a['d40'] - b['d40']) / 3) ** 2))
fails = []; rows = []; by = {}
for m in meta:
    x, sr = read(os.path.join(d, m['file'])); D = desc(x, sr); D.update(m); rows.append(D); by.setdefault((m['mode'], m['kind']), []).append(D)
    if D['peak'] >= 0.999: fails.append(f"{m['file']}: клиппинг {D['peak']:.3f}")
    if D['peak'] < 0.05: fails.append(f"{m['file']}: почти тишина")
    if D['endlvl'] > -50: fails.append(f"{m['file']}: хвост обрезан ({D['endlvl']:.0f} дБ в конце)")
    if m.get('rawEnd', -99) > -50: fails.append(f"{m['file']}: рендер обрезал хвост ({m['rawEnd']} дБ в конце)")
    if m['mode'] == 'low':
        lim = 0.01 if m['kind'] in SHOTS else 0.08
        if D['hi'] > lim: fails.append(f"{m['file']}: верх {D['hi']*100:.2f}% > {lim*100:.0f}%")
print(f"{'режим':5} {'вид':10} {'шт':>3} {'верх%':>6} {'громк A':>8} {'±':>4} {'−40дБ,с':>8} {'мин.разн':>8} {'одинак':>6}")
same_total = 0; lmeans = []
for (mode, kind), L in sorted(by.items()):
    near = [dist(a, b) for a, b in zip(L, L[1:])]; allp = [dist(L[i], L[j]) for i in range(len(L)) for j in range(i + 1, len(L))]
    same = sum(1 for v in allp if v < 0.04); same_total += same
    la = np.array([r['la'] for r in L]); lmeans.append(la.mean())
    print(f"{mode:5} {kind:10} {len(L):3} {max(r['hi'] for r in L)*100:6.2f} {la.mean():8.1f} {la.std():4.1f} {np.mean([r['d40'] for r in L]):8.2f} {min(near):8.3f} {same:6}")
    if min(near) < 0.06: fails.append(f"{mode} {kind}: два соседних звука почти одинаковы ({min(near):.3f})")
    if la.std() > 3.5: fails.append(f"{mode} {kind}: громкость скачет ±{la.std():.1f} дБ")
spread = max(lmeans) - min(lmeans)
print(f"\nразброс средней громкости между видами: {spread:.1f} дБ; одинаковых пар: {same_total}")
if spread > 9: fails.append(f"виды звучат слишком по-разному громко: {spread:.1f} дБ")
if '--etalon' in sys.argv:
    x, sr = read(sys.argv[sys.argv.index('--etalon') + 1])
    print('\nэталон (одиночный выстрел 5,9 с): ', end=''); E = desc(x[int(5.88 * sr):int(7.0 * sr)], sr); print(f"−20 дБ {E['d20']:.2f} с, −40 дБ {E['d40']:.2f} с, верх {E['hi']*100:.0f}%")
    for kd in ['pistol', 'rifle']:
        L = by.get(('full', kd), []);
        if L: print(f"full {kd}: −20 дБ {np.median([r['d20'] for r in L]):.2f} с, −40 дБ {np.median([r['d40'] for r in L]):.2f} с, верх {np.median([r['hi'] for r in L])*100:.0f}%")
print('\nИТОГ:', 'OK' if not fails else 'FAIL'); [print(' -', f) for f in fails[:40]]
sys.exit(1 if fails else 0)
