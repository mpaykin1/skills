#!/usr/bin/env python3
"""Бот-проверка банка голосов (скилл golosa). Сам не слышит — меряет цифрами.

    python3 scripts/check.py assets/demo            # папка с bank.json
Проверяет каждую реплику (mp3, как услышит iPhone):
  1. разборчивость: распознаёт речь (sherpa-onnx, русская модель) и считает ошибку по буквам (CER);
  2. верх: доля энергии выше 3,5 кГц < 2 % (тёплый тракт, ничего не режет слух);
  3. громкость: RMS речи у всех реплик в коридоре ±3 дБ, пик ≤ −0,5 дБFS (нет клиппинга);
  4. разные голоса: у каждой пары отличается хоть что-то — высота тона, центр спектра,
     доля низа (< 300 Гц, радио) или ровность спектра (дыхание);
  5. вес: печатает КБ; лицензии голосов — только sale, если в bank.json не указано иное.
Итог OK / FAIL с причиной. Нашёл FAIL — исправь параметры голоса и прогони снова.
"""
import json, math, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ASR = os.environ.get('GOLOSA_ASR', os.path.join(HERE, '..', 'models', 'sherpa-onnx-small-zipformer-ru-2024-09-18'))


def load(path, sr=16000):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(sr), 'pipe:1'],
                         stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(raw, np.float32)


def norm(s):
    s = s.lower().replace('ё', 'е')
    return re.sub(r'[^а-яa-z ]+', '', re.sub(r'\s+', ' ', s)).strip()


NUM = {'семьдесят два': '72', 'восемьсот': '800'}


def cer(ref, hyp):
    r, h = norm(ref).replace(' ', ''), norm(hyp).replace(' ', '')
    d = list(range(len(h) + 1))
    for i in range(1, len(r) + 1):
        p, d[0] = d[0], i
        for j in range(1, len(h) + 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (r[i - 1] != h[j - 1]))
    return d[len(h)] / max(1, len(r))


def recognizer():
    import sherpa_onnx
    f = lambda n: os.path.join(ASR, n)
    if not os.path.exists(f('tokens.txt')):
        return None
    return sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f('encoder.int8.onnx'), decoder=f('decoder.int8.onnx'),
                                                         joiner=f('joiner.int8.onnx'), tokens=f('tokens.txt'), num_threads=4)


def asr(rec, z, fs):
    """Распознать float32-звук (любая частота) → текст, числа словами."""
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(fs), '-ac', '1', '-i', 'pipe:0',
                          '-f', 'f32le', '-ar', '16000', 'pipe:1'], input=np.asarray(z, np.float32).tobytes(),
                         stdout=subprocess.PIPE, check=True).stdout
    s = rec.create_stream(); s.accept_waveform(16000, np.frombuffer(raw, np.float32)); rec.decode_stream(s)
    t = s.result.text
    for k, val in NUM.items():
        t = t.replace(val, k)
    return t


def f0_median(x, sr):
    import pyworld as pw
    f0, _ = pw.dio(x.astype(np.float64), sr, frame_period=10, f0_floor=50, f0_ceil=500)
    v = f0[f0 > 0]
    return float(np.median(v)) if len(v) > 10 else 0.0


def main(d):
    b = json.load(open(os.path.join(d, 'bank.json'), encoding='utf-8'))
    rec, fails, rows, feats = recognizer(), [], [], {}
    rms_all = []
    for ln in b['lines']:
        p = os.path.join(d, ln['mp3'])
        x = load(p, 16000); x44 = load(p, 22050)
        spec = np.abs(np.fft.rfft(x44)) ** 2; fr = np.fft.rfftfreq(len(x44), 1 / 22050)
        hi = float(spec[fr > 3500].sum() / spec.sum())
        cent = float((spec * fr).sum() / spec.sum())
        low = float(spec[fr < 300].sum() / spec.sum())          # «телефонный/радио» звук без низа
        band = spec[(fr > 300) & (fr < 3400)] + 1e-12
        flat = float(np.exp(np.mean(np.log(band))) / np.mean(band))  # дыхание/шёпот: спектр ровнее
        act = x[np.abs(x) > 0.02 * np.abs(x).max()]
        rms = 20 * math.log10(math.sqrt(float(np.mean(act ** 2))) + 1e-9); pk = 20 * math.log10(float(np.abs(x).max()) + 1e-9)
        rms_all.append(rms)
        v = b['voices'][ln['voice']]
        f0 = f0_median(x44, 22050)
        feats[ln['voice']] = (f0, cent, v.get('wh', False) or ln['emotion'] == 'whisper', low, flat)
        c, hyp = None, ''
        if rec:
            s = rec.create_stream(); s.accept_waveform(16000, x); rec.decode_stream(s); hyp = s.result.text
            for k, val in NUM.items():
                hyp = hyp.replace(val, k)
            c = cer(ln['text'], hyp)
        whisper = feats[ln['voice']][2]
        lim = 0.45 if (whisper or v['room'] in ('well', 'radio', 'wall') or v['type'] == 'monster') else 0.30
        if c is not None and c > lim: fails.append(f"{ln['id']}: плохо разборчиво, CER {c:.2f} > {lim} («{hyp}»)")
        if hi > 0.02: fails.append(f"{ln['id']}: много верха {hi*100:.1f}% выше 3,5 кГц")
        if pk > -0.5: fails.append(f"{ln['id']}: клиппинг, пик {pk:.1f} дБ")
        if v.get('license', 'sale') != 'sale' and b.get('license', 'sale') == 'sale':
            fails.append(f"{ln['id']}: голос {v['base']} нельзя продавать ({v['license']})")
        rows.append((ln['id'], ln['dur'], ln['kb'], f0, cent, hi * 100, rms, c, hyp))
    med = float(np.median(rms_all))
    for r in rows:
        if abs(r[6] - med) > 3: fails.append(f"{r[0]}: громкость {r[6]:.1f} дБ, а у остальных {med:.1f} (±3)")
    names = list(feats)
    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            a, c2 = feats[names[i]], feats[names[j]]
            if a[2] != c2[2]:
                continue
            df = abs(math.log((a[0] or 1) / (c2[0] or 1))) if a[0] and c2[0] else 0
            dc = abs(math.log(a[1] / c2[1]))
            if df < 0.06 and dc < 0.06 and abs(a[3] - c2[3]) < 0.08 and abs(a[4] - c2[4]) < 0.03:
                fails.append(f'голоса {names[i]} и {names[j]} слишком похожи (тон {a[0]:.0f}/{c2[0]:.0f} Гц, спектр {a[1]:.0f}/{c2[1]:.0f} Гц)')
    print(f"{'реплика':<10} {'сек':>5} {'КБ':>5} {'тон Гц':>7} {'спектр':>7} {'>3.5к%':>7} {'дБ':>6} {'CER':>5}  распознано")
    for r in rows:
        cs = f'{r[7]:.2f}' if r[7] is not None else ' —'
        print(f'{r[0]:<10} {r[1]:>5} {r[2]:>5} {r[3]:>7.0f} {r[4]:>7.0f} {r[5]:>7.2f} {r[6]:>6.1f} {cs:>5}  {r[8]}')
    print(f"Вес банка: {b['kb_total']} КБ (ogg+mp3), в игру грузится один формат.")
    if not rec: print('ВНИМАНИЕ: нет модели распознавания — разборчивость не проверена (scripts/get_models.sh --check).')
    print('FAIL\n- ' + '\n- '.join(fails) if fails else 'OK')
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'assets', 'demo')))
