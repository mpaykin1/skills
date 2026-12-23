#!/usr/bin/env python3
"""ЧИТАЕМАЯ ТЬМА — static check of a game HTML (any dark/night game that uses this skill, or Winter Noir v0.7+).
Usage: python3 check_readable_dark.py game.html [--base old.html]
Prints every rule as PASS/FAIL/N-A and the size added vs --base. Exit code 1 if any FAIL.
Rules: RD1 exposure measured on GPU, RD2 no CPU readback in the frame, RD3 gain only for near-black frames and capped,
RD4 smooth in time, RD5 black lift present and small, RD6 one key lamp aimed at the subject, RD7 haze only behind the subject,
RD8 snow/particle highlight only in some scenes, RD9 grain does not flicker (BEZ RYABI), RD10 no new on-screen text (CHISTYY EKRAN),
RD11 size budget (<= 12 KB added)."""
import re, sys, pathlib

def first(s, *pats):
    for p in pats:
        m = re.search(p, s, re.S)
        if m: return m
    return None

def visible_text(html):
    body = re.sub(r'<head.*?</head>|<title.*?</title>|<script.*?</script>|<style.*?</style>', '', html, flags=re.S)
    return sorted(set(t.strip() for t in re.findall(r'>([^<>]+)<', body) if t.strip()))

def main():
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    f = pathlib.Path(a[0]); s = f.read_text(encoding='utf-8', errors='replace')
    base = pathlib.Path(a[a.index('--base') + 1]).read_text(encoding='utf-8', errors='replace') if '--base' in a else None
    R = []
    def rule(i, ok, msg): R.append((i, 'PASS' if ok is True else 'N/A' if ok is None else 'FAIL', msg))

    # RD1 measure + adapt passes on the GPU (16x16 measure, 1x1 adapt)
    m16 = first(s, r'viewport\(0,0,16,16\)'); m1 = first(s, r'viewport\(0,0,1,1\)')
    rule('RD1', bool(m16 and m1), 'exposure measured on GPU (16x16 measure + 1x1 adapt)' if m16 and m1 else 'no GPU measure/adapt passes found')
    # RD2 every readPixels / getImageData must sit behind a debug flag
    bad = []
    for mm in re.finditer(r'readPixels|getImageData', s):
        ctx = s[max(0, mm.start() - 260):mm.start()]
        if '//' in s[s.rfind('\n', 0, mm.start()) + 1:mm.start()]: continue  # mentioned in a comment
        if not re.search(r'if\s*\(\s*window\.__\w*([Dd]ebug|[Cc]heck)\w*', ctx) and 'function nightCheck' not in s[max(0, mm.start() - 900):mm.start()]:
            bad.append(mm.start())
    rule('RD2', not bad, 'no CPU readback in the frame loop' if not bad else f'{len(bad)} readPixels/getImageData without a debug guard')
    # RD3 gain only in near-black frames, capped <= 3
    cap = first(s, r'clamp\((?:pow\()?[^;]{0,60}max\(m,\.003\)[^;]{0,20}\)?,1\.,(P\.w|[0-9.]+)\)')
    dark = first(s, r'1\.-smoothstep\([^)]*,m\)')
    capv = None
    if cap:
        capv = cap.group(1)
        if capv == 'P.w':
            mg = first(s, r'maxGain:([0-9.]+)'); capv = mg.group(1) if mg else None
    okcap = cap is not None and dark is not None and capv is not None and float(capv) <= 3.0
    rule('RD3', okcap, f'gain only when the frame is almost black, max x{capv}' if okcap else 'gain is not limited to dark frames or cap > 3')
    # RD4 smoothing in time (no jumps)
    sm = first(s, r'1\.-exp\(-dt\*')
    rule('RD4', bool(sm), 'exposure eased over time (1-exp(-dt*k))' if sm else 'no time smoothing of exposure')
    # RD5 black lift: blue-gray, small
    lift = first(s, r'vec3\((\.00\d+),(\.0\d+),(\.0\d+)\)\*\(1\.-smoothstep\(0\.,\.1\d,l\)\)')
    if lift:
        r_, g_, b_ = map(float, lift.groups()); ok5 = b_ >= g_ >= r_ and b_ <= .03
        rule('RD5', ok5, f'deepest tones lifted to blue-gray (+{r_},{g_},{b_})' if ok5 else 'lift too strong or not blue-gray')
    else: rule('RD5', False, 'no black lift found')
    # RD6 key lamp
    key = first(s, r'float (rdKeySpot|keySpot)\(vec3 p\)')
    aim = first(s, r'(keyDir|rdKeyDir)')
    rule('RD6', bool(key and aim), 'one key lamp aimed at the main subject' if key and aim else 'no key light on the subject')
    # RD7 haze behind subject (depth-tested)
    hz = first(s, r'behind=smoothstep\(')
    rule('RD7', bool(hz), 'light haze only behind the silhouette (by depth)' if hz else 'no haze behind the subject')
    # RD8 snow / particle highlight only in some scenes
    tbl = first(s, r'const SC=\{([^}]*)\}')
    if tbl:
        flags = re.findall(r':\[[-0-9.]+,[0-9.]+,([01])\]', tbl.group(1)); on = flags.count('1')
        rule('RD8', 0 < on < len(flags), f'snow highlight in {on} of {len(flags)} scenes' if 0 < on < len(flags) else f'snow highlight in {on} of {len(flags)} scenes (must be some, not all)')
    else:
        objs = re.findall(r'\{side:[^{}]*?snow:([01])', s); on = objs.count('1')
        rule('RD8', (0 < on < len(objs)) if objs else None, f'snow highlight in {on} of {len(objs)} scenes' if objs else 'no per-scene table')
    # RD9 grain must not depend on time (BEZ RYABI)
    grains = re.findall(r'[^\n;]*grain[^\n;]*=[^\n;]*fract\(sin\(dot\([^;]*;', s) + re.findall(r'c\+=\(fract\(sin\(dot\(floor\(gl_FragCoord[^;]*;', s)
    flick = [g for g in grains if re.search(r'\btime\b|\buTime\b|\bt\b\)', g)]
    rule('RD9', (not flick) if grains else None, 'grain is fixed (no flicker)' if grains and not flick else ('time-varying grain' if flick else 'no grain'))
    # RD10 no new visible text
    if base is not None:
        new = [t for t in visible_text(s) if t not in visible_text(base)]
        rule('RD10', not new, 'no new on-screen text' if not new else 'new text: ' + '; '.join(new[:5]))
        add = (len(s.encode()) - len(base.encode())) / 1024
        rule('RD11', add <= 12, f'+{add:.1f} KB vs base')
    else:
        rule('RD10', None, 'pass --base to compare text'); rule('RD11', None, 'pass --base to measure size')
    fails = [r for r in R if r[1] == 'FAIL']
    for i, st, msg in R: print(f'{i:5} {st:4}  {msg}')
    print(f'{f.name}: {len(fails)} errors')
    sys.exit(1 if fails else 0)

if __name__ == '__main__': main()
