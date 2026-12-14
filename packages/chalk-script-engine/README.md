# Chalk Script Engine

Пакет скиллов v1.2.0: меловой шрифт и тонкий рукописный почерк с анимацией «штрих за штрихом», рисунки мелом и библиотека из 141 живого рисунка. Стиль — как в титрах-заставках, где слово выводится рваным мелом на чёрном, а под ним тонкая подпись. Шрифт свой, процедурный: кириллица, латиница, цифры.

- [Скилл](skills/chalk-script-engine/SKILL.md)
- [Демо-заставка в одном HTML](skills/chalk-script-engine/demo.html) (≈41 КБ, движок ≈28 КБ)
- [Галерея рисунков в одном HTML](skills/chalk-script-engine/gallery.html) (≈102 КБ, библиотека ≈62 КБ)
- [Движок](skills/chalk-script-engine/chalk-script.js) и [библиотека рисунков](skills/chalk-script-engine/chalk-lib.js)
- Кадры: [заставка](skills/chalk-script-engine/previews/reveal.jpg), [персонажи](skills/chalk-script-engine/previews/gallery_chars.jpg), [транспорт](skills/chalk-script-engine/previews/gallery_vehicles.jpg), [iPhone](skills/chalk-script-engine/previews/gallery_iphone_beasts.jpg)

## Что нового в 1.1

- 141 рисунок в 8 разделах: персонажи, звери, оружие, техника, транспорт, природа, постройки, эффекты.
- 5012 рисунков по каждой из 75 игр: герои, варианты, сцены и редкие предметы, у каждого своё движение; галерея с разделом на каждую игру и листанием страниц.
- 14 видов живого движения (качание, полёт, вращение колёс, пламя, искры, шаг, пульс, поршень и другие) с разными темпами; движение не зависит от FPS.
- Галерея с меню ☰ по разделам, подписями, касанием для приближения и инерционной камерой.
- По-прежнему одна отрисовка за кадр.

## Сборка и проверка

Из каталога `packages/chalk-script-engine/skills/chalk-script-engine`:

```sh
python3 scripts/build.py
node scripts/bot_check.mjs demo.html /tmp/shots <путь к chrome-headless-shell>
node scripts/gallery_check.mjs gallery.html /tmp/gshots <путь к chrome-headless-shell>
```

Боты проверяют ПК, iPhone в портрете и альбоме, ошибки, отрисовки за кадр, наличие всех букв, меню и касание. Нужен Playwright (`npm i playwright-core`).
