"""Produce standalone SOL-A02 builds without overwriting the frozen R16 builds."""
from pathlib import Path
import base64
import gzip
import hashlib
import subprocess

scene = Path(__file__).resolve().parent
tools = scene.parent / 'w12-recovery/w8/tools/esbuild-local'
esbuild = tools / 'node_modules/esbuild/bin/esbuild'
if not esbuild.exists():
    raise SystemExit(f'Install the pinned dependency with npm ci --prefix {tools}')

entry = '\n'.join((scene / name).read_text() for name in
                  ('entry-head.mjs', 'art-kit.source.js', 'entry-tail.mjs'))
bundle = subprocess.run(
    [str(esbuild), '--bundle', '--minify', '--format=iife', '--loader=js', '--sourcefile=entry.mjs'],
    cwd=scene, input=entry.encode(), capture_output=True, check=True
).stdout
packed = base64.b64encode(gzip.compress(bundle, compresslevel=9, mtime=0)).decode()
for mode in ('hq', 'compact'):
    original = (scene / f'Drowned-City-Surface-Forge-{mode}.html').read_text()
    before, packed_original = original.split('const packed="', 1)
    _, after = packed_original.split('"', 1)
    output = scene / f'SOL-A02-{mode}.html'
    data = (before + 'const packed="' + packed + '"' + after).encode()
    output.write_bytes(data)
    print(f'{output.name} {len(data)} {hashlib.sha256(data).hexdigest()}')
