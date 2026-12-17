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


## GIANT MIST — накопительное обучение графике и следующий шаг
Обязательный цикл для каждой итерации улучшения графики. Использовать последнюю интегрированную игру. Инвентаризировать реально активные эффекты, материалы, зависимости, ограничения GPU и сохранённые модели. Выбрать наиболее значимый незакрытый шаг; не дублировать внедрённое. Реализовать его в рабочем HTML без изменения утверждённых силуэтов, управления, физики, клипов и художественной композиции. Сохранять предыдущую сборку. Проверять фактические кадры, движение, компиляцию шейдеров и обе ориентации; если проверка заблокирована, явно обозначать кандидата, не выдумывать оценку. После каждого прохода переносить фактический код, точки подключения, параметры, совместимость, fallback и условия применения в библиотеку скилла. Новые проекты автоматически наследуют подходящие подтверждённые методы; неподтверждённые применять только как кандидаты. Не заменять стиль и исходные модели. В каждом ответе после HTML/ZIP или реальной ссылки обязательна строка «Следующий шаг — ...» с конкретным максимальным улучшением. Не писать отчёты без запроса. После двух неудач менять подход.

### Учебный профиль GIANT MIST v3.8–v3.9
- v3.8: активировать уже встроенные N8AO, Good Godrays, LUT атмосферного рассеивания, кэш XPBD ткани и адаптивное качество; не добавлять второй композитор. Визуальная проверка не подтверждена.
- v3.9: оригинальный GLSL-модуль пяти семантических материалов skin/claw/cloth/stone/ground, сохранение GLB и анимаций. Не утверждать интеграцию upstream Material Maker/STRATA: реализованы собственные GLSL-методы. Статус — кандидат, браузерная проверка заблокирована.
- Материалы: object-space rest coordinates; для CPU-анимируемой ткани неизменяемый gmRestPosition BufferAttribute. Цепочка существующего onBeforeCompile и customProgramCacheKey; отдельный ключ для каждого материала. В color_fragment добавить domain-warped 3D value noise и семантические маски: skin — складки, трещины, поры; claw — анизотропные борозды и переменная roughness; cloth — переплетение, неоднородное окрашивание, потемнение подола; stone — слои, трещины, зернистость; ground — ил, гравий, трещины. Фильтрация высоких частот по dFdx/dFdy (смешивание шума с 0.5 по footprint). В roughnessmap_fragment смешивать с исходной roughness; в normal_fragment_maps ограниченный derivative bump в view-space, без изменения вершин. Сохранять vertex colors, alpha и исходные материалы. surface=0 отключает модуль. Проверить совместимость Three.js chunks, skinned/instanced meshes, shadow/depth и прозрачность.
- Следующий шаг: визуально подтвердить v3.9 и улучшить направленное освещение лапы и контактные тени, включая маску тумана. Далее геометрия ландшафта и частицы. Не менять силуэты.

### GIANT MIST v4.0 — coherent cinematic key / volume / AO (candidate)
- Один ключевой DirectionalLight, один композитор: в статическом режиме target=(0,8,-12), position=(-14,25,-42), intensity=2.75, color=0xcde3cd; hemisphere=0.56 с probe (0.69 без), probe=0.36; fill=(12,8,9), intensity=0.65, color=0x88abbc. В режиме cycle/physical сохранять исходную динамику ключа. Направление тумана = normalize(key.position - key.target.position), цвет = key.color; коэффициент рассеивания 0.57 вместо 0.43; небесный halo направлен по оси ключа. Не создавать экранную имитацию лучей.
- Существующий N8AO: radius 1.45, intensity 1.48, halfRes; Good Godrays density 0.0031, maxDensity 0.095, 24 steps; тень 1024², frustum ±23, near .5/far 100, bias -0.0003/normalBias .018. Существующий adaptive tier отключает дорогие эффекты на слабом GPU. Robe только receiveShadow (alpha silhouette не менять).
- Существующий ограниченный residual compositor: clamp(delta,-0.16,+0.085)*0.72 вместо clamp(-0.105,+0.07)*0.52. Не добавлять passes. cinema=0 возвращает прежний профиль; сохранены GLB, ткань, пять GLSL-материалов и управление. JS syntax проверен; визуальная проверка браузером заблокирована (ERR_BLOCKED_BY_ADMINISTRATOR на file://); FPS и улучшение кадра не заявлять до фактической проверки.
- Следующий шаг — визуальная верификация и естественный рельеф: встроенный erosion heightfield, доменно-искажённые линии грунта, редкие каменные гряды; держать единую функцию высоты для меша, камней и монаха, не менять утверждённый силуэт.

### GIANT MIST v4.1 — erosion terrain and organic ridges (candidate)
- Включать по умолчанию существующую карту эрозии w2 (131²), билинейная выборка gh; terrain=0 отключает новый профиль. Смешивать исходный рельеф с domain warp двух независимых полей value noise амплитудой 5 м, эрозией .72, крупным шумом 1.05, средним .32, мелким .12, извилистыми ложбинами -.29 и локальными грядами 1.05. Маска m=1-(1-smoothstep(abs(x),5.4,14))*(1-smoothstep(abs(z+7),15,34)) защищает путь монаха; вне коридора неровные границы. Один z2 для грунта, камней и монаха; сохранять исходный offset персонажа.
- Mesh 176² сегментов; ось v=75*(.48*u+.52*u³), u=original/75: повышенная плотность центра без отдельной сетки и швов. Нормали пересчитывать один раз. Цветовая неоднородность детерминирована шумом; сохранить исходный RNG камней, продвинув его на прежние 17161 выборок. Девять гряд по 12 экземпляров исходной неправильной геометрии r4, один InstancedMesh, x вне ±7.5; формы не заменять. Все камни привязаны к единой высоте грунта. Статичный рельеф не анимировать. Модель GLB идентична исходной; синтаксис JS проверен. Визуальная проверка заблокирована политикой Chromium (локальный HTTP и file://); качество кадра не подтверждено. Новые внешние библиотеки не подключались.
- Следующий шаг: обеспечить реальный визуальный просмотр, затем ближний слой живого мира — редкие пучки сухой травы и пепел в общем поле ветра, GPU-инстансинг и мягкие маски тумана; сохранять пустынный характер и композицию, не засорять силуэт.

### GIANT MIST v4.2 — shared wind / living foreground (candidate)
- Original GPU integration, no claim of installing third-party HYBRID source. 156 instanced tufts, nine individually curved/tapered blades with five segments, vertex colors in the existing palette; deterministic clusters outside the monk's ±5 corridor. Root at z2(x,z)-.335; no new collision. One existing clock Ci and renderer. Root locked by h², world-space flow rotated into each instance's local axes; receive existing shadows, no extra shadow pass. No edits to original GLB, monk, camera or controls.
- Reusable exact GLSL wind kernel:
```glsl
vec2 gmFlow(vec2 p,float t){
 float a=.15*p.x+.11*p.y-.85*t;
 float b=.43*p.x-.29*p.y+1.41*t;
 return vec2(.58,-.30)+vec2(.19,.10)*sin(a)+vec2(.07,-.06)*sin(b);
}
vec2 gmAdvection(float t){
 return vec2(.58,-.30)*t+vec2(.22,.12)*sin(.85*t);
}
```
Grass standard material onBeforeCompile begin_vertex: root=instanceMatrix[3].xz; dir=normalize(vec2(instanceMatrix[0].x,instanceMatrix[0].z)); local=vec2(dot(flow,dir),dot(flow,vec2(-dir.y,dir.x))); transformed.xz+=local*pow(clamp(position.y/.60,0.,1.),2.)*.19. Uniform gmWindTime references Ci. Bound deformation with enlarged bounding sphere. 150 depth-tested soft point ash particles: phase=fract(seed.x+time/(12.+14.*seed.y)); life=phase*(12.+14.*seed.y); p.xz+=gmAdvection(life)+.28*vec2(sin(life*1.3+seed.z*6.28),cos(life*.91+seed.x*6.28)); p.y+=.19*sin(life*1.1+seed.z*6.28)+.08*life; fade smoothstep(0.,.14,phase)*(1.-smoothstep(.77,1.,phase)); attenuate by scene fog and perspective; no depth writes, no visible wrap. Existing volume customFunction: gmDrift=gmAdvection(t); p.xz=vec2(x,z)*.035-gmDrift*.035; adv=(vec2(x,z)-gmDrift)*.061; bands=sin(adv.y*2.8+sin(adv.x*1.5)*1.2)*.5+.5; lowVeil=exp(-max(y-.35,0.)*.62)*smoothstep(.20,.82,clouds*.60+detail*.22+bands*.18); sheets+=.50*lowVeil. No second volume. living=0 restores previous profile. At renderScale<.81 reduce grass to 104 and ash to 90; preserve motion speed. Syntax validated; Chromium file:// blocked, rendered frames and FPS unverified.
- Next: obtain visual acceptance of accumulated candidates; then improve depth-aware fog occlusion and foreground silhouette readability, avoiding excessive haze. Do not claim measured improvement until actual frames available.
