---
name: meta-cross-skill-orchestrator
description: "Обязательный перекрёстный запуск авторских META-скилов при работе над игровым проектом: живой реестр, вклад каждого скила, исполнение, общая библиотека."
---

# META CROSS-SKILL ORCHESTRATOR v0.1.0

## Обязательный художественный вход — META ART DIRECTION GUARD v1.0.0
До выбора геометрии, ассетов, генератора и профильных задач прочитай и применяй `../meta-art-direction-guard/SKILL.md` (в установленном пакете) либо `meta-art-direction-guard/SKILL.md` (в исходном проекте). Создай единый art_direction контракт для текущего run_id и передай его каждому применимому дочернему скиллу; сохраняй утверждённый стиль при ремонте и оптимизации. Повторно используй контракт при интеграции и выпуске. Для невизуальных работ — соблюдение художественного контекста без лишних графических действий. При обновлении любого авторского пакета добавляй явный hook и проверяй фактический релиз. Не считать наличие правила подтверждённой визуальной приёмкой. Приоритет FINISH и профильные guards сохраняются.

1. На входе любого авторского игрового скила создай один run_id для проекта и текущего этапа. Восстанови START_HERE.md и PROGRESS.json через META CHECKPOINT GUARD. Зафиксируй цель завершения этапа, утверждённые модели, стиль, управление, физику, разрешённые ветки и бюджет. Не создавай второй run_id из дочернего вызова.
2. Получи полный живой реестр авторских плагинов (все страницы list_owned_personal_plugins) и установленный список skills__list. Не включай сторонние приложения. Сопоставь реальные entrypoints, версии и зависимости. Не считай описание запуском. Если скилл недоступен, отметь blocked; не имитируй его.
3. Для каждого авторского плагина прочитай профильные SKILL.md и предложи один конкретный вклад именно в текущий этап. Все участвуют в оценке; нерелевантные явно not_applicable. Не меняй утверждённый стиль ради применения скила.
4. Сначала FINISH: выбирай кратчайший путь к завершению проекта. Устрани конфликтующие предложения, выдели непересекающиеся файлы и владельцев задач, отсортируй зависимости. Выполняй реально доступные задачи последовательно в общем контексте; независимые задачи допустимы параллельно только при наличии разрешённого исполнителя. Не запускай новые автозадачи, подагентов или платные инструменты. Дочерние вызовы не повторяют fan-out. При лимите продолжай с сохранённого состояния.
5. Реально применяй инструкции выбранного скила и его доступные инструменты, а не только записывай планы. При отсутствии инструмента сохраняй блокер и бери следующую доступную задачу. В проекте не должно быть двух конкурирующих правок одного объекта.
6. Сначала профильные проверяющие скилы, затем интеграция в текущую сцену. Для движения обязательно solid-motion-guard, для игрового рантайма anti-freeze-guard и animated-world-guard. Сохраняй исходные модели, анимации, управление, коллизии, лор. Не подменяй геометрию примитивами. Не изменяй main, meta6, защищённые игры, старые ветки/PR. Только sandbox.
7. Реальные новые файлы, исходный код и ассеты с SHA256, происхождением, лицензией и версией отправляй через META ASSETS LIBRARY в существующую библиотеку и разрешённую новую ветку GitHub. Дедупликация по SHA256, сохраняй ссылки на зависимости. Проверяй чтением обратно. Сохраняй checkpoint после каждой полезной работы. HTML обновляет META ARTIFACTS. Не публикуй приватные материалы в публичный репозиторий.
8. Итог только после интеграции в игровой проект; демонстрация работы через игру, а не отчёт. Статусы различай: assessed, not_applicable, blocked, executed, validated, saved_local, published_verified. Не называй запись инструкций фактическим запуском.
9. Для будущих скилов обязательный входной hook: "При работе над игровым проектом первым применяй META CROSS-SKILL ORCHESTRATOR с текущим run_id; дочерний вызов не повторяет диспетчеризацию". Применять также к существующим entrypoints с guarded release update; сохранять все прежние файлы и возможности.

Local dispatcher.py supports real host-supplied adapters, lock, checkpoints and hash-deduplicated local storage. It does not provide an AI executor, automatically start ChatGPT plugins, deploy MCP, or publish to GitHub. The ChatGPT host executes available skills explicitly in the current turn. If no executor exists, preserve blocked states.

Source: https://github.com/mpaykin1/skills/tree/lab/meta-cross-skill-orchestrator-v010/meta-assets/projects/meta-cross-skill-orchestrator


## Mandatory META FRAME & LOCOMOTION GUARD v1.0.0
Before any character/NPC animation authoring, sprite extraction, repair, packing or game integration, apply `references/meta-frame-locomotion-guard.md` and execute `python scripts/frame_locomotion_guard.py MANIFEST.json` for applicable 2D frames. A failed or missing check blocks final actor release; do not count reference cuts or static translations as completed animation. Keep existing Animation Quality and Solid Motion Guard, and require actual runtime review. This gate also applies to downstream authoring and consuming skills.
