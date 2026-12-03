# Доска задач ремонта скилов — 2026-12-03 06:34 UTC

Обновляется сама (сторож board.yml: каждые 30 минут и после каждого слияния). Как брать задачу — промпт в [PROMPT_REMONT.md](PROMPT_REMONT.md).

СВОБОДНА: 82 · БРОШЕНА: 0 · В РАБОТЕ: 24 · ГОТОВО: 0

| ID | статус | пакет | что сделать | ветка / PR |
|---|---|---|---|---|
| `cin-balcony-people` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/balcony-people.mjs (+ свои ассеты в runtime/look/balcony-people/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'balcony-people' в LOOK=[…], коллаж в PR. 2–3 жителя на балконах с медленным idle (облокотился на перила, курит — огонёк сигареты, смотрит вниз). Дыхание и микродвижения, свет из окна за спиной. | — |
| `cin-bloom` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/bloom.mjs (+ свои ассеты в runtime/look/bloom/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'bloom' в LOOK=[…], коллаж в PR. Ореолы только у источников: selective bloom по emissive (высокий порог), не общее свечение кадра. Через ctx.addPass, разрешение 0.5 на телефоне. | — |
| `cin-camera` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/camera.mjs (+ свои ассеты в runtime/look/camera/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'camera' в LOOK=[…], коллаж в PR. Кинокамера через ctx.look.cameraOverride: медленный боковой dolly вдоль балконов, иногда плавный наезд из комнаты (shared.interior) через окно на улицу, лёгкое «дыхание» камеры. Управление игрока (стрелки, свайп) остаётся главным: автопроезд только когда игрок ничего не трогает 6 с. Без рывков, сквозь стены не проходит. | — |
| `cin-clean-screen` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/clean-screen.mjs (+ свои ассеты в runtime/look/clean-screen/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'clean-screen' в LOOK=[…], коллаж в PR. ЧИСТЫЙ ЭКРАН (правило meta6): убрать с экрана заголовок «Orbit Street / Техническая сцена», кнопки — только пиктограммы, всё прочее в меню ☰ справа сверху. Эта задача — единственная, кому разрешено править runtime/preview.template.html. Кнопки поверх полос letterbox. | — |
| `cin-darkness` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/darkness.mjs (+ свои ассеты в runtime/look/darkness/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'darkness' в LOOK=[…], коллаж в PR. Темнота как в видео: 60–75% кадра почти чёрные (метрика dark_share в look-check), свет только островами. Приглушить общую заливку (HemisphereLight, emissive фасадов) через ctx.scene, старые файлы не править. | — |
| `cin-dof` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/dof.mjs (+ свои ассеты в runtime/look/dof/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'dof' в LOOK=[…], коллаж в PR. Глубина резкости постэффектом (postprocessing DepthOfFieldEffect через ctx.addPass): резкая только игровая полоса, передний план и дальний город мягкие, яркие точки вдали — кружки боке. На tier 0 выключено. Метрика: sharp_top меньше sharp_mid. | — |
| `cin-fog-layers` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/fog-layers.mjs (+ свои ассеты в runtime/look/fog-layers/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'fog-layers' в LOOK=[…], коллаж в PR. Объёмная дымка между планами: полупрозрачные шейдерные слои с процедурным шумом по глубине и высоте, медленно плывут, синяя вдали, тёплая у ламп. | — |
| `cin-foreground` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/foreground.mjs (+ свои ассеты в runtime/look/foreground/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'foreground' в LOOK=[…], коллаж в PR. Тёмный передний план у камеры: силуэты рамки окна, колонн, перил и листьев почти чёрные, частично перекрывают кадр по краям, медленно покачиваются (листья). Должен размываться модулем dof. | — |
| `cin-grade` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/grade.mjs (+ свои ассеты в runtime/look/grade/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'grade' в LOOK=[…], коллаж в PR. Цветокор кино одним эффектом (order 80): приглушённые чёрные, плёночное зерно, виньетка, слабая хроматическая аберрация по краям, тёплые света / холодные тени; интенсивность медленно «дышит» uniform-ами. | — |
| `cin-interior` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/interior.mjs (+ свои ассеты в runtime/look/interior/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'interior' в LOOK=[…], коллаж в PR. Тёмная комната с одной тёплой лампой у окна, через окно виден город. Для модуля camera опубликовать в ctx.look.shared.interior точку внутри и точку окна. | — |
| `cin-lanterns` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/lanterns.mjs (+ свои ассеты в runtime/look/lanterns/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'lanterns' в LOOK=[…], коллаж в PR. Красные бумажные фонарики и полоски тёплых ламп под навесами и на балконах: emissive, лёгкое покачивание, максимум 2 новых PointLight. Добавить их в ctx.look.shared.lights. | — |
| `cin-light-cones` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/light-cones.mjs (+ свои ассеты в runtime/look/light-cones/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'light-cones' в LOOK=[…], коллаж в PR. Конусы света от фонарей и ламп (additive, мягкие края, пыль внутри). Позиции ламп опубликовать в ctx.look.shared.lights = [{position:[x,y,z],color,radius}] для дождя. | — |
| `cin-neon` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/neon.mjs (+ свои ассеты в runtime/look/neon/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'neon' в LOOK=[…], коллаж в PR. Свои неоновые вывески (свои слова и иероглифы, не с видео) на фасадах и в глубине: canvas-текстуры, emissive, мерцают по одной в разное время, иногда «дрожит» буква. | — |
| `cin-pedestrians` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/pedestrians.mjs (+ свои ассеты в runtime/look/pedestrians/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'pedestrians' в LOOK=[…], коллаж в PR. Силуэты прохожих на улице, часть с зонтами, разная скорость и направление, шаг по пройденному расстоянию без скольжения; на них падает цветной свет вывесок. Свои модели/спрайты, не примитивные кубы. | — |
| `cin-phone-perf` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/phone-perf.mjs (+ свои ассеты в runtime/look/phone-perf/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'phone-perf' в LOOK=[…], коллаж в PR. Телефон без тормозов: замерить FPS в 390×844 со всеми слитыми модулями, на слабом tier постэффекты 70–80% разрешения, лишние PointLight убрать, невидимое не считать. Модуль perf.mjs читает ctx.look.passes и опускает качество при просадке. Брать последней волной. | — |
| `cin-plants` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/plants.mjs (+ свои ассеты в runtime/look/plants/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'plants' в LOOK=[…], коллаж в PR. Жилая зелень: висящие и ползущие растения, горшки на перилах, асимметрично. Переиспользовать атлас листвы terrace-architecture (balcony-foliage.png). Листья мягко качает ветер с задержкой по слоям. | — |
| `cin-props` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/props.mjs (+ свои ассеты в runtime/look/props/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'props' в LOOK=[…], коллаж в PR. Захламлённость: кондиционеры, трубы, провода между домами, бельё на верёвках, коробки, навесы — instanced, асимметрично, ни одного голого фасада. Провода и бельё слегка качаются. | — |
| `cin-rain-lit` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/rain-lit.mjs (+ свои ассеты в runtime/look/rain-lit/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'rain-lit' в LOOK=[…], коллаж в PR. 3D-дождь Points вместо старого 2D (ctx.look.hideRain = true): в темноте почти не виден, ярко вспыхивает рядом с источниками из ctx.look.shared.lights и перед неоном. Бюджет: 800 / 1500 / 2500 капель по tier. | — |
| `cin-release` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. ПОСЛЕДНЯЯ задача, брать только когда все остальные cin-* ГОТОВО: собрать cinematic.html и demo.html (npm run build), прогнать look-check, коллаж 12 кадров, таблица «приём | есть да/нет | кадр», размер сборки в КБ. PR из lab/cinematic-look в main. | — |
| `cin-skill-md` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. SKILL.md скилла (cinematic-2d-worlds/skills/cinematic-2d-worlds/SKILL.md): первым разделом «LOOK TARGET — 12 приёмов» (список из runtime/look/README.md и модулей), все охранные правила (ORCHESTRATOR, FINISH GUARD, FEATURE FIRST, FINAL RELEASE…) перенести без потерь в GUARDS.md рядом, в SKILL.md одна ссылка. Файл модуля не нужен — доказательство: diff, что ни одна строка правил не потеряна. | — |
| `cin-skyline` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/skyline.mjs (+ свои ассеты в runtime/look/skyline/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'skyline' в LOOK=[…], коллаж в PR. Дальний город за улицей: сотни маленьких светящихся окон и своих неоновых вывесок в синей дымке, в несколько слоёв глубины, параллакс от реального Z. InstancedMesh, тёплые и холодные окна, часть окон медленно гаснет/зажигается. | — |
| `cin-splashes` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/splashes.mjs (+ свои ассеты в runtime/look/splashes/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'splashes' в LOOK=[…], коллаж в PR. Брызги дождя на земле и перилах: короткие кольца/искры на поверхности, видны только в свете, разная фаза. | — |
| `cin-wet-street` | СВОБОДНА | cinematic-2d-worlds | БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/wet-street.mjs (+ свои ассеты в runtime/look/wet-street/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'wet-street' в LOOK=[…], коллаж в PR. Мокрая улица: вытянутые по вертикали размытые отражения вывесок и ламп в лужах, рябь от капель. Переиспользовать идею runtime/wet-street.mjs, файл не менять. | — |
| `r03-novye-pakety` | СВОБОДНА | (все) | Найти все авторские плагины ChatGPT, которых нет на GitHub. Для КАЖДОГО добавить в tools/tasks_extra.json отдельную задачу new-<имя> («выложить пакет <имя> целиком по П1–П10»). Сам пакеты не выкладывать — это делают другие чаты. | — |
| `r06-uluchshatel` | СВОБОДНА | (Улучшатель игр и сюжета) | Довести и слить PR #111: недостающие файлы, автопроверки; одна настоящая правка сюжета на копии игры с проверкой результата. | — |
| `r07-music-parity` | СВОБОДНА | music-skill | Сравнить с последним релизом Music в ChatGPT, выложить недостающее, проверить MIDI/MusicXML/WAV реальным запуском. | — |
| `r08-repair-sync` | СВОБОДНА | meta-github-skill-repair | Выложить актуальный релиз Repair из ChatGPT (1.1.2+) и проверить его скрипты. | — |
| `run-animation-quality` | СВОБОДНА | animation-quality | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/animation-quality/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-blender-model-animation-enhancer` | СВОБОДНА | blender-model-animation-enhancer | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/blender-model-animation-enhancer/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-blockwild-evolution` | СВОБОДНА | blockwild-evolution | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/blockwild-evolution/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-blockwild-visual-benchmark` | СВОБОДНА | blockwild-visual-benchmark | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/blockwild-visual-benchmark/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-casual-game-studio` | СВОБОДНА | casual-game-studio | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/casual-game-studio/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-cinematic-scene-director` | СВОБОДНА | cinematic-scene-director | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/cinematic-scene-director/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-fantasy-weapon-gif` | СВОБОДНА | fantasy-weapon-gif | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/fantasy-weapon-gif/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-game-style-forge` | СВОБОДНА | game-style-forge | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/game-style-forge/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-ghost-gif-interior` | СВОБОДНА | ghost-gif-interior | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/ghost-gif-interior/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-gif-asset-animator` | СВОБОДНА | gif-asset-animator | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/gif-asset-animator/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-gif-outside` | СВОБОДНА | gif-outside | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/gif-outside/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-gif-space` | СВОБОДНА | gif-space | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/gif-space/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-godot-game-to-html` | СВОБОДНА | godot-game-to-html | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/godot-game-to-html/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-grange` | СВОБОДНА | grange | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/grange/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-hand-drawn-cartoon-engine` | СВОБОДНА | hand-drawn-cartoon-engine | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/hand-drawn-cartoon-engine/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-hero-animator` | СВОБОДНА | hero-animator | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/hero-animator/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-living-image-animator` | СВОБОДНА | living-image-animator | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/living-image-animator/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-location-photo-to-3d` | СВОБОДНА | location-photo-to-3d | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/location-photo-to-3d/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-meta-game-fusion` | СВОБОДНА | meta-game-fusion | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/meta-game-fusion/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-meta-game-precision-guard` | СВОБОДНА | meta-game-precision-guard | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/meta-game-precision-guard/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-meta-games-catalog-updater` | СВОБОДНА | meta-games-catalog-updater | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/meta-games-catalog-updater/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-meta-github-skill-repair` | СВОБОДНА | meta-github-skill-repair | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/meta-github-skill-repair/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-meta-multiplayer-nexus` | СВОБОДНА | meta-multiplayer-nexus | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/meta-multiplayer-nexus/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-monster-anatomy-3d` | СВОБОДНА | monster-anatomy-3d | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/monster-anatomy-3d/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-music-skill` | СВОБОДНА | music-skill | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/music-skill/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-png-living-3d-city` | СВОБОДНА | png-living-3d-city | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/png-living-3d-city/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-seo-site-engineer` | СВОБОДНА | seo-site-engineer | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/seo-site-engineer/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-skill-synergy-manager` | СВОБОДНА | skill-synergy-manager | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/skill-synergy-manager/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-sprite-stacking-cover-pack` | СВОБОДНА | sprite-stacking-cover-pack | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/sprite-stacking-cover-pack/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-sprite-stacking-grunge` | СВОБОДНА | sprite-stacking-grunge | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/sprite-stacking-grunge/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-voxel-atmosphere-engine` | СВОБОДНА | voxel-atmosphere-engine | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/voxel-atmosphere-engine/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `run-voxel-game-creator` | СВОБОДНА | voxel-game-creator | Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/voxel-game-creator/STATUS.md: что проверено, команда, результат, ссылка на прогон. | — |
| `s3-godot-game-to-html` | СВОБОДНА | godot-game-to-html | исправить шапку SKILL.md (name, description до 1024 знаков, без < >) | — |
| `s4-casual-game-studio-skills-casual-game-studio-templates` | СВОБОДНА | casual-game-studio | выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а) | — |
| `s4-game-style-forge-skills-game-style-forge-templates` | СВОБОДНА | game-style-forge | выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а) | — |
| `s4-hero-animator-skills-hero-animator-runtime` | СВОБОДНА | hero-animator | выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а) | — |
| `s4-meta-game-fusion-skills-meta-game-fusion-templates` | СВОБОДНА | meta-game-fusion | выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а) | — |
| `s4-voxel-atmosphere-engine-examples-playable` | СВОБОДНА | voxel-atmosphere-engine | выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а) | — |
| `s4-voxel-atmosphere-engine-examples-playable-fx` | СВОБОДНА | voxel-atmosphere-engine | выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а) | — |
| `s5-animation-quality-skills-gltf-quality-gate` | СВОБОДНА | animation-quality | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | — |
| `s5-blender-model-animation-enhancer-skills-blender-model-ani` | СВОБОДНА | blender-model-animation-enhancer | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | — |
| `s5-godot-game-to-html-skills-open3d-source-volume` | СВОБОДНА | godot-game-to-html | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | — |
| `s5-godot-game-to-html-skills-sprite-in-the-round-bridge` | СВОБОДНА | godot-game-to-html | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | — |
| `s5-grange-skills-grange` | СВОБОДНА | grange | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | — |
| `s5-living-image-animator-skills-sprite-in-the-round` | СВОБОДНА | living-image-animator | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | — |
| `s9-oidn-cpu` | СВОБОДНА | (общий подскил) | свести общий подскил «oidn-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | — |
| `s9-oiio-cpu` | СВОБОДНА | (общий подскил) | свести общий подскил «oiio-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | — |
| `s9-openexr-cpu` | СВОБОДНА | (общий подскил) | свести общий подскил «openexr-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | — |
| `s9-opensubdiv-hybrid` | СВОБОДНА | (общий подскил) | свести общий подскил «opensubdiv-hybrid» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | — |
| `s9-openvdb-fire` | СВОБОДНА | (общий подскил) | свести общий подскил «openvdb-fire» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | — |
| `s9-openvkl-cpu` | СВОБОДНА | (общий подскил) | свести общий подскил «openvkl-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | — |
| `s9-osl-cpu-materials` | СВОБОДНА | (общий подскил) | свести общий подскил «osl-cpu-materials» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | — |
| `s9-rigify-hybrid` | СВОБОДНА | (общий подскил) | свести общий подскил «rigify-hybrid» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | — |
| `s9-rokoko-retarget` | СВОБОДНА | (общий подскил) | свести общий подскил «rokoko-retarget» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | — |
| `s9-sprite-stacking-priority` | СВОБОДНА | (общий подскил) | свести общий подскил «sprite-stacking-priority» к одной версии во всех 2 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | — |
| `s4-voxel-atmosphere-engine-skills-voxel-atmosphere-engine-te` | В РАБОТЕ | voxel-atmosphere-engine | выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а) | work/s4-voxel-atmosphere-engine-skills-voxel-atmosphere-engine-te PR #147 |
| `s5-living-image-animator-skills-sprite-stacking-3d` | В РАБОТЕ | living-image-animator | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | work/s5-living-image-animator-skills-sprite-stacking-3d PR #138 |
| `s5-living-image-animator-skills-sprite-stacking-priority` | В РАБОТЕ | living-image-animator | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | work/s5-living-image-animator-skills-sprite-stacking-priority PR #140 |
| `s5-living-image-animator-skills-spritestack2d-godot` | В РАБОТЕ | living-image-animator | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | work/s5-living-image-animator-skills-spritestack2d-godot PR #139 |
| `s5-meta-game-fusion-skills-meta-game-fusion` | В РАБОТЕ | meta-game-fusion | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | work/s5-meta-game-fusion-skills-meta-game-fusion PR #142 |
| `s5-meta-game-fusion-skills-sprite-stacking-primary` | В РАБОТЕ | meta-game-fusion | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | work/s5-meta-game-fusion-skills-sprite-stacking-primary PR #141 |
| `s5-monster-anatomy-3d-skills-monster-anatomy-3d` | В РАБОТЕ | monster-anatomy-3d | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | work/s5-monster-anatomy-3d-skills-monster-anatomy-3d PR #146 |
| `s5-voxel-atmosphere-engine-skills-voxel-atmosphere-engine` | В РАБОТЕ | voxel-atmosphere-engine | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | work/s5-voxel-atmosphere-engine-skills-voxel-atmosphere-engine PR #145 |
| `s5-voxel-game-creator-skills-voxel-game-creator` | В РАБОТЕ | voxel-game-creator | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | work/s5-voxel-game-creator-skills-voxel-game-creator PR #161 |
| `s5-voxel-game-creator-skills-voxel-game-creator-minecraft` | В РАБОТЕ | voxel-game-creator | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | work/s5-voxel-game-creator-skills-voxel-game-creator-minecraft PR #143 |
| `s5-voxel-game-creator-skills-voxel-game-creator-postfx` | В РАБОТЕ | voxel-game-creator | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | work/s5-voxel-game-creator-skills-voxel-game-creator-postfx PR #148 |
| `s5-voxel-game-creator-skills-voxel-game-creator-recast` | В РАБОТЕ | voxel-game-creator | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | work/s5-voxel-game-creator-skills-voxel-game-creator-recast PR #144 |
| `s5-voxel-game-creator-skills-voxel-game-creator-veloren` | В РАБОТЕ | voxel-game-creator | выложить файлы, которые называет SKILL.md, или исправить ссылку на верную | work/s5-voxel-game-creator-skills-voxel-game-creator-veloren PR #149 |
| `s7-game-style-forge` | В РАБОТЕ | game-style-forge | сделать страницу без сборки (пути ./…) или добавить package.json со scripts.build | work/s7-game-style-forge PR #154 |
| `s9-animated-world-guard` | В РАБОТЕ | (общий подскил) | свести общий подскил «animated-world-guard» к одной версии во всех 7 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | work/s9-animated-world-guard PR #150 |
| `s9-animation-layers-hybrid` | В РАБОТЕ | (общий подскил) | свести общий подскил «animation-layers-hybrid» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | work/s9-animation-layers-hybrid PR #152 |
| `s9-cpu-execution-first` | В РАБОТЕ | (общий подскил) | свести общий подскил «cpu-execution-first» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | work/s9-cpu-execution-first PR #157 |
| `s9-effekseer-combat` | В РАБОТЕ | (общий подскил) | свести общий подскил «effekseer-combat» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | work/s9-effekseer-combat PR #153 |
| `s9-embree-cpu` | В РАБОТЕ | (общий подскил) | свести общий подскил «embree-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | work/s9-embree-cpu PR #151 |
| `s9-freemocap-hybrid` | В РАБОТЕ | (общий подскил) | свести общий подскил «freemocap-hybrid» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | work/s9-freemocap-hybrid PR #155 |
| `s9-mantaflow-fire` | В РАБОТЕ | (общий подскил) | свести общий подскил «mantaflow-fire» к одной версии во всех 3 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | work/s9-mantaflow-fire PR #156 |
| `s9-materialx-cpu` | В РАБОТЕ | (общий подскил) | свести общий подскил «materialx-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | work/s9-materialx-cpu PR #158 |
| `s9-nanovdb-fire` | В РАБОТЕ | (общий подскил) | свести общий подскил «nanovdb-fire» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | work/s9-nanovdb-fire PR #159 |
| `s9-ocio-cpu` | В РАБОТЕ | (общий подскил) | свести общий подскил «ocio-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил) | work/s9-ocio-cpu PR #160 |

## Подробности открытых задач

### `cin-balcony-people` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/balcony-people.mjs (+ свои ассеты в runtime/look/balcony-people/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'balcony-people' в LOOK=[…], коллаж в PR. 2–3 жителя на балконах с медленным idle (облокотился на перила, курит — огонёк сигареты, смотрит вниз). Дыхание и микродвижения, свет из окна за спиной.

### `cin-bloom` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/bloom.mjs (+ свои ассеты в runtime/look/bloom/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'bloom' в LOOK=[…], коллаж в PR. Ореолы только у источников: selective bloom по emissive (высокий порог), не общее свечение кадра. Через ctx.addPass, разрешение 0.5 на телефоне.

### `cin-camera` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/camera.mjs (+ свои ассеты в runtime/look/camera/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'camera' в LOOK=[…], коллаж в PR. Кинокамера через ctx.look.cameraOverride: медленный боковой dolly вдоль балконов, иногда плавный наезд из комнаты (shared.interior) через окно на улицу, лёгкое «дыхание» камеры. Управление игрока (стрелки, свайп) остаётся главным: автопроезд только когда игрок ничего не трогает 6 с. Без рывков, сквозь стены не проходит.

### `cin-clean-screen` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/clean-screen.mjs (+ свои ассеты в runtime/look/clean-screen/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'clean-screen' в LOOK=[…], коллаж в PR. ЧИСТЫЙ ЭКРАН (правило meta6): убрать с экрана заголовок «Orbit Street / Техническая сцена», кнопки — только пиктограммы, всё прочее в меню ☰ справа сверху. Эта задача — единственная, кому разрешено править runtime/preview.template.html. Кнопки поверх полос letterbox.

### `cin-darkness` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/darkness.mjs (+ свои ассеты в runtime/look/darkness/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'darkness' в LOOK=[…], коллаж в PR. Темнота как в видео: 60–75% кадра почти чёрные (метрика dark_share в look-check), свет только островами. Приглушить общую заливку (HemisphereLight, emissive фасадов) через ctx.scene, старые файлы не править.

### `cin-dof` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/dof.mjs (+ свои ассеты в runtime/look/dof/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'dof' в LOOK=[…], коллаж в PR. Глубина резкости постэффектом (postprocessing DepthOfFieldEffect через ctx.addPass): резкая только игровая полоса, передний план и дальний город мягкие, яркие точки вдали — кружки боке. На tier 0 выключено. Метрика: sharp_top меньше sharp_mid.

### `cin-fog-layers` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/fog-layers.mjs (+ свои ассеты в runtime/look/fog-layers/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'fog-layers' в LOOK=[…], коллаж в PR. Объёмная дымка между планами: полупрозрачные шейдерные слои с процедурным шумом по глубине и высоте, медленно плывут, синяя вдали, тёплая у ламп.

### `cin-foreground` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/foreground.mjs (+ свои ассеты в runtime/look/foreground/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'foreground' в LOOK=[…], коллаж в PR. Тёмный передний план у камеры: силуэты рамки окна, колонн, перил и листьев почти чёрные, частично перекрывают кадр по краям, медленно покачиваются (листья). Должен размываться модулем dof.

### `cin-grade` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/grade.mjs (+ свои ассеты в runtime/look/grade/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'grade' в LOOK=[…], коллаж в PR. Цветокор кино одним эффектом (order 80): приглушённые чёрные, плёночное зерно, виньетка, слабая хроматическая аберрация по краям, тёплые света / холодные тени; интенсивность медленно «дышит» uniform-ами.

### `cin-interior` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/interior.mjs (+ свои ассеты в runtime/look/interior/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'interior' в LOOK=[…], коллаж в PR. Тёмная комната с одной тёплой лампой у окна, через окно виден город. Для модуля camera опубликовать в ctx.look.shared.interior точку внутри и точку окна.

### `cin-lanterns` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/lanterns.mjs (+ свои ассеты в runtime/look/lanterns/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'lanterns' в LOOK=[…], коллаж в PR. Красные бумажные фонарики и полоски тёплых ламп под навесами и на балконах: emissive, лёгкое покачивание, максимум 2 новых PointLight. Добавить их в ctx.look.shared.lights.

### `cin-light-cones` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/light-cones.mjs (+ свои ассеты в runtime/look/light-cones/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'light-cones' в LOOK=[…], коллаж в PR. Конусы света от фонарей и ламп (additive, мягкие края, пыль внутри). Позиции ламп опубликовать в ctx.look.shared.lights = [{position:[x,y,z],color,radius}] для дождя.

### `cin-neon` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/neon.mjs (+ свои ассеты в runtime/look/neon/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'neon' в LOOK=[…], коллаж в PR. Свои неоновые вывески (свои слова и иероглифы, не с видео) на фасадах и в глубине: canvas-текстуры, emissive, мерцают по одной в разное время, иногда «дрожит» буква.

### `cin-pedestrians` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/pedestrians.mjs (+ свои ассеты в runtime/look/pedestrians/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'pedestrians' в LOOK=[…], коллаж в PR. Силуэты прохожих на улице, часть с зонтами, разная скорость и направление, шаг по пройденному расстоянию без скольжения; на них падает цветной свет вывесок. Свои модели/спрайты, не примитивные кубы.

### `cin-phone-perf` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/phone-perf.mjs (+ свои ассеты в runtime/look/phone-perf/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'phone-perf' в LOOK=[…], коллаж в PR. Телефон без тормозов: замерить FPS в 390×844 со всеми слитыми модулями, на слабом tier постэффекты 70–80% разрешения, лишние PointLight убрать, невидимое не считать. Модуль perf.mjs читает ctx.look.passes и опускает качество при просадке. Брать последней волной.

### `cin-plants` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/plants.mjs (+ свои ассеты в runtime/look/plants/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'plants' в LOOK=[…], коллаж в PR. Жилая зелень: висящие и ползущие растения, горшки на перилах, асимметрично. Переиспользовать атлас листвы terrace-architecture (balcony-foliage.png). Листья мягко качает ветер с задержкой по слоям.

### `cin-props` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/props.mjs (+ свои ассеты в runtime/look/props/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'props' в LOOK=[…], коллаж в PR. Захламлённость: кондиционеры, трубы, провода между домами, бельё на верёвках, коробки, навесы — instanced, асимметрично, ни одного голого фасада. Провода и бельё слегка качаются.

### `cin-rain-lit` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/rain-lit.mjs (+ свои ассеты в runtime/look/rain-lit/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'rain-lit' в LOOK=[…], коллаж в PR. 3D-дождь Points вместо старого 2D (ctx.look.hideRain = true): в темноте почти не виден, ярко вспыхивает рядом с источниками из ctx.look.shared.lights и перед неоном. Бюджет: 800 / 1500 / 2500 капель по tier.

### `cin-release` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. ПОСЛЕДНЯЯ задача, брать только когда все остальные cin-* ГОТОВО: собрать cinematic.html и demo.html (npm run build), прогнать look-check, коллаж 12 кадров, таблица «приём | есть да/нет | кадр», размер сборки в КБ. PR из lab/cinematic-look в main.

### `cin-skill-md` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. SKILL.md скилла (cinematic-2d-worlds/skills/cinematic-2d-worlds/SKILL.md): первым разделом «LOOK TARGET — 12 приёмов» (список из runtime/look/README.md и модулей), все охранные правила (ORCHESTRATOR, FINISH GUARD, FEATURE FIRST, FINAL RELEASE…) перенести без потерь в GUARDS.md рядом, в SKILL.md одна ссылка. Файл модуля не нужен — доказательство: diff, что ни одна строка правил не потеряна.

### `cin-skyline` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/skyline.mjs (+ свои ассеты в runtime/look/skyline/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'skyline' в LOOK=[…], коллаж в PR. Дальний город за улицей: сотни маленьких светящихся окон и своих неоновых вывесок в синей дымке, в несколько слоёв глубины, параллакс от реального Z. InstancedMesh, тёплые и холодные окна, часть окон медленно гаснет/зажигается.

### `cin-splashes` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/splashes.mjs (+ свои ассеты в runtime/look/splashes/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'splashes' в LOOK=[…], коллаж в PR. Брызги дождя на земле и перилах: короткие кольца/искры на поверхности, видны только в свете, разная фаза.

### `cin-wet-street` — СВОБОДНА
cinematic-2d-worlds: БАЗА: ветка lab/cinematic-look (не main) — ветку work/<ID> делать от неё и PR открывать в неё. Сначала прочитать cinematic-2d-worlds/runtime/look/README.md. Делать ОДИН файл cinematic-2d-worlds/runtime/look/wet-street.mjs (+ свои ассеты в runtime/look/wet-street/). Доказательство: python3 cinematic-2d-worlds/runtime/look-check.py — 0 ошибок, движение, 'wet-street' в LOOK=[…], коллаж в PR. Мокрая улица: вытянутые по вертикали размытые отражения вывесок и ламп в лужах, рябь от капель. Переиспользовать идею runtime/wet-street.mjs, файл не менять.

### `r03-novye-pakety` — СВОБОДНА
(все): Найти все авторские плагины ChatGPT, которых нет на GitHub. Для КАЖДОГО добавить в tools/tasks_extra.json отдельную задачу new-<имя> («выложить пакет <имя> целиком по П1–П10»). Сам пакеты не выкладывать — это делают другие чаты.

### `r06-uluchshatel` — СВОБОДНА
(Улучшатель игр и сюжета): Довести и слить PR #111: недостающие файлы, автопроверки; одна настоящая правка сюжета на копии игры с проверкой результата.

### `r07-music-parity` — СВОБОДНА
music-skill: Сравнить с последним релизом Music в ChatGPT, выложить недостающее, проверить MIDI/MusicXML/WAV реальным запуском.

### `r08-repair-sync` — СВОБОДНА
meta-github-skill-repair: Выложить актуальный релиз Repair из ChatGPT (1.1.2+) и проверить его скрипты.

### `run-animation-quality` — СВОБОДНА
animation-quality: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/animation-quality/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-blender-model-animation-enhancer` — СВОБОДНА
blender-model-animation-enhancer: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/blender-model-animation-enhancer/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-blockwild-evolution` — СВОБОДНА
blockwild-evolution: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/blockwild-evolution/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-blockwild-visual-benchmark` — СВОБОДНА
blockwild-visual-benchmark: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/blockwild-visual-benchmark/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-casual-game-studio` — СВОБОДНА
casual-game-studio: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/casual-game-studio/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-cinematic-scene-director` — СВОБОДНА
cinematic-scene-director: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/cinematic-scene-director/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-fantasy-weapon-gif` — СВОБОДНА
fantasy-weapon-gif: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/fantasy-weapon-gif/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-game-style-forge` — СВОБОДНА
game-style-forge: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/game-style-forge/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-ghost-gif-interior` — СВОБОДНА
ghost-gif-interior: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/ghost-gif-interior/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-gif-asset-animator` — СВОБОДНА
gif-asset-animator: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/gif-asset-animator/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-gif-outside` — СВОБОДНА
gif-outside: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/gif-outside/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-gif-space` — СВОБОДНА
gif-space: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/gif-space/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-godot-game-to-html` — СВОБОДНА
godot-game-to-html: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/godot-game-to-html/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-grange` — СВОБОДНА
grange: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/grange/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-hand-drawn-cartoon-engine` — СВОБОДНА
hand-drawn-cartoon-engine: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/hand-drawn-cartoon-engine/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-hero-animator` — СВОБОДНА
hero-animator: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/hero-animator/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-living-image-animator` — СВОБОДНА
living-image-animator: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/living-image-animator/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-location-photo-to-3d` — СВОБОДНА
location-photo-to-3d: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/location-photo-to-3d/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-meta-game-fusion` — СВОБОДНА
meta-game-fusion: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/meta-game-fusion/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-meta-game-precision-guard` — СВОБОДНА
meta-game-precision-guard: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/meta-game-precision-guard/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-meta-games-catalog-updater` — СВОБОДНА
meta-games-catalog-updater: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/meta-games-catalog-updater/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-meta-github-skill-repair` — СВОБОДНА
meta-github-skill-repair: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/meta-github-skill-repair/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-meta-multiplayer-nexus` — СВОБОДНА
meta-multiplayer-nexus: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/meta-multiplayer-nexus/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-monster-anatomy-3d` — СВОБОДНА
monster-anatomy-3d: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/monster-anatomy-3d/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-music-skill` — СВОБОДНА
music-skill: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/music-skill/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-png-living-3d-city` — СВОБОДНА
png-living-3d-city: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/png-living-3d-city/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-seo-site-engineer` — СВОБОДНА
seo-site-engineer: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/seo-site-engineer/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-skill-synergy-manager` — СВОБОДНА
skill-synergy-manager: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/skill-synergy-manager/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-sprite-stacking-cover-pack` — СВОБОДНА
sprite-stacking-cover-pack: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/sprite-stacking-cover-pack/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-sprite-stacking-grunge` — СВОБОДНА
sprite-stacking-grunge: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/sprite-stacking-grunge/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-voxel-atmosphere-engine` — СВОБОДНА
voxel-atmosphere-engine: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/voxel-atmosphere-engine/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `run-voxel-game-creator` — СВОБОДНА
voxel-game-creator: Проверить реальный запуск: каждое демо открывается в браузере без ошибок консоли и 404, каждый тест/скрипт пакета запускается. Найденное — исправить. Итог записать в packages/voxel-game-creator/STATUS.md: что проверено, команда, результат, ссылка на прогон.

### `s3-godot-game-to-html` — СВОБОДНА
godot-game-to-html: исправить шапку SKILL.md (name, description до 1024 знаков, без < >)
- в description угловые скобки: skills/godot-shader-stacker-bridge/SKILL.md
- в description угловые скобки: skills/open3d-source-volume/SKILL.md

### `s4-casual-game-studio-skills-casual-game-studio-templates` — СВОБОДНА
casual-game-studio: выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а)
- skills/casual-game-studio/templates/pastel-blocks/game.js → нет файла ./models/pastel-scout.vrm
- skills/casual-game-studio/templates/pastel-blocks/model-loader.js → нет файла ./models/pastel-bunny.glb
- skills/casual-game-studio/templates/pastel-blocks/model-loader.js → нет файла ./models/pastel-bunny.meshopt.glb

### `s4-game-style-forge-skills-game-style-forge-templates` — СВОБОДНА
game-style-forge: выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а)
- skills/game-style-forge/templates/depth.js → нет файла ./depth/reference.png
- skills/game-style-forge/templates/depth.js → нет файла ./depth/relative-depth.png
- skills/game-style-forge/templates/depth.js → нет файла ./noise.js
- skills/game-style-forge/templates/main.js → нет файла ./config.json
- skills/game-style-forge/templates/main.js → нет файла ./custom/hero.png
- skills/game-style-forge/templates/main.js → нет файла ./noise.js
- skills/game-style-forge/templates/main.js → нет файла ./noise3D.js

### `s4-hero-animator-skills-hero-animator-runtime` — СВОБОДНА
hero-animator: выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а)
- skills/hero-animator/runtime/gif2game_engine.js → нет файла ./assets/
- skills/hero-animator/runtime/gif2game_engine.js → нет файла ./assets/game.json

### `s4-meta-game-fusion-skills-meta-game-fusion-templates` — СВОБОДНА
meta-game-fusion: выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а)
- skills/meta-game-fusion/templates/rete-workbench/src/main.js → нет файла ./catalog.json
- skills/meta-game-fusion/templates/rete-workbench/src/main.js → нет файла ./graph.json
- skills/meta-game-fusion/templates/rete-workbench/src/main.js → нет файла ./stories/manifest.json

### `s4-voxel-atmosphere-engine-examples-playable` — СВОБОДНА
voxel-atmosphere-engine: выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а)
- examples/playable/game.js → нет файла ./assets/moon_crystals.glb
- examples/playable/game.js → нет файла ./assets/moon_crystals_pixelorama_animated.glb
- examples/playable/game.js → нет файла ./assets/moon_gate.glb
- examples/playable/game.js → нет файла ./assets/moon_gate_pixelorama_animated.glb
- examples/playable/game.js → нет файла ./assets/night_forest.glb

### `s4-voxel-atmosphere-engine-examples-playable-fx` — СВОБОДНА
voxel-atmosphere-engine: выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а)
- examples/playable/fx/asset-loader.js → нет файла ./assets/optimized/manifest.json
- examples/playable/fx/quarks-vfx.js → нет файла ./assets/pixelorama/palette.json
- examples/playable/fx/quarks-vfx.js → нет файла ./assets/pixelorama/sprite_sheet.webp

### `s5-animation-quality-skills-gltf-quality-gate` — СВОБОДНА
animation-quality: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/gltf-quality-gate/SKILL.md называет файл scripts/gltf_gate.py, его нет
- skills/gltf-quality-gate/SKILL.md называет файл scripts/khronos_validate.cjs, его нет

### `s5-blender-model-animation-enhancer-skills-blender-model-ani` — СВОБОДНА
blender-model-animation-enhancer: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/blender-model-animation-enhancer/SKILL.md называет файл vendor/MaterialMaker-SOURCE.md, его нет
- skills/blender-model-animation-enhancer/SKILL.md называет файл vendor/Rigger-SOURCE.md, его нет
- skills/blender-model-animation-enhancer/SKILL.md называет файл vendor/SkinTokens-SOURCE.md, его нет

### `s5-godot-game-to-html-skills-open3d-source-volume` — СВОБОДНА
godot-game-to-html: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/open3d-source-volume/SKILL.md называет файл scripts/stack_from_glb.py, его нет

### `s5-godot-game-to-html-skills-sprite-in-the-round-bridge` — СВОБОДНА
godot-game-to-html: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/sprite-in-the-round-bridge/SKILL.md называет файл scripts/stack.py, его нет

### `s5-grange-skills-grange` — СВОБОДНА
grange: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/grange/SKILL.md называет файл references/car-style.png, его нет
- skills/grange/SKILL.md называет файл vendor/pixelmatch.mjs, его нет

### `s5-living-image-animator-skills-sprite-in-the-round` — СВОБОДНА
living-image-animator: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/sprite-in-the-round/SKILL.md называет файл assets/viewer.html, его нет
- skills/sprite-in-the-round/SKILL.md называет файл scripts/sprite_round_vendor.py, его нет
- skills/sprite-in-the-round/SKILL.md называет файл scripts/stack.py, его нет

### `s9-oidn-cpu` — СВОБОДНА
(общий подскил): свести общий подскил «oidn-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/oidn-cpu/SKILL.md
- blender-model-animation-enhancer/skills/oidn-cpu/SKILL.md
- game-style-forge/skills/oidn-cpu/SKILL.md
- meta-game-fusion/skills/oidn-cpu/SKILL.md

### `s9-oiio-cpu` — СВОБОДНА
(общий подскил): свести общий подскил «oiio-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/oiio-cpu/SKILL.md
- blender-model-animation-enhancer/skills/oiio-cpu/SKILL.md
- game-style-forge/skills/oiio-cpu/SKILL.md
- meta-game-fusion/skills/oiio-cpu/SKILL.md

### `s9-openexr-cpu` — СВОБОДНА
(общий подскил): свести общий подскил «openexr-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/openexr-cpu/SKILL.md
- blender-model-animation-enhancer/skills/openexr-cpu/SKILL.md
- game-style-forge/skills/openexr-cpu/SKILL.md
- meta-game-fusion/skills/openexr-cpu/SKILL.md

### `s9-opensubdiv-hybrid` — СВОБОДНА
(общий подскил): свести общий подскил «opensubdiv-hybrid» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/opensubdiv-hybrid/SKILL.md
- blender-model-animation-enhancer/skills/opensubdiv-hybrid/SKILL.md
- game-style-forge/skills/opensubdiv-hybrid/SKILL.md
- meta-game-fusion/skills/opensubdiv-hybrid/SKILL.md

### `s9-openvdb-fire` — СВОБОДНА
(общий подскил): свести общий подскил «openvdb-fire» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/openvdb-fire/SKILL.md
- blender-model-animation-enhancer/skills/openvdb-fire/SKILL.md
- game-style-forge/skills/openvdb-fire/SKILL.md
- meta-game-fusion/skills/openvdb-fire/SKILL.md

### `s9-openvkl-cpu` — СВОБОДНА
(общий подскил): свести общий подскил «openvkl-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/openvkl-cpu/SKILL.md
- blender-model-animation-enhancer/skills/openvkl-cpu/SKILL.md
- game-style-forge/skills/openvkl-cpu/SKILL.md
- meta-game-fusion/skills/openvkl-cpu/SKILL.md

### `s9-osl-cpu-materials` — СВОБОДНА
(общий подскил): свести общий подскил «osl-cpu-materials» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/osl-cpu-materials/SKILL.md
- blender-model-animation-enhancer/skills/osl-cpu-materials/SKILL.md
- game-style-forge/skills/osl-cpu-materials/SKILL.md
- meta-game-fusion/skills/osl-cpu-materials/SKILL.md

### `s9-rigify-hybrid` — СВОБОДНА
(общий подскил): свести общий подскил «rigify-hybrid» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/rigify-hybrid/SKILL.md
- blender-model-animation-enhancer/skills/rigify-hybrid/SKILL.md
- hero-animator/skills/rigify-hybrid/SKILL.md
- meta-game-fusion/skills/rigify-hybrid/SKILL.md

### `s9-rokoko-retarget` — СВОБОДНА
(общий подскил): свести общий подскил «rokoko-retarget» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/rokoko-retarget/SKILL.md
- blender-model-animation-enhancer/skills/rokoko-retarget/SKILL.md
- hero-animator/skills/rokoko-retarget/SKILL.md
- meta-game-fusion/skills/rokoko-retarget/SKILL.md

### `s9-sprite-stacking-priority` — СВОБОДНА
(общий подскил): свести общий подскил «sprite-stacking-priority» к одной версии во всех 2 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- godot-game-to-html/skills/sprite-stacking-priority/SKILL.md
- living-image-animator/skills/sprite-stacking-priority/SKILL.md

### `s4-voxel-atmosphere-engine-skills-voxel-atmosphere-engine-te` — В РАБОТЕ
voxel-atmosphere-engine: выложить файлы, на которые ссылается код (картинки и модели — через мост base64, П1а)
- skills/voxel-atmosphere-engine/templates/embergrove/fx/asset-loader.js → нет файла ./assets/optimized/manifest.json
- skills/voxel-atmosphere-engine/templates/embergrove/fx/quarks-vfx.js → нет файла ./assets/pixelorama/palette.json
- skills/voxel-atmosphere-engine/templates/embergrove/fx/quarks-vfx.js → нет файла ./assets/pixelorama/sprite_sheet.webp
- skills/voxel-atmosphere-engine/templates/embergrove/game.js → нет файла ./assets/moon_crystals.glb
- skills/voxel-atmosphere-engine/templates/embergrove/game.js → нет файла ./assets/moon_crystals_pixelorama_animated.glb
- skills/voxel-atmosphere-engine/templates/embergrove/game.js → нет файла ./assets/moon_gate.glb
- skills/voxel-atmosphere-engine/templates/embergrove/game.js → нет файла ./assets/moon_gate_pixelorama_animated.glb
- skills/voxel-atmosphere-engine/templates/embergrove/game.js → нет файла ./assets/night_forest.glb

### `s5-living-image-animator-skills-sprite-stacking-3d` — В РАБОТЕ
living-image-animator: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/sprite-stacking-3d/SKILL.md называет файл scripts/sprite_stack_delivery.py, его нет

### `s5-living-image-animator-skills-sprite-stacking-priority` — В РАБОТЕ
living-image-animator: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/sprite-stacking-priority/SKILL.md называет файл scripts/sprite_stacking_bridge.py, его нет
- skills/sprite-stacking-priority/SKILL.md называет файл scripts/sprite_stacking_delivery.py, его нет
- skills/sprite-stacking-priority/SKILL.md называет файл scripts/sprite_stacking_slicer.py, его нет

### `s5-living-image-animator-skills-spritestack2d-godot` — В РАБОТЕ
living-image-animator: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/spritestack2d-godot/SKILL.md называет файл scripts/spritestack2d_delivery.py, его нет

### `s5-meta-game-fusion-skills-meta-game-fusion` — В РАБОТЕ
meta-game-fusion: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/meta-game-fusion/SKILL.md называет файл scripts/stage-ktx2.mjs, его нет
- skills/meta-game-fusion/SKILL.md называет файл scripts/validate-assets.mjs, его нет
- skills/meta-game-fusion/SKILL.md называет файл scripts/verify-audio.mjs, его нет

### `s5-meta-game-fusion-skills-sprite-stacking-primary` — В РАБОТЕ
meta-game-fusion: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/sprite-stacking-primary/SKILL.md называет файл scripts/glb_to_sprite_stack.py, его нет
- skills/sprite-stacking-primary/SKILL.md называет файл scripts/sprite_stack_bridge.py, его нет

### `s5-monster-anatomy-3d-skills-monster-anatomy-3d` — В РАБОТЕ
monster-anatomy-3d: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/monster-anatomy-3d/SKILL.md называет файл scripts/skintokens_infer.py, его нет
- skills/monster-anatomy-3d/SKILL.md называет файл vendor/InstantMeshes-UPSTREAM-LICENSE.txt, его нет
- skills/monster-anatomy-3d/SKILL.md называет файл vendor/OpenMocap-SOURCE.md, его нет
- skills/monster-anatomy-3d/SKILL.md называет файл vendor/glTF-Validator-SOURCE.md, его нет

### `s5-voxel-atmosphere-engine-skills-voxel-atmosphere-engine` — В РАБОТЕ
voxel-atmosphere-engine: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/voxel-atmosphere-engine/SKILL.md называет файл assets/moon_crystals.glb, его нет
- skills/voxel-atmosphere-engine/SKILL.md называет файл assets/moon_gate.glb, его нет
- skills/voxel-atmosphere-engine/SKILL.md называет файл assets/night_forest.glb, его нет
- skills/voxel-atmosphere-engine/SKILL.md называет файл assets/optimized/manifest.json, его нет

### `s5-voxel-game-creator-skills-voxel-game-creator` — В РАБОТЕ
voxel-game-creator: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/voxel-game-creator/SKILL.md называет файл examples/blockbench-assets/voxel-lantern.glb, его нет

### `s5-voxel-game-creator-skills-voxel-game-creator-minecraft` — В РАБОТЕ
voxel-game-creator: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/voxel-game-creator-minecraft/SKILL.md называет файл references/MINECRAFT-W-LICENSE.txt, его нет

### `s5-voxel-game-creator-skills-voxel-game-creator-postfx` — В РАБОТЕ
voxel-game-creator: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/voxel-game-creator-postfx/SKILL.md называет файл references/POSTPROCESSING-LICENSE.txt, его нет
- skills/voxel-game-creator-postfx/SKILL.md называет файл scripts/download_postprocessing.py, его нет

### `s5-voxel-game-creator-skills-voxel-game-creator-recast` — В РАБОТЕ
voxel-game-creator: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/voxel-game-creator-recast/SKILL.md называет файл references/RECAST-NAVIGATION-LICENSE.txt, его нет

### `s5-voxel-game-creator-skills-voxel-game-creator-veloren` — В РАБОТЕ
voxel-game-creator: выложить файлы, которые называет SKILL.md, или исправить ссылку на верную
- skills/voxel-game-creator-veloren/SKILL.md называет файл assets/credits.ron, его нет
- skills/voxel-game-creator-veloren/SKILL.md называет файл references/living-world-enforcement.md, его нет
- skills/voxel-game-creator-veloren/SKILL.md называет файл scripts/veloren_bridge.py, его нет

### `s7-game-style-forge` — В РАБОТЕ
game-style-forge: сделать страницу без сборки (пути ./…) или добавить package.json со scripts.build
- skills/game-style-forge/templates/index.html → /src/main.js от корня сайта, а package.json со сборкой рядом нет

### `s9-animated-world-guard` — В РАБОТЕ
(общий подскил): свести общий подскил «animated-world-guard» к одной версии во всех 7 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- blender-model-animation-enhancer/skills/animated-world-guard/SKILL.md
- casual-game-studio/skills/animated-world-guard/SKILL.md
- game-style-forge/skills/animated-world-guard/SKILL.md
- hero-animator/skills/animated-world-guard/SKILL.md
- meta-game-fusion/skills/animated-world-guard/SKILL.md
- voxel-atmosphere-engine/skills/animated-world-guard/SKILL.md
- voxel-game-creator/skills/animated-world-guard/SKILL.md

### `s9-animation-layers-hybrid` — В РАБОТЕ
(общий подскил): свести общий подскил «animation-layers-hybrid» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/animation-layers-hybrid/SKILL.md
- blender-model-animation-enhancer/skills/animation-layers-hybrid/SKILL.md
- hero-animator/skills/animation-layers-hybrid/SKILL.md
- meta-game-fusion/skills/animation-layers-hybrid/SKILL.md

### `s9-cpu-execution-first` — В РАБОТЕ
(общий подскил): свести общий подскил «cpu-execution-first» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/cpu-execution-first/SKILL.md
- blender-model-animation-enhancer/skills/cpu-execution-first/SKILL.md
- game-style-forge/skills/cpu-execution-first/SKILL.md
- meta-game-fusion/skills/cpu-execution-first/SKILL.md

### `s9-effekseer-combat` — В РАБОТЕ
(общий подскил): свести общий подскил «effekseer-combat» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/effekseer-combat/SKILL.md
- blender-model-animation-enhancer/skills/effekseer-combat/SKILL.md
- game-style-forge/skills/effekseer-combat/SKILL.md
- meta-game-fusion/skills/effekseer-combat/SKILL.md

### `s9-embree-cpu` — В РАБОТЕ
(общий подскил): свести общий подскил «embree-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/embree-cpu/SKILL.md
- blender-model-animation-enhancer/skills/embree-cpu/SKILL.md
- game-style-forge/skills/embree-cpu/SKILL.md
- meta-game-fusion/skills/embree-cpu/SKILL.md

### `s9-freemocap-hybrid` — В РАБОТЕ
(общий подскил): свести общий подскил «freemocap-hybrid» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/freemocap-hybrid/SKILL.md
- blender-model-animation-enhancer/skills/freemocap-hybrid/SKILL.md
- hero-animator/skills/freemocap-hybrid/SKILL.md
- meta-game-fusion/skills/freemocap-hybrid/SKILL.md

### `s9-mantaflow-fire` — В РАБОТЕ
(общий подскил): свести общий подскил «mantaflow-fire» к одной версии во всех 3 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- blender-model-animation-enhancer/skills/mantaflow-fire/SKILL.md
- game-style-forge/skills/mantaflow-fire/SKILL.md
- meta-game-fusion/skills/mantaflow-fire/SKILL.md

### `s9-materialx-cpu` — В РАБОТЕ
(общий подскил): свести общий подскил «materialx-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/materialx-cpu/SKILL.md
- blender-model-animation-enhancer/skills/materialx-cpu/SKILL.md
- game-style-forge/skills/materialx-cpu/SKILL.md
- meta-game-fusion/skills/materialx-cpu/SKILL.md

### `s9-nanovdb-fire` — В РАБОТЕ
(общий подскил): свести общий подскил «nanovdb-fire» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/nanovdb-fire/SKILL.md
- blender-model-animation-enhancer/skills/nanovdb-fire/SKILL.md
- game-style-forge/skills/nanovdb-fire/SKILL.md
- meta-game-fusion/skills/nanovdb-fire/SKILL.md

### `s9-ocio-cpu` — В РАБОТЕ
(общий подскил): свести общий подскил «ocio-cpu» к одной версии во всех 4 копиях (взять самую новую и полную, авторские отличия не терять — если отличия нужны, переименовать подскил)
- animation-quality/skills/ocio-cpu/SKILL.md
- blender-model-animation-enhancer/skills/ocio-cpu/SKILL.md
- game-style-forge/skills/ocio-cpu/SKILL.md
- meta-game-fusion/skills/ocio-cpu/SKILL.md

