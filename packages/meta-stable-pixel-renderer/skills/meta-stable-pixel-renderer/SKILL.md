---
name: meta-stable-pixel-renderer
description: Perspective-stable pixel art, world-space texel splatting, stable glyphs and lighting. Apply to pixel-art 3D, Sprite Stacking, Real ASCII, Pixel8r, Atlas Lithium and Infinite Vertical Worlds where temporal shimmer is present.
---
# META STABLE PIXEL RENDERER v0.1.0

Read META FINISH FAST and applicable Atlas/HYBRID/ASCII guards first. Preserve approved models, animations, composition, mechanics and last accepted HTML. This is a rendering module, not a replacement engine.

## Source
Dylan Ebert, Texel Splatting (2026): https://dylanebert.com/texel-splatting/
Reference WebGPU: https://github.com/dylanebert/texel-splatting
Godot RD port: https://github.com/rikiyanai/DylanEbert-texel-splatting-demo-godot-port
Pin upstream revision and verify license before vendoring; preserve copyright notices. Reference links are not installed code.

## Pipeline
1. Classify opaque static geometry, dynamic/skinned objects, alpha/particles, sky and HUD. Never freeze animated creatures or moving objects in static probes.
2. Render six faces at each world-grid probe into position/depth, normal, material and object-ID buffers. Use nearest sampling and stable world-space coordinates. Capture independent of camera yaw.
3. Quantize diffuse lighting and material tones in OKLab; detect silhouettes by object ID and creases by normal differences. Use fixed world/object IDs and seeds for dither. Do not quantize before physical shading.
4. Reconstruct a texel at origin + direction * depth / max(abs(direction)); use the same depth for four angular corners. Depth-test world-space quads. Bound expansion by neighbor depth discontinuities; avoid Z-fighting and seams.
5. Maintain current snapped probe, previous probe during grid transition, and camera/eye fallback. Use deterministic Bayer transitions; fill disocclusions with visible eye samples. Do not assume fallback is shimmer-free. Depth and object IDs must reject invalid or hidden splats.
6. Shade static material data once and invalidate dirty regions on light/material/geometry edits. Animated lights update affected texels; transparent effects and dynamic objects use separate depth-consistent live passes. No cached motion trails.
7. Apply fog, sky, bloom and ASCII glyph conversion after depth-correct reconstruction; world-locked glyphs where supported. Screen-space effects are not automatically stable.
8. Use GPU instancing, frustum/face culling, bounded probe memory and incremental updates. WebGPU reference is preferred only if available; native WebGL2 adapter uses framebuffer attachments and texture fetch instancing. Preserve conventional rendering fallback on unsupported devices or regressions.

## Integration contracts
- Sprite Stacking: stabilize opaque stack surfaces, preserve original slices and physical animation, render moving stacks live.
- Real ASCII: apply glyph encoding after stabilized shading; retain microglyph size and existing palette, camera and performance guards.
- Pixel8r: replace screen-space unstable sampling only; compare original and stable modes with identical geometry/camera.
- Atlas Lithium and IVW: probe ownership per chunk, dirty invalidation on streaming, release GPU buffers on eviction, avoid visible grid seams.
- META FINISH: select an actual existing candidate with shimmer; integrate incrementally without touching protected production catalog. One improvement must be reusable.

## Acceptance and next atoms
SP1: autonomous WebGL2 reference scene, switchable ordinary/fixed-probe rendering, camera translation and rotation. A single static probe plus eye fallback is a prototype, not full upstream parity.
SP2: previous/current transition, neighbor-aware expansion, object-ID/normal G-buffer and occlusion rejection.
SP3: dynamic geometry and light invalidation, OKLab, glyph/stack adapters.
SP4: mobile/desktop timing, peak GPU memory, reprojection error, disocclusion fraction; compare motion on identical deterministic camera path. Select probe resolution based on measured performance rather than fixed promises.
SP5: apply to one existing game and retain rollback; expand only after visible improvement. No claim of full integration until runtime is verified.
Current state: architecture authored; upstream vendor integration and cross-project adapters not verified. First independent WebGL2 demo is a separate candidate, not a shipped game.
