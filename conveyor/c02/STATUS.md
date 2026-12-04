# C02 — какие игры ASCII-бот уже переводит

Срез Claude 2026-12-04 (полный прогон `node conveyor/bots/ascii-inbox.mjs conveyor <папка>` на ветке work/conveyor/C02-ascii-from-inbox, коммит 65b1b47).
Итог: 1 из 17 дошла до `look`. 10 собираются, но у них нет проверки (группа A). 6 не собирает конвертер (группы B1, B2).

Источник каждой игры: `mpaykin1/meta6`, ревизия из `conveyor/queue.json`.

| игра | группа | файл в meta6 | что сделать |
|---|---|---|---|
| abyss-glow-play | B2 | abyss-glow/play/index.html | конвертер: несколько JS-бандлов или рендер не опознан |
| ashen-sumerek | A | ashen-sumerek/index.html | написать проверку inbox-checks/ashen-sumerek.mjs |
| games-broken-city | A | games/broken-city/index.html | написать проверку inbox-checks/games-broken-city.mjs |
| games-skin-trainer | B1 | games/skin-trainer/index.html | конвертер: несколько ES-модулей или import map |
| games-sumerki-i-pepel-2 | A | games/sumerki-i-pepel-2/index.html | написать проверку inbox-checks/games-sumerki-i-pepel-2.mjs |
| games-twilight-isle-classic | A | games/twilight-isle-classic/index.html | написать проверку inbox-checks/games-twilight-isle-classic.mjs |
| games-twilight-isles | A | games/twilight-isles/index.html | написать проверку inbox-checks/games-twilight-isles.mjs |
| games-wild-train-prologue | A | games/wild-train-prologue/index.html | написать проверку inbox-checks/games-wild-train-prologue.mjs |
| island-sumerek-biomes | A | island-sumerek-biomes/index.html | написать проверку inbox-checks/island-sumerek-biomes.mjs |
| killklan-game | B1 | killklan-game/index.html | конвертер: несколько ES-модулей или import map |
| meta-games-worlds-generated-confluence-vault | B1 | meta-games-worlds/generated-confluence-vault/index.html | конвертер: несколько ES-модулей или import map |
| meta-games-worlds-witness-vault | B1 | meta-games-worlds/witness-vault/index.html | конвертер: несколько ES-модулей или import map |
| observer-world-en-v7 | готово | observer-world-en-v7/index.html | ГОТОВО, образец проверки: inbox-checks/observer-world-en-v7.mjs |
| reference-sunken-city | A | reference/sunken-city/index.html | написать проверку inbox-checks/reference-sunken-city.mjs |
| three-worlds-game | B1 | three-worlds-game/index.html | конвертер: несколько ES-модулей или import map |
| underwater-sumerek | A | underwater-sumerek/index.html | написать проверку inbox-checks/underwater-sumerek.mjs |
| underwater-world | A | underwater-world/index.html | написать проверку inbox-checks/underwater-world.mjs |

- Группа A: одна игра = один файл проверки `meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/inbox-checks/<id>.mjs`. Образец — Observer.
- Группа B1: ошибка «Expected one ES module entry and at most one import map». Конвертер `auto-three.mjs` должен принять несколько модульных скриптов / import map. Общий код — один чат за раз.
- Группа B2: ошибка «Build requires one identifiable Three.js renderer and one warning-free JS bundle»: классические скрипты или Three.js внутри страницы. Общий код — один чат за раз.

Ход работы по каждой игре — в `conveyor/c02/<id>.md`. Эта таблица — снимок; правда — последний прогон Actions (сводка в Summary прогона).
