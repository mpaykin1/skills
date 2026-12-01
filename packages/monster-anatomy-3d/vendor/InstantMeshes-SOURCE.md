# Upstream Instant Meshes

- Source repository: https://github.com/wjakob/instant-meshes
- Exact verified upstream main-branch HEAD: `7b3160864a2e1025af498c84cfed91cbfb613698`.
- Project license: permissive 3-clause BSD-style license with additional optional enhancement grant. Complete upstream text: `InstantMeshes-UPSTREAM-LICENSE.txt`.
- Upstream Git submodules: `nanogui`, `pcg32`, `dset`, `tbb`, `pss` (nested dependencies also required).
- Upstream CLI source `src/main.cpp`, batch source `src/batch.cpp`.
- `python scripts/download_instant_meshes.py --dest vendor/instant-meshes --build`
- Source is **not bundled** (multiple submodules), and the CPU application was **not executed** in ChatGPT environment due to blocked GitHub DNS. `--verify` checks pinned exact checkout when available. Explicit developer requirement: never call a network-failed downloader an installed project.

Integration: Blender mesh OBJ in object-local rest coordinates → `Instant Meshes -d -r 4 -p 4 -f N -c 48 -o output.obj input.obj` → Blender surface-barycentric transfer of skinning/UV/morph clips onto copied LOD mesh → animated GLB. Only source mesh is eligible for shipping if transfer or geometry quality fails. Works on visible body/muscle component meshes; external atlas/donor/reference objects are excluded.
