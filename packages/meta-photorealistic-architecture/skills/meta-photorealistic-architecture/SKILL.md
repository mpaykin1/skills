---
name: meta-photorealistic-architecture
version: 0.1.0
description: Reconstruct photorealistic navigable architectural 3D scenes from video and photographs using the existing META location pipeline, preserve reference materials, and prepare offline HTML.
---
# META Photorealistic Architecture
## Stage 1 — Location Photo to 3D integration
Read the existing packages/location-photo-to-3d/skills/location/SKILL.md (v0.4.0) and use its real scripts/build_location.py, not a duplicate or a fake depth mesh. Extract temporally separated sharp source frames with scripts/prepare_video.py. OpenCV measures Laplacian variance; sharpness does not prove camera baseline or registration. Preserve original images and aspect ratio, never upload private reference footage to a public repo. Run:
```sh
python scripts/prepare_video.py INPUT.mp4 --out work/frames
python scripts/prepare_video.py INPUT.mp4 --out work/frames --location-root ../location-photo-to-3d --python /absolute/path/to/location/venv/bin/python --reconstruct
```
Second command invokes real MoGe-2, Depth Anything V2 Small, MobileSAM and OpenCV stages via the existing location skill for each selected frame; do not silently disable components. Use fresh output paths. These are separate single-view HTMLs, NOT fused geometry. No synthetic substitutes, stretched photographs, invented hidden surfaces or metric scale claims.
## Architecture pipeline
1. Reference acquisition and segmentation: retain original source, camera calibration metadata and photo texture. Separate glass/water/reflections from opaque architecture.
2. Multi-view registration with COLMAP, camera poses and verified overlapping tracks. Reject unreliable poses and reflective surfaces. Align single-view depth to common scale only with reliable correspondences; preserve long straight architectural edges.
3. Contour3D / Blender: rebuild clean structural geometry, stairs, rails, columns, walls, apertures, pool basin and inaccessible surfaces separately. Label observed vs inferred.
4. Material Maker / MaterialX / Blender Cycles: photo-consistent PBR maps and baked diffuse lighting, maintain real geometry and UVs.
5. Game Style Forge: Three.js/GLSL water, dynamic normal maps, reflection/refraction, glass, caustics, lighting; animated-world-guard and solid-motion-guard before playable output. No visible text on mobile controls, only icons; no separate run button, acceleration and braking. Preserve reference rather than forcing voxel style.
6. Blender Model Animation Enhancer and META Game Repair: GLB validation, loss-safe optimization, meshoptimizer and glTF Transform, collision and offline HTML. Keep editable source, physical geometry and approved texture identity. Measure visual parity and actual FPS before asserting performance.
## Current stage status and Codex tasks
- Implemented frame selection adapter; actual execution on user video extracted 8 frames. Local OpenCV and torch available. MoGe and MobileSAM Python modules not installed; checkpoints and full location runtime not verified. No 3D output yet.
- CODEX-01: install location skill dependencies in isolated environment via its official setup_cpu.sh; verify pinned sources/licenses and obtain official checkpoints. Execute actual build_location.py on representative frame; verify original texture, mesh and offline viewer. Record failures here instead of claiming inference.
- CODEX-02: integrate COLMAP as next stage; calibrate camera poses and reconstruct opaque architecture in common coordinates. No fusion until overlap and reprojection quality verified; water and glass masked; preserve source.
- CODEX-03: after successful reconstruction add local reference-based 3D scene to demo.html; keep existing frame-preview mode and original inputs. No public upload of source media without authorization.
## Demo
demo.html is an offline reference-frame viewer, not a reconstructed scene. It accepts local video and lets the user sample frames. Expand it incrementally after each real capability; do not market it as 3D until actual geometry is available.
