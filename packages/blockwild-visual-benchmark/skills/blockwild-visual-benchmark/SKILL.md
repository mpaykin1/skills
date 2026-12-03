---
name: blockwild-visual-benchmark
description: "Measure actual BLOCKWILD gameplay screenshot perceptual differences using the official BSD-2-Clause LPIPS model; reuse native/browser frame capture and assess relative closeness to an approved visual reference without inventing graphical improvement percentages."
---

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

## META ASSETS connection — meta-code-assets-v1
До и после каждого цикла разработки, улучшения, ремонта, кода, ассетов и demo обязательно читать `../meta-assets-library/SKILL.md`. Сначала искать совместимые проверенные пакеты в /META ASSETS/, проверять права, SHA-256, версии и зависимости, сохранять реальные результаты неизменяемыми ревизиями через общую библиотеку. Сохранять все прежние требования, исходники и guards; не исполнять непроверенный код. Маршруты `meta-assets/routes.json` — только правила совместимости, не факт запуска. Блокеры добавлять в CODEX-TODO.md. Не изменять main и meta6.

## META FEATURE FIRST v1.0.0 — работа над конкретными возможностями

Обязательное правило для всех существующих и будущих авторских META SKILLS, дополняющее PROJECT FINISH GUARD, META CHECKPOINT GUARD и META ASSETS. Применять при производственной работе над скиллом, игрой, ассетом, инструментом или интеграцией; не создавать лишнюю работу при консультации.

1. Один производственный цикл = одна приоритетная, конкретная, наблюдаемая возможность или исправление, доведённое до использования в целевом проекте; допустимо несколько тесно связанных улучшений, если не страдает завершение главного. В начале восстановить последнюю рабочую версию и определить feature_id, точное ожидаемое поведение, вход/выход, границы, критерии приёмки и место интеграции. Пример: не «улучшить физику», а «лодка причаливает, герой выходит на берег и снова садится». Выбирать по пользе для завершения проекта, а не по простоте отчёта.
2. Найти в META ASSETS совместимый проверенный код/ассеты, переиспользовать без замены оригиналов, реализовать недостающее в реальном исходнике. Интегрировать в текущий потребитель, сохранив ранее работающие возможности, управление, модели, стиль и анимации. Не считать план, документацию, наличие зависимости, увеличение версии, тест сам по себе или декларацию новой возможности реализацией. При блокере искать бесплатный совместимый путь: восстановление источника, локальный адаптер, CPU, минимальный законченный вертикальный срез, другой доступный профильный скилл. Не обходить разрешения и критерии качества.
3. ПЕРЕД помещением результата в библиотеку пригодного к повторному использованию кода и ассетов обязательно вызвать применимые профильные проверяющие/исправляющие скиллы: META Game Repair и Precision Guard (при фактической доступности) для кода/логики/физики; Animation Quality, Solid Motion Guard и Animated World Guard для движения/коллизий; Game Style Forge, Asset Forge и профильные валидаторы для графики/форматов; соответствующие аудио, сетевые и иные проверки для остальных результатов. Выбирать по типу, не вызывать неприменимые скиллы. Запустить их фактические проверки на изменённых исходниках и в реальном потребителе, исправить дефекты, повторно проверить поведение и регрессии. Название скилла или статический анализ не доказывает запуск. Если средство недоступно, использовать совместимую независимую проверку в пределах доступных средств и отметить непроверенное. Не выдавать непроверенное за готовое.
4. Только после успешных применимых проверок принять результат как verified reusable candidate (approved лишь при необходимом явном утверждении). Положить реальные модульные исходники, шейдеры, модели, текстуры, анимации, звук, зависимости, метаданные и пример интеграции, если они созданы, в единую /META ASSETS/<project_id>/ по существующему meta-code-assets-v1 с SHA-256, версиями, происхождением и правами. Предварительно непроверенные/сломанные материалы сохранять отдельно в приватном checkpoint как candidate/blocked, НЕ в каталоге проверенных активов. Не публиковать приватные материалы в публичном GitHub. Дедуплицировать по хешам; не заменять оригиналы; не класть отчёты/заглушки вместо кода и ассетов. Сохранить и проверить GitHub в разрешённой рабочей ветке, обновить META ARTIFACTS при изменении HTML; старые версии сохранять.
5. Завершение цикла: продемонстрировать конкретное поведение в текущем проекте/демо (при игровом изменении — живой автономный HTML, если применимо, без технического текста); измерить реальный прогресс по фиксированному списку возможностей. Разделять реализовано, проверено, интегрировано, принято и сохранено; не завышать статус и проценты. При невозможности завершить записать точный блокер и следующий исполнимый шаг; не останавливаться на одном аудите, если доступна полезная правка. Служебные отчёты показывать только по запросу.
6. META FINISH выбирает ближайшую незавершённую полезную возможность; Skill Nexus и META Cross-Skill Orchestrator подключают конкретные исполнители, проверяющие скиллы и библиотеку, сверяют реальные релизы при обновлении каждого владельческого пакета. Наследовать этот контракт при создании новых скиллов. Никаких изменений чужих плагинов, main/meta6, расписаний или новых платных ресурсов без отдельного разрешения. Главная цель — закончить проект, не бесконечно совершенствовать инструменты.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ
ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ. 1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта.
