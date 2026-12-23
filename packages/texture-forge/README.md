# Texture Forge — Кузница текстур

Пакет v1.0.0: процедурные текстуры кодом на видеокарте. Одна формула + число-зерно = неповторимый вариант; смена зерна меняет только числа, шейдер не пересобирается. Картинок нет.

- [Скилл](skills/texture-forge/SKILL.md)
- [Демо в одном HTML](skills/texture-forge/assets/demo.html) (≈81 КБ): галерея 22 плиток, 6 зёрен рядом, комната в износе с фонарём, вид ASCII
- [Библиотека](skills/texture-forge/assets/texture-forge.js) (≈41 КБ): GLSL + JS (`params`, `wear`, `Watcher`, `three`, `textCanvas`)
- Справочники: [рецепты](skills/texture-forge/references/RECEPTY.md), [износ](skills/texture-forge/references/IZNOS.md), [живые текстуры](skills/texture-forge/references/ZHIVYE.md), [встраивание](skills/texture-forge/references/VSTRAIVANIE.md), [без ряби и тормозов](skills/texture-forge/references/BEZ_RYABI_I_SKOROST.md), [лицензии](skills/texture-forge/references/LICENZII.md)

## Сборка и проверка

Из каталога `packages/texture-forge/skills/texture-forge`:

```sh
python3 -I src/build.py src /tmp/tf-out          # texture-forge.js + demo.html
node scripts/bot.mjs /tmp/tf-out/demo.html /tmp/shots   # Chrome как телефон: галерея, зёрна, комната, ASCII, меню
node scripts/webkit.mjs /tmp/tf-out/demo.html /tmp/wk.png # движок iPhone (WebKitGTK + WebKitWebDriver + Xvfb)
```

Боты ждут chrome-headless-shell в `/tmp/cft/chrome-headless-shell-linux64/` и Playwright из `/opt/node-tools`; пути меняются в начале файла.

Проверено 23.12.2026: Chrome — 0 ошибок, текста вне меню нет; WebKit с заранее занятыми глобальными `t,P,g,W,H…` — 0 ошибок; three.js r170 MeshStandardMaterial — 0 ошибок; копия игры «Живой груз» со слоем поверх её шейдеров — 0 новых ошибок. Не проверено на настоящем iPhone и Android.
