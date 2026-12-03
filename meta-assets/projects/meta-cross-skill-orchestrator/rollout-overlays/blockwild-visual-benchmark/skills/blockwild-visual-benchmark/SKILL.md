---
name: blockwild-visual-benchmark
description: "Measure actual BLOCKWILD gameplay screenshot perceptual differences using the official BSD-2-Clause LPIPS model; reuse native/browser frame capture and assess relative closeness to an approved visual reference without inventing graphical improvement percentages."
---

## META CROSS-SKILL ORCHESTRATOR v0.1.2 — project entry
For authorized game development sessions, use the installed `meta-cross-skill-orchestrator` before making changes; fallback: https://github.com/mpaykin1/skills/blob/09d541a9d9b1352fcabb8e12a0c30d73698228e5/meta-assets/projects/meta-cross-skill-orchestrator/SKILL.md. Reuse the project/stage run_id and checkpoint. Assess all available owner-authored skills, execute only applicable tasks using real tools, deduplicate target ownership, never fan out from a child invocation, and preserve original assets and all protected branches. Validated code/assets go into META ASSETS and the authorized sandbox; verify readback. If the executor is unavailable, record blocked rather than pretend invocation. A standalone benchmark request remains a read-only diagnostic, not authority to modify the game.


## Mandatory META CHECKPOINT GUARD v1.2
Before any project work, before risky operations, after every completed stage and before ending this turn, execute the sibling `../meta-checkpoint-guard/SKILL.md` contract. Restore and maintain one stable project `START_HERE.md` and `PROGRESS.json` on the authorized GitHub working branch, save real source/assets to `/META ASSETS/<project_id>/`, update META ARTIFACTS for changed HTML, and verify both durable stores before claiming a stage is saved. Never overwrite original assets or lose previous checkpoints. If a store is unavailable, preserve available bytes and mark the exact pending sync blocker. This gate is mandatory for every project, including partial work and new chats; it does not replace existing quality or runtime gates.


# BLOCKWILD Visual Benchmark — LPIPS v0.1.0

## Purpose
When the owner asks to objectively measure how BLOCKWILD v9/v10/newer visually changed, measure *real screenshots* using the official [richzhang/PerceptualSimilarity](https://github.com/richzhang/PerceptualSimilarity) (LPIPS), not guesses or fabricated percentages. This skill adds a diagnostic adapter, **not** a new renderer or competing engine; do not alter the original game.

## Integrates with our author skills
- **BLOCKWILD Evolution**: choose comparison as the next step when visual claims lack proof; this tool supplies bounded metric signals and a source hash to Evolution, not permission for blind automatic artwork changes.
- **Godot + Unity → HTML / browser-parity-capture**: get synchronized source Unity/native Web, HTML v9 and HTML v10 screenshot frames (Playwright 1.65.1). Identical viewport, DPR, frame/time, region, weather RNG seed, camera, FOV, exposure, UI state and input.
- **Meta Game Fusion / Sprite Stacking Grunge / Voxel Game Creator / Blender Model Animation Enhancer**: compare the same approved object, angle and scene before/after; use target original when measuring fidelity. Never replace original graphics because a score alone improves.
- **Hero Animator**: assess stable full-body action sprites only for the same actor pose/animation frame; **LPIPS alone cannot measure animation smoothness**, FPS, correctness, jitter, gameplay, collisions or identity.
- **Skill Nexus**: consume only truthful frame-pair results; do not equate loss improvement with art quality or independent game validation.

## Underlying OSS
Official LPIPS package **lpips==0.1.4**, BSD-2-Clause; backbone AlexNet by default, official linear calibration v0.1. PyTorch, torchvision, numpy, Pillow installed in a separate reproducible Python environment with compatible versions. The original source is not copied into the skill. Pretrained models and upstream dependencies are optional build-time requirements, **not present in the offline game's HTML**. No silent model download and no fake scores if weights cannot be loaded. The LPIPS library may cause torchvision to download pretrained backbone weights on first use; install/cache those in a controlled networked environment beforehand.

## Run
From this skill root (`skills/blockwild-visual-benchmark`):

```bash
python scripts/benchmark.py doctor
# Paired screenshots: tells visual difference, NOT improvement %:
python scripts/benchmark.py distance --a path/to/v9_frames --b path/to/v10_frames --net alex
# Approved original / before / after with identical file names and geometry:
python scripts/benchmark.py gain --reference path/to/approved_source_frames --before path/to/v9_frames --after path/to/v10_frames --net alex
```

For a verified and approved local environment only: `python -m pip install -r requirements.txt` after selecting a PyTorch/torchvision pair appropriate to CPU/GPU (follow official PyTorch instructions). `python scripts/benchmark.py doctor` checks package versions; benchmark execution verifies actual imports and official pretrained model weights. Do not modify core environment automatically.

Images accepted: PNG files or identical recursive relative paths of PNGs in each directory; exact viewport dimensions enforced; auto-resizing is forbidden. `--crop x,y,width,height` applies the **identical** non-UI ROI to each frame. Fully transparent RGBA screenshots rejected. `--device cpu|cuda` defaults to CPU. `--out results.json` is optional; never place diagnostics in the source game's files unless explicitly requested.

## Interpretation
- `distance`: single pair or mean LPIPS distance. **Lower** = more visually similar. No valid artistic improvement percentage from this comparison.
- `gain`: `100 * (mean_before_distance − mean_after_distance) / mean_before_distance`; strictly **relative reduction in distance to an approved visual reference**, may be negative. With zero baseline, percentage is undefined (`null`). Neither 100% coverage of block IDs nor reduced LPIPS means “game graphics improved by X%.”
- A reference-free aesthetic preference, original Unity content fidelity, animation temporal quality, scene consistency, and perceptual preference are not calculable from LPIPS alone. The user may approve an A/B preference evaluation separately.
- Record model, version, source PNG hashes, viewport/crop, timestamps from original capture protocol (if available), frame count; avoid arbitrary mismatched screenshots.

## Safety / release gates
Original BLOCKWILD Windows ZIP, native gameplay, author's art, 95 material IDs, HTML v9/v10 remain immutable. No protected `meta6` writes, no unauthorized distribution of Unity assets or copyrighted weights. No public game URL or visual PASS unless browser frames and runtime were genuinely verified. Follow animated-world-guard, source identity and licensing rules. Source license: see `references/LPIPS_UPSTREAM.md`.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ
ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ. 1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта.

# ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, все игры и все скиллы, 02.12.2026)

Решение владельца 02.12.2026 (ASCII-версия «Острова сумерек»): «Когда включается карта, объекты обозначены примитивными квадратиками. Такого быть никогда не должно. Нельзя использовать примитивы. Объекты на карте нужно обозначать похожими на эти объекты значками». И в тот же день: «Нужно, чтобы промпт искал примитивные решения в игре и заменял на классные, интересные, графичные».

## Правило

1. **Запрещены примитивы** вместо настоящих объектов — в мире, на карте, на мини-карте и в интерфейсе. Это квадраты, прямоугольники, кубы-, круги- и шары-заглушки, плоские одноцветные полоски (здоровье, комбо, прогресс), простые кнопки и рамки без рисунка, плоские вспышки и эффекты, одноцветные частицы, пустые фоны, резкие появления без анимации.
2. **Карта и мини-карта:** каждый объект (герой, враги, дома, деревья, сундуки, предметы, цели, порталы, вода) обозначается **узнаваемым значком, похожим на сам объект**: силуэтом или маленькой пиктограммой из ассетов игры. В ASCII-версиях значок — узнаваемый символ объекта, а не квадрат.
3. **Сам ищи примитивы.** При каждой работе с игрой пройди все экраны (старт, игра, бой, карта, меню, финал) и составь список примитивных решений. Каждое замени на классное, интересное, графичное решение в стиле этой игры: рисованные значки и пиктограммы, полоски из рисованных элементов (сердца, руны, звенья), живые анимированные эффекты со свечением и частицами, кнопки с рисунком и откликом на нажатие.
4. **Только из своего.** Замены собираются из ассетов и кода, которые уже есть в игре (правило переиспользования из AGENTS.md). Эталон не ломать: замена кладётся слоем поверх (правило НЕ ЛОМАТЬ РАБОЧЕЕ), лишняя нагрузка на телефон запрещена (ТЕЛЕФОН БЕЗ ТОРМОЗОВ).
5. **Бот-проверка перед выдачей:** бот открывает все экраны и карту и ищет одноцветные квадраты, прямоугольники, круги и плоские полоски без рисунка, а также меши-заглушки (BoxGeometry, PlaneGeometry, SphereGeometry одного цвета без текстуры) на месте настоящих объектов. Найден хоть один — исправь сам, потом выдавай. «Нашёл примитив» без исправления — не отчёт.
6. **Список «было → стало»** сохраняется в прогрессе проекта (PROGRESS.json или журнал игры). Владельцу показываются картинки «было → стало».
7. **Скиллы:** это правило дословно входит в инструкции каждого скилла владельца (ChatGPT и mpaykin1/skills).

## ЗАКРЕПЛЁННЫЙ ЭКРАН

ЗАКРЕПЛЁННЫЙ ЭКРАН. На телефоне страница, canvas, HUD и кнопки игры жёстко неподвижны: ничего не тянется, не прокручивается, не прыгает, не масштабируется, нет резинового отскока и белых полос — ни от джойстика, ни от двух пальцев, ни от поворота телефона. 3D-камера при этом плавно сопровождает героя; джойстик двигает только героя. Перед выдачей бот 20+ секунд двигает джойстик на iPhone (WebKit) и Android (Chromium) эмуляторах и проверяет: scrollX=scrollY=0, размер и положение canvas и кнопок не изменились ни на пиксель, нет залипших касаний. Провал — исправь сам, потом выдавай. Полный текст: https://github.com/mpaykin1/meta6/blob/main/fix.md (камера — по graf.md §26).
