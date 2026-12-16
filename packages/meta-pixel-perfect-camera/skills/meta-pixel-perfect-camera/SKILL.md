---
name: meta-pixel-perfect-camera
description: Stabilize orthographic pixel-art, sprite-stacking, voxel and Real ASCII cameras using view-space grid snapping, padded low-resolution GPU targets and subpixel presentation. Preserve gameplay and approved assets.
---
# META PIXEL PERFECT CAMERA v0.1.0
Apply to pixel-art camera shimmer, Sprite Stacking, Real ASCII, Atlas Lithium and infinite worlds. Keep simulation and camera intent at full precision; quantize only a separate render camera. Preserve collision, animation, input, lighting and model-space ASCII geometry.

## Pipeline
1. Update simulation and camera intent with dt-aware smoothing. Keep a continuous zoom/rotation intent; for strict pixel mode use discrete zoom levels.
2. Orthographic world step = visible world width / visible logical pixel columns (likewise height). Project world camera position onto camera right/up; round each axis to nearest step. Do not round the forward axis. Keep actual orientation. Rebase large world coordinates before snapping.
3. Render to one reusable padded GPU color/depth target, nearest filters, no mipmaps, no multisampling. At least 3 guard pixels each edge. Expand the render frustum by guard pixels; preserve projection scale.
4. In fullscreen pass sample at desired minus snapped offset expressed in logical pixels. Round the residual to physical display pixels in strict mode. Use integer upscale; crop excess guard pixels. Stable dither in world/glyph space; never randomize static pixels per frame.
5. Rotation/perspective are not exactly grid-invariant: optional narrow edge reconstruction while angular velocity is high, settle back to nearest when stationary. Do not claim perfect stability for depth parallax, animated objects or arbitrary rotation. Avoid TAA ghosting and frame blending by default.
6. Pixel-perfect HUD drawn at native resolution separately. On resize recalculate physical dimensions and target allocation only when necessary; release old resources. Keep original camera and renderer state intact.
7. For Sprite Stacking stabilize render camera, not individual slice geometry; Real ASCII use actual glyph-cell dimensions and retain original model-space glyphs. For infinite worlds use consistent origin offsets. For Atlas native WebGL use the same equations, FBO + fullscreen triangle; do not introduce Three.js if unnecessary.
8. For shadows snap orthographic light-space projection separately when the shadow map is directional. For moving objects preserve approved pose timing; do not freeze or snap physical transforms. Treat dynamic aliasing separately.
9. Retain normal rendering and compare modes on identical camera paths. Verify actual visible output, slow translation, rotation, zoom, device resize, context loss, frame time and unchanged gameplay. Never claim visual pass without browser frames. Unavailable GPU => mark candidate; keep previous working version.

## Three.js integration
Use [pixel-camera.mjs](pixel-camera.mjs). Call after animation and before HUD. Renderer must be a WebGLRenderer, camera OrthographicCamera, full canvas viewport, and the function owns its render-to-screen pass. For existing postprocessing integrate equivalent compensation as final pass; do not double-pixelate.

## Upstream references
- https://github.com/voithos/godot-smooth-pixel-camera-demo — Godot subviewport reference.
- https://github.com/Robert-K/godot-3d-pixel-art — planar 3D camera reference.
- https://github.com/ElliottHood/Smooth-Pixel-Perfect-Camera — two-stage rendering reference.
- https://github.com/mjasnikovs/godot-pixel-perfect-camera — subpixel precision reference.
- https://threejs.org/docs/pages/RenderPixelatedPass.html — Three.js pixelation reference.
- https://github.com/libretro/glsl-shaders/blob/master/interpolation/shaders/sharp-bilinear.glsl — public-domain sharp bilinear.
- https://github.com/libretro/glsl-shaders/blob/master/pixel-art-scaling/shaders/pixel_aa/pixel_aa.glsl — CC0 pixel reconstruction.
The module is independently authored, not a vendored or installed copy of these repositories. Pin and review exact license before any upstream source import.

## Current limits and next priority
v0.1 implements orthographic translation, guard-band crop, native pixel-scale output and optional edge filtering. Perspective support, actual shadow stabilization, integration into existing games, GPU/browser visual acceptance and motion-adaptive policy are pending. Never call this a complete engine.
