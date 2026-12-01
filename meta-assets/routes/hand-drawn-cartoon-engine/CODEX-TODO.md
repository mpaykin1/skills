# hand-drawn-cartoon-engine — CODEX-TODO

- No existing primary source package in this branch. Current installed plugin version observed: 1.11.3.
- Fetch the current owned release; never publish private source to this public repo. Use meta-assets/scripts/connect_skill.py against the trusted extracted source and verified primary entrypoint, then guarded plugin update. Preserve previous code and CODEX-TODO.md.
- Insert this pending task inside the actual skill's CODEX-TODO.md if the plugin update is accessible. Verify mandatory contract hook, meta_pack and verify_pack before/after each work cycle.
- Do not mark stage 3 complete without re-reading the live release. No main or meta6 changes.

## 2026-12-01 — сеть и автономное восстановление

- Подтверждены `EAI_AGAIN` системного DNS и `EPERM` npm на доступе к прокси в обычной песочнице. Через штатную процедуру разрешённого запуска npm и GitHub ответили, а полный приватный архив релиза успешно скачан. Настройки DNS, прокси и TLS не менялись.
- Чистая установка 17 пакетов из lockfile в режиме `npm ci --offline --ignore-scripts` прошла в Linux x64 с Node.js 24 и npm 11. Проверены Rapier WASM с контактом, Paper.js, MaxRects, граф сцены PixiJS и сборка esbuild. Пересобранный HTML побайтно совпал с релизом.
- Запуск диагностики через Skill Nexus описан в его основном SKILL.md. Для приватных пакетов нужна доступная запись в ChatGPT Library и отдельный приватный репозиторий с правом записи. Не добавлять приватные архивы в публичный skills.
- Chromium с активной песочницей прочитал RGBA [255, 0, 0, 255] из WebGL 2 после отрисовки текстуры Paper.js через PixiJS. Встроенное демо прошло офлайн-проверку движения в двух ориентациях без внешних запросов и ошибок JavaScript. Проверка file:// и художественная приёмка остаются открытыми.
