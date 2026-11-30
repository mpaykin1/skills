# Hand-Drawn Cartoon Engine

Пакет скиллов v1.11.4 и рисованная SVG-сцена спуска капсулы. Пассажир и капсула движутся в Rapier 2D с фиксированным шагом 120 Гц. Демо включает JavaScript, WASM и рисунок в одном HTML.

- [Открыть опубликованное демо](https://mpaykin1.github.io/meta6-lab/preview/cartoon-capsule-rapier/demos/cartoon-capsule-rapier/demo.html?v=1.11.4&check=1)
- [Скачать HTML из репозитория](skills/hand-drawn-cartoon-engine/demo.html)
- [Исходный SVG-рисунок в HTML](skills/hand-drawn-cartoon-engine/previews/capsule-illustrated-v2.html)
- [Скилл движка](skills/hand-drawn-cartoon-engine/SKILL.md)
- [Скилл META Live HTML Standard](skills/meta-live-html-standard/SKILL.md)
- [Адаптеры и сборка](skills/hand-drawn-cartoon-engine/scripts)
- [Состояние интеграций и открытые задачи](skills/hand-drawn-cartoon-engine/references/CODEX.md)

## Сборка

Нужны Node.js с npm и Python 3. Из каталога `packages/hand-drawn-cartoon-engine` выполните:

```sh
npm ci --prefix skills/hand-drawn-cartoon-engine/scripts --ignore-scripts
python3 skills/hand-drawn-cartoon-engine/scripts/build_demo.py
```

Результат появится в `skills/hand-drawn-cartoon-engine/demo.html`. Чтобы проверить страницу в браузере, запустите локальный сервер:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory skills/hand-drawn-cartoon-engine
```

Откройте `http://127.0.0.1:8000/demo.html`. FFmpeg, OpenCV, Blender и другие инструменты подготовки кадров используются отдельными адаптерами. Их статус и требования описаны в CODEX.md.
