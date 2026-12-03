# run-gif-asset-animator

Задача: проверить реальный запуск всех демо и скриптов пакета, исправить обнаруженные ошибки; итог в packages/gif-asset-animator/STATUS.md.

## Шаги (по 4–5 минут)
1. Сделано: рекурсивная инвентаризация дерева пакета из свежей work-ветки. Полное дерево `1c7d88acd6a80d0adc11b1d5b84a10a45358afd0` (truncated=false): `skills/gif-asset-animator/SKILL.md` и `scripts/gif_pipeline.py` (blob `f7439b2056444c1c75fe8acd3231b7aa6b2aac69`). HTML-демо, тестовых файлов и ассетов нет. Исходники не изменены. Этот коммит фиксирует шаг 1.
2. СЛЕДУЮЩИЙ: получить точный `packages/gif-asset-animator/skills/gif-asset-animator/scripts/gif_pipeline.py` из work/run-gif-asset-animator в локальную среду; запустить CLI `--help`, затем `encode` (10–16 RGBA PNG, включая одинаковые соседние кадры и прозрачный финал для --once --empty-last), `inspect`, `extract`, `pack` с Pillow/NumPy. Сверить число кадров, альфу, loop и zip. Синтетические входы только для технической проверки, не заменять авторские ассеты. Если ошибка — исправить минимально в этом скрипте. Сохранить результат запуска и точный следующий шаг коммитом.
3. Проверить оригинальный релиз ChatGPT на наличие demo.html; восстановить только подтверждённый оригинал, если есть. Если его нет, отметить блокер отдельной строкой, не придумывать заглушку.
4. Открыть все восстановленные демо в браузере, проверить console/404; при отсутствии оригинального демо не заявлять успешный запуск.
5. Записать фактические результаты в STATUS.md, запустить/проверить S1–S9, удалить NEXT.md и сдать PR только при выполнении требований.

Источники: https://github.com/mpaykin1/skills/tree/work/run-gif-asset-animator/packages/gif-asset-animator ; https://api.github.com/repos/mpaykin1/skills/git/trees/1c7d88acd6a80d0adc11b1d5b84a10a45358afd0?recursive=1
