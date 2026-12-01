#!/usr/bin/env bash
# Reproduce the A-017 asset pack from scratch (≈12 min on 2 CPU cores). Deterministic: no random seeds except the fixed grain seed.
set -euo pipefail
cd "$(dirname "$0")"; PY=${PY:-venv/bin/python}
[ -x "$PY" ] || { python3 -m venv venv && venv/bin/pip install -q -r requirements.txt; }
mkdir -p out
$PY build_android.py --out "$PWD/out/a017_model.blend"            # detailed segmented android + Rigify skeleton
$PY animate.py                                                     # 18 clips, IK gait engine, exact bake
python3 check_contacts.py out/clips.json                           # fail-closed foot-contact gate
$PY render_sprites.py -- --dirs 0,45,90,135,180,225,270,315 --res 148x180 --clips all --samples 16 --out "$PWD/out/frames"
$PY slice_volume.py -- --every 4 --out "$PWD/out/slices"           # genuine RGBA horizontal slices
$PY export_glb.py                                                  # full + game LOD GLB, every clip as an animation
$PY build_catwalk.py -- --out "$PWD/out/catwalk"                    # CITY-21 prop + walk_surface record
python3 pack_sprites.py out/frames out/pack --dirs 90,270           # game atlases (side views)
