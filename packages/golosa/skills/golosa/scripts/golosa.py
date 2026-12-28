#!/usr/bin/env python3
"""Голоса — движок озвучки для браузерных игр (скилл golosa).

Текст → Piper (русские голоса, офлайн) → вокодер WORLD (высота, форманты, дыхание,
шёпот, дрожь) → тёплый тракт ffmpeg (верх срезан на 3,4 кГц, эхо места) → ogg + mp3.

Голос персонажа задаётся зерном (seed) и типом (archetype). Одно зерно = один и тот же
голос всегда. Все решения детерминированы: перегенерация банка даёт те же файлы.

    python3 golosa.py voice --seed 7 --type old_man          # показать параметры голоса
    python3 golosa.py say --seed 7 --type old_man --emotion tired \\
        --text "Третью ночь кто-то стучит из морозилки." --out line.ogg
    python3 golosa.py bank lines.json out_dir/              # банк реплик + bank.json

Лицензии базовых голосов — в references/LICENSES.md. По умолчанию берутся только
голоса из открытых датасетов (CC0): denis, dmitri. Остальные — по флагу и с пометкой.
"""
import argparse, hashlib, json, math, os, random, subprocess, sys, tempfile

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.environ.get('GOLOSA_MODELS', os.path.join(HERE, '..', 'models'))

# --- базовые голоса -----------------------------------------------------------
# license: sale = можно в платных играх и на Playgama; test = лицензия датасета не
# указана, только для проб; nc = только некоммерческое.
BASES = {
    'denis':  {'sex': 'm', 'license': 'sale', 'dataset': 'NabuCasa voice-datasets, CC0'},
    'dmitri': {'sex': 'm', 'license': 'sale', 'dataset': 'NabuCasa voice-datasets, CC0'},
    'irina':  {'sex': 'f', 'license': 'test', 'dataset': 'RHVoice, лицензия не указана'},
    'ruslan': {'sex': 'm', 'license': 'nc',   'dataset': 'RUSLAN corpus, CC BY-NC-SA 4.0'},
}

# --- типы персонажей: диапазоны параметров ------------------------------------
# f0: множитель высоты тона; fmt: сдвиг формант (<1 больше тело, >1 меньше);
# rng: размах интонации; spd: длительность (Piper length_scale, >1 медленнее);
# br: дыхание 0..1; trem: дрожь голоса; wh: шёпот; room: эхо места.
ARCH = {
    'old_man':  dict(f0=(0.70, 0.82), fmt=(0.90, 0.96), rng=(0.55, 0.8), spd=(1.12, 1.30), br=(0.18, 0.35), trem=(0.010, 0.022), room=['room', 'none', 'corridor']),
    'man':      dict(f0=(0.82, 0.95), fmt=(0.94, 1.00), rng=(0.8, 1.1),  spd=(0.98, 1.12), br=(0.03, 0.12), trem=(0.0, 0.004),   room=['none', 'room']),
    'brute':    dict(f0=(0.66, 0.78), fmt=(0.86, 0.92), rng=(0.9, 1.25), spd=(0.92, 1.05), br=(0.05, 0.15), trem=(0.0, 0.006),   room=['none', 'room', 'street']),
    'woman':    dict(f0=(1.45, 1.62), fmt=(1.12, 1.17), rng=(0.9, 1.2),  spd=(1.00, 1.14), br=(0.10, 0.22), trem=(0.0, 0.006),   room=['none', 'room']),
    'old_woman':dict(f0=(1.18, 1.30), fmt=(1.06, 1.11), rng=(0.6, 0.9),  spd=(1.14, 1.30), br=(0.25, 0.40), trem=(0.018, 0.03),  room=['room', 'none']),
    'child':    dict(f0=(1.55, 1.68), fmt=(1.14, 1.19), rng=(1.0, 1.3),  spd=(1.05, 1.18), br=(0.15, 0.25), trem=(0.0, 0.008),   room=['room', 'none']),
    'ghost':    dict(f0=(1.0, 1.0),   fmt=(1.05, 1.22), rng=(1.0, 1.0),  spd=(1.15, 1.35), br=(1.0, 1.0),   trem=(0.0, 0.0),     room=['room', 'corridor'], wh=True),
    'radio':    dict(f0=(0.86, 0.96), fmt=(0.96, 1.02), rng=(0.6, 0.85), spd=(0.98, 1.08), br=(0.0, 0.06),  trem=(0.0, 0.0),     room=['radio']),
    'monster':  dict(f0=(0.50, 0.57), fmt=(0.85, 0.90), rng=(0.45, 0.6), spd=(1.12, 1.28), br=(0.15, 0.30), trem=(0.02, 0.04),  room=['well', 'corridor']),
}
FEMALE = {'woman', 'old_woman', 'child'}

# --- эмоции: поправки поверх голоса -------------------------------------------
EMO = {
    'calm':   dict(spd=1.00, rng=1.00, f0=1.00, br=0.00, trem=0.000),
    'tired':  dict(spd=1.14, rng=0.65, f0=0.95, br=0.12, trem=0.004),
    'scared': dict(spd=0.88, rng=1.30, f0=1.07, br=0.10, trem=0.030),
    'angry':  dict(spd=0.92, rng=1.30, f0=1.05, br=-0.05, trem=0.000),
    'ironic': dict(spd=1.05, rng=1.18, f0=0.99, br=0.03, trem=0.000),
    'dead':   dict(spd=1.20, rng=0.25, f0=0.92, br=0.08, trem=0.000),
    'whisper':dict(spd=1.10, rng=1.00, f0=1.00, br=1.00, trem=0.000, wh=True),
}

# --- эхо мест (ffmpeg) ---------------------------------------------------------
ROOMS = {
    'none':     '',
    'room':     'aecho=0.85:0.55:35|62:0.22|0.12',
    'corridor': 'aecho=0.9:0.6:95|210:0.16|0.07',
    'street':   'aecho=0.9:0.5:180:0.12',
    'well':     'aecho=0.9:0.6:180|380:0.17|0.07,lowpass=f=2600',
    'wall':     'lowpass=f=650,aecho=0.85:0.6:45|80:0.3|0.2',
    'radio':    'highpass=f=320,lowpass=f=2700,asoftclip=type=tanh,aecho=0.9:0.4:25:0.15',
}
# тёплый тракт из правила «ТЁПЛЫЙ ЛАМПОВЫЙ ЗВУК» (meta6 rules/03): верх ≤ 3,4 кГц
WARM = ('highpass=f=70,lowpass=f=3400,highshelf=f=2200:g=-5,lowshelf=f=220:g=2,'
        'acompressor=threshold=-18dB:ratio=3:attack=10:release=250:knee=6')


def _rng(seed, salt=''):
    h = hashlib.sha256(f'{seed}:{salt}'.encode()).digest()
    return random.Random(int.from_bytes(h[:8], 'big'))


def allowed_bases(level='sale'):
    order = {'sale': 0, 'test': 1, 'nc': 2}
    return [b for b, v in BASES.items() if order[v['license']] <= order[level]]


def voice_from_seed(seed, archetype='man', level='sale'):
    """Голос персонажа по зерну. level: sale (по умолчанию) | test | nc."""
    if archetype not in ARCH:
        raise SystemExit(f'нет типа {archetype}; есть: {", ".join(ARCH)}')
    a, r = ARCH[archetype], _rng(seed, archetype)
    bases = allowed_bases(level)
    # женские голоса берём из женской базы, если она разрешена; иначе — из мужской через WORLD
    fem = [b for b in bases if BASES[b]['sex'] == 'f']
    pool = fem if (archetype in FEMALE and fem) else [b for b in bases if BASES[b]['sex'] == 'm'] or bases
    base = r.choice(sorted(pool))
    u = lambda k: round(r.uniform(*a[k]), 4)
    v = dict(seed=seed, type=archetype, base=base, license=BASES[base]['license'],
             f0=u('f0'), fmt=u('fmt'), rng=u('rng'), spd=u('spd'), br=u('br'), trem=u('trem'),
             trem_hz=round(r.uniform(4.5, 7.5), 2), wh=bool(a.get('wh')), room=r.choice(a['room']),
             noise=round(r.uniform(0.55, 0.75), 3), noise_w=round(r.uniform(0.7, 0.95), 3))
    if BASES[base]['sex'] == 'f':  # женская база: высота уже своя
        v['f0'] = round(v['f0'] / 1.55, 4); v['fmt'] = round(v['fmt'] / 1.14, 4)
    return v


def voice_distance(a, b):
    d = abs(math.log(a['f0'] / b['f0'])) * 4 + abs(math.log(a['fmt'] / b['fmt'])) * 6
    d += abs(a['spd'] - b['spd']) * 2 + abs(a['br'] - b['br']) + (a['base'] != b['base']) * 0.4
    d += (a['room'] != b['room']) * 0.3 + (a['wh'] != b['wh']) * 2
    return d


def cast(types, seed=1, level='sale', min_dist=0.55):
    """Разные голоса для списка типов: соседи по параметрам не ближе min_dist."""
    out = []
    for i, t in enumerate(types):
        for k in range(200):
            v = voice_from_seed(seed * 1000 + i * 37 + k, t, level)
            if all(voice_distance(v, o) >= min_dist for o in out):
                break
        out.append(v)
    return out


# --- синтез --------------------------------------------------------------------
_PIPER = {}


def _piper(base):
    if base not in _PIPER:
        from piper_tts import PiperVoice
        p = os.path.join(MODELS, f'vits-piper-ru_RU-{base}-medium', f'ru_RU-{base}-medium.onnx')
        if not os.path.exists(p):
            raise SystemExit(f'нет модели {p}: запусти scripts/get_models.sh')
        _PIPER[base] = PiperVoice.load(p)
    return _PIPER[base]


def piper_say(text, base, length=1.0, noise=0.667, noise_w=0.8):
    try:
        from piper_tts import SynthesisConfig
    except ImportError:
        from piper_tts.config import SynthesisConfig
    vo = _piper(base)
    cfg = SynthesisConfig(length_scale=length, noise_scale=noise, noise_w_scale=noise_w)
    ch = list(vo.synthesize(text, cfg))
    return np.concatenate([c.audio_float_array for c in ch]).astype(np.float64), ch[0].sample_rate


def _warp_env(sp, alpha):
    """Сдвиг формант: огибающая спектра растягивается по частоте в alpha раз."""
    if abs(alpha - 1) < 1e-3:
        return sp
    n = sp.shape[1]; k = np.arange(n); src = np.clip(k / alpha, 0, n - 1)
    lo = np.floor(src).astype(int); hi = np.minimum(lo + 1, n - 1); w = src - lo
    return sp[:, lo] * (1 - w) + sp[:, hi] * w


def world_transform(x, fs, v, emo, seed=0):
    import pyworld as pw
    fp = 5.0
    f0, t = pw.dio(x, fs, frame_period=fp, f0_floor=55, f0_ceil=500)
    f0 = pw.stonemask(x, f0, t, fs)
    sp = pw.cheaptrick(x, f0, t, fs)
    ap = pw.d4c(x, f0, t, fs)
    voiced = f0 > 0
    if voiced.any():
        lf = np.log(f0[voiced]); m = np.median(lf)
        lf = m + (lf - m) * v['rng'] * emo['rng']
        f0[voiced] = np.exp(lf) * v['f0'] * emo['f0']
        depth = v['trem'] + emo['trem']
        if depth > 0:
            r = np.random.default_rng(seed)
            jit = np.convolve(r.normal(0, 1, len(f0)), np.ones(12) / 12, 'same')
            f0[voiced] *= (1 + depth * np.sin(2 * np.pi * v['trem_hz'] * t[voiced]) + depth * 0.6 * jit[voiced])
    sp = _warp_env(sp, v['fmt'])
    br = float(np.clip(v['br'] + emo['br'], 0, 1))
    ap = np.clip(ap + br * (1 - ap) * 0.85, 0, 1)
    if v['wh'] or emo.get('wh'):
        f0 = np.zeros_like(f0)              # шёпот: связки не звучат, остаётся шум через тракт
        ap = np.ones_like(ap)
    y = pw.synthesize(f0, np.ascontiguousarray(sp), np.ascontiguousarray(ap), fs, fp)
    return y


def _ff(args, data=None):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y'] + args, input=data,
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if p.returncode:
        raise SystemExit(p.stderr.decode()[-800:])
    return p.stdout


def finish(y, fs, room='none'):
    """Тёплый тракт + эхо места + громкость для любой записи (Piper, NeuTTS, своя)."""
    y = np.concatenate([np.zeros(int(fs * 0.04)), y, np.zeros(int(fs * 0.35))])  # место для хвоста эха
    chain = ','.join(f for f in [ROOMS[room], WARM] if f)
    raw = _ff(['-f', 'f32le', '-ar', str(fs), '-ac', '1', '-i', 'pipe:0', '-af', chain,
               '-f', 'f32le', '-ar', str(fs), '-ac', '1', 'pipe:1'], np.asarray(y, np.float32).tobytes())
    z = np.frombuffer(raw, np.float32).astype(np.float64)
    # громкость: RMS речи −20 dBFS, пик не выше −1 dBFS
    act = z[np.abs(z) > 0.02 * (np.abs(z).max() + 1e-9)]
    rms = math.sqrt(float(np.mean(act ** 2))) if len(act) else 1e-3
    z *= 10 ** (-20 / 20) / max(rms, 1e-6)
    pk = np.abs(z).max()
    if pk > 10 ** (-1 / 20):
        z *= 10 ** (-1 / 20) / pk
    # обрезать тишину по краям, оставив хвост эха
    idx = np.where(np.abs(z) > 0.004)[0]
    if len(idx):
        z = z[max(0, idx[0] - int(fs * 0.02)): min(len(z), idx[-1] + int(fs * 0.08))]
    return z.astype(np.float32)


def render(text, v, emotion='calm', seed=0):
    """Готовая реплика: float32 моно 22050 Гц после тракта и эха, нормированная по громкости."""
    emo = EMO.get(emotion) or EMO['calm']
    x, fs = piper_say(text, v['base'], length=v['spd'] * emo['spd'], noise=v['noise'], noise_w=v['noise_w'])
    y = world_transform(x, fs, v, emo, seed)
    return finish(y, fs, v['room']), fs


def encode(z, fs, out_base):
    """ogg (Opus 20 кбит/с) + mp3 (32 кбит/с, для Safari). Возвращает размеры в байтах."""
    pcm = z.astype(np.float32).tobytes()
    src = ['-f', 'f32le', '-ar', str(fs), '-ac', '1', '-i', 'pipe:0']
    _ff(src + ['-ar', '24000', '-c:a', 'libopus', '-b:a', '20k', '-application', 'voip', out_base + '.ogg'], pcm)
    _ff(src + ['-ar', '22050', '-c:a', 'libmp3lame', '-b:a', '32k', out_base + '.mp3'], pcm)
    return {e: os.path.getsize(out_base + '.' + e) for e in ('ogg', 'mp3')}


def bank(spec_path, out_dir, level='sale', takes=4):
    """lines.json: {"voices": {"storozh": {"type": "old_man", "seed": 7}, ...},
                    "lines": [{"id": "s1", "voice": "storozh", "emotion": "tired", "text": "..."}]}"""
    spec = json.load(open(spec_path, encoding='utf-8'))
    level = spec.get('license', level)
    os.makedirs(out_dir, exist_ok=True)
    voices = {}
    for name, d in spec['voices'].items():
        v = voice_from_seed(d.get('seed', 1), d.get('type', 'man'), level)
        v.update({k: d[k] for k in ('room', 'base') if k in d})
        if v['base'] not in allowed_bases(level):
            raise SystemExit(f'голос {name}: база {v["base"]} не разрешена при license={level}')
        v['license'] = BASES[v['base']]['license']
        voices[name] = v
    lines, total = [], 0
    rec = None
    if takes > 1:  # бот выбирает лучший дубль: каждый дубль Piper немного другой
        sys.path.insert(0, HERE)
        import check as C
        rec = C.recognizer()
        if rec is None:
            print('нет модели распознавания (get_models.sh --check) — беру первый дубль')
    for i, ln in enumerate(spec['lines']):
        v = voices[ln['voice']]
        best = None
        for k in range(takes if rec else 1):
            z, fs = render(ln['text'], v, ln.get('emotion', 'calm'), seed=i)
            if not rec:
                best = (0, z); break
            c = C.cer(ln['text'], C.asr(rec, z, fs))
            if best is None or c < best[0]:
                best = (c, z)
            if c <= 0.08:
                break
        z = best[1]
        sz = encode(z, fs, os.path.join(out_dir, ln['id']))
        total += sz['ogg'] + sz['mp3']
        lines.append(dict(id=ln['id'], voice=ln['voice'], emotion=ln.get('emotion', 'calm'), text=ln['text'],
                          ogg=ln['id'] + '.ogg', mp3=ln['id'] + '.mp3', dur=round(len(z) / fs, 2),
                          kb=round((sz['ogg'] + sz['mp3']) / 1024, 1)))
        print(f"{ln['id']:<10} {ln['voice']:<10} {lines[-1]['dur']:>5}s  ogg {sz['ogg']//1024} КБ  mp3 {sz['mp3']//1024} КБ")
    out = dict(engine='golosa 1.0', voices=voices, lines=lines, kb_total=round(total / 1024, 1))
    json.dump(out, open(os.path.join(out_dir, 'bank.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'Итого {len(lines)} реплик, {out["kb_total"]} КБ (ogg + mp3); в игре грузится один формат ≈ половина.')
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    for c in ('voice', 'say'):
        p = sub.add_parser(c)
        p.add_argument('--seed', type=int, default=1); p.add_argument('--type', default='man', choices=list(ARCH))
        p.add_argument('--license', default='sale', choices=['sale', 'test', 'nc'])
        if c == 'say':
            p.add_argument('--text', required=True); p.add_argument('--emotion', default='calm', choices=list(EMO))
            p.add_argument('--room', choices=list(ROOMS)); p.add_argument('--out', required=True)
    p = sub.add_parser('cast'); p.add_argument('types', nargs='+'); p.add_argument('--seed', type=int, default=1)
    p.add_argument('--license', default='sale', choices=['sale', 'test', 'nc'])
    p = sub.add_parser('encode', help='любая запись wav → тёплый тракт → ogg + mp3')
    p.add_argument('wav'); p.add_argument('out'); p.add_argument('--room', default='none', choices=list(ROOMS))
    p = sub.add_parser('bank'); p.add_argument('spec'); p.add_argument('out')
    p.add_argument('--license', default='sale', choices=['sale', 'test', 'nc'])
    p.add_argument('--takes', type=int, default=4, help='дублей на реплику, бот берёт самый разборчивый')
    a = ap.parse_args()
    if a.cmd == 'voice':
        print(json.dumps(voice_from_seed(a.seed, a.type, a.license), ensure_ascii=False, indent=1))
    elif a.cmd == 'cast':
        for v in cast(a.types, a.seed, a.license):
            print(json.dumps(v, ensure_ascii=False))
    elif a.cmd == 'say':
        v = voice_from_seed(a.seed, a.type, a.license)
        if a.room:
            v['room'] = a.room
        z, fs = render(a.text, v, a.emotion, a.seed)
        base, ext = os.path.splitext(a.out)
        if ext in ('.ogg', '.mp3'):
            print(encode(z, fs, base))
        else:
            import soundfile as sf; sf.write(a.out, z, fs)
    elif a.cmd == 'encode':
        import soundfile as sf
        y, fs = sf.read(a.wav, dtype='float32', always_2d=True)
        print(encode(finish(y.mean(1), fs, a.room), fs, a.out))
    elif a.cmd == 'bank':
        bank(a.spec, a.out, a.license, a.takes)


if __name__ == '__main__':
    main()
