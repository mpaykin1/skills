#!/usr/bin/env python3
"""Restore an existing meta-asset-revision-index-v1 into an isolated directory.

Read-only toward packs and index. Verifies manifest chain and every indexed and
unindexed payload before writing. Does not execute source code, update plugins,
write a ledger, register an asset, or imply approval of the restored assets.
"""
import argparse
import hashlib
import json
import pathlib
import re
import shutil
import stat
import zipfile


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def unique_json(data):
    def pairs(items):
        result = {}
        for k, v in items:
            require(k not in result, 'duplicate JSON key: ' + k)
            result[k] = v
        return result
    return json.loads(data, object_pairs_hook=pairs,
                      parse_constant=lambda x: (_ for _ in ()).throw(ValueError(x)))


def safe_name(name):
    require(isinstance(name, str) and name and '\\' not in name and ':' not in name
            and not name.startswith('/') and all(p not in ('', '.', '..') for p in name.split('/')),
            'unsafe logical path')
    return name


def check_namespace(names):
    folded = set()
    for name in names:
        key = safe_name(name).casefold()
        require(key not in folded, 'duplicate logical path: ' + name)
        folded.add(key)
    for name in folded:
        parts = name.split('/')
        require(not any('/'.join(parts[:i]) in folded for i in range(1, len(parts))),
                'file/directory namespace conflict: ' + name)


def restore(index_path, out, limit=256*1024*1024):
    index_path = pathlib.Path(index_path).resolve(strict=True)
    out = pathlib.Path(out).absolute()
    require(not out.exists() and not out.is_symlink(), 'destination must not exist')
    index = unique_json(index_path.read_bytes())
    require(index.get('schema') == 'meta-asset-revision-index-v1', 'unsupported index schema')
    packs, payloads, total = {}, {}, 0
    previous = None
    for pack in index['packs']:
        name = safe_name(pack['path'])
        require('/' not in name and name not in packs, 'pack must be a unique sibling file')
        path = index_path.parent / name
        require(path.is_file() and not path.is_symlink(), 'pack unavailable or symlink')
        with zipfile.ZipFile(path) as z:
            infos = z.infolist()
            require(len(infos) == len({i.filename for i in infos}), 'duplicate ZIP member')
            require(all(not i.is_dir() and not stat.S_ISLNK(i.external_attr >> 16) for i in infos), 'unexpected ZIP member type')
            total += sum(i.file_size for i in infos)
            require(total <= limit, 'uncompressed input budget exceeded')
            raw = z.read('manifest.json')
            require(sha(raw) == pack['manifest_sha256'], 'manifest hash mismatch')
            manifest = unique_json(raw)
            require(manifest.get('project_id') == index.get('project_id'), 'project mismatch')
            if previous is not None:
                require(manifest.get('parent_manifest_sha256') == previous, 'manifest parent mismatch')
            previous = pack['manifest_sha256']
            entries = manifest['entries']
            check_namespace([e['name'] for e in entries])
            expected_members = {'manifest.json'}
            lookup = {}
            for e in entries:
                digest = e['sha256']
                require(isinstance(digest, str) and re.fullmatch('[0-9a-f]{64}', digest), 'invalid SHA-256')
                require(e['path'] == 'objects/' + digest[:2] + '/' + digest, 'invalid CAS object locator')
                data = z.read(e['path'])
                require(type(e['bytes']) is int and len(data) == e['bytes'] and sha(data) == digest, 'object mismatch')
                expected_members.add(e['path'])
                lookup[e['name']] = e
                payloads[(name, e['path'])] = data
            require(set(z.namelist()) == expected_members, 'unreferenced ZIP members')
            packs[name] = (pack['manifest_sha256'], lookup)
    check_namespace([e['name'] for e in index['entries']])
    files = {}
    for e in index['entries']:
        digest, lookup = packs[e['pack']]
        require(digest == e['manifest_sha256'], 'index manifest mismatch')
        original = lookup[e['name']]
        require(all(original[k] == e[k] for k in ('name', 'path', 'sha256', 'bytes')), 'index entry mismatch')
        files[e['name']] = payloads[(e['pack'], e['path'])]
    require(sum(map(len, files.values())) <= limit, 'restored output budget exceeded')
    out.mkdir(parents=False, exist_ok=False)
    try:
        for name, data in files.items():
            target = out.joinpath(*name.split('/'))
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open('xb') as f:
                f.write(data)
        for e in index['entries']:
            require(sha(out.joinpath(*e['name'].split('/')).read_bytes()) == e['sha256'], 'restored readback mismatch')
    except BaseException:
        shutil.rmtree(out)
        raise
    return {'project': index['project_id'], 'revision': index['revision'],
            'approval': index.get('approval'), 'files': len(files),
            'bytes': sum(map(len, files.values())), 'manifest_chain_verified': True}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('index', type=pathlib.Path)
    parser.add_argument('output', type=pathlib.Path)
    args = parser.parse_args()
    print(json.dumps(restore(args.index, args.output), ensure_ascii=False))
