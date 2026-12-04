# run-hand-drawn-cartoon-engine

Цель: реальный запуск всех демо и скриптов пакета, исправление ошибок, итог в packages/hand-drawn-cartoon-engine/STATUS.md.

- Сделано: ветка, план и PR #172 — [коммит 1d67fe6](https://github.com/mpaykin1/skills/commit/1d67fe6748f38f5bba871ea51a3db4c14d014b7f).
- Шаг 1/4: исправлен пропуск HTTP >=400 и requestfailed в scripts/browser_guard.py. Chromium inline на диагностических страницах: исправная — exit 0, недоступный ресурс — exit 2, URL и причина зафиксированы в двух ориентациях. Это не проверка игрового демо. Исправление в текущем коммите.
- Блокер: curl raw.githubusercontent.com вернул (6) Could not resolve host; точный HTML доступен через GitHub fetch_file (1 723 199 символов, blob 7339455f1657bc37a28c8deb10ce523517172b4a), но не перенесён в локальный браузер. file:// на диагностической странице блокируется ERR_BLOCKED_BY_ADMINISTRATOR. HTML не менялся.

Следующий шаг 2/4: получить точный demo.html из ветки через разрешённую сетевую среду, сверить git hash-object с указанным blob; запустить `python scripts/browser_guard.py demo.html --candidate-hook` из корня скила. При блокировке file:// дополнительно --inline, не считать полноценной проверкой. Затем шаг 3: запустить скрипты пакета, исправить реальные дефекты; шаг 4: STATUS.md, S1–S9, ready for review. Исходные модели не менять.
