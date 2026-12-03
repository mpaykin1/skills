# run-casual-game-studio

Задача DOSKA: проверить фактический запуск всех демо и тестов пакета, исправить выявленное, сохранить итог в packages/casual-game-studio/STATUS.md. Не менять main, каталог и другие пакеты.

## Шаги
- [x] 1/5 — инвентаризация исходного дерева GitHub: [дерево skills](https://api.github.com/repos/mpaykin1/skills/git/trees/916578baf7743f3acfb488c0b746fbdf1702c83a?recursive=1), 79 записей, не усечено. Единственная HTML-страница: `skills/casual-game-studio/templates/pastel-blocks/index.html` (blob 37af5d06859d7595799df584004c4af8d88667df). Два теста: `scripts/test_input_preflight.py` (blob 8d2ca81e937ad58cb3aba3d582180886f884f6d2), `scripts/test_bbmodel_visibility.py` (blob 4bbef4f640c4bfb6feea7cbe787d1b03b551e45d). Результат инвентаризации сохранён коммитом этого файла: [история NEXT.md](https://github.com/mpaykin1/skills/commits/work/run-casual-game-studio/NEXT.md).
- [ ] 2/5 — запустить оба существующих Python-теста на исходных файлах.
- [ ] 3/5 — открыть pastel-blocks/index.html через HTTP в Chromium, проверить console/pageerror/HTTP 404 и реальное управление. CDN importmap требует сеть; не считать статическую проверку запуском.
- [ ] 4/5 — устранить только ошибки запуска, повторить браузерную проверку и тесты; отсутствующие оригинальные модели координировать с задачей s4-casual-game-studio-skills-casual-game-studio-templates, без замены моделей.
- [ ] 5/5 — заполнить STATUS.md фактическими командами и результатами, дождаться S1–S9, убрать NEXT.md и передать PR на ревью (без merge).

## Следующий шаг
В корне `packages/casual-game-studio/skills/casual-game-studio` выполнить:
```sh
python3 scripts/test_input_preflight.py
python3 scripts/test_bbmodel_visibility.py scripts/bbmodel_to_glb.py
```
Нужны исходные scripts/create_game.py, scripts/bbmodel_to_glb.py и examples/blockbench/pastel-bunny.bbmodel; при недоступности git извлечь точные текстовые файлы через GitHub Contents API, сверить Git blob SHA и сохранить локально с исходной структурой. Зафиксировать реальные exit codes; исправить только обнаруженный сбой. Прямой git ls-remote в текущем контейнере вернул Could not resolve host: github.com; GitHub connector читает файлы успешно. Тесты и браузер пока не запускались.
