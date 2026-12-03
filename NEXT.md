# run-gif-outside

Задача: реальный запуск всех демо и скриптов пакета, исправление ошибок, итог в packages/gif-outside/STATUS.md.

1. [x] Найдены основной SKILL.md и scripts/gif_pack.py в packages/gif-outside/skills/gif-outside/. SHA скрипта 997f0238931be59f732d1a7bef832e1d80a13b01. Запросы demo.html и README.md в корне пакета и папке скила вернули 404; STATUS.md также отсутствует. Это не доказательство отсутствия демо в иных путях.
2. [ ] СЛЕДУЮЩИЙ: получить точный файл packages/gif-outside/skills/gif-outside/scripts/gif_pack.py (blob SHA выше), выполнить python3 gif_pack.py --help и build/tile/pack на временных диагностических 8 PNG; проверить ZIP CRC и декодирование GIF. При сбое исправить только скрипт. Записать результат в STATUS.md и обновить NEXT.md.
3. [ ] Получить полное дерево пакета, открыть существующие HTML-демо в браузере, проверить консоль и запросы. Если демо отсутствует, искать оригинал релиза, не создавать подмену.
4. [ ] Проверить остальные скрипты, запустить S1–S9, записать фактический результат, удалить NEXT.md при сдаче, перевести PR в ready (без merge).

Источник: https://github.com/mpaykin1/skills/blob/main/packages/gif-outside/skills/gif-outside/SKILL.md
