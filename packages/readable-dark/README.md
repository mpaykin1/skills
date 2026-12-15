# ЧИТАЕМАЯ ТЬМА (readable-dark)

Делает тёмные ночные и нуар-сцены читаемыми, не делая их светлыми. Собрано из исправлений Winter Noir v0.7.

- `skills/readable-dark/SKILL.md` — правила, подключение, пороги, проверка.
- `skills/readable-dark/runtime/` — нативный WebGL2 модуль (`readable-dark.js`) и GLSL-функции (`readable-dark-glsl.js`).
- `skills/readable-dark/scripts/` — `check_readable_dark.py` (правила RD1–RD11), `brightness_bot.mjs` (яркость до/после), `build_demo.py`.
- `skills/readable-dark/references/` — демо-сцена и разбор Winter Noir v0.7.

Пять приёмов: ровная яркость тёмных кадров (GPU), дымка за силуэтом, подъём чёрного, ключевой свет на главный объект, снег-подсветка в некоторых сценах. Около 8 КБ к игре.
