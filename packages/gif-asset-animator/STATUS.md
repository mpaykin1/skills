# Статус GIF Asset Animator — 2026-12-03

CLI проверен локально на Pillow 12.3.0 / NumPy 2.3.5. Исходный blob f7439b2056444c1c75fe8acd3231b7aa6b2aac69 совпал с релизом 0.1.7.

- encode, inspect, extract, pack: PASS на 12-кадровых GIF с прозрачностью, повторными кадрами, loop/one-shot, длительностью 80/90 ms, статический GIF отклонён, ZIP CRC и совпадение байтов проверены.
- Дефект повторного extract: 16 старых кадров + 12 новых давали 16 PNG и неправильный GIF. Исправлено: отказ до записи, если в каталоге есть PNG. Повторный запуск: 16 старых файлов не изменены по SHA-256; 12 кадров в новом каталоге; encode/inspect/pack PASS. [Коммит](https://github.com/mpaykin1/skills/commit/5c8bc92b20aa77b6aac408d4d17113b558023dcb).
- Браузерный запуск: BLOCKED — в полном инвентаре оригинального релиза 0.1.7 и GitHub нет HTML-демо; замену не создавали.
- CI проверенного HEAD `199cf2bdcf656706a3cc6901a26c51d915a7d563`: [S1–S9 success](https://github.com/mpaykin1/skills/actions/runs/47058296656), [job](https://github.com/mpaykin1/skills/actions/runs/47058296656/job/144087138225): SELFTEST PASS, OK gif-asset-animator, 0 новых ошибок, исправлено относительно main 0. Не является браузерной проверкой. Новый коммит изменяет только записи статуса и NEXT.md. PR #167 остаётся черновиком до завершения задачи.
