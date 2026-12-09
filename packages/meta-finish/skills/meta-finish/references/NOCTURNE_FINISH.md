# META FINISH — задача №1: NOCTURNE

Исходный план: https://github.com/mpaykin1/meta6-lab/blob/main/automation/prompts/NOCTURNE_SKILY_DOVODKA.md
Прогресс: https://github.com/mpaykin1/meta6-lab/blob/lab/nocturne-skily-dovodka/reports/nocturne-skily/PROGRESS.md
Снимок прогресса: git-blob:c0a025b40fcd2caff53fccec6dbee42e6f0fc20a

А1 — завершён; А2–А4 частично; А5 и Б1–Б9 не начаты. Следующий исполняемый шаг — А4; А2/А3 уточнять параллельно без конфликтов. При каждом запуске сверять свежий PROGRESS.

## A4
Сверить визуальные SKILL.md и существующие именные HTML; выбрать первый отсутствующий уникальный демо и восстановить его из оригинальных ассетов. Затем проверить и синхронизировать каждый кандидат.
Критерии: Все изменённые визуальные скиллы имеют автономный demo.html и уникальное однословное имя HTML; Живые функции и анимации без заглушек, оригинальные ассеты и функциональность сохранены; Обе ориентации, offline, реальный браузер; WebGL2/WebKit подтверждены там, где требуются; GitHub, META ASSETS, META ARTIFACTS и текущий релиз: сохранение и обратное чтение; готовые ссылки.
Зависимости: по фактической доступности исходников.
Известный блокер: Volume, Motion, Contact, Traversal синхронизированы в GitHub; Atmosphere, Resonance, Geometry существуют как частичные кандидаты. Geometry+Orbit объединены, CPU-режим проверен; точная версия GitHub и live-релиз pending. WebGL2/WebKit, file:// заблокирован/не подтверждён. Atlas (Asset Planner): приватный HTML уже сохранён, CPU Chromium обе ориентации проверены, релиз 0.2.3 обновлён; целевой 0.3.0 ещё не выпущен. Не создавать Atlas повторно.

## A2
Подключить runtime guards к исходной игре, найти разрешённую среду Blender 5.3 и WebKit; реально прогнать ботов baseline/candidate. Не повторять без изменения условий уже неуспешные установки.
Критерии: Все 12 правил исходного плана реализованы и проверены на реальных данных; Blender source rig/NLA/GLB, контакт стоп ≤0.06 м/с, проникновение ≤0.03 м, шов ≤0.01 м; WebKit iPhone, изоляция глобалов, боты всех веток, миграция и ориентации подтверждены.
Зависимости: по фактической доступности исходников.
Известный блокер: bpy==5.3.0 No matching distribution found; WebKit executable missing; исходный rig и реальные боты не проверены; часть runtime адаптеров не подключена.

## A3
Сверить полный состав текущих релизов с GitHub; обновить Style Forge, Fusion, Repair+Solid Motion, затем совместно с А4 выпустить все 11 пакетов без потерь.
Критерии: 8 существующих кандидатов сохранены; оставшиеся 3 группы обновлены; Снимки Claude перенесены дословно, прежние возможности сохранены, версии по плану; После А4 актуальные релизы всех пакетов подтверждены readback.
Зависимости: по фактической доступности исходников.
Известный блокер: 8/11 исходных кандидатов; не опубликованы; ранее запись остальных 3 групп блокировалась. Полнота экспортов не подтверждена.

## A5
Подготовить отдельный PR каждого скилла из разрешённой ветки в main, без самостоятельного merge.
Критерии: Отдельные PR со ссылками на фактическую проверку; main не менялся.
Зависимости: A2, A3, A4.

## B1
Создать кандидат Лиры NPC-01 на исходном конвейере, проверить контакты, показать GIF 8 ракурсов, не интегрировать до одобрения.
Критерии: Модель 0.63×1.78 м, светлая туника V, тёмные брюки и волосы; Все клипы А2.3, 8 ракурсов прозрачного GIF, сохранены исходники; Явное одобрение владельца перед интеграцией.
Зависимости: по фактической доступности исходников.
Известный блокер: Требуется доступная среда исходного rig; одобрение потребуется после изготовления кандидата.

## B2
Создать по одной оригинальной модели рабочего, охраны, повреждённого андроида на том же конвейере.
Критерии: Уникальные actor/model ID, все клипы и контактные проверки; strike_contact наносит урон; hit/shutdown работают без заглушек.
Зависимости: по фактической доступности исходников.

## B3
Создать лестничную клетку и грузовой лифт в исходном гравированном стиле; подключить дверь крыши и выход другого этажа.
Критерии: Фаски, 76 px/ед, walk_surface; проходы и коллизии работают.
Зависимости: по фактической доступности исходников.

## B4
Подключить мягкие разнообразные шаги к foot_down_* из a017_sprites.json; использовать уже созданный SFX adapter.
Критерии: События шагов синхронны; звук реально слышен; AudioContext разблокируется первым касанием на iPhone.
Зависимости: по фактической доступности исходников.
Известный блокер: Resonance кандидат имеется, слышимый звук и WebKit не проверены.

## B5
Переснять stairs_up/down по площадкам CITY-10; создать run_stop.
Критерии: Наклон клипов совпадает с маршем; опоры и остановка без скольжения.
Зависимости: по фактической доступности исходников.

## B6
Сверить manifest v0.17 и оригиналы /META ASSETS/nocturne/; загрузить разрешённые бинарники в lab/nocturne-v017-recovery/shared/asset-library/nocturne/.
Критерии: Каждый разрешённый файл ≤50 МБ и SHA совпадает с manifest.json; приватные материалы не публиковать без разрешения.
Зависимости: по фактической доступности исходников.

## B7
Собрать v0.8 поверх неизменяемой v0.7, offline, сборщик с уникальными якорями.
Критерии: walk_bot 844×390 и 390×844; story_bot 0/1/2; migration_bot; perf; новые механики проверены; Старая v0.6/v0.7 не изменена, все необходимые ассеты встроены.
Зависимости: A2, B1, B2, B3, B4, B5, B6.

## B8
Обновить BLOCKERS.md и комментарий HTML актуальными блокерами, командами, ошибками и критериями.
Критерии: Нет скрытых блокеров; статусы честны и подтверждены.
Зависимости: B7.

## B9
Подготовить PR из lab/nocturne-skily-dovodka в nocturne-claude-v07-android-district без merge.
Критерии: Итоговый PR, ссылки на автономный HTML и проверенный checkpoint; main/meta6 не изменены.
Зависимости: A5, B7, B8.

## Маршрутизация профильных скиллов
Перед каждой операцией прочитать актуальный SKILL.md назначенных скиллов; использовать только подходящие к конкретному подшагу. Имена ниже проверены по каталогу установленных скиллов 2026-12-01. При отсутствии доступа записать блокер, не имитировать вызов.

- A2: `skills://plugins/animation-quality/animation-quality`, `skills://plugins/animation-quality/solid-motion-guard`, `skills://plugins/blender-model-animation-enhancer/blender-model-animation-enhancer`, `skills://plugins/meta-game-repair/meta-game-repair`, `skills://plugins/meta-universal-narrative-game/nocturne-project`
- A3: `skills://plugins/skill-synergy-manager/nexus-skill-evolution`, `skills://plugins/skill-synergy-manager/meta-assets-release-sync`, `skills://plugins/game-style-forge/game-style-forge`, `skills://plugins/meta-game-fusion/meta-game-fusion`, `skills://plugins/meta-game-repair/meta-game-repair`, `skills://plugins/animation-quality/solid-motion-guard`
- A4: `skills://plugins/sprite-stacking-asset-forge/sprite-stacking-asset-forge`, `skills://plugins/sprite-stacking-asset-planner/sprite-stacking-asset-planner`, `skills://plugins/blender-model-animation-enhancer/blender-model-animation-enhancer`, `skills://plugins/hero-animator/hero-animator`, `skills://plugins/animation-quality/animation-quality`, `skills://plugins/game-style-forge/game-style-forge`, `skills://plugins/meta-game-fusion/meta-game-fusion`, `skills://plugins/sprite-stacking-grunge/sprite-stacking-grunge`, `skills://plugins/music-skill/music`, `skills://plugins/meta-game-repair/meta-game-repair`, `skills://plugins/animation-quality/solid-motion-guard`, `skills://plugins/meta-universal-narrative-game/meta-universal-narrative-game`, `skills://plugins/meta-artifacts/meta-artifacts`
- A5: `skills://plugins/skill-synergy-manager/nexus-skill-evolution`, `skills://plugins/skill-synergy-manager/meta-assets-release-sync`
- B1: `skills://plugins/sprite-stacking-asset-planner/sprite-stacking-asset-planner`, `skills://plugins/sprite-stacking-asset-forge/sprite-stacking-asset-forge`, `skills://plugins/blender-model-animation-enhancer/blender-model-animation-enhancer`, `skills://plugins/hero-animator/hero-animator`, `skills://plugins/animation-quality/animation-quality`, `skills://plugins/animation-quality/solid-motion-guard`
- B2: `skills://plugins/sprite-stacking-asset-forge/sprite-stacking-asset-forge`, `skills://plugins/blender-model-animation-enhancer/blender-model-animation-enhancer`, `skills://plugins/hero-animator/hero-animator`, `skills://plugins/animation-quality/animation-quality`, `skills://plugins/animation-quality/solid-motion-guard`, `skills://plugins/meta-game-fusion/meta-game-fusion`
- B3: `skills://plugins/sprite-stacking-asset-forge/sprite-stacking-asset-forge`, `skills://plugins/sprite-stacking-grunge/sprite-stacking-grunge`, `skills://plugins/game-style-forge/game-style-forge`, `skills://plugins/meta-game-fusion/meta-game-fusion`, `skills://plugins/animation-quality/solid-motion-guard`
- B4: `skills://plugins/music-skill/music`, `skills://plugins/animation-quality/animation-quality`, `skills://plugins/meta-universal-narrative-game/nocturne-project`
- B5: `skills://plugins/blender-model-animation-enhancer/blender-model-animation-enhancer`, `skills://plugins/hero-animator/hero-animator`, `skills://plugins/animation-quality/animation-quality`, `skills://plugins/animation-quality/solid-motion-guard`
- B6: `skills://plugins/skill-synergy-manager/meta-assets-library`, `skills://plugins/skill-synergy-manager/meta-assets-release-sync`
- B7: `skills://plugins/meta-universal-narrative-game/nocturne-project`, `skills://plugins/meta-game-fusion/meta-game-fusion`, `skills://plugins/meta-game-repair/meta-game-repair`, `skills://plugins/animation-quality/solid-motion-guard`
- B8: `skills://plugins/meta-game-repair/meta-game-repair`, `skills://plugins/skill-synergy-manager/nexus-progress-guard`
- B9: `skills://plugins/meta-universal-narrative-game/nocturne-project`, `skills://plugins/skill-synergy-manager/nexus-project-operator`, `skills://plugins/skill-synergy-manager/nexus-progress-guard`

Для всех этапов: `skills://plugins/meta-finish/meta-finish`, `skills://plugins/meta-universal-narrative-game/meta-checkpoint-guard`, `skills://plugins/skill-synergy-manager/meta-assets-library`; для живых HTML дополнительно `skills://plugins/meta-universal-narrative-game/meta-live-html-standard`, `skills://plugins/meta-artifacts/meta-artifacts`.

## Общие правила
- Не начинать заново; не менять main, meta6, v0.6/v0.7
- Уникальные однословные названия HTML, живая графика, оригинальные ассеты
- META CHECKPOINT GUARD 1.2; сохранять каждый готовый ассет и полезный код сразу, каждый этап — GitHub/META ASSETS/META ARTIFACTS/актуальные пакеты
- Перед захватом перечитать свежий PROGRESS, исключить параллельную работу; при отсутствии атомарной блокировки один исполнитель
- Приватные материалы не публиковать без разрешения; не считать незавершённую синхронизацию завершением


## Порядок исполнения
А4 — первый доступный атомарный шаг, параллельные А2/А3 только при отсутствии конфликта и наличии безопасного захвата; иначе последовательно переключаться на доступный подшаг. А1 не повторять. Перед каждым запуском прочитать актуальные GPT.md, план, PROGRESS.md и исходники выбранного пакета. Сверить текущий реестр, при расхождении использовать свежий проверенный checkpoint. Сначала проверить все имеющиеся Volume, Motion, Contact, Traversal, Atmosphere, Resonance, Geometry (включает Orbit), Atlas. Не дублировать. Оставшиеся демо назначать после инвентаризации всех визуальных пакетов. Не считать кандидат релизом.
