# CINEMATIC 2.5D WORLDS — 0.3.2

Основной сохранённый runtime и готовый `../../cinematic.html` — v0.3.0 Codex. Не подменять готовую WebGL-сборку неподтверждённой. Дополнение 0.3.2: [Terrace Architecture](../terrace-architecture/START_HERE.md), [автономный Canvas-кандидат](../terrace-architecture/demo.html), `../../runtime/terrace-wiring.mjs`, `../../runtime/terrace-placement.mjs`.

`npm ci --ignore-scripts`, затем `npm run build` под Node 22+. Build теперь встраивает GLB и 64 среза в существующий Three.js pipeline, обновляет листву в его render loop, использует новый Canvas fallback. npm и WebGL2 в текущем сеансе недоступны: интегрированную сборку пока не получали. `python3 skills/terrace-architecture/build_preview.py` воспроизводит проверенный Canvas.

Предыдущий checkpoint: `../../checkpoints/20261202-runtime-03/checkpoint.json`. Текущий: `../../checkpoints/20261202-terrace-wiring-032/checkpoint.json`. Статус: `PROGRESS.json`; `opensource.json` сохраняет реестр Codex.
