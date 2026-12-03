#!/usr/bin/env python3
"""Самопроверка моста base64 → бинарный файл. Запуск: python3 tools/test_unpack_b64.py"""
import base64
import hashlib
import os
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent


def run(root):
    return subprocess.run([sys.executable, str(HERE / 'unpack_b64.py'), str(root)], capture_output=True, text=True)


def main():
    fails = []
    data = os.urandom(5000) + b'glTF'
    sha = hashlib.sha256(data).hexdigest()
    b64 = base64.b64encode(data).decode()
    wrapped = '\n'.join(b64[i:i + 76] for i in range(0, len(b64), 76))
    with tempfile.TemporaryDirectory() as tmp:
        d = Path(tmp) / 'packages/p/models'
        d.mkdir(parents=True)
        # 1) целый файл с переносами строк
        (d / 'a.glb.b64').write_text(wrapped)
        (d / 'a.glb.sha256').write_text(sha + '  a.glb\n')
        # 2) кусками
        third = len(b64) // 3
        for i, chunk in enumerate([b64[:third], b64[third:2 * third], b64[2 * third:]], 1):
            (d / f'b.vrm.b64.{i:03d}').write_text(chunk)
        (d / 'b.vrm.sha256').write_text(sha)
        r = run(tmp)
        if r.returncode or (d / 'a.glb').read_bytes() != data or (d / 'b.vrm').read_bytes() != data:
            fails.append('целый и кусками: ' + r.stdout[-200:])
        if list(d.glob('*.b64*')) or list(d.glob('*.sha256')):
            fails.append('.b64/.sha256 не удалены после сборки')
        # 3) испорченный (не хватает куска) — файла нет, код 1
        (d / 'c.png.b64.001').write_text(b64[:third])
        (d / 'c.png.b64.003').write_text(b64[2 * third:])
        (d / 'c.png.sha256').write_text(sha)
        # 4) неверный хеш
        (d / 'e.glb.b64').write_text(b64[:-8] + 'AAAAAAAA')
        (d / 'e.glb.sha256').write_text(sha)
        # 5) без .sha256
        (d / 'f.glb.b64').write_text(b64)
        r = run(tmp)
        if r.returncode != 1:
            fails.append(f'испорченные: код {r.returncode}, нужен 1')
        for name in ('c.png', 'e.glb', 'f.glb'):
            if (d / name).exists():
                fails.append(f'{name} создан, хотя должен быть отклонён')
        if r.stdout.count('ОШИБКА') != 3:
            fails.append(f'ошибок в отчёте {r.stdout.count("ОШИБКА")}, нужно 3')
    print('SELFTEST', 'FAIL\n  ' + '\n  '.join(fails) if fails else 'PASS (целый, кусками, пропуск куска, неверный хеш, нет хеша)')
    return 1 if fails else 0


if __name__ == '__main__':
    raise SystemExit(main())
