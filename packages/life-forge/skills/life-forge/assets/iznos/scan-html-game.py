#!/usr/bin/env python3
"""List source sites that may create straight environment edges in a single-file game."""
import argparse
import base64
import json
import pathlib
import re
import zlib

PATTERNS = {
    'box_mesh': re.compile(r'\b(?:new\s+THREE\.)?BoxGeometry\s*\('),
    'flat_mesh': re.compile(r'\b(?:new\s+THREE\.)?PlaneGeometry\s*\('),
    'rect_paint': re.compile(r'\b(?:fillRect|strokeRect|bc27Rect)\s*\('),
    'polygon': re.compile(r'\b(?:tile|quadB|box|bc27Paint)\s*\('),
    'straight_line': re.compile(r'\b(?:lineTo|strokeRect)\s*\('),
}


def sources(path):
    content = path.read_text(encoding='utf-8')
    yield 'html', content
    m = re.search(r'<script\s+type="text/plain"\s+id="code-ru">(.*?)</script>', content, re.S)
    if m:
        code = zlib.decompress(base64.b64decode(m.group(1)), -15).decode('utf-8')
        yield 'code-ru', code


def scan(path):
    matches = []
    for source, text in sources(path):
        for number, line in enumerate(text.splitlines(), 1):
            if len(line) > 1500:  # data URIs and inlined map JSON, never source candidates
                continue
            hits = [name for name, regex in PATTERNS.items() if regex.search(line)]
            if not hits:
                continue
            context = 'ui_or_texture' if source == 'html' or any(
                token in line.lower() for token in ('navcontext', 'hud', 'g.fillrect(0,0', 'texture')
            ) else 'scene_candidate'
            matches.append({'source': source, 'line': number, 'kinds': hits,
                            'context': context, 'snippet': line.strip()[:220]})
    return matches


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('game', type=pathlib.Path)
    p.add_argument('--json', action='store_true')
    args = p.parse_args()
    rows = scan(args.game)
    if args.json:
        print(json.dumps(rows, ensure_ascii=False, indent=2))
    else:
        for r in rows:
            print(f"{r['source']}:{r['line']} {r['context']} {','.join(r['kinds'])}: {r['snippet']}")


if __name__ == '__main__':
    main()
