# Living Forest Game

Пакет скиллов v1.0.0: собирает из готовой three.js-игры (один HTML) новую версию с живым миром — трава, листва, мех, мох, ткань, провода, птицы, частицы, локации со своим лесом, режим «Презентация», зеркала. Всё новое — отдельные слои поверх старого кода, старый код не правится. Образец — Bullet Car 3.

- [Скилл](skills/meta-living-forest-game/SKILL.md)
- [Слои Bullet Car 3 как образец](skills/meta-living-forest-game/references/layers/)
- [Сборщик](skills/meta-living-forest-game/scripts/build.py)
- [Бот-проверка](skills/meta-living-forest-game/scripts/bc3-bot.mjs), [замер «Телефон без тормозов»](skills/meta-living-forest-game/scripts/tbt-bot.mjs)

## Сборка и проверка

Из каталога `packages/meta-living-forest-game/skills/meta-living-forest-game`:

```sh
python3 -I scripts/build.py base.html out.html references/layers/bc3-a-atlas.js references/layers/bc3-b-forest.js references/layers/bc3-c-fur.js references/layers/bc3-d-mirrors-show.js
CHROME_PATH=<путь к chrome-headless-shell> node scripts/bc3-bot.mjs out.html shots/
```

`base.html` — русская сборка игры (для Bullet Car — код 1.3.1-tbt). Боту нужен Playwright (`npm i playwright`). В Chrome без видеокарты кадров мало — это не скорость телефона.
