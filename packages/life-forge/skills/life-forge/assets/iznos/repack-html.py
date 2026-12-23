#!/usr/bin/env python3
"""Replace a raw-DEFLATE code-ru payload without touching the offline game assets."""
import argparse
import base64
import pathlib
import re
import zlib


def repack(original: pathlib.Path, code: pathlib.Path, target: pathlib.Path):
    html = original.read_text(encoding='utf-8')
    source = code.read_bytes()
    match = re.search(r'(<script type="text/plain" id="code-ru">)(.*?)(</script>)', html, re.S)
    if not match:
        raise ValueError('script#code-ru not found')
    encoder = zlib.compressobj(9, zlib.DEFLATED, -15)
    encoded = base64.b64encode(encoder.compress(source) + encoder.flush()).decode('ascii')
    if zlib.decompress(base64.b64decode(encoded), -15) != source:
        raise ValueError('round-trip mismatch')
    target.write_text(html[:match.start(2)] + encoded + html[match.end(2):], encoding='utf-8')


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('original', type=pathlib.Path)
    p.add_argument('code', type=pathlib.Path)
    p.add_argument('target', type=pathlib.Path)
    args = p.parse_args()
    repack(args.original, args.code, args.target)
