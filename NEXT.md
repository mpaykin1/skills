# run-casual-game-studio

Задача DOSKA: проверить фактический запуск всех демо и тестов пакета, исправить выявленное, сохранить итог в packages/casual-game-studio/STATUS.md. Не менять main, каталог и другие пакеты.

## Шаги
- [x] 1/5 — инвентаризация исходного дерева GitHub: [дерево skills](https://api.github.com/repos/mpaykin1/skills/git/trees/916578baf7743f3acfb488c0b746fbdf1702c83a?recursive=1), 79 записей, не усечено. Единственная HTML-страница: `skills/casual-game-studio/templates/pastel-blocks/index.html` (blob 37af5d06859d7595799df584004c4af8d88667df). Два теста: `scripts/test_input_preflight.py` (blob 8d2ca81e937ad58cb3aba3d582180886f884f6d2), `scripts/test_bbmodel_visibility.py` (blob 4bbef4f640c4bfb6feea7cbe787d1b03b551e45d). Результат инвентаризации сохранён коммитом этого файла: [история NEXT.md](https://github.com/mpaykin1/skills/commits/work/run-casual-game-studio/NEXT.md).
- [ ] 2/5 — частично (2a выполнен, 2b следующий): запустить оба существующих Python-теста на исходных файлах.
- [ ] 3/5 — открыть pastel-blocks/index.html через HTTP в Chromium, проверить console/pageerror/HTTP 404 и реальное управление. CDN importmap требует сеть; не считать статическую проверку запуском.
- [ ] 4/5 — устранить только ошибки запуска, повторить браузерную проверку и тесты; отсутствующие оригинальные модели координировать с задачей s4-casual-game-studio-skills-casual-game-studio-templates, без замены моделей.
- [ ] 5/5 — заполнить STATUS.md фактическими командами и результатами, дождаться S1–S9, убрать NEXT.md и передать PR на ревью (без merge).

## Выполнен подшаг 2a/5
- Точные исходники: `bbmodel_to_glb.py` blob `56038cf5a6b3fd89ff276bacdf938baa5e8f8e50`, `test_bbmodel_visibility.py` blob `4bbef4f640c4bfb6feea7cbe787d1b03b551e45d`. Локальные git hash-object совпали.
- `python3 scripts/test_bbmodel_visibility.py scripts/bbmodel_to_glb.py`: exit 0, 1 test OK до и после исправления. Найден реальный дефект: модель только с нулевой толщиной давала exit 0, GLB 1676 байт с 0 mesh, перезаписывала прежний файл. Исправлено: отказ до записи, если после отбора нет ни одного mesh. Повторный локальный запуск: flat-only exit != 0, старый файл не изменён; при отсутствии выходного файла он не создан; смешанная модель сохраняет единственную корректную деталь. Исходник .bbmodel неизменен. Исправленный blob `db1c84c85d03df282a1cc4396f61b563119157b0`. Коммит шага: [история NEXT.md](https://github.com/mpaykin1/skills/commits/work/run-casual-game-studio/NEXT.md), [родитель](https://github.com/mpaykin1/skills/commit/be66347a015d1767f5d751c9581a8dfbf2a8e860).

## Следующий шаг (2b/5)
В корне `packages/casual-game-studio/skills/casual-game-studio` выполнить `python3 scripts/test_input_preflight.py`. Извлечь точные файлы из GitHub: `scripts/test_input_preflight.py` (blob 8d2ca81e937ad58cb3aba3d582180886f884f6d2), `scripts/create_game.py` (cddc03a77577d5d65adc3281cee5579dd2fdbc99), исправленный `scripts/bbmodel_to_glb.py` (db1c84c85d03df282a1cc4396f61b563119157b0), оригинальный `examples/blockbench/pastel-bunny.bbmodel` (d4890b4225e1caabf867ccb36d1b1f368637765f). Сверить git hash-object, выполнить тест, исправить подтверждённый дефект при наличии. DNS raw.githubusercontent.com недоступен; fetch_file возвращает исходники. Оригинальный bbmodel найден, но ещё не перенесён и не запущен. Браузерный запуск и S1–S9 не проверены. Не менять main.
