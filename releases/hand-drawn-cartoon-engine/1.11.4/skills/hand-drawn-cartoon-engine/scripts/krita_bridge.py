#!/usr/bin/env python3
"""Offline Krita PNG-sequence ingest; never claims to render or authenticate a .kra."""
import argparse
import hashlib
import json
import re
import shutil
import tempfile
import zipfile
from pathlib import Path
from opentoonz_bridge import pack


def sha256(path):
    with Path(path).open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def verify_project(path):
    path = Path(path)
    if path.is_symlink() or not path.is_file() or path.suffix.lower() != '.kra':
        raise ValueError('Original .kra project required')
    with zipfile.ZipFile(path) as archive:
        for name in ('mimetype', 'maindoc.xml'):
            entries = [i for i in archive.infolist() if i.filename == name]
            if len(entries) != 1 or entries[0].file_size > 8 * 1024 * 1024:
                raise ValueError('Invalid Krita document markers')
        if archive.read('mimetype').strip() != b'application/x-krita':
            raise ValueError('Not a Krita document')
    return sha256(path)


def import_sequence(project, sequence, meta, output):
    project, sequence, output = map(Path, (project, sequence, output))
    if output.exists() or output.is_symlink():
        raise ValueError('Output must be a new directory')
    if meta.get('approved') is not True or meta.get('exportConfirmed') is not True:
        raise ValueError('Actual artist-approved Krita GUI export must be confirmed')
    if not sequence.is_dir() or sequence.is_symlink():
        raise ValueError('Actual PNG export directory required')
    prefix = meta.get('prefix')
    if not isinstance(prefix, str) or not re.fullmatch(r'[A-Za-z0-9_.-]{1,80}', prefix):
        raise ValueError('Explicit ASCII filename prefix required')
    source_frames = meta.get('frames')
    if not isinstance(source_frames, list) or not source_frames:
        raise ValueError('Frame labels, pivots and angles required')
    numbers = [f.get('sourceFrame') for f in source_frames]
    if any(type(n) is not int or n < 0 for n in numbers) or numbers != list(range(numbers[0], numbers[0] + len(numbers))):
        raise ValueError('sourceFrame must be contiguous, starting at zero or higher')
    files = {}
    for p in sequence.iterdir():
        if not p.name.startswith(prefix) or p.suffix.lower() != '.png':
            continue
        m = re.fullmatch(re.escape(prefix) + r'(\d{1,8})\.png', p.name, re.IGNORECASE)
        if not m or p.is_symlink() or not p.is_file() or int(m[1]) in files:
            raise ValueError(f'Ambiguous Krita sequence: {p.name}')
        files[int(m[1])] = p
    if set(files) != set(numbers):
        raise ValueError('Exported PNG files and annotated exposures must match exactly')
    source_hash = verify_project(project)
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as td:
        stage = Path(td)
        raw = stage / 'raw'; raw.mkdir()
        result = stage / 'result'; result.mkdir()
        offline = result / 'offline'; offline.mkdir()
        shutil.copyfile(project, offline / 'source.kra')
        if sha256(offline / 'source.kra') != source_hash or sha256(project) != source_hash:
            raise RuntimeError('Krita source changed during import')
        normalized = []
        mapping = []
        for i, f in enumerate(source_frames, 1):
            p = files[f['sourceFrame']]
            dest = raw / f'cel.{i:06}.png'
            digest = sha256(p)
            shutil.copyfile(p, dest)
            if sha256(dest) != digest or sha256(p) != digest:
                raise RuntimeError(f'Frame changed during import: {p.name}')
            normalized.append({**f, 'number': i})
            mapping.append({'sourceFrame': f['sourceFrame'], 'filename': p.name, 'sha256': digest, 'number': i})
        packed = pack(raw, {**meta, 'source': f'krita:{project.name}:sha256:{source_hash}', 'frames': normalized}, result / 'clip')
        for f, entry in zip(packed['frames'], mapping):
            if f['sha256'] != entry['sha256'] or sha256(result / 'clip' / f['file']) != entry['sha256']:
                raise RuntimeError('Packed frame bytes changed')
        # Same exact RGBA frames as a numbered OpenToonz image level, offline only.
        level = offline / 'opentoonz_level'; level.mkdir()
        for f in packed['frames']:
            shutil.copyfile(result / 'clip' / f['file'], level / f"cel.{f['number']:06}.png")
        (offline / 'krita-source.json').write_text(json.dumps({'schema': 1, 'sourceProject': project.name, 'projectSha256': source_hash, 'method': 'artist-confirmed Krita GUI PNG sequence; no .kra rendering or independent provenance authentication', 'frames': mapping, 'annotations': meta}, ensure_ascii=False, indent=2), encoding='utf8')
        if output.exists() or output.is_symlink():
            raise FileExistsError(output)
        result.rename(output)
    return packed


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('project'); p.add_argument('sequence'); p.add_argument('metadata'); p.add_argument('output')
    a = p.parse_args()
    import_sequence(a.project, a.sequence, json.loads(Path(a.metadata).read_text(encoding='utf8')), a.output)
