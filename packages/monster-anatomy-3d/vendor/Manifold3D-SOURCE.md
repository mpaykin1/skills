# Manifold / manifold3d CPU source

Upstream: https://github.com/elalish/manifold
Git tag: `v3.5.5`; source commit: `32271a1a999ce721ffaf5ab10e9746ceeb696547`
PyPI: `manifold3d==3.5.5` (optional CPU package; no CUDA / GPU inference)
License: Apache-2.0, copyright The Manifold Authors; https://github.com/elalish/manifold/blob/v3.5.5/LICENSE

Integration is ORIGINAL adapter code. The official C++ library / PyPI wheel is **not bundled**: package is installed by `python scripts/install_manifold3d_cpu.py --install` on a network-capable CPU machine. If missing, the stage fails, never reports fake Boolean geometry.

Manifold requires closed consistently oriented solid triangles. Blender helpers create only **non-exportable sculpt reference** meshes. No source mesh, armature, weights, shape keys, vertex attributes, UVs, PBR images or existing animation actions are mutated. Mesh topology changing Boolean outputs require artist-approved remeshing, skinning and texture authoring **before** considering them for export. This project does not promise a finished rig from automatic CSG.
