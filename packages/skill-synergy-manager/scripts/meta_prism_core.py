"""META Prism Core: local build locks and isolated deployment. Python 3.11+."""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import tempfile
import tomllib

PIN = re.compile(r'^(?:[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?|[0-9a-f]{40})$')
SHA = re.compile(r'^[0-9a-f]{64}$')


def digest(path):
    with Path(path).open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def safe_path(root, name):
    root = Path(root).resolve(strict=True)
    p = PurePosixPath(name)
    if not p.parts or p.is_absolute() or '..' in p.parts or '\\' in name or ':' in name:
        raise ValueError(f'Unsafe path: {name}')
    out = root.joinpath(*p.parts)
    if not out.resolve().is_relative_to(root):
        raise ValueError(f'Path outside root: {name}')
    return out


def lock(registry, project):
    order, visiting, chosen = [], set(), {}
    def visit(name, version):
        if not isinstance(version, str) or not PIN.fullmatch(version):
            raise ValueError(f'Unpinned: {name}@{version}')
        if name in visiting:
            raise ValueError(f'Cycle: {name}')
        if name in chosen:
            if chosen[name]['version'] != version:
                raise ValueError(f'Conflict: {name}')
            return
        record = registry.get(name, {}).get(version)
        if not record or not SHA.fullmatch(record.get('sha256', '')):
            raise ValueError(f'Missing module or hash: {name}@{version}')
        visiting.add(name)
        for dep, pin in sorted(record.get('requires', {}).items()):
            visit(dep, pin)
        visiting.remove(name)
        item = {'name': name, 'version': version, 'sha256': record['sha256']}
        chosen[name] = item
        order.append(item)
    for name, pin in sorted(project['roots'].items()):
        visit(name, pin)
    for name, expected in project.get('protected', {}).items():
        if chosen.get(name, {}).get('sha256') != expected:
            raise ValueError(f'Protected module changed: {name}')
    return order


def impact(registry, projects, module, old, new):
    if old == new:
        raise ValueError('Identical versions')
    lock(registry, {'roots': {module: new}})
    result = {}
    for name, project in sorted(projects.items()):
        try:
            baseline = lock(registry, project)
            if not any(m['name'] == module and m['version'] == old for m in baseline):
                continue
            roots = dict(project['roots'])
            if roots.get(module) != old:
                result[name] = {'status': 'requires_parent_upgrade'}
                continue
            roots[module] = new
            result[name] = {'status': 'candidate', 'baseline': baseline,
                            'candidate': lock(registry, {**project, 'roots': roots})}
        except ValueError as exc:
            result[name] = {'status': 'blocked', 'reason': str(exc)}
    return result


def cache_put(source, store, expected=None):
    source, store = Path(source), Path(store)
    store.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=store, delete=False) as f:
        temp = Path(f.name)
        try:
            with source.open('rb') as src:
                shutil.copyfileobj(src, f)
            f.flush()
            h = digest(temp)
            if expected is not None and h != expected:
                raise ValueError(f'Hash mismatch: {source}')
            target = store / h
            try:
                os.link(temp, target)
            except FileExistsError:
                if digest(target) != h:
                    raise ValueError(f'Corrupt cache: {h}')
            return h
        finally:
            temp.unlink(missing_ok=True)


def restore(store, h, output):
    if not SHA.fullmatch(h):
        raise ValueError('Invalid SHA256')
    src = Path(store) / h
    out = Path(output)
    if digest(src) != h:
        raise ValueError('Corrupt cache')
    with tempfile.NamedTemporaryFile(dir=out.parent, delete=False) as f:
        tmp = Path(f.name)
        try:
            with src.open('rb') as s:
                shutil.copyfileobj(s, f)
            f.flush()
            if digest(tmp) != h:
                raise ValueError('Copy integrity failure')
            os.link(tmp, out)  # no overwrite; output is a separate inode from cache
        finally:
            tmp.unlink(missing_ok=True)


def import_pack(root, store):
    """Read verified local Packwiz SHA256 subset; never download metadata URLs."""
    root = Path(root).resolve(strict=True)
    pack = tomllib.loads((root / 'pack.toml').read_text('utf-8'))
    index = pack['index']
    if index['hash-format'] != 'sha256' or not SHA.fullmatch(index['hash']):
        raise ValueError('Only SHA256 indexes supported')
    idx = safe_path(root, index['file'])
    data = idx.read_bytes()
    if hashlib.sha256(data).hexdigest() != index['hash']:
        raise ValueError('Index hash mismatch')
    listing = tomllib.loads(data.decode('utf-8'))
    if pack.get('options', {}).get('acceptable-game-versions') or listing.get('required-features'):
        raise ValueError('Unsupported pack features')
    files = {}
    for row in listing.get('files', []):
        name = row['file']
        if row.get('metafile') or row.get('alias') or row.get('preserve'):
            raise ValueError('Only local plain file entries supported')
        if row.get('hash-format', listing.get('hash-format')) != 'sha256' or not SHA.fullmatch(row['hash']):
            raise ValueError('Only SHA256 entries supported')
        if name in files or str(PurePosixPath(name)) != name:
            raise ValueError(f'Duplicate or noncanonical path: {name}')
        files[name] = cache_put(safe_path(root, name), store, row['hash'])
    return files


def materialize(files, store, output):
    out = Path(output).absolute()
    if out.exists() or out.is_symlink():
        raise FileExistsError(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    # Exclusive directory ownership: never overwrite an existing instance.
    out.mkdir()
    try:
        for name, h in sorted(files.items()):
            dest = safe_path(out, name)
            dest.parent.mkdir(parents=True, exist_ok=True)
            restore(store, h, dest)
    except BaseException:
        shutil.rmtree(out)
        raise
    return str(out)


def uv_sync(project, expected_version):
    """Use installed uv only, exact version, existing lock, offline isolated environment."""
    project = Path(project).resolve(strict=True)
    if not (project / 'uv.lock').is_file() or not (project / 'pyproject.toml').is_file():
        raise ValueError('Existing pyproject.toml and uv.lock required')
    uv = shutil.which('uv')
    if not uv:
        raise ValueError('uv is not installed')
    actual = subprocess.check_output([uv, '--version'], text=True).split()[1]
    if actual != expected_version:
        raise ValueError(f'uv version mismatch: {actual}')
    env_dir = project / '.prism-venv'
    if env_dir.is_symlink():
        raise ValueError('Environment must not be a symlink')
    env = {k: v for k, v in os.environ.items() if not k.startswith('UV_') and k != 'VIRTUAL_ENV'}
    env['UV_PROJECT_ENVIRONMENT'] = str(env_dir)
    subprocess.run([uv, '--no-config', 'sync', '--locked', '--offline', '--no-install-project', '--no-build'], cwd=project, env=env, check=True)
    return str(env_dir)


def main():
    p = argparse.ArgumentParser()
    s = p.add_subparsers(dest='cmd', required=True)
    specs = {'lock':['manifest','project'], 'impact':['manifest','module','old','new'],
             'snapshot':['source','store'], 'restore':['store','digest','output'],
             'pack-import':['root','store'], 'materialize':['manifest','store','output'],
             'uv-sync':['project','version']}
    for cmd, args in specs.items():
        sub = s.add_parser(cmd)
        for arg in args:
            sub.add_argument(arg)
    a = p.parse_args()
    load = lambda f: json.loads(Path(f).read_text('utf-8'))
    if a.cmd in ('lock','impact'):
        m = load(a.manifest)
        r = lock(m['modules'], m['projects'][a.project]) if a.cmd == 'lock' else impact(m['modules'], m['projects'], a.module, a.old, a.new)
    elif a.cmd == 'snapshot': r = cache_put(a.source, a.store)
    elif a.cmd == 'restore': r = restore(a.store, a.digest, a.output)
    elif a.cmd == 'pack-import': r = import_pack(a.root, a.store)
    elif a.cmd == 'materialize': r = materialize(load(a.manifest), a.store, a.output)
    else: r = uv_sync(a.project, a.version)
    print(json.dumps(r, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
