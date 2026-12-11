#!/usr/bin/env python3
"""Read-only, fail-closed release drift gate; no network or code execution."""
import argparse
import json
from pathlib import Path


def index(rows, release_key):
    out = {}
    for row in rows:
        name = row['name']
        version = row['version']
        release = row[release_key]
        if not isinstance(name, str) or not name or name in out:
            raise ValueError('Invalid or duplicate package name')
        if not isinstance(version, str) or not version or not isinstance(release, str) or not release:
            raise ValueError('Missing version or release ID: ' + name)
        out[name] = (version, release)
    if not out:
        raise ValueError('Empty package inventory')
    return out


def compare(catalog, live):
    if 'next_cursor' not in live or live['next_cursor'] is not None:
        raise ValueError('Live inventory is incomplete; fetch all pages first')
    a = index(catalog['packages'], 'current_release_id')
    b = index(live['plugins'], 'current_release_id')
    return {
        'missing': sorted(b.keys() - a.keys()),
        'removed': sorted(a.keys() - b.keys()),
        'drift': [{'name': k, 'snapshot': a[k], 'live': b[k]}
                  for k in sorted(a.keys() & b.keys()) if a[k] != b[k]],
        'pending_files': [r['name'] for r in catalog['packages']
                          if type(r.get('pending_noncache_files')) is not int
                          or r['pending_noncache_files'] != 0],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('catalog', type=Path)
    parser.add_argument('live', type=Path, help='Complete owner-authored plugin inventory only; exclude connectors')
    args = parser.parse_args()
    try:
        result = compare(json.loads(args.catalog.read_text(encoding='utf-8')),
                         json.loads(args.live.read_text(encoding='utf-8')))
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as exc:
        print(json.dumps({'error': str(exc)}, ensure_ascii=False))
        return 2
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return int(any(result.values()))


if __name__ == '__main__':
    raise SystemExit(main())
