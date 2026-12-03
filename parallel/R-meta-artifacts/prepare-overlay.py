#!/usr/bin/env python3
"""Build a minimal release overlay; never modify or extract the source archive."""
import argparse
import json
import re
import tarfile
import zipfile
from pathlib import Path

MANIFESTS = ('.codex-plugin/plugin.json', 'plugin.json')
SKILLS = ('skills/meta-artifacts/SKILL.md', 'skills/meta-checkpoint-guard/SKILL.md')
PATHS = MANIFESTS + SKILLS
MARKER = '\n## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ\n'
RULE_START = '# ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, все игры и все скиллы, 02.12.2026)'
FIX_START = 'ЗАКРЕПЛЁННЫЙ ЭКРАН. На телефоне страница, canvas, HUD'
MAX_BYTES = 1024 * 1024


def read_sources(source):
    result = {}
    if zipfile.is_zipfile(source):
        with zipfile.ZipFile(source) as z:
            for path in PATHS:
                matches = [i for i in z.infolist() if i.filename.removeprefix('./') == path]
                if len(matches) != 1:
                    raise ValueError(f'Expected exactly one {path}')
                info = matches[0]
                if info.is_dir() or (info.external_attr >> 16) & 0o170000 not in (0, 0o100000) or info.file_size > MAX_BYTES:
                    raise ValueError(f'Not a bounded regular file: {path}')
                result[path] = z.read(info)
    else:
        with tarfile.open(source, 'r:*') as t:
            for path in PATHS:
                matches = [i for i in t.getmembers() if i.name.removeprefix('./') == path]
                if len(matches) != 1 or not matches[0].isfile() or matches[0].size > MAX_BYTES:
                    raise ValueError(f'Expected one bounded regular file: {path}')
                result[path] = t.extractfile(matches[0]).read()
    return result


def canonical_rules(next_path):
    text = next_path.read_text(encoding='utf-8')
    _, sep, rules = text.partition('## Canonical replacement\n\n')
    rules = rules.strip()
    if not sep or not rules.startswith(RULE_START) or rules.count(FIX_START) != 1 or 'https://github.com/mpaykin1/meta6/blob/main/fix.md' not in rules:
        raise ValueError('Canonical rules are absent or incomplete')
    return rules


def prepare(source, next_path, destination, expected_version):
    original = read_sources(source)
    rules = canonical_rules(next_path)
    output = {}
    version_match = re.fullmatch(r'(\d+)\.(\d+)\.(\d+)', expected_version)
    if not version_match:
        raise ValueError('Expected an explicit X.Y.Z version')
    major, minor, patch = map(int, version_match.groups())
    version = f'{major}.{minor}.{patch + 1}'
    for path in MANIFESTS:
        original_text = original[path].decode('utf-8')
        manifest = json.loads(original_text)
        if manifest.get('name') != 'meta-artifacts' or manifest.get('version') != expected_version:
            raise ValueError(f'Wrong identity/version: {path}')
        # Change exactly the top-level version value; refuse an ambiguous layout.
        pattern = r'("version"\s*:\s*")' + re.escape(expected_version) + r'(")'
        changed, count = re.subn(pattern, lambda m: m[1] + version + m[2], original_text)
        if count != 1 or json.loads(changed) != {**manifest, 'version': version}:
            raise ValueError(f'Ambiguous manifest version: {path}')
        output[path] = changed.encode('utf-8')
    for path in SKILLS:
        content = original[path].decode('utf-8')
        if content.count(MARKER) != 1:
            raise ValueError(f'Unexpected old rules layout: {path}; re-read latest source')
        prefix, tail = content.split(MARKER, 1)
        if not tail.strip().startswith('ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ.') or '\n' in tail.strip() or RULE_START in prefix or FIX_START in content:
            raise ValueError(f'Old rule changed or already updated: {path}; re-read latest source')
        updated = prefix.rstrip() + '\n\n' + rules + '\n'
        if updated.count(RULE_START) != 1 or updated.count(FIX_START) != 1:
            raise ValueError(f'Rules duplicated: {path}')
        output[path] = updated.encode('utf-8')
    # Use exclusive creation to avoid overwriting a previously prepared archive.
    if source.resolve() == destination.resolve():
        raise ValueError('Source and output must differ')
    with zipfile.ZipFile(destination, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for path in PATHS:
            info = zipfile.ZipInfo(path, (2026, 12, 3, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            z.writestr(info, output[path])
    with zipfile.ZipFile(destination) as z:
        if z.testzip() is not None or z.namelist() != list(PATHS) or any(z.read(p) != output[p] for p in PATHS):
            raise ValueError('Overlay verification failed')
    print(f'Prepared {destination}: {expected_version} -> {version}; four files, source unchanged. Not published.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='Current exported ZIP or tar.gz')
    parser.add_argument('next', type=Path, help='Current R-meta-artifacts NEXT.md')
    parser.add_argument('output', type=Path, help='New ZIP overlay')
    parser.add_argument('--expected-version', required=True)
    args = parser.parse_args()
    prepare(args.source, args.next, args.output, args.expected_version)
