---
name: real-ascii-converter
description: Convert a finished game into genuine model-space 3D ASCII using existing geometry, camera, materials, animation and gameplay; never a screen ASCII postfilter. HTML5 Three.js; other engines only via reviewed adapters.
---

## Обязательный стандарт оптимизации ASCII-игр — 30 правил (06.12.2026)
Применять все 30 пунктов при каждом преобразовании и улучшении ASCII. При конфликте с прежними настройками плотности действуют новые целевые значения 3,6 CSS px мобильный / 3,0 ПК / минимум 2,4; визуальный эталон, истинный model-space 3D и игровая логика остаются защищёнными. Нельзя выпускать игру без гейта «ТЕЛЕФОН БЕЗ ТОРМОЗОВ». Полный стандарт ниже и в [ASCII_OPTIMIZATION_RULES.md](https://github.com/mpaykin1/skills/blob/main/ASCII_OPTIMIZATION_RULES.md).

### Обязательные правила оптимизации ASCII-игр META GAMES — 06.12.2026

Приоритет: Real ASCII Converter. Применять все применимые пункты при создании, конвертации, улучшении и публикации ASCII-игр, а также при подготовке их ассетов. Реальный model-space 3D ASCII, исходная графика, силуэты, анимация, физика, управление и игровой цикл не ухудшаются. Не заменять геометрию экранным ASCII-фильтром. Не считать описанную оптимизацию реализованной, пока она не работает в игре.

## А. Видеокарта вместо процессора
1. Вся 3D-сцена рисуется GPU (WebGL2/Three.js/GLSL); CPU управляет командами и симуляцией. Ориентир +12–15 КБ.
2. Статические модели загружать в GPU один раз при старте или при первом появлении чанка, повторно использовать буферы; динамические обновлять только по необходимости.
3. Одинаковые объекты объединять через instancing, группировать по материалу/геометрии (+1 КБ).
4. Изменившиеся области текстур обновлять texSubImage2D; неизменившиеся не отправлять повторно (0 КБ).
5. По возможности объединить совместимые текстуры в атлас/упаковку каналов вместо трёх чтений; сохранить цвет, альфа-канал и фильтрацию (0 КБ).
6. mediump там, где не страдают координаты, глубина, стабильность глифов и освещение; highp для чувствительных вычислений (0 КБ).
7. Непрозрачное рисовать front-to-back с depth test/write и ранним отсечением; прозрачное — корректно по глубине (+0,5 КБ).

## Б. Земля — числа, а не треугольники
8. Земля и вода: карта материалов, единый шейдер, четыре соседа, порог 50%, мировой шум берегов. Не удалять необходимую геометрию рельефа/коллизий (+4–6 КБ).
9. Пена, тропы, поля и снег — в том же шейдере, если сохраняется качество (0 КБ).
10. Шум закреплён в мировых координатах, не на экране. «БЕЗ РЯБИ»: стабильные глифы, seed, фазы и переходы LOD; никакого временного мерцания (0 КБ).

## В. Не рисовать лишнее
11. Три уровня LOD с гистерезисом и сохранением узнаваемого силуэта; ближние герои и важные механики не теряют деталей.
12. Impostors всех подходящих дальних объектов, а не только деревьев; правильный ракурс, глубина, освещение и плавный переход (+2 КБ).
13. Frustum culling — отсечение объектов за экраном.
14. Консервативный occlusion culling — отсечение за горами и зданиями; не допускать исчезновения видимых объектов.
15. Пространственная сетка: проверять квартал/чанк целиком, затем его объекты (+1 КБ).
16. За непрозрачной границей тумана не рендерить и не выполнять ненужные визуальные расчёты; сохранять обязательную игровую симуляцию (+1 КБ).
17. Кэшированный дальний горизонт (горы, руины); параллакс и обновление при необходимости (+3 КБ).
18. Стриминг чанков по приближению игрока, предзагрузка, освобождение GPU/CPU-ресурсов, детерминированный seed (+1 КБ).

## Г. Не пересчитывать одно и то же
19. Кэшировать неподвижные слои, инвалидировать при изменении камеры, освещения, глубины или сцены (+1 КБ).
20. Дальний фон обновлять через кадр при отсутствии заметных артефактов; композиция полного кадра каждый кадр (+1 КБ).
21. Glow/bloom считать в уменьшенном render target с корректным восстановлением (+1 КБ).
22. Не создавать массивы/объекты в горячем цикле; переиспользовать TypedArray, пулы и буферы (0 КБ).
23. Запечённое статическое освещение вместо лишних динамических источников; необходимые игровые и атмосферные световые события сохранять (0 КБ).
24. Подходящую логику врагов, физику, звуковые расчёты переносить в Web Worker при измеримом выигрыше; фиксированный timestep, согласованные снапшоты, ограниченный обмен, transferable buffers; Web Audio/DOM остаются в поддерживаемом контексте. Автономный HTML: встроенный worker через Blob при поддержке, корректный fallback (+2 КБ).

## Д. Размер файла
25. 16-битная квантизация моделей (позиции с bounds scale/offset, UV/нормали по допустимой погрешности, индексы при возможности); сохранять оригинал, силуэты и анимации. Цель: уменьшение данных моделей примерно на 40–50%; проверить реальный размер полного автономного HTML.

## Е. Подстройка под телефон
26. Целевая ширина клетки: мобильный 3,6 CSS px, ПК 3,0 CSS px; нижний предел 2,4 CSS px. Стабильная сетка, пропорции глифов, видимость героя и исходной художественной детализации.
27. При устойчивом падении FPS плавно укрупнять клетку с гистерезисом, затем снижать второстепенные эффекты; при восстановлении возвращать качество. Не ухудшать игровой цикл (+1 КБ).
28. Ограничить DPR максимум 2×; разрешение render target адаптивное.
29. Скрытая вкладка — пауза рендера/симуляции, корректное возобновление без скачка delta; в покое цель 30 FPS, в движении 60 FPS. Физический шаг независим от рендера (+0,5 КБ).
30. Перед публикацией обязательный бот-гейт «ТЕЛЕФОН БЕЗ ТОРМОЗОВ»: слабый телефон, реальное движение/камера, анимация, вода, плотные сцены и переходы чанков; измерять FPS, frame time, паузы и память. Эмуляция не равна реальному слабому телефону; если устройства нет, не заявлять прохождение аппаратного гейта. Проверять полный кадр, стабильность глифов, отсутствие мерцания, сохранение механик и графики; сравнивать с исходным HTML.

## Запреты и цели
Запрещено поочерёдно рисовать половины экрана, чередовать видимость половины объектов, допускать мерцание, рябь, исчезновение деталей или подменять оригинальные модели примитивами. Отрисовывать целостный кадр из актуальных и корректно кэшированных слоёв.
Ориентир владельца: прирост кода около 31–37 КБ, сжатие моделей должно компенсировать прибавку, итоговый файл меньше, до 4× больше символов при сопоставимом качестве, телефон без тормозов. Это цели, не доказанные результаты: измерять фактические raw bytes, плотность глифов и производительность до/после. Если цель не достигнута, исправлять узкое место без потери графики, не выдавать обещание за измерение.





## Обязательный стандарт META GAMES — первый забег и прогрессия (06.12.2026)
При любой работе над игрой прочитать и применять [GAME_IMPROVEMENT_RULES.md](https://github.com/mpaykin1/skills/blob/main/GAME_IMPROVEMENT_RULES.md): мгновенный геймплей, визуальный туториал (максимум 3 механики за порцию), доступная демоверсия и очень плавная сложность, полезная смерть с мета-прогрессией за игровые ресурсы, лестница достижений с открытиями уже в первом забеге, измеримая воронка достижений и устранение точек оттока. Проверять применимые пункты на реальной игре, не имитировать аналитику и не ухудшать графику или управление. Для отдельного ассета сохранять эти свойства игрового цикла при интеграции.

# Real ASCII Converter v0.7.7 — subtle color ASCII candidate

## META CROSS-SKILL ORCHESTRATOR v0.1.2 — project entry
Use the installed `meta-cross-skill-orchestrator` before any authorized game-project work; if unavailable, read https://github.com/mpaykin1/skills/blob/09d541a9d9b1352fcabb8e12a0c30d73698228e5/meta-assets/projects/meta-cross-skill-orchestrator/SKILL.md. Reuse a single project/stage run_id and checkpoint. Assess every current owner-authored skill, execute compatible concrete tasks in dependency order with available tools, deduplicate ownership and never recursively fan out. Preserve original assets, models, animation, protected branches and scope. Save validated actual assets/code through META ASSETS and sandbox GitHub, verify readback. Mark unavailable executors blocked, never fabricate invocation. No unrelated publishing, paid tools or background permission.

## Rendering contract
- Color ASCII is the default; monochrome is optional. Preserve source hue through bounded scalar glyph radiance without a neutral white bias, and preserve original animated character texture alpha. In replace mode, keep character glyphs free of distance LOD and retain the sprite tint in the cell background. Character glyphs should be larger than world glyphs, with a recognizable figure in both orientations. Semantic water and stone color measurements must pass; the actual paired screenshots must independently show the player and enemies, not merely their lights.
- `createAsciiConverter(THREE,{mode:'replace'})` is the default. `mode:'modulate'` retains the previous color-modulation route for compatibility, not for accepted true ASCII conversion.
- Replace mode follows the CPU reference: a cell filled with its mean lit surface color at 74% intensity (62% for characters) and a small glyph at 128% in the same palette. Preserve the original sky and fog colors. At play scale, the result reads as pixel art. At 3× magnification, inspect the glyph contour and uniform cell field. Sample approximately averaged surface texture RGB per spatial cell, preserve exact original texture alpha and source lighting. For animated character atlas frames, sample the current frame without averaging across other frames or transparent margins. The original pixel-art pattern must not be visible in the spaces between glyphs. Do not replace original geometry, animation, physics, collision shapes, gameplay, camera, dialogue, audio, saves or controls. Work on a copy. Never overwrite original.
- Glyphs are ordered by luminance from sparse marks (` .:`) to dense symbols (`+=#@`) where the material alphabet allows them; retain semantic stone, water, foliage, fire, smoke and weather alphabets from `surface.mjs`. Use local/rest XYZ or appropriate original world coordinates (terrain, water, mist), never framebuffer coordinates or a screen ASCII filter. Preserve sprite silhouettes, UV-frame animation and per-instance transforms; use billboard-local position for symbol attachment.
- Derivative-based 1×, 2×, 4× cell LOD keeps distant glyphs spatially attached; crossfade only glyph masks, never back to original texture. Calibrate in real game portrait and landscape for approximately 5 screen pixels per ordinary world glyph. Do not silently change density every frame as a performance hack. Use the original renderer, lights, effects and render passes. No CPU pixel render loop, no new light, no extra render pass. Existing final grade can perform color-only desaturation. Disable source desaturation in the color ASCII render only, restoring shared FX immediately afterward.
- Review hero, enemies, sprites, sky (original gradient and sparse marks), depth fog, water, fire, precipitation and all visible custom shaders. Unsupported materials are inventoried, not silently counted as converted. Do not fake 3D reconstruction or substitute primitive visuals. Real ASCII is independent of the separate Real ASCII skill.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ
ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ. 1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта.

## Living Harbour rules (04.12.2026) — обязательно
Перед любой работой прочитать `LIVING_HARBOUR_RULES.md` (Р1–Р9: WebGL2-конвейер, материалы, БЕЗ РЯБИ + бот «Видимость», вода как в видео Valdrin, природные берега + кольцо гор с готическими руинами + бот «Горизонт», одна сцена и камера 360°, телефон, отчёт с KB). Рабочий образец кода: `../../style-reference/LivingHarbour_reference.html` — брать код оттуда, не переписывать. Графика не хуже «Каскадов» и гавани.

## Workflow
1. Restore `START_HERE.md`, `PROGRESS.json` and latest checkpoint. Recover source, engine/version, build entry, assets, licenses, baseline and original runtime. A screenshot/video alone cannot recover geometry or mechanics. Never reverse engineer protected assets without authorization.
2. Inventory renderer, meshes, skinned/instanced meshes, original geometry, custom shaders, particles, sprites, HUD and semantics. Keep original runtime. Exclude UI and explicitly protected materials only. Flat 2D assets retain approved source and use authorized depth/mesh/slices if needed; mark unresolved. No primitive replacements.
3. Three.js: use original THREE, scene and renderer, `scan(scene)` after load and on spawn; tag `userData.asciiMaterial` or resolver. Supply `resolveShader` with reviewed anchors and rest-space coordinates. Keep original alpha, transmission, shadows, depth, occlusion and transforms. `setEnabled(false)` restores references; `dispose()` cleans owned resources. Rescan after material swaps; preserve original material properties and shared maps. Custom shader compatibility blockers are not complete conversion.
4. Other engine routes (not shipped): Babylon.js material plugin, Godot spatial shader, Unity material integration, custom Canvas CPU reference with perspective-correct XYZ and z buffer. No automatic universal converter claim; no global screen filter.
5. Preserve layered atmosphere, lighting, moving characters, weapons, wind, water and weather. Mobile pictograms only where appropriate; no separate run button, automatic running, portrait/landscape. Keep original UI/accessibility unless explicitly approved. Apply Animated World Guard, Solid Motion Guard, Black Screen Guard, META LIVE HTML STANDARD, META Game Precision Guard. Use META Game Fusion, Blender Model Animation Enhancer, Animation Quality, Game Style Forge for compatible actual tasks. ACL/Ozz optional independent tools; `optimize-glb.mjs`, `static-bvh.mjs`, `diagnostics/` are existing offline tools. Do not rework tools instead of finishing project.
6. Run actual browser checks, gameplay parity, save/load, collisions, camera, controls, event lifetimes and both orientations. Run `diagnostics/check-ascii-look.cjs` against the unchanged 0.6.4 build with `--expect-fail`, then the candidate with normal pass criteria. Compare the same frame across modes. Check regional colors for water, stone, sky and the hero. At 3× zoom check that each populated cell presents its glyph contour and a flat field of the same palette. Allow intermediate antialiased edge pixels. Reject visible texture detail within a cell. Check color default, monochrome and original round trips in `diagnostics/check-isle.cjs`. Inspect both actual screenshot pairs, measure FPS using existing performance bot when available; record actual browser/device, no invented evidence. Visual and gameplay acceptance plus shader/link checks are required before publication. Candidate build is NOT accepted just because syntax checks pass. Do not overwrite working Pages build on failure.
7. Build `node build-isle.mjs SOURCE.html OUTPUT.html` for reversible version; `--ascii-only` additionally removes original-only toggle and reduces original terrain/water texture payload to per-tile average palettes, preserving sprite/other necessary textures, alpha and animation. Measure exact bytes and report KB savings; never delete assets needed for UI or physics. Preserve original and dual-mode file separately. Run independent ASCII-only launch check.
8. `map-icons.mjs` patches both original map renderers at build time, including baseline and ASCII-only. Preserve terrain raster and quest visibility. Derive icons from existing hero/pickup/weapon sprites, quest atlas, model voxels and existing icon artwork. `diagnostics/check-map-icons.cjs` opens the actual map and rejects missing or rectangular marker assets in both orientations and both graphics modes. Inspect all quest stages, every map marker class, original and ASCII, and whole-screen screenshots. Initial-play coverage alone is not full acceptance. Do not conceal missing markers to pass. No extra renderer pass.
9. After each meaningful step write actual changed files, `PROGRESS.json`, and checkpoint; update local `META_FINISH.json`, canonical META FINISH ledger where available, META ARTIFACTS and META ASSETS, with guarded writes/readback. Use authorized branch `lab/real-ascii-converter-v010`; never write main or meta6. Skip completed steps only with readback and concrete verification. Keep old working artifacts; do not mark candidate published until bytes and both URLs verified. Save validated reusable code/assets to shared library. No fake task completion.

## Universal Three.js integration (SH2 candidate)
1. Find the existing THREE instance, scene, renderer/composer and frame loop; inventory custom shaders and material semantics. Do not create a second renderer.
2. Import `createAsciiConverter` from `three-ascii.mjs` and keep the original game options, geometry, textures, animations and UI. Configure semantic resolver and explicit shader anchors in a small game-specific adapter. Inventory unsupported materials instead of silently skipping them.
3. Scan after loading, update with the existing game clock and rescan after spawning/material swaps. Use the converter's reversible setEnabled/setMonochrome and dispose API. Preserve original grade when disabled.
4. If the game uses an existing composer, import `emitScopedRenderSource` from `three-bridge-source.mjs` in its build adapter. Pass explicit trusted identifier/member paths for converter, composer, optional uniforms and bloom. This emits one existing composer call and restores scoped settings even on an exception. No new rendering pass. The island adapter generates exactly its previous render function.
5. Bundle the original runtime and adapter into a distinct HTML file. Compare original and ASCII at matched camera/game states, inspect 3× glyphs and semantic colors, round-trip the toggle, and verify gameplay, map, mobile controls and performance. Rebuild the accepted island and compare against 0.7.7 before publication. This first extraction is not full cross-game validation.

## Included files
- `three-ascii.mjs`: replace/modulate material adapter; `surface.mjs`: semantic alphabets; `converter.mjs`: v0.6 API.
- `isle-ascii.mjs`: source-specific island shader anchors; `isle-render-fix.mjs`: scoped renderer bridge and diagnostic-only surface classification; `build-isle.mjs`: pinned source standalone build; `flatten-png.mjs`: palette reduction; `diagnostics/check-ascii-look.cjs`: matched visual and semantic color gate. `demo.html` is last known published 0.6.3 artifact until replacement verified. `cpu-reference.html` remains independent. `postprocess.mjs` remains optional for legacy consumers; new island reuses existing grade.
- `map-icons.mjs` and `diagnostics/check-map-icons.cjs`: map candidate, pending actual game build and browser validation.
- `checkpoints/real-ascii-v06.zip` and earlier checkpoints preserve historical working releases. See `START_HERE.md`, `PROGRESS.json`, `META_FINISH.json`.

## Mandatory META CHECKPOINT GUARD v1.2
Before work, risky/long operations, each meaningful stage and before ending a turn with changed artifacts, execute sibling `../meta-checkpoint-guard/SKILL.md` contract. Restore START_HERE and PROGRESS; save actual code, assets, decisions to META ASSETS and authorized GitHub branch, verify both before declaring saved; if unavailable mark pending. Existing quality gates stay mandatory. Do not fabricate cross-skill invocation.

## Обязательная публикация HTML
После каждого проверенного обновления предоставить прямую HTTPS-игру GitHub Pages и автономный однословный HTML либо ZIP, с встроенными движком, моделями, текстурами, анимациями, шрифтами, звуком и библиотеками. Проверить опубликованные байты, запуск и управление на компьютере, iPhone и обе ориентации; если физический iPhone недоступен, явно отметить пробел, не выдавать эмуляцию за устройство. Проверять запуск без CDN и внешних запросов. Записывать версию, SHA-256, адреса и фактические проверки в checkpoint и META FINISH. Не заменять прежний рабочий выпуск непроверенным кандидатом. Ссылки raw.githubusercontent.com или на исходный код не являются игровой ссылкой. Сборку и запуск выполняет автор выпуска. Отчёт по запросу владельца: ссылка на игру, реальные парные скриншоты, только остаток работ и подтверждающие SHA/Actions; не выдумывать результаты.

## MAKE THE GAME — CINEMATIC WORLDS v1.0 (companion)
При создании или улучшении интерактивного эпизода, новой главы, перехода, кат-сцены или эффектов загрузи `make-the-game-cinematic-worlds` из репозитория skills: `packages/make-the-game-cinematic-worlds/skills/make-the-game-cinematic-worlds/SKILL.md` (из той же версии checkout). Применяй к постановке действий в model-space ASCII: эффекты в координатах мира до символизации, стабильная сетка и исходная визуальная идентичность. Запрещён экранный ASCII-фильтр вместо моделей. Применяй причинность, ранний интерактивный workprint, синхронизацию событий и визуальную проверку; не считать сам контракт доказательством запуска. Существующие обязательные правила скилла и проекта сохраняются.


## STRUCTURAL MICROGLYPHS — OSS adaptation candidate (15.12.2026)

Goal: preserve fine, low-contrast glyph texture on real 3D architecture and animated characters, with readable silhouettes during motion. Use the existing Real ASCII material path and ASCII MICROGLYPH GUARD / HYBRID × ATLAS × LITHIUM. Do not introduce a separate ASCII engine or full-screen RGB-to-text postfilter. This section and the accompanying original `structural-glyph.mjs` are a candidate implementation contract, not a released game or a completed port of third-party libraries.

### Source routing and licensing
- [ASCIICITY](https://github.com/TrentSterling/asciicity): geometry-aware depth/normal contour concepts; public viewing only, explicitly no license grant. Do not copy, vendor or adapt its source; independently implement general geometry techniques.
- [AcerolaFX](https://github.com/GarrettGunnell/AcerolaFX): MIT repository; contour-direction glyph selection. Port only the mathematical contour selection into our material shader after pinning revision and checking individual shader dependencies; no ReShade/GShade runtime.
- [ASCII-FX](https://github.com/Amir-Abushanab/ascii-fx): MIT; shape matching instead of only coverage, precomputed glyph masks and foreground/background fitting. Use compact material-space shape descriptors and compare semantic candidates. No WebGPU dependency for the baseline and no mandatory CPU rasterization.
- [Morphing ASCII Shader](https://github.com/niccolofanton/morphing-ascii-shader): MIT; gradual glyph transitions and distance-field interpolation. Adapt only with persistent surface identity and invalidation on discontinuities, never retain screen-cell history across moving objects.
- [Asciify](https://github.com/sister-software/asciify): MIT; GPU atlas strategy and calibrated glyph density. Do not import its image-to-text pipeline or framebuffer readback into gameplay.
- [AuraASCII](https://github.com/sunilgentyala/auraascii): MIT; edge-aware GPU rendering and shared atlas. Reuse relevant algorithms in existing passes; no extra React or media-processing runtime.
- [ASCII-Renderer](https://github.com/cyberhirsch/ASCII-Renderer): license not established; reference for independently implemented deterministic world sampling and chunk streaming only. Do not copy code until permission verified. No replacement of existing Lithium terrain or colliders.
- [ascii-dither-shader](https://github.com/codeptor/ascii-dither-shader): README declares MIT; use standard Bayer/blue-noise math with stable rest-space seed. Verify exact license/revision before copying any implementation. Error-diffusion and CRT effects are not default gameplay algorithms.

For all sources: inspect the exact files, pin an upstream commit/tag, retain required license notices, register actual dependencies using the repository OSS policy. This candidate adds no external runtime dependency and copies no upstream code.

### Implementation in existing pipeline
1. Keep original 3D geometry, depth, light, normals, UV, material identity, skinning, alpha and shadows. Derive a stable surface cell from rest XYZ or original UV/tangent chart with object/instance ID; terrain uses world XYZ. Fix seams with coherent material charts. Never use elapsed time or framebuffer position as the glyph seed.
2. Precompute per-glyph coverage, centroid, directional moments and compact shape features once from the existing atlas. Use `glyphDescriptor` in [structural-glyph.mjs](structural-glyph.mjs) as the first descriptor candidate; preserve semantic alphabets. Direction of a contour is the tangent perpendicular to its gradient, encoded modulo pi. Evaluate bounded candidates only, not a full 64-pixel brute-force search per screen fragment.
3. Compute local material features from authored texture/geometry or coherent depth-normal information where the existing renderer already provides it. Compare candidates using weighted feature distance and a directional penalty; use coverage-only fallback on flat regions. The GLSL building block exports `raGlyphCost`, `raEdgeBin`, `raCoverageIndex`, `raStableThreshold` and `raGlyphColor`. Wire them into reviewed anchors in the existing surface/material adapter; the helper is not a complete shader or automatically enabled renderer.
4. Apply ordered dithering in the stable cell lattice, independent of animation phase. For arbitrary atlas density intervals, bracket the actual calibrated coverage values before interpolating; `raCoverageIndex` is only for an evenly spaced ramp. Maintain stable tie-breaking and use hysteresis on LOD/material transitions. If a temporal morph is needed, track previous glyph by persistent surface ID and cell, reset on spawn, teleport, material change, UV discontinuity or disocclusion; otherwise use deterministic spatial interpolation with no history.
5. Shade original material/light first; modulate glyph contrast in linear RGB, never convert shadows into a uniformly white text layer. Candidate `raGlyphColor` uses a coverage-compensated modulation; avoid clipping or HDR loss by adapting it to the original tone mapping. Keep fog, water, particles, original bloom and atmosphere. No new whole-screen pass in the default path.
6. Integrate and compare one unchanged real scene at matched camera and animation phase before routing other games. Verify compile/link, glyph stability under moving camera and characters, depth/alpha/shadow parity, actual offline HTML, file size, real mobile FPS and both orientations. Preserve the previously accepted version. Do not mark any upstream port or runtime feature complete merely because a helper or this contract exists.

Current candidate scope: reference algorithms and original GLSL/JS helper only; actual adapter binding, calibrated atlas, temporal identity path, real game comparison and physical iPhone verification remain uncompleted. No version/release promotion until the runtime is verified.
