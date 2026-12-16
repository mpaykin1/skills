---
name: voxel-atmosphere-engine
description: Build playable atmospheric 3D/voxel-pixel worlds from an image/video/GIF with original assets in a unified Goxel + Blockbench + Blender bpy + Three.js + pmndrs/postprocessing + Rapier 0.21.0 physics pipeline. Include editable VOX, BBMODEL, GLB, night fog, glowing ruins, cinematic pixelated lighting, and proper PC/mobile controls.
---

## Обязательный стандарт оптимизации ASCII — 30 правил (06.12.2026)
При создании, конвертации, проверке и улучшении ASCII-игры или её ассетов обязательно применять [ASCII_OPTIMIZATION_RULES.md](https://github.com/mpaykin1/skills/blob/main/ASCII_OPTIMIZATION_RULES.md): GPU-first runtime, стабильные мировые глифы, полный кадр без ряби, сохранение моделей/анимаций/логики, кэш, LOD, 16-bit модели и гейт «ТЕЛЕФОН БЕЗ ТОРМОЗОВ». Для офлайн подготовки не заменять необходимый CPU-инструмент; для игрового runtime применять все 30 относящихся к нему правил. Цели размера и FPS проверять измерениями.




## Обязательный стандарт META GAMES — первый забег и прогрессия (06.12.2026)
При любой работе над игрой прочитать и применять [GAME_IMPROVEMENT_RULES.md](https://github.com/mpaykin1/skills/blob/main/GAME_IMPROVEMENT_RULES.md): мгновенный геймплей, визуальный туториал (максимум 3 механики за порцию), доступная демоверсия и очень плавная сложность, полезная смерть с мета-прогрессией за игровые ресурсы, лестница достижений с открытиями уже в первом забеге, измеримая воронка достижений и устранение точек оттока. Проверять применимые пункты на реальной игре, не имитировать аналитику и не ухудшать графику или управление. Для отдельного ассета сохранять эти свойства игрового цикла при интеграции.

# Voxel Atmosphere Engine 0.8.0 — Pixelorama × Goxel × Blockbench × Blender × Three.js × postprocessing

Always build **a fully playable Three.js game with an actual scene**, not a collection of static sketches or a prose-only recommendation. When a user requests an improvement to the skill, update this **same plugin** and preserve working modules; avoid multiple competing skill versions. Use original graphics and disclose if an actual public playable link was not deployed.


## Rapier 0.21.0 physics — ninth synergistic open-source module

**Always integrate real geometry and input, not a physics-themed visual imitation.** The independent `templates/embergrove/fx/rapier-physics.js` dynamically imports the pinned upstream `@dimforge/rapier3d-compat@0.21.0` (Apache-2.0); it uses the same original Three.js hero Group with a kinematic capsule collider, not a second avatar. Hero jumps only on explicit Space/touch jump input; attacks `J` trigger nearby rigid-body impulses; movement is `WASD`/arrows; `H` toggles the physics mode. Rig motion, camera, pixel art, GLSL/postprocessing and GLB AnimationMixer all remain independent and unchanged. There are 12 interactive rigid-body crates with realistic gravity, restitution and friction, and static colliders extracted from the **actual** Goxel/Blockbench/Blender GLB meshes (trunks, rocks, lantern posts), plus portal pillars and crystal relics. Use stable fixed 1/60-second steps and bounded substeps.

- The *full Rapier/WASM library* is not embedded in the source ZIP when npm download fails. The game tries the local vendored module, then pinned jsDelivr and esm.sh CDN; on failure it keeps the previous playable movement and collision checks without blanking the screen.
- When npm/network is available, run `python scripts/install_rapier.py --game /path/to/game`. It downloads the exact upstream compat build and copies the embedded-WASM ESM to `fx/vendor/rapier.es.js`. Do not describe CDN loading as offline. The output remains a normal static Three.js site; no backend required.
- In any future games, derive colliders from actual imported mesh structure and do not obstruct intended passages (moon gate uses two pillars, not one solid portal AABB). Do not let physics reposition an animated GLB root (use external anchors).
- Source and terms: `references/RAPIER-UPSTREAM.md`.

## Integration architecture

- **Goxel (GPL-3.0, separate upstream editor)**: dense voxel sculpting, colored crystal groups, rock outcrops, detailed ruins, multilayer drawings, MagicaVoxel `.vox` export. Goxel upstream is not embedded in this plugin.
- **Independent `goxel_bridge.py` (MIT)**: handles Goxel-compatible `VOX 150` (SIZE / XYZI / optional RGBA), preserves palette, generates surface-only real GLB 3D meshes with vertex colors, and merged editable voxel cubes in native `.bbmodel` with a PNG swatch atlas. Explicitly rejects unsupported multiple models and scene graphs; never silently omit assets.
- **Blockbench 5.x (GPL-3.0, separate editor)**: open generated `.bbmodel` in File → Open Model, edit the shapes, proportions and textures. The included independent Blockbench JS plugin adds prepared forest props. Export revised glTF/GLB for games. The Goxel-generated asset can therefore be edited in either tool.
- **Blender (GPL-3.0, separate upstream suite)**: import the exact Goxel/Blockbench GLB, create a named object animation in Blender `bpy`, preserve the real geometric source, save editable `.blend` and export keyed GLB. An optional static mesh join reduces CPU draw calls; never destructively optimize animated characters. Source is used via its public API and installed editor, not copied into the game.
- **`blender_bridge.py` (original MIT integration)**: launch Blender in background, link the authored asset to a `VAE_ArtRoot` pivot, write `*.blend` and Three.js-compatible `*_animated.glb` with keyframe animation. The additional standard-library `glb_motion.py` is a Blender-independent fallback that **appends real glTF 2.0 animations** to the same original GLB asset while keeping materials, textures, mesh and geometry unmodified; Blender later imports these clips for adjustment.
- **Three.js 0.187.0 (MIT)**: imports the GLBs into the playable scene; camera, input, lighting, fog and action-locked hero rig. No hardcoded 2D imitations of voxel assets.
- **pmndrs/postprocessing 6.39.6 (Zlib)**: official EffectComposer/RenderPass/EffectPass pipeline with HDR-like Bloom for bonfire and cyan crystals, subtle Color Grade, Vignette, Noise, ACES Filmic tone mapping. Runtime loaded lazily, with native renderer fallback. Versions match peer dependency range.

## Four visual layers

1. **Deep background**: blue-black forest, distant low-poly silhouettes, moon haze and exponential fog.
2. **Midground**: original Blockbench forest plus Goxel-compatible `.vox` sculpted moon gate and crystal clusters, converted to real GLB via the bridge; Blender can subsequently author and edit motion clips.
3. **Foreground**: warm fire, sparks, woodland fireflies, animated cyan floating lights, stone/grass/roots, moving actor.
4. **Screen**: pixelated low-res rendering, stable viewport on touch, GPU bloom and color grading via postprocessing, adaptive fallback, small UI and controls.

## Standard workflow — complete game from a reference

1. Inspect the user-provided video or pictures directly; identify geometry, palette, lighting, depth and main gameplay actions.
2. Identify artistic elements by category (static mesh, particles, transient lights, shader, UI, sound). Keep identity of all characters stable across frames and action states.
3. Generate a full starter in an empty directory:

   `python scripts/create_game.py --out /mnt/data/embergrove_game --seed 214`

   This copies the template and builds a unique night forest plus two voxel-sculpted relics. These are generated outputs, not files relative to this skill. Confirm `index.html` and `game.js` in the chosen output directory and verify `/mnt/data/embergrove_game/assets/night_forest.glb`, `/mnt/data/embergrove_game/assets/moon_gate.glb`, and `/mnt/data/embergrove_game/assets/moon_crystals.glb` (adjust the prefix to match `--out`) before describing it as a game. The existing `scripts/generate_forest.py` and `scripts/generate_relics.py` are called by the generator; do not replace missing prebuilt demo assets with placeholders.
4. If reference visuals require more geometry: first create/edit voxel volume in Goxel. Export `model.vox`, then:

   `python scripts/goxel_bridge.py --input model.vox --out /mnt/data/voxel_art`

   The bridge creates **`model.glb` + `model.bbmodel` + `model.json`** without needing Goxel to be installed on the game machine. `model.bbmodel` can be opened in Blockbench Generic Model and edited. If a new Blockbench export is used, preserve the original `.vox` as its artistic source.
5. After the sculpting stage, optionally animate in Blender:

   `python scripts/blender_bridge.py --input /mnt/data/voxel_art/model.glb --out /mnt/data/voxel_art/model_animated.glb --blend /mnt/data/voxel_art/model.blend --motion hover`

   If `blender` is not installed, run `python scripts/glb_motion.py --input /mnt/data/voxel_art/model.glb --out /mnt/data/voxel_art/model_animated.glb --motion hover` and later open the result inside Blender. These are true GLB animation tracks, not GIFs or a placeholder sprite.
6. Add GLB to the existing Three.js loader. Ensure world scale, centroid, foot position and collision volumes match the new object. Keep the original forest, character animations, input controls and game loop operational.
7. Use `THREE.AnimationMixer(gltf.scene)` for exported GLB animation clips. Put asset placement on an *external anchor*, or authored root position animation can snap props to world origin. Animated environment is independent of hero input/identity lock.
8. Start with optional post-FX from `templates/embergrove/fx/postfx.js`. Preserve import map with matching `postprocessing@6.39.6` + `three@0.187.0`; composer must resize with renderer, update each frame and must not blank the game when CDN is offline. Use `B` or FX button to toggle. Never trigger attacks, jumps, crouches or rolls without input. In particular, attacks must not change the hero's mesh or face. Keyboard: WASD/arrows, Shift, Space, J, C and Q. Mobile: screen controls.
9. Presentation: atmosphere comes from complementary warm fire and cool cyan crystals, silhouette readability, animated particles and temporal light movement; not only pixelated texture.
10. Game links: user needs a **real published URL** if publishing is available. Otherwise return the verifiable ZIP and state it has not been deployed. Do not fabricate links or claim offline operation: the HTML template imports pinned Three.js from jsDelivr and must be served over HTTP.

## Commands

```bash
# From the skill folder
python scripts/create_game.py --out /mnt/data/embergrove_game --seed 214
python scripts/generate_relics.py --out /mnt/data/relic-art --seed 21
python scripts/goxel_bridge.py --input /mnt/data/relic-art/moon_gate.vox --out /mnt/data/export
# Blender headless when installed:
python scripts/blender_bridge.py --input /mnt/data/export/moon_gate.glb --out /mnt/data/export/moon_gate_animated.glb --motion breathe
# Always-available fallback makes the same genuine glTF animation:
python scripts/glb_motion.py --input /mnt/data/export/moon_gate.glb --out /mnt/data/export/moon_gate_animated.glb --motion breathe
# Optional sparse source checkout:
python scripts/download_blender.py --out /mnt/data/blender-upstream
# Optional source checkout when internet is available. The editor is kept separate.
python scripts/download_goxel.py --out /mnt/data/goxel-upstream
# Optional first editor (same rule)
python scripts/download_blockbench.py --out /mnt/data/blockbench-upstream
```

For runtime use, `python -m http.server 8000 --directory /mnt/data/embergrove_game` and visit `http://localhost:8000`. The default template CDN requires internet for Three.js 0.187.0. Postprocessing CDN is optional with safe fallback. For an **offline JS bundle**, run `python scripts/vendor_postprocessing.py --game /mnt/data/embergrove_game` with npm network access; the bundle packages both libraries. The generated scene GLB files themselves are local and now include authored glTF2 animation clips on both relic assets.

## Limits and licensing

- This skill adds **Blender** via a standalone `bpy` command-line bridge, never bundling Blender GPL core or claiming an embedded Blender binary. See `references/BLENDER-UPSTREAM.md`.
- This skill integrates upstream **pmndrs/postprocessing via pinned CDN and original adapters**, not a vendored full upstream repository; script downloads repo or npm build when external network is available.
- This skill includes **Goxel-compatible exports and converters**, not a fully cloned Goxel installation. Full upstream `git clone` is unavailable in no-network environments. Be precise.
- `VOX 150` single-model support: 24-bit RGB / alpha palette; only opaque voxel surfaces. No implicit `nTRN/nGRP/nSHP` transforms or multiple model instances. Such input reports an error so geometry isn't silently corrupted.
- `Blockbench` and `Goxel` are each GPL editors used as separate tools; do not copy their code into the game bundle. MIT custom scripts and original sample art are independent.
- `references/ART-DIRECTION.md`, `references/BLOCKBENCH-UPSTREAM.md`, `references/GOXEL-UPSTREAM.md` contain concise references.
- Do not modify `mpaykin1/meta6`; if explicitly asked to deploy into the user's projects, work in the `meta6-lab` sandbox only.

## Postprocessing commands

```bash
python scripts/download_postprocessing.py --out /mnt/data/postprocessing-source
python scripts/vendor_postprocessing.py --game /mnt/data/embergrove_game
```

For postprocessing attribution, preservation and details, see `references/POSTPROCESSING-UPSTREAM.md` and `references/POSTPROCESSING-LICENSE.txt`.

## Pixelorama layer: version 0.5.0 — 2D animation painted over true 3D geometry

**Sixth project: Pixelorama (MIT; external Godot editor)**. Keep all previous art/model/physics modules intact. Original `pixelorama_bridge.py` reads a genuine Pixelorama PNG spritesheet or invokes the Pixelorama CLI for `.pxo` projects. `pixelorama_assets.py` generates an initial **original editable PNG sheet of 32 hand-drawn frames** in four animated rows; these are starter assets, not purported Pixelorama-editor output. Pixelorama is the preferred manual editor for later replacements. `pixel_palette_vox.py` transfers the **shared color palette** onto original Goxel `.vox` voxel volumes with exact unchanged coordinates. `goxel_bridge.py` then regenerates `.bbmodel + .glb`. Blender or `glb_motion.py` attaches authentic GLB animation. Three.js `fx/pixelorama.js` loads the sprite sheet as nearest-filtered animated billboards positioned in the *existing* 3D world next to the actual voxel props; the GPU postprocessing path blooms those emissive sprites with no loss of voxel depth.

Workflow:

```bash
# Make all editable pixel source PNGs and palette
python scripts/pixelorama_assets.py --out /mnt/data/pixelorama_art
# Use a Pixelorama-authored sprite-sheet PNG; preserve the 4 rows and 8 frames per row
python scripts/pixelorama_bridge.py --input /mnt/data/pixelorama_art/sprite_sheet.png --out /mnt/data/atlas --frame-width 32 --frame-height 32 --columns 8 --clips /mnt/data/pixelorama_art/sprite_sheet.json
# Shared palette maps actual Goxel voxels to their next pixel-art look with geometry preserved
python scripts/pixel_palette_vox.py --input /mnt/data/embergrove_game/assets/moon_gate.vox --palette /mnt/data/atlas/palette.json --out /mnt/data/modified_voxel --scale .14
# Pixelorama CLI optional: only if user actually has editor installed
python scripts/pixelorama_bridge.py --input my_custom.pxo --out /mnt/data/atlas --pixelorama /path/to/pixelorama
```

*The second command produces the spritesheet and frame manifest, but not a palette; when syncing voxels, use `pixelorama_art/palette.json` or another palette authored by the artist.* The atlas does not replace GLB geometries, characters, camera, collisions or art identity. Buttons `P` / `PIXEL ART` toggle these graphics independently of `B` / `FX`. On missing PNG or external Pixelorama app, 3D game stays playable. `create_game.py` now generates the original pixel layer, palette-recolors actual voxel GLBs and regenerates their real glTF animation clips automatically. See `references/PIXELORAMA-UPSTREAM.md`.

## Seventh open-source integration: glTF Transform CLI 4.5.1 (MIT)

**Goal: efficient transfer between the existing art pipeline and browser without visual drift.** Do not replace artistic voxel geometry, source GIF/PNG frames, or change the single hero or his action control. Keep Goxel/Blockbench/Blender source intact; optimize only duplicate final GLBs. Animated `.glb` must keep clips and named scene nodes. All optimized copies are conditional, verified, and rollback-safe.

1. Author VOX, BBMODEL, BLEND and Pixelorama spritesheets with the existing tools. The editor assets retain artist provenance.
2. Build GLB via `scripts/create_game.py`, which calls `scripts/gltf_optimize.py` if official CLI is present. Install once using `scripts/install_gltf_transform.py --dir /tmp/vae-gltf` where Node/npm network works; then pass `--cli /tmp/vae-gltf/node_modules/.bin/gltf-transform`. Pinned CLI `4.5.1` with MIT license.
3. Default profile `safe`: use glTF Transform `dedup` + `prune`. If a model is larger or changes clip names, clip counts, named nodes, scene count or mesh count, discard optimized copy. Never silently substitute lower-quality geometry. Original file is fallback.
4. Optional profile `meshopt`: enable only with explicit need, verify `EXT_meshopt_compression`, and use Three.js `MeshoptDecoder` from the same pinned Three.js CDN before loading. Any decoder/network failure loads original GLB.
5. Pixelorama spritesheet is optionally encoded as **lossless WebP** when it reduces bytes. Original PNG kept for artist edits. Maintain nearest-neighbor filtering and unchanged clip manifest.
6. The checked-in template manifest (`templates/embergrove/assets/optimized/manifest.json`) has an empty asset map until the official upstream CLI actually generates and verifies compressed models. The generator writes the corresponding manifest to `/mnt/data/embergrove_game/assets/optimized/manifest.json` (adjust the prefix to match `--out`). NEVER say GLBs are optimized based only on the existence of integration scripts.

Integration sources and CLI instructions: `references/GLTF-TRANSFORM-UPSTREAM.md`. Full upstream source is NOT bundled: GitHub/git/npm network blocked during this build. Future integrations must modify this single existing plugin, not create overlapping versions.


## Eighth open-source module: meshoptimizer / gltfpack 1.3.0 (MIT)

This module **strengthens glTF Transform** rather than replacing it. `gltfpack` applies GPU vertex order optimization and binary Meshopt compression with `EXT_meshopt_compression` when installed. The original source assets Goxel `.vox`, Blockbench `.bbmodel`, Blender `.blend` and Pixelorama spritesheets are untouched. All optimized GLBs are optional copies.

```bash
python scripts/install_meshoptimizer.py --dir /tmp/vae-meshoptimizer
python scripts/meshoptimizer_bridge.py --game /mnt/data/game --binary /tmp/vae-meshoptimizer/node_modules/.bin/gltfpack
```

**Mandatory:** `meshoptimizer_bridge.py` checks scene counts, named node and material identities, animation tracks, skins, extension actual usage, source hash, and strictly smaller resulting size. It rejects unsafe conversions, does not silently allow simplification or texture recoloring, and writes an atomic `optimized/manifest.json`. The JS asset loader decodes with upstream `meshoptimizer@1.3.0/meshopt_decoder.mjs` with a Three.js decoder fallback and original GLB fallback. Decoding failures **must not** blank the scene. Do not claim compression if there is no accepted manifest entry.

**GPU instancing:** the existing portal motes, bonfire sparks, and fireflies use 3 `THREE.InstancedMesh` objects rather than 106 separate meshes, while animations continue. This is a real draw-call reduction independent of network and maintains the same positions and light colors. Preserve original per-frame animation and character identity.

`install_meshoptimizer.py` can use the npm package when a network-capable runner is available. No full upstream source or binary is bundled in this archive because GitHub/npm DNS resolution failed during packaging. Source API, license and documentation were checked through GitHub connector. Full details: `references/MESHOPTIMIZER-UPSTREAM.md` and `references/MESHOPTIMIZER-LICENSE.txt`.


## Tenth open-source project: three.quarks 0.17.1 living VFX (MIT) — release 0.9.0

Use `templates/embergrove/fx/quarks-vfx.js` for a *real* Three.Quarks `BatchedRenderer`
and particle systems. Original models, hero, Rapier bodies and Pixelorama frame
atlases remain unchanged. Quarks provides independently animated fire embers,
portal wisps, ground-hugging mist, forest spores and cyan crystal motes. It samples
Pixelorama's original 8×4 spritesheet and the exact shared colors from `palette.json`. They
respond to game interactions: on **manual** J attack and automatically when
forest relics are collected (this is a world event, not a hero action).

1. Keep the same Three.js 0.187.0 import map. The optional `fx/quarks-vfx.js`
   dynamically imports the pinned `three.quarks@0.17.1` through a local bundle,
   then a hosted fallback. Do not load a second Three.js instance.
2. To bundle the real library for a self-hosted game, run
   `python scripts/vendor_quarks.py --game /path/to/game` (requires npm network).
   Do not ship `file://` or offline claims unless it and Three.js have been bundled.
3. `V` and `QUARKS` button cycle CINEMATIC/LITE/OFF; low FPS reduces effects.
   On failure, 3 original GPU instanced particle layers remain and controls work.
4. Update the renderer **once per frame** using `batch.update(dt)`, not a second
   requestAnimationFrame loop. Keep each effect inside its own emitter.
5. Never swap the player model on attack, standing or motion. Retain animation
   mixer, physics colliders, mobile responsiveness, particle sprites/terrain.
6. A reliable browser render must be checked before reporting visual PASS.

Upstream installation/attribution/limits: `references/THREE-QUARKS-UPSTREAM.md`.
The upstream source was inspected via GitHub; full `git clone` is not included
because external DNS is restricted in some environments. Implemented adapter
is original and the library is fetched at runtime through CDN unless vendored.


## Mandatory living-world & mobile guard — preserved from 0.8.1

Every game must have an independently animated world, not merely blinking lights.
NPCs must have real looping pose/body/action changes and no static cutouts posing as
animated characters. Keep exact approved artwork and character identity; character
jump, attack, dodge, crouch and roll are always triggered by user input, never random.
Buildings/locations need multiple independent motion channels (weather, materials,
objects, gameplay events, light) rather than a lone object transform.

Use 100dvh + viewport-fit=cover, mobile touch controls, safe-area padding, and responsive
camera/UI for **both** portrait (390x844) and landscape (844x390). Never letterbox
because of a horizontal-only fixed canvas. Before claiming a finished playable game,
open the real game in a browser and observe actual animation over several seconds in
both orientations. If browser or CDN unavailable, label the ZIP a preview and do not
claim a visual PASS. Never fabricate a public link. Do not use fake Canvas character
substitutes for approved source art. Keep third-party MIT attribution and GPL editor
source separated from independently written game code.


## Eleventh open-source module: Recast Navigation / Detour 0.44.0 (MIT)

**Mandatory living NPCs:** every on-screen villager must independently move or carry out recognizable actions (inspect, wave, listen, check lanterns, breathe). The original user-controlled hero NEVER moves autonomously. `fx/recast-living-world.js` creates five distinct voxel inhabitants with individual appearance and animation phases and dynamically computes walkable paths. The floor, tree trunks, rocks, lantern posts and mushroom houses are extracted from *real original night_forest.glb meshes*. Recast/Detour transforms that geometry into a NavMesh and uses a Crowd (five agents). `N` displays routes. Rapier stays responsible for player and rigidbody collision; Quarks stays responsible for atmosphere; Pixelorama + Blender/GLB stay responsible for artist-made graphics.

**Graceful fallback is required:** if WebAssembly/core cannot load, independently authored collision-aware A* computes real paths around the same scene obstacles and keeps villagers animated without a blank scene. Do not claim Recast is executing if the UI says `NAV`; `RECAST` appears only after the WASM NavMesh and Crowd initialize. The external engine is **not embedded** unless the user runs `scripts/install_recast.py` with network. Verify both portrait and landscape dimensions and all NPC loops before claiming visual readiness.

Workflow: `python scripts/install_recast.py --game /path/to/game` (network) and `python scripts/create_game.py --out /path/to/empty_game_dir`. See `references/RECAST-NAVIGATION-UPSTREAM.md`. Preserve original GLBs, sprite assets and physics. No static substitutes.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, правило владельца 02.12.2026)
1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта. Полный текст: https://github.com/mpaykin1/meta6/blob/main/rules/01-stil-i-grafika/BEZ_PRIMITIVOV.md

## Giant creature mist — optional Donitzo volume renderer (candidate integration)

Use the pinned MIT [Donitzo/three.js-volume-renderer](https://github.com/Donitzo/three.js-volume-renderer/tree/5bce88363582e5ac6f70b167f08a798d8094312e) for bounded animated mist around enormous original creatures. The actual upstream renderer is vendored in the package's `runtime/vendor/VolumeRenderer.js` with its original MIT notice, a shared `three` import, and local perspective-depth / camera-inside ray-distance corrections. No upstream MRI, skybox or sample data are bundled. Use `runtime/giant_mist.js` (package-relative) as the optional host adapter; the starter now packages it with the opt-in `--giant-mist` flag; the default build is unchanged.

Use the existing pinned Three.js 0.187.0 instance, not a second engine. Import `createGiantMist` from the adapter, construct with world-space THREE.Vector3 origin and positive size, add the returned mesh to the scene, and supply the current simulation time, matching opaque-scene depth texture and perspective camera to `update(time, depthTexture, camera)`. Capture depth **without** the mist mesh into a separate depth-enabled render target at the matching viewport size; use standard perspective depth (no logarithmic or reversed depth), then render the mist after opaque geometry before post-FX, without reading from a target currently being written. Disable it on missing/mismatched depth or unsupported camera; retain original fog as fallback. Call `dispose()` when unloading. Use `setSteps(16|24|32|48|64)` only on sustained quality changes, not every frame.

Four-layer art direction: distant fog banks and silhouette; midground occluded creature and wind-driven bounded fog; foreground particles and contact shadows; restrained grading. One clock; no randomized per-frame jitter, no flat screen overlay replacing volume, no creature model or rig change. Start at 32 steps and reduce to 16–24 when sustained FPS drops below 30; measure real browser performance before acceptance. The adapter provides a procedural density field, not physically simulated weather or full multiple scattering. Validate WebGL compilation, depth ordering at oblique rays and camera-inside bounds, both mobile orientations, and fallback before enabling in production. Follow the existing Hybrid Atlas Lithium optimization contract.

Cloud density module: [leoawen/volumetric-clouds](https://github.com/leoawen/volumetric-clouds/tree/9d6dacc37be7c7b208fdd804fca8477bc98de78c), MIT: actual upstream ImprovedNoise and fBm functions are extracted into `runtime/vendor/cloud_noise.js` with the original license. A seeded 48³ R8 density texture is baked once on CPU and sampled within the existing Donitzo mist shader; no second renderer. The upstream dual-lobe Henyey–Greenstein phase function is also adapted to the same volume pass, with three bounded secondary light samples and Beer–Lambert attenuation. Direction, light color and strength are configurable. At 16 ray steps, secondary scattering is disabled; native fog remains the fallback. This provides cloud self-attenuation and directional scattering, not geometry-shadowed god rays, full multiple scattering or the upstream GUI.

Status: upstream VolumeRenderer source and original host adapter are present; optional template wiring and density-noise port are present; browser validation remains pending. No release claim.

Run `python scripts/create_game.py --out build/embergrove-mist --giant-mist`. The optional mist pass captures current opaque depth each frame, restores renderer state, runs the volume before the existing postprocessing, and steps 32→24→16→native fog under sustained low FPS. Runtime imports share the existing Three.js; starter still requires HTTP and its pinned CDN unless separately bundled. This is an unverified integration candidate, not a playable release claim.


## GIANT MIST — reference-driven cinematic horror graphics preset v2.7 (mandatory for this visual family)
The actual interactive original project is embedded at [templates/giant-mist/index.html](templates/giant-mist/index.html), with editable Blender hand and monk, GLB skeletal animation, corrected monk mesh, authoring scripts, exact dependency lock and offline HTML builder. Start a scene with `python scripts/create_game.py --preset giant-mist --out NEW_EMPTY_DIRECTORY`. Add `--rebuild-preset` to rebuild from editable sources. This is a scene prototype, not complete gameplay; do not label it a finished mobile game. No extra engine or template copies.

### Visual recipe: reproduce artistic function, not the same objects
- Start by reading the canonical Artistic Expression Match Guard in the shared skills catalog (currently candidate PR 274 until merged). Extract perceived scale, mystery, silhouette hierarchy, colour and motion from the actual reference; never substitute a still image for the interactive scene. When adapting this specific preset, freeze the approved models, then alter only the selected subject.
- Background: camera-centered sky sphere within far clip, desaturated cyan-green haze with soft broad light halo, not a uniform background. In scene_v27.js use the existing sky shader; start from 0x86b7ad fog, FogExp2 0.020, camera fov 44 and far 160. These are scene-specific starting values, not universal mandatory constants.
- Midground: huge foreshortened organic threat with irregular overlapping digits, downward curved claws, continuous skinned mesh and separate keratin materials. Reveal by moving the physical creature through depth (the template uses z=-26 to -4 over six seconds), not opacity flicker or screen sprites. Keep one skeleton/timeline, no stretching the approved GLB. Use actual reference proportions for new creatures and original Blender geometry.
- Foreground: low dark terrain profile, seeded irregular rocks, perspective-dependent spacing, no repeated oversized distracting props. Keep a tiny grounded silhouette as the scale anchor; for robes use continuous 3D contour and independent shoulder/hem cloth deformation with obscured face only when the reference supports it. Player movement only on input.
- Light/atmosphere: directional rim and low hemisphere fill, real depth-buffer fog occlusion, 48^3 seeded cloud density and directional scattering in the canonical runtime; do not stack a second fog engine. Start at 24 samples and fall back to 16 then native fog on sustained low FPS; preserve composition. No hard clipping edges, no excessive fog that erases the important subject. Use the same Three.js instance throughout.
- Screen: ACES tone mapping, restrained palette and no decorative UI, full viewport; respect both portrait and landscape. The original preset has keyboard movement and pointer camera only; add mobile controls and full gameplay for production projects without altering the approved graphics.
- Iterate: crop actual reference and rendered frames to corresponding ROI, measure normalized mask IoU, projected dimensions, position, contrast, edge softness, temporal variation and threshold sensitivity. Fit the 3D mesh in camera coordinates using bounded smooth left/right corrections; preserve topology, depth and animation. Compare the new actual render, rollback regressions and retain approved assets by SHA. The 97.35% prior value is a single-threshold monk silhouette score (not overall graphics), and lower scores at alternative thresholds must not be hidden. For new art never reuse that score.
- Reuse the original template code and runtime before adding dependencies. Select a new original creature, landscape, palette and visual beats according to its reference; do not force Giant Mist's hand/monk on unrelated games. Apply animated-world guard, mobile and black-screen checks before claiming release. New games require actual objectives and interaction, not only a beautiful moving scene.


## GIANT MIST Lighting Lab — optional visual upgrade and asset baking (v3.0)
Use the original approved v2.7 preset by default. [lighting-lab/index.html](templates/giant-mist/lighting-lab/index.html) is an autonomous experimental v3.0 with identical hand/monk source assets. The source and pinned lock are in the same directory. Build with `python templates/giant-mist/lighting-lab/build.py --out NEW.html`; use `--reference` to build a separate static path tracing diagnostic. Do not run path tracing, terrain erosion or native noise generation every game frame.
- N8AO 2.1.1 + three-good-godrays 0.12.2 + postprocessing 6.39.6 use one Three.js r187 renderer. The actual N8AOPostPass and GodraysPass are wired with bounded 512px shadow map, 24 rays, half-resolution AO, fixed material assets and fallback tiers 2→1→0. Keys 1/2/3 or fx=0/1/2 select original / AO / AO+shafts. These effects rendered but lightened the approved image; opt-in only pending calibrated tone and silhouette comparison. Preserve original direct rendering as fallback and restore renderer state when disabling. Never declare artistic improvement on shader compilation alone.
- FastNoise2 1.1.1: native C API via bake_fastnoise.py, official Win64-MSVC archive SHA256 e6513ca17aaabc1f78dc32c0eaf7628c7b55b303145127808f7c51d9088c53d9. Generate 131x131 deterministic four-octave Simplex field offline. Obtain the official release asset, verify hash, extract and supply --dll PATH/FastNoise.dll --out terrain_noise.json. The existing baked asset requires no DLL or network in the game.
- Hydraulic erosion: original MIT Job Talle code at 3dc0a265c7966ee0b4d9f5f7432e179f46a95b7d, retained notice, only module exports added. Execute `node bake_erosion.mjs terrain_noise.json terrain_eroded.json`. The recommended tessapower/hydraulic-erosion revision 96049bba23664ab7da4b1fd1370fd2f39b42bd9c declares MIT in README but lacks LICENSE; do not redistribute that source. Use terrain=1 to sample the baked field for terrain, rocks and hero grounding. Actual render inspected; no change to default profile.
- @takram/three-atmosphere 0.19.1 (MIT): `node bake_solar_palette.mjs sun_palette.json` computes six physical Earthlike sun elevations from upstream transmittance LUT using getSunLightColor. Optional solar=1 applies the 45-degree relative RGB to the existing moon light. This is solar palette calibration, not replacement of the existing local volume or full atmosphere rendering. Preserve stylized cyan grading by default.
- Three GPU Pathtracer 0.0.28 (MIT): separate static diagnostic only, original geometry and camera, instanced rocks expanded, incompatible sky/volume excluded, gradient environment substituted and robe alpha disabled; not a complete fog reference. Source builds; actual sample completion not yet verified. WebGLPathTracer is deprecated upstream, use WebGPU only in a future supported offline tool. Never bundle it into production gameplay.
- PMND RS GI: source commit f0191d50a20d985496af658196a7e9a6ea84be6b is WebGPU-only; npm @pmndrs/gi was not available, no active integration. Blender XPBD node is not exposed by installed Blender 5.1.2; do not call legacy Cloth XPBD. Preserve existing procedural cloth.
- Release gate: compare actual portraits/landscapes with original at identical camera/animation phase; reject washed-out silhouette and threshold-sensitive IoU regressions. Candidate does not supersede v2.7 without acceptance. No source reference frames distributed.


### Lighting Lab v3.2 — bounded effects and baked physical cloth
- v32.html preserves approved source mesh bytes and original direct-render default. Use fx=2 to opt into calibrated N8AO + Godrays, fx=1 for AO, or keyboard 1/2/3 to switch. Capture original and enhanced framebuffers on the same renderer; composite only bounded color-calibrated residual. On matched portrait diagnostic frame, mean absolute RGB difference from approved v2.7 improved from 43.52 to 3.35 levels (v3.1). This is a palette-preservation metric, not aesthetic score or proof of improved shadows. Extra GPU cost remains; automatic fallback retained.
- Run bake_robe_xpbd.py ORIGINAL_MESH.json robe_xpbd.json (NumPy) to solve a fixed-step original XPBD distance-constraint model offline: 2752 original vertices, 8250 edges, pinned hood, wind and bounded displacement, 32 cached frames at 8 fps, quantized signed deltas. 95th-percentile edge strain 0.93%, maximum simulated displacement 0.032 world units before scaling. cloth=1 samples and interpolates the cache on the original mesh, with player-driven stride retained; no solver in game loop. Custom XPBD implementation, NOT Blender's unavailable XPBD nodes or proof of full self-collision cloth. Preserve original animation unless candidate passes silhouette and motion gates.
- Optional terrain=1 and solar=1 remain independent. build.py --out NEW.html now rebuilds v3.2; v3.0 and v2.7 HTML remain preserved.
- Offline render_cycles_reference.py (Blender 5.1, run alongside original GLB and monk JSON) is a separate Cycles diagnostic for surface materials and lighting, without fog or exact animated phase parity. Do not label it the original reference. Previous GPU path-tracer screenshot could have been raster fallback: no confirmed accumulated sample. PMND RS GI still returns npm 404; no runtime WebGPU dependency added.


### Lighting Lab v3.3 — adaptive rendering and touch
- v33.html adds a floating movement stick in the lower left (visible only while touched); other touch/mouse drags control camera. Independent pointer IDs, cancel/blur cleanup, normalized movement, original player model, input-only locomotion.
- Adapt quality using an unclamped moving average of visible frame intervals, not simulation dt: after sustained over-budget rendering, reduce FX tier, volume samples 24 to 16, then drawing resolution down to 0.70. Keep animation, model topology and reference framing unchanged. Baked-cloth normals update at the cache sample rate. Restore original camera at the reference aspect; compensate narrow aspect below 0.52. Locked diagnostic quality is opt-in only.
- Real Chrome mobile viewport 390x844 captured with full claw silhouette and working touch movement (hero z -12 to -13). Same-aspect desktop capture differed from previous v2.7 by 2.05 mean absolute RGB levels; this is not an artistic or FPS score.
- Offline Pathtracer reference_v2 uses 2 bounces, reduced resolution/terrain and no raster fallback; one actual accumulated sample was logged. Four-sample completion and full-scene fog remain unverified. Cycles diagnostic remains the practical reference renderer. Never ship this expensive offline path in gameplay.
- Existing source materials, geometry and v2.7/v3.2 remain preserved. Full Takram atmospheric rendering, PMND RS GI and native Blender XPBD remain pending. Physical phone FPS and renewed original-reference motion match not established.


### Lighting Lab v3.4 — baked Bruneton atmosphere
- Optional atmos=1 adds angular sky radiance produced by actual Takram SkyMaterial 0.19.1, using transmittance, irradiance, scattering and higher-order scattering LUTs. The offline sky shader evaluates each fragment's angular ray (not interpolation of four corner rays); uses a 25 m observer and fixed solar direction. Below-horizon rays clamp to a near-horizon sample. Output is an equirectangular artistic exposure bake, not the original HDR radiance. Bake succeeded on WebGL2; checked rendered pixels. Quantize to a 128x64 RGBA lookup (32768 decoded bytes) and mix bounded cyan-graded radiance with the original sky. Keep depth fog and approved mesh materials. No large LUTs or Takram runtime in gameplay.
- Actual SkyLightProbe samples irradiance.bin offline and exports nine SH coefficients; game reconstructs Three.LightProbe with restrained intensity alongside the existing fill. No additional dynamic sky solver in gameplay. Local volume remains the original engine. Full dynamic aerial perspective and time-of-day integration are NOT implemented.
- Reproduce authoring: npm ci with pinned package lock, bundle bake_takram_sky.js via esbuild, run pack_sky_bake.py, capture its actual canvas at 512x256, convert via integrate_takram_v34.py's LUT conversion (or equivalent RGBA row flip and downsample), run bake_takram_irradiance.mjs. Use checked-in compact outputs for normal rebuild. Keep upstream MIT notice. Do not ship the offline 16+ MB textures.
- v34.html built and rendered; default unchanged; atmos=1 optional. Preserve v2.7 and v3.3. Continue to treat PMNDRS GI and native Blender XPBD as blocked, and mobile hardware FPS and artistic reference revalidation as unverified.


### Lighting Lab v3.5 — continuous atmospheric day cycle
- cycle=1 enables a continuous 100-second artistic night/dawn/day/dusk cycle; dayPhase=0..1 locks a diagnostic phase. Default remains the approved static appearance. Bake three actual Bruneton SkyMaterial elevations (2,20,65 degrees), with bake_takram_cycle.js and pack_cycle_bake.py; capture canvas at 512x256 for each, then assemble_cycle_lut.py creates a 128x192 RGBA atlas (98304 bytes decoded). Runtime uses two interpolated angular samples with half-texel row clamping and rotates azimuth. This is baked scattering interpolation, not a live astronomical or full aerial-perspective solver. Night is artistically graded from the low-sun sample.
- Synchronize directional light, indirect fill, fog color/density and the existing volume's light direction, extinction and palette with the same phase. Update small palette texture at 12 Hz, no shader rebuild or large atmosphere textures at runtime. Keep the original mesh, animation, input and reference mode immutable; do not assign the new lighting mode an old silhouette score.
- Use an explicit night silhouette floor: dark blue mist, readable foreground, avoid crushing the approved creature to black. Preserve the prior working HTML; optional modes can be rejected independently.
- Reproduction requires the pinned npm dependencies; full runtime atmospheric scattering, physically accurate night sky, native Blender XPBD, PMNDRS GI and physical phone performance remain unverified or blocked. Do not claim production game readiness.


### GIANT MIST: baked organic surface and bone-local wake (v38 candidate)
- Preserve v2.7, original GLB rig and authored animation. Optional Lighting Lab build: python templates/giant-mist/lighting-lab/build.py --surface --out NEW.html. Original default unchanged.
- Material Maker 1.8 is an external offline authoring tool. Native Windows export failed with exit 0xC0000005 on the current device; do not claim native texture export. bake_mm_v38.py records the native CLI route. The actual v38 maps use a NumPy CPU adaptation of the upstream MIT IQ Voronoi node (separate deterministic hash), with packed albedo modulation, height and roughness. Retain mm_voronoi.mmg and licenses; use triplanar rest-space projections, mipmaps and derivative bump on original skin/keratin materials. No geometry changes, no per-frame procedural texture baking. Use ?surface=0 to disable.
- The experimental wake modifies the existing volume density and sample coordinates using five distal finger bone world positions. Bounded raymarching, no second fog renderer; disable on lower quality tiers or ?wake=0. It is a stylized local disturbance, not a fluid solver.
- Do not merge into the approved default until matched actual frames, animation and hardware performance are verified. Native Material Maker export, full self-colliding cloth, true GI and physical phone profiling remain open.
