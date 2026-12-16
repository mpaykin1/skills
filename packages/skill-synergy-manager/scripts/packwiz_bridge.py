"""Native Packwiz bridge for local, explicitly selected HTML game assets."""
import argparse
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import tempfile
from meta_prism_core import cache_put, digest, import_pack, materialize, safe_path

UPSTREAM = 'github.com/packwiz/packwiz'
REVISION = '170b22d785959dda5876b54b7f16e1b807a57fb6'


def native_binary(binary):
    exe = Path(binary).resolve(strict=True)
    go = shutil.which('go')
    if not go:
        raise RuntimeError('Go required to verify Packwiz build metadata')
    info = subprocess.check_output([go, 'version', '-m', str(exe)], text=True, timeout=15)
    rows = [line.strip().split('\t') for line in info.splitlines()[1:]]
    module = next((r for r in rows if r[0] == 'mod'), [])
    path = next((r for r in rows if r[0] == 'path'), [])
    if path != ['path', UPSTREAM] or len(module) < 3 or module[1] != UPSTREAM:
        raise ValueError('Not an upstream Packwiz Go build')
    version = module[2]
    revision = next((r[1].split('=', 1)[1] for r in rows if r[0] == 'build' and len(r) > 1 and r[1].startswith('vcs.revision=')), '')
    if revision != REVISION and not re.search(r'-' + REVISION[:12] + r'$', version):
        raise ValueError('Packwiz revision mismatch')
    if any(r[:2] == ['build', 'vcs.modified=true'] or r[0] == '=>' for r in rows):
        raise ValueError('Modified or replaced upstream build')
    return exe


def seed_pack(root, files):
    index = 'hash-format = "sha256"\n' + ''.join(
        '\n[[files]]\nfile = ' + json.dumps(name, ensure_ascii=False) + '\nhash = ' + json.dumps(h) + '\n' for name, h in sorted(files.items()))
    idx = root / 'index.toml'
    idx.write_text(index, encoding='utf-8')
    (root / 'pack.toml').write_text('name = "META HTML assets"\npack-format = "packwiz:1.1.0"\nversion = "1.0.0"\n\n[index]\nfile = "index.toml"\nhash-format = "sha256"\nhash = "' + digest(idx) + '"\n\n[versions]\n', encoding='utf-8')


def prepare(source, selection, store):
    files = {}
    if not isinstance(selection, list) or not selection:
        raise ValueError('Explicit nonempty JSON list of approved relative files required')
    for name in selection:
        p = PurePosixPath(name)
        if str(p) != name or any(part.startswith('.') for part in p.parts) or p.name in {'pack.toml', 'index.toml'} or p.name.endswith('.pw.toml') or name in files:
            raise ValueError(f'Reserved or duplicate path: {name}')
        file = safe_path(source, name)
        if not file.is_file():
            raise ValueError(f'Not a regular file: {name}')
        files[name] = cache_put(file, store)
    return files


def build(source, selection, store, output, binary):
    exe = native_binary(binary)
    source, store, out = Path(source).resolve(strict=True), Path(store).resolve(), Path(output).resolve()
    if out.exists() or out.is_relative_to(source) or out.is_relative_to(store) or store.is_relative_to(source):
        raise ValueError('Use separate source, cache and new output directories')
    files = prepare(source, selection, store)
    with tempfile.TemporaryDirectory(prefix='meta-packwiz-') as tmp:
        work = Path(tmp)
        root = Path(materialize(files, store, work / 'pack'))
        seed_pack(root, files)
        cfg = work / 'config.toml'
        cfg.write_text('', encoding='utf-8')
        env = {k: v for k, v in os.environ.items() if not k.upper().startswith(('PACKWIZ', 'CURSEFORGE', 'MODRINTH'))}
        subprocess.run([str(exe), '--config', str(cfg), '--cache', str(work / 'cache'), 'refresh', '--build'], cwd=root, env=env, check=True, timeout=90)
        if import_pack(root, store) != files:
            raise ValueError('Packwiz indexed files differ from approved input')
        package = {**files, **{n: cache_put(root / n, store) for n in ('pack.toml', 'index.toml')}}
        return materialize(package, store, out)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('source'); p.add_argument('selection'); p.add_argument('store'); p.add_argument('output'); p.add_argument('binary')
    a = p.parse_args()
    print(build(a.source, json.loads(Path(a.selection).read_text('utf-8')), a.store, a.output, a.binary))


if __name__ == '__main__':
    main()
