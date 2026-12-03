# run-gif-space — проверка запуска пакета

Задача: проверить каждое демо и каждый скрипт пакета `packages/gif-space`, исправить найденное; итог в `packages/gif-space/STATUS.md`.

## Сделано (шаг 1/3)
- Инвентаризация ветки: `packages/gif-space/skills/gif-space/` содержит SKILL.md и единственный скрипт `scripts/pack_gifs.py`; demo.html отсутствует. GitHub blob скрипта `eb16715c4c612139a2b06afaaded1eb18852744f`, локальная копия совпала по `git hash-object`. [Исходник](https://github.com/mpaykin1/skills/blob/work/run-gif-space/packages/gif-space/skills/gif-space/scripts/pack_gifs.py).
- Реальный локальный запуск `python pack_gifs.py fixture moving.gif.zip --expected moving.gif`: exit 0, 48×48, 8 кадров, ZIP содержит ровно исходный GIF байт в байт. Негативный запуск с `static.gif`: exit 1, ValueError: 1 frames (ожидаемо). Синтетические контрольные GIF не являются игровыми ассетами и не публикуются. Прямая загрузка raw.githubusercontent.com не сработала (DNS); исходник получен через GitHub API, SHA подтверждён локально. Коммит: текущий коммит этого NEXT.md.

## Следующий шаг (2/3)
Найти оригинальный demo.html в утверждённом релизе ChatGPT gif-space или предыдущих GitHub ветках/коммитах; если найден — восстановить байт в байт в `packages/gif-space/skills/gif-space/demo.html` и записать ссылку источника и SHA. Если оригинала нет, не выдумывать замену: зафиксировать точный блокер и путь получения оригинала. Не утверждать браузерный PASS без запуска.

## Затем (3/3)
Открыть восстановленное демо в браузере, проверить ошибки консоли/404 и видимое движение, записать фактические результаты в `packages/gif-space/STATUS.md`, дождаться S1–S9. При блокере не переводить PR в ready. Main не изменять.
