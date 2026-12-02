# META SKILLS shared asset rule
For all authored packages producing or consuming actual assets, read `meta-assets/SKILL.md` before and after work. Keep private payloads out of this public repo. Preserve original assets, existing guard and branch rules. Do not claim persistence without successful upload and verification. This is an asset workflow instruction, not a new scheduler.

## Mandatory META CHECKPOINT GUARD v1.2
All owner-authored skills, including new packages and alternate project entrypoints, must restore the latest checkpoint before work and save each meaningful stage to META ASSETS and the authorized GitHub branch. Read meta-assets/META-CHECKPOINT-GUARD.md. Before release, use meta-assets/scripts/checkpoint_overlay.py on the actual current authorized package, preserve its files, publish with the observed release ID, and verify readback. No claim of dual-save without verification; no protected main/meta6 edits. Do not modify third-party packages.

## Обязательная публикация HTML

После каждого обновления любой игры или HTML-демонстрации выдавай оба результата:

1. Прямой HTTPS-адрес GitHub Pages, который сразу открывает игру. До выдачи проверь фактически опубликованный билд в браузере, запуск и управление на компьютере и iPhone. Если тест на реальном iPhone недоступен, укажи фактическую среду проверки и оставшийся пробел.
2. Скачиваемый автономный файл с однословным именем по названию игры и расширением `.html`. Встрой движок, модели, текстуры, анимации, библиотеки, шрифты и звуки. Проверь запуск без CDN и внешних запросов. Если HTML нельзя прикрепить, выдай скачиваемый ZIP или GitHub Release с автономным HTML внутри.

Перед выдачей проверь обе ссылки и соответствие опубликованных байтов проверенной сборке. Записывай версию, SHA-256, адреса и фактические проверки в checkpoint и META Finish. При сбое отметь конкретный блокер и сохрани последний рабочий выпуск. Ссылки на raw.githubusercontent.com, исходный код, репозиторий и страницы скачивания запрещены в качестве игровой ссылки. Сборку, копирование кода и запуск команд выполняет автор выпуска.
