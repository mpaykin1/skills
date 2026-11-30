# Codex — продолжить META GAMES Telegram
- Сначала проверить текущие PR 454/648/649/36, правила репозиториев и точные SHA. Не создавать конкурирующие ветки/расписания; не менять meta6.
- PGlite обнаружил неоднозначный SQL alias a.id; исправлен в PR 648, коммит 9b1aae7146a58fcf7bf0797ed46203d07a4c0fcc. Повторный запуск 46231450433 успешен. Не считать однопроцессный PGlite доказательством многоклиентной конкурентности или production.
- Довести Playwright сценарий PR 454 до реального PASS: оба входа, оригинальные 3D кадры, покупка, восстановление. При проблемах загрузки CDN/Chromium — установить первопричину и не заменять мир заглушками. В реальном Telegram проверить iOS/Android, подпись, гостевой режим, облако и раздельные сохранения. Браузерная проверка не заменяет реальный Telegram.
- PR 36 был конфликтным: аккуратно перенести только свои файлы на свежий main, сохранить meta-live-html-standard, не удалять чужие изменения. Синхронизировать каталог и демо по правилам Nexus. Не отключать обязательные gates.
- Cloudflare code 10037: квота 100 Workers. Claude должен независимо оценить безопасное освобождение только доказанно ненужных preview по правилам проекта, без удаления чужих/боевых ресурсов. Без подтверждённых полномочий ничего не удалять.
- После устранения публикационных блокеров: TG12/TG13 — отдельные сохранения и визуальные последствия Джинна, затем TG18–TG22 — настоящая авторизация и серверный интерфейс; TG28–TG30 — два независимых клиента. Один законченный шаг на запуск. Проверить безопасность bot ID и транзакции в реальном PostgreSQL. Процент accepted считать строго по плану.

- Browser: v0.5.1 normalizes fullscreen before viewport rotation. Confirm fresh CI on PR36, then repair any actual game defects revealed by the unmodified purchase/reopen assertions. Do not count browser emulation as native Telegram.

- Browser rotation fixed and passed 46525037893. Client PR454 now includes actual journal and account isolation; verify its current HEAD, native recovery and physical Telegram separately. Server preview failure only blocks the server release; maintain required gates and independent review.
