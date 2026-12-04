#!/usr/bin/env python3
"""Recover the unchanged 3404-byte GLB from voxel-game-creator 0.19.8 for P1a."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import struct
import tarfile
import zipfile

MEMBER = 'skills/voxel-game-creator/examples/blockbench-assets/voxel-lantern.glb'
SIZE = 3404


def load_original(archive):
    def matches(name):
        return name.lstrip('./') == MEMBER or name.endswith('/' + MEMBER)
    if zipfile.is_zipfile(archive):
        with zipfile.ZipFile(archive) as z:
            entries = [i for i in z.infolist() if not i.is_dir() and matches(i.filename)]
            if len(entries) != 1 or entries[0].file_size != SIZE:
                raise ValueError('Expected one original 3404-byte lantern in the release')
            return z.read(entries[0])
    with tarfile.open(archive, 'r:*') as t:
        entries = [i for i in t.getmembers() if i.isfile() and matches(i.name)]
        if len(entries) != 1 or entries[0].size != SIZE:
            raise ValueError('Expected one original 3404-byte lantern in the release')
        with t.extractfile(entries[0]) as stream:
            return stream.read()


def validate(data):
    if len(data) != SIZE or struct.unpack_from('<4sII', data) != (b'glTF', 2, SIZE):
        raise ValueError('Invalid GLB 2.0 header or length')
    pos = 12
    chunks = []
    while pos < len(data):
        if pos + 8 > len(data):
            raise ValueError('Truncated GLB chunk header')
        length, kind = struct.unpack_from('<I4s', data, pos)
        pos += 8
        if length % 4 or pos + length > len(data):
            raise ValueError('Invalid GLB chunk length')
        chunks.append((kind, data[pos:pos + length]))
        pos += length
    if not chunks or chunks[0][0] != b'JSON':
        raise ValueError('Missing GLB JSON chunk')
    doc = json.loads(chunks[0][1])
    if doc.get('asset', {}).get('version') != '2.0' or not doc.get('meshes'):
        raise ValueError('GLB has no glTF 2.0 mesh')
    if not any(kind == b'BIN\x00' for kind, _ in chunks):
        raise ValueError('Missing GLB binary chunk')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path, help='Original ChatGPT voxel-game-creator 0.19.8 archive')
    args = parser.parse_args()
    data = load_original(args.archive)
    validate(data)
    target = Path(__file__).resolve().parent / 'blockbench-assets' / 'voxel-lantern.glb'
    digest = hashlib.sha256(data).hexdigest()
    if target.exists() and target.read_bytes() != data:
        raise ValueError('Refusing to overwrite a different existing GLB')
    outputs = {target.with_name(target.name + '.b64'): base64.b64encode(data) + b'\n',
               target.with_name(target.name + '.sha256'): digest.encode('ascii') + b'\n'}
    for path, content in outputs.items():
        if path.exists() and path.read_bytes() != content:
            raise ValueError(f'Refusing to overwrite {path}')
    target.parent.mkdir(parents=True, exist_ok=True)
    for path, content in outputs.items():
        path.write_bytes(content)
    print(f'{target.name}: {len(data)} bytes SHA-256 {digest}')
    print('Commit both sidecars; the P1a workflow reconstructs the original GLB.')


if __name__ == '__main__':
    main()
