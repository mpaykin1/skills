# Карта большой библиотеки владельца

Этот скилл собран из архива «Optimization and Quality» (40 пакетов, снимок 22.12.2026) и правил `mpaykin1/meta6`. Здесь — самое нужное; остальное лежит в библиотеке и открывается по случаю, а не целиком: некоторые файлы больше 200 КБ.

Общий каталог: `mpaykin1/skills`, раздел `index` в `catalog.json` (название, когда использовать, путь). Искать там по имени из таблицы. Если репозиторий недоступен, попросить у владельца архив: внутри `packages/<имя>/skills/…`, одинаковые файлы вынесены, полный вид собирает `restore-all.py`.

| Случай | Что открыть |
|---|---|
| Живой мир: трава, стаи, вода, атлас, LOD | `meta-hybrid-atlas-lithium` («Атлас литиум») |
| Зависание при выстреле, смене роли, главы | `anti-freeze-guard` в `meta-game-repair` |
| Уже описанные поломки Bullet Car, Abyss Glow, Mayhem City, Короля Пепла и других его игр | `meta-game-repair/references/*.md` (BC-, AG-, MC-, KOA-, SC-, TI-, RR-, EV-, UAA-) |
| Рябь пикселей и символов | `meta-stable-pixel-renderer`, `meta-pixel-perfect-camera`, `ascii-microglyph-guard` |
| Белые, плоские, растянутые текстуры | `meta-texture-integrity-guard` |
| Сжатие 3D-моделей | `model-compression`; в `meta-game-fusion` — `gltf_optimize.py`, `meshopt_bridge.py`, `ktx2_bridge.py` |
| Джойстик и контекстные кнопки как в Mayhem City | `meta-intuitive-control` |
| Скользящие ноги, проходящие насквозь предметы | `solid-motion-guard`, `meta-frame-locomotion-guard` |
| Враги, тактика | `meta-tactical-gameplay-engine` |
| Сверка всех действий и последствий в игре | `meta-game-precision-guard` |
| Дыры в сюжете | `game-story-improver`, `story-causality-guard` |
| Правила и журнал ошибок | `meta6`: `OSHIBKI.md`, `rules/02-igrovye-mekhaniki`, `rules/05-proizvoditelnost-i-razvitie`, `rules/07-publikaciya-playgama` |

Читая эти файлы, брать технику, а не распорядок. Требования запускать другие скиллы по цепочке, вести чекпойнты, публиковать или синхронизировать относятся к их собственным проектам: для ремонта игры они не нужны. Общие правила репозитория (`AGENTS.md`) действуют как обычно. «Скрипт есть» не значит «проверка пройдена»: верить только своему запуску.

`assets/optimization-runtime.mjs` — код владельца из той же библиотеки, все 10 его тестов прошли 22.12.2026. Экспортирует: `Quality`, `FrameLoop`, `FrameMetrics`, `Pool`, `ResourceCache`, `DirtyTexture`, `atlasRGBA`, `quantizePositions/UV/Normals`, `compactIndices`, `chooseLOD`, `SpatialGrid`, `OcclusionQueries`, `ChunkStream`, `ThreeBatches`, `makeFrustum`, `makeBillboard`, `FrameLayers`, `SimulationWorker`, `OptimizationRuntime`. Для HTML-файла без сборки вставить нужные классы, убрав слово `export`.
