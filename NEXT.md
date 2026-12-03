# run-blockwild-visual-benchmark

Задача DOSKA: проверить реальный запуск всех демо, тестов и скриптов пакета, исправить найденное, записать результат в packages/blockwild-visual-benchmark/STATUS.md.

## Сделано (1/4)
- Участок взят; проверены catalog.json (blob 44f097d31910062d90ffad4a2251e7dc7f028553), SKILL.md (9b7bd8441c8542c706e3492d69c0df7b76af31cb), scripts/benchmark.py (7a01a495112bc05239edbd6293f7b6038b763fba), requirements.txt (7a20b723bd58ae7056b7652426a185369a782554). В корне skill demo.html и tests/test_benchmark.py возвращают 404; это не доказывает отсутствия иных демо/тестов. Каталог указывает 6 файлов. Коммит этого шага — текущий коммит создания NEXT.md.

## Сделано (2/4)
Проверено полное дерево: 6 blobs (plugin.json, .codex-plugin/plugin.json, SKILL.md, references/LPIPS_UPSTREAM.md, requirements.txt, scripts/benchmark.py); demo.html и тестов нет. Реальный локальный файл совпал с Git blob `7a01a495112bc05239edbd6293f7b6038b763fba` (9627 байт). `python scripts/benchmark.py --help` exit 0; `python scripts/benchmark.py doctor` exit 2: lpips=null, torch=2.10.0+cpu, torchvision=0.25.0+cpu, Pillow=12.3.0, numpy=2.3.5, ready_for_lpips_import=false. Torch/torchvision импортируются, CUDA=false. Doctor использует только importlib.metadata и не загружает модель. `pip download --no-deps --retries 0 --timeout 4 lpips==0.1.4` не нашёл дистрибутив; прямой доступ к raw.githubusercontent.com не разрешает DNS. Основная среда не менялась. Полный LPIPS не запускался. Источник: [исходник](https://github.com/mpaykin1/skills/blob/9c6e39e13113f2bb5844f1458a783d3e42e1eab1/packages/blockwild-visual-benchmark/skills/blockwild-visual-benchmark/scripts/benchmark.py).

## Остальные шаги
3. СЛЕДУЮЩИЙ: найти подтверждённый оригинал demo.html в релизе; получить официальный lpips==0.1.4 и оригинальные веса в сетевой изолированной среде. В отдельной CPU-среде с официальным lpips==0.1.4 и совместимыми torch/torchvision, если доступны оригинальные веса, проверить distance/gain на контролируемых PNG-парах (одинаковая пара, различные размеры, нулевой baseline), реальные демо открыть без ошибок; исправить только подтверждённые дефекты. Если веса/оригинальное демо недоступны, фиксировать блокер, не выдавать PASS.
4. Записать подтверждённые команды, результаты и ссылки в packages/blockwild-visual-benchmark/STATUS.md; проверить S1–S9, удалить NEXT.md перед сдачей, ready for review только после выполнения задачи. Main не изменять.
