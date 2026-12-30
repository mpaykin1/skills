#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
COMMIT=69a73d4e70c0daacdb2af9e71cc8e52260868781
MODEL=8d61589a34a9d2edbaf29a36bf280421f3aab632
if [ ! -d upstream/.git ]; then
  git clone --filter=blob:none --no-checkout https://github.com/google/GNM.git upstream
fi
git -C upstream fetch --depth=1 origin "$COMMIT"
git -C upstream sparse-checkout set gnm/shape
git -C upstream checkout --detach "$COMMIT"
test "$(git -C upstream rev-parse HEAD)" = "$COMMIT"
mkdir -p models
p=https://huggingface.co/google/gnm-v4/resolve/$MODEL/v4_0
for f in checksums.sha256 README.md gnm_head.npz gnm_body.npz; do curl -fL --retry 2 "$p/$f" -o "models/$f"; done
(cd models && sha256sum -c checksums.sha256 --ignore-missing)
python3 -m pip install --target deps --no-cache-dir -r requirements-numpy.txt
PYTHONPATH=deps:upstream OPENBLAS_NUM_THREADS=1 python3 generate.py
python3 build_atlas.py
