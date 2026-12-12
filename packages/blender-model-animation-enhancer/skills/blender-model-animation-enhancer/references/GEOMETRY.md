# Geometry — NOCTURNE A4 candidate

`../demo.html` and `../Geometry.html` contain the same standalone animation preview. The 16 original complete GLB poses, the original sprite fallback and all eight previously rendered view atlases are retained byte-for-byte. Eight additional lossless CPU-rendered view atlases interleave them (16 directions at 22.5 degrees; 256 pose/view combinations). The offline CPU view is a discrete multiview projection, not a new rig or live 3D renderer. WebGL2, native Blender, actual iPhone/WebKit and physical contact validation remain unverified. Do not replace the original asset or claim a full pipeline pass.

Reproduce using the exact parent Geometry.html and authorized original NOCTURNE_v07_source_assets.zip from META ASSETS:

```
python scripts/render_intermediate.py ORIGINAL.zip intermediate.json
python scripts/extend_geometry.py PARENT.html intermediate.json ORIGINAL.zip Geometry.html
```

Requires Python, NumPy, Numba and Pillow. The second command checks all original embedded GLB bytes and keeps the original eight CPU atlas pages. Source and private candidate: `/META ASSETS/nocturne/checkpoints/20261202-a4-geometry-16views/`. Public reusable code only: https://github.com/mpaykin1/skills/tree/lab/nocturne-a4-geometry-16views/packages/blender-model-animation-enhancer/skills/blender-model-animation-enhancer/scripts .
