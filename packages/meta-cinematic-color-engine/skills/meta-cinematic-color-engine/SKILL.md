---
name: meta-cinematic-color-engine
description: Универсальная художественная цветокоррекция игр Three.js и WebGL2; HDR, раздельная окраска теней, полутонов и света, экспозиция, контраст, насыщенность, плавная смена семи профилей без изменения оригинальных моделей, текстур и UI.
version: 0.1.0
---
# META CINEMATIC COLOR ENGINE
Read AGENTS.md and META FINISH FAST before work. This is a cross-engine grading layer; reuse voxel-game-creator-postfx for its existing voxel path and ocio-cpu for offline color transforms, never duplicate them.

## Runtime
Use [color-engine.mjs](../../src/color-engine.mjs). Its original scene-linear GLSL grade and seven profiles work with the host's existing WebGL2 render pipeline. For Three.js use the actual pinned host pmndrs/postprocessing (existing approved version 6.39.6, Zlib; do not create a second renderer or composer). Inject the same THREE and POST modules into createColorEffect; append returned effect to the existing HDR chain before the sole display transform. Call update(deltaSeconds) per frame, setProfile(name) at location transition and setStrength(0) for exact source bypass. If composer cannot be safely extended, leave original renderer intact. Do not report runtime integration until executed.

Pipeline: linear scene HDR → existing scene effects and bloom → colorGrade → exactly one tone mapper and output transfer. Preserve UI separately. Prefer half float targets when supported, use host's existing resolution and fallback. Never grade normal, roughness or other data textures, or overwrite original sprites. Mobile: grade as one merged EffectPass; disable additional neighborhood passes when sustained frame time exceeds the host budget. Preserve alpha, controls, animation, physics and original source assets. For ASCII apply before glyph synthesis for semantic material color; preserve microglyph stability.

Profiles: horror, elven, cyberpunk, egypt, steampunk, winter, fantasy. Shadow/midtone/highlight gains in log2 exposure, Rec.709 luminance, pivoted contrast, saturation. Runtime adapter does not implement LUT, local contrast, auto exposure or bloom itself. Fourth settings slot is reserved for neighborhood contrast in a host pass.

## Open source routing (not all integrated)
- pmndrs/postprocessing: real Effect adapter, Zlib; host-pinned version. Runtime verification pending.
- KhronosGroup/ToneMapping: Apache-2.0 PBR Neutral, choose host native NeutralToneMapping or equivalent when available; never double tone map. Native execution pending.
- google/filament: Apache-2.0, evaluate AgX/ACES color grading with exact revision/license; no source vendored here.
- prod80/prod80-ReShade-Repository: MIT repository, port only individually verified shader sources; no source vendored here.
- OpenColorIO: use existing ocio-cpu for authored LUT generation; runtime LUT support pending.
- LYGIA: Prosperity/Patron licensing restricts commercial use without separate authorization; do not bundle for monetized games.
- Other proposed engines and tone mappers: verify per-file license and version before incorporation; not installed.
Acceptance: compare identical scene and camera with grade disabled/enabled; test all looks, transition continuity, unclipped highlights, readable shadows, one display transform, mobile frame rate, offline build and unchanged gameplay. No claim of verified quality without rendered comparison.
