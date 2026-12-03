#!/usr/bin/env python3
"""Мост для бинарных файлов: ChatGPT выкладывает картинку/модель как ТЕКСТ (base64), а здесь она
превращается обратно в настоящий файл и сверяется по SHA-256.

Как выкладывать (ChatGPT):
  packages/<пакет>/.../model.glb.b64          — base64 всего файла (переносы строк можно)
  или кусками: model.glb.b64.001, model.glb.b64.002, …  (склеиваются по порядку номеров)
  packages/<пакет>/.../model.glb.sha256       — ОБЯЗАТЕЛЬНО: SHA-256 оригинала (64 hex-символа)

Запуск: python3 tools/unpack_b64.py [корень]   (по умолчанию корень репозитория)
Для каждого *.b64(.NNN) собирает файл, проверяет SHA-256 и размер, удаляет .b64 и .sha256.
Без .sha256 или при несовпадении хеша файл НЕ создаётся, код выхода 1.
"""
import base64
import binascii
import hashlib
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
PART = re.compile(r'^(?P<target>.+)\.b64(?:\.(?P<n>\d{3}))?$')


def main():
    groups = defaultdict(list)
    for p in ROOT.rglob('*'):
        if '.git' in p.parts or not p.is_file():
            continue
        m = PART.match(p.name)
        if m:
            groups[p.parent / m.group('target')].append((int(m.group('n') or 0), p))
    if not groups:
        print('Нет .b64 файлов.')
        return 0
    bad = 0
    for target, parts in sorted(groups.items()):
        parts.sort()
        nums = [n for n, _ in parts]
        rel = target.relative_to(ROOT)
        if len(parts) > 1 and nums != list(range(1, len(parts) + 1)):
            print(f'ОШИБКА {rel}: куски не подряд {nums}')
            bad += 1
            continue
        side = target.with_name(target.name + '.sha256')
        if not side.exists():
            print(f'ОШИБКА {rel}: нет {side.name} с SHA-256 оригинала')
            bad += 1
            continue
        want = side.read_text(encoding='utf-8').strip().split()[0].lower()
        if not re.fullmatch(r'[0-9a-f]{64}', want):
            print(f'ОШИБКА {rel}: в {side.name} не SHA-256')
            bad += 1
            continue
        text = ''.join(p.read_text(encoding='ascii', errors='strict') for _, p in parts)
        try:
            data = base64.b64decode(re.sub(r'\s+', '', text), validate=True)
        except (binascii.Error, ValueError) as e:
            print(f'ОШИБКА {rel}: base64 не читается ({e})')
            bad += 1
            continue
        got = hashlib.sha256(data).hexdigest()
        if got != want:
            print(f'ОШИБКА {rel}: SHA-256 не совпал (нужно {want[:12]}…, вышло {got[:12]}…, {len(data)} байт) — файл неполный или испорчен')
            bad += 1
            continue
        if data[:40].startswith(b'version https://git-lfs'):
            print(f'ОШИБКА {rel}: внутри заглушка Git LFS, а не файл')
            bad += 1
            continue
        target.write_bytes(data)
        for _, p in parts:
            p.unlink()
        side.unlink()
        print(f'OK {rel}: {len(data)} байт, SHA-256 {got[:12]}… совпал')
    print(f'Собрано {len(groups) - bad} из {len(groups)}.')
    return 1 if bad else 0


if __name__ == '__main__':
    raise SystemExit(main())
