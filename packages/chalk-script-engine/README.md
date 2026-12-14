# Chalk Script Engine

Пакет скиллов v1.0.0: меловой шрифт и тонкий рукописный почерк с анимацией «штрих за штрихом», плюс простые рисунки мелом. Стиль — как в титрах-заставках, где слово выводится рваным мелом на чёрном, а под ним тонкая подпись. Шрифт свой, процедурный: кириллица, латиница, цифры.

- [Скилл](skills/chalk-script-engine/SKILL.md)
- [Демо в одном HTML](skills/chalk-script-engine/demo.html) (≈35 КБ, движок ≈23 КБ)
- [Движок](skills/chalk-script-engine/chalk-script.js)
- [Кадры](skills/chalk-script-engine/previews/reveal.jpg)

## Сборка и проверка

Из каталога `packages/chalk-script-engine/skills/chalk-script-engine`:

```sh
python3 scripts/build.py
node scripts/bot_check.mjs demo.html /tmp/shots <путь к chrome-headless-shell>
```

Бот проверяет ПК, iPhone в портрете и альбоме, ошибки, отрисовки за кадр и наличие всех букв. Нужен Playwright (`npm i playwright-core`).
