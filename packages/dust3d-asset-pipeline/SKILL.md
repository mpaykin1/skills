---
name: dust3d-asset-pipeline
description: Generate editable low-poly organic 3D assets via Dust3D CLI before HYBRID/REAL ASCII rendering; preserve originals and export GLB.
---
# Dust3D asset pipeline
Use Dust3D 1.1.6 (MIT, https://github.com/huxingyi/dust3d/tree/1.1.6). Official Windows release is a nested ZIP; extract into an isolated per-user version directory. No system-wide PATH changes.
Run generate.py with a seed and a new output directory. The generator writes deterministic XML, invokes the actual Dust3D executable, exports DS3, OBJ and GLB, and rejects empty geometry. Example tree seed 17 uses five branches and an irregular trunk. All generated variants must use distinct directories. Preserve editable originals.
For HYBRID, import GLB as genuine 3D and apply local-space microglyph materials plus anchored vegetation motion; do not replace geometry with a glyph overlay. For REAL ASCII use the existing renderer's surface/lighting path. Use semantic role vegetation, never deform protected skeletal meshes or physics colliders. For characters use validated original skeleton and clips; do not assume XML node chains automatically provide usable rigging. Use Blender only where needed; preserve skin, morphs and animation clips when optimizing with meshoptimizer. Measure geometry and actual runtime before claiming improvement.
META ASSETS: search existing assets first; save source XML, DS3, OBJ, GLB and demo as a candidate revision. Do not overwrite approved assets.
demo.html contains the actual exported seed-17 OBJ mesh triangulated and embedded; standalone WebGL with anchored wind and rotating camera. This is an asset preview, not a finished HYBRID game. 
