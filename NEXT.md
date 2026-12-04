# G-island — независимая проверка опубликованной игры

- Ш1: на gh-pages, commit [91a99d52](https://github.com/mpaykin1/skills/commit/91a99d52bc20dbae9b9ca178051e797ab96253e4), обе пары файлов `real-ascii-auto/island/` и `real-ascii-converter/` имеют одинаковые Git blob SHA: index.html — b3ea6329c70c51d7d39f4d10b3b5504c8fb9f0d5 (1 317 998 B); ascii.html — 511444407affebf7f21a0b037c2d942c66cb5c97 (1 311 398 B). Содержимое совпадает; код игры не изменён.
- Публичный URL не удалось открыть через web, локальная среда не разрешает DNS mpaykin1.github.io. Скриншотов и PASS визуала нет. Дефект игры не установлен; ветка done не создана.

## NEXT — Ш2
Открыть https://mpaykin1.github.io/skills/real-ascii-auto/island/ и https://mpaykin1.github.io/skills/real-ascii-converter/ в доступном браузере. На iPhone WebKit 390×844 и Android Chromium 412×915 снять одинаковые кадры оригинала и ASCII (X), фрагмент ×3, проверить ввод и фиксированный viewport. Если обнаружен дефект — указать точную причину, файл и строку в соответствующем PR конвейера, без изменения кода. После фактической проверки отметить done. До этого не объявлять визуальный PASS.
