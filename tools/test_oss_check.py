#!/usr/bin/env python3
"""Тест tools/oss_check.py на временной папке (ma-08)."""
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import oss_check as oc  # noqa: E402

ok = True


def check(name, cond):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name)
    ok = ok and cond


with tempfile.TemporaryDirectory() as d:
    root = Path(d)
    (root / 'packages' / 'p').mkdir(parents=True)
    (root / 'packages' / 'p' / 'index.html').write_text(
        '<script type="module">import * as T from "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js";\n'
        'import X from "https://unpkg.com/@scope/lib@1.2.3/dist/x.mjs";\n'
        'import L from "https://esm.sh/leftpad@latest";\n'
        'import N from "https://cdn.jsdelivr.net/npm/nover/x.js";</script>\n'
        '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>', encoding='utf-8')
    found = oc.scan(root)
    libs = {(a, b) for a, b, _ in found}
    check('нашёл 5 подключений', len(found) == 5)
    check('scoped-пакет с версией', ('@scope/lib', '1.2.3') in libs)
    check('cdnjs three.js → three r128', ('three', 'r128') in libs)
    reg = {'three@0.187.0': 'MIT', '@scope/lib@1.2.3': 'GPL-3.0', 'three@r128': 'MIT'}
    errs = oc.problems(found, reg)
    check('O1 latest и без версии', sum(e.startswith('O1') for e in errs) == 2)
    check('O3 GPL не разрешена', any(e.startswith('O3') and '@scope/lib' in e for e in errs))
    reg['@scope/lib@1.2.3'] = '(MIT OR GPL-3.0-or-later)'
    check('MIT OR GPL — разрешена', not any('@scope/lib' in e for e in oc.problems(found, reg)))
    del reg['three@r128']
    check('O2 нет в реестре', any(e.startswith('O2') and 'three@r128' in e for e in oc.problems(found, reg)))
check('AND требует обе', not oc.license_ok('MIT AND GPL-2.0') and oc.license_ok('MIT AND ISC'))
check('npm r128 → 0.128.0', oc.npm_version('three', 'r128') == '0.128.0')

print('ИТОГ:', 'PASS' if ok else 'FAIL')
sys.exit(0 if ok else 1)
