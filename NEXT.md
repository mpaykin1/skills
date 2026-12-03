# run-hand-drawn-cartoon-engine

Цель: реальный запуск всех демо и скриптов пакета, исправление ошибок, итог в packages/hand-drawn-cartoon-engine/STATUS.md.

1. Открыть автономный `packages/hand-drawn-cartoon-engine/skills/hand-drawn-cartoon-engine/demo.html` (blob 7339455f1657bc37a28c8deb10ce523517172b4a) в Chromium, проверить console/pageerror/404, независимое движение конечностей, ориентацию.
2. Запустить независимые Node/Python тесты пакета; проверить зависимости по scripts/package-lock.json, не выдавать синтаксис за runtime.
3. Исправить выявленные ошибки отдельными атомарными шагами, повторить проверки.
4. Записать STATUS.md с реальными командами, результатами и ссылками; S1–S9, ready for review.

Следующий шаг: 1 — скачать точный demo.html из этой ветки и открыть локальным Chromium; зафиксировать результат. Исходные модели не менять.
