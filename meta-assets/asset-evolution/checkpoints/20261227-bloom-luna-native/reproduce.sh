#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# Blender's embedded Python includes numpy. Host Python requires numpy,zstandard,Pillow,scipy.
(cd source && blender -b --factory-startup --python capture.py)
echo 'f4df89d1b1883b58846cc9c3e42272e710a769dee4bbe4a07b87ccd452d44142  source/Work/Luna.raw' | sha256sum -c -
python export.py
node pack.mjs
python compact.py
node compact.mjs
python - <<'PY'
import pathlib,zstandard
for p in pathlib.Path('.').glob('*/stream.bin'):
 p.with_suffix('.zst').write_bytes(zstandard.ZstdCompressor(level=19).compress(p.read_bytes()))
PY
python hair_codec.py
python hair_exact.py
python native_motion.py
g++ -O2 -ffp-contract=off native_motion.cpp -o native_motion
./native_motion > native_motion.tsv
node verify_motion.mjs
npx --no-install esbuild runtime.mjs --bundle --format=iife --minify --outfile=runtime.js
python build.py
node glb.mjs
node validate.cjs
