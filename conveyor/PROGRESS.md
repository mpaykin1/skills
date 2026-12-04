# Прогресс конвейера

Одна строка на сданный шаг или задачу: дата, ID, что сделано, ссылка (PR / SHA / прогон Actions).

- 2026-12-04 · старт · Claude создал схему (README.md), очередь (queue.json), задачи C01–C07 (TASKS.json) и промпты для Codex и GPT.

## Сейчас в работе
- 2026-12-04 · C02 / T4 · Сборка и мобильная проверка Chromium, локальный шрифт, переключатель и материалы GLB. Полный допуск к публикации впереди. [Коммит T4](https://github.com/mpaykin1/skills/commit/2580f76e73c1c3f391d25b265f31f4891049f918)
- 2026-12-04 · C02 · 17 кандидатов в очереди, причины 25 пропусков в inventory.skips. [Закреплённый список](https://github.com/mpaykin1/meta6/blob/c9fcd646e7bd35fc02dba4d234345610aa2db87d/work-notes/ai/prompts/real-ascii-three-games.txt)
- 2026-12-04 · C02 · Очередь подключена к универсальной ESM-сборке из [T3@5f98f34](https://github.com/mpaykin1/skills/commit/5f98f347972e3ee580024226caf3414090c7f6d8). Локально собраны 11 из 17 кандидатов. Обе сборки эталона совпали по SHA-256. Браузерный допуск игр впереди.
- 2026-12-04 · C02 · [Интеграция очереди](https://github.com/mpaykin1/skills/commit/1059a2d314d642f3fc383ad0e009cd835381c6f1), [прогон Actions](https://github.com/mpaykin1/skills/actions/runs/47282974786). Chromium подтвердил запуск Observer World V7 без внешних запросов после встраивания CSS и шрифтов. Два вида исходных шейдеров пока блокируют допуск.

- 2026-12-04 · C02 / T4 · Проверка переключения ASCII и первого подводного квеста запускается из verify и прошла в Chromium и WebKit. [Коммит T4](https://github.com/mpaykin1/skills/commit/2cd09e1e361a0117cc97f218d4de5017953d3916)
- 2026-12-04 · C04 · Перенос «Многоуровневого» проверен локально. Нужна игра этапа levels для проверки переходов вверх и вниз. [Ветка и следующий шаг](https://github.com/mpaykin1/skills/blob/work/conveyor/C04-skill-levels/NEXT.md)
- 2026-12-04 · C05 · «Улучшатель» поймал 16 из 16 мутаций в Chromium. Нужна игра этапа improve для прогона до и после. [Ветка и следующий шаг](https://github.com/mpaykin1/skills/blob/work/conveyor/C05-skill-improver/NEXT.md)
- 2026-12-04 · C06 · Предварительная QA-проверка ловит ошибки JS и прокрутку в четырёх профилях. Полный игровой прогон впереди. [Ветка и следующий шаг](https://github.com/mpaykin1/skills/blob/work/conveyor/C06-skill-qa-bot/NEXT.md)
- 2026-12-04 · C02 · Проверенные точки подключения GLSL Observer World V7, ввод и оба режима в Chromium 390×844 без сетевых запросов. Обе сборки «Острова» совпали по SHA-256. Доказательство C02 ожидает Chromium и WebKit в [PR #189](https://github.com/mpaykin1/skills/pull/189).
- 2026-12-04 · C02 · Полная локальная очередь дала один переход `inbox → look`. Observer прошёл Chromium и WebKit с переключателем в исходном меню. [Предыдущий шаг](https://github.com/mpaykin1/skills/commit/7c0fa5eaa8d88d2192de988f8bbc1f8ecde12b29) · [PR #189](https://github.com/mpaykin1/skills/pull/189).
- 2026-12-04 · C02 · Переключатель перенесён в игровое меню, локальный переход подтверждён. [Коммит](https://github.com/mpaykin1/skills/commit/71df05e15ec347b34045d2b083a613785ba8150e). Задание проверки очереди отделено от публикации «Острова».
