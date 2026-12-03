# META CROSS-SKILL ORCHESTRATOR

[HTML-презентация](presentation.html) · [Пакет плагина](../../../packages/meta-cross-skill-orchestrator/) · [Входные файлы](rollout-overlays/) · [World_server: клиент](https://github.com/mpaykin1/World_server/commit/11baaf029728ebb437b5746d6d5142561c2f6b06)

Снимок v0.1.10; история разработки сохранена от v0.1.0 до v0.1.9. 49 архивированных входов не означают 49 исполнителей. Реально проверены три адаптера на Broken City через локальные stdio и HTTP. Публичный MCP не развёрнут; игровая графика не менялась. Презентация — автономный HTML; для просмотра открыть сохранённый файл в браузере. Архивирование разрешено владельцем 03.12.2026. Не включать ключи доступа и секреты.

## Запуск

Python 3.11+, сначала проверить `adapters/sources.json` и текущие версии. Использовать только явно разрешённый HTML. CLI: `python run_html_pipeline.py SOURCE.html --work-root WORK --library LIBRARY --run-id RUN --project-id PROJECT`. Для stdio и HTTP использовать `--help`, указать отдельные выходные каталоги и закреплённый SHA-256 оригинала. Не публиковать приватный исполнитель в интернет без отдельной защищённой инфраструктуры.
