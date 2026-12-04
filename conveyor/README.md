# КОНВЕЙЕР ИГР: артефакт Claude → ASCII → проверка графики → 3 скила → готовая игра

Одна игра проходит этапы по очереди. Где она сейчас — в `conveyor/queue.json` (поле `stage`).

| # | Этап (`stage`) | Кто делает | Где лежит результат |
|---|---|---|---|
| 1 | `inbox` — игра выгружена из артефакта Claude | Claude (только он видит артефакты) | `conveyor/inbox/<id>/index.html` + `source.json` |
| 2 | `ascii` — перевод в ASCII | бот GitHub Actions (Real ASCII) + адаптер игры | `conveyor/games/<id>/ascii/index.html` |
| 3 | `look` — бот графики: не хуже эталона «Сумерки и пепел II» | бот GitHub Actions | `conveyor/games/<id>/look.json`; провал → `stage: rework` |
| 4 | `rework` — переработка ASCII | Codex / GPT | снова этап 2 |
| 5 | `levels` — скил «Многоуровневый» | Codex / GPT по SKILL.md | `conveyor/games/<id>/levels/index.html` |
| 6 | `improve` — скил «Улучшатель» | Codex / GPT по SKILL.md | `conveyor/games/<id>/improved/index.html` |
| 7 | `qa` — скил «Проверка ошибок и нестыковок» (бот играет сам) | бот GitHub Actions + Codex/GPT чинят | `conveyor/games/<id>/qa.json`; провал → назад на 6 |
| 8 | `done` — готовая игра, ссылка для владельца | бот публикует на gh-pages | `https://mpaykin1.github.io/skills/conveyor/<id>/` |

Эталон графики: принятая ASCII-игра «Сумерки и пепел II» —
https://mpaykin1.github.io/skills/real-ascii-converter/ascii.html (исходник: `lab/real-ascii-converter-v010`, `meta-assets/projects/experiment07/stage18/source-original.html`).

## Что сейчас мешает схеме работать (проверено Claude 2026-12-04)

1. **Нет выгрузки артефактов.** GitHub не видит артефакты Claude. Выгружает только Claude (по просьбе владельца или запланированной задачей). Папка `conveyor/inbox/` пока пустая.
2. **ASCII-бот умеет одну игру.** `real-ascii-daily.yml` собирает только «Сумерки и пепел II». Папки `adapters/` в `real-ascii-converter` нет, `daily-adapters.mjs` находит 0 адаптеров. Бот не смотрит в `conveyor/inbox/`. Код бота живёт в ветке `lab/real-ascii-converter-v010`, а не в `main`.
3. **Нет бота графики «не хуже эталона».** `check-ascii-look.cjs` сравнивает ASCII с оригиналом той же игры, а не с качеством эталона. Нет отправки на переработку.
4. **Скила «Многоуровневый» нет** ни в `catalog.json`, ни в ветках.
5. **«Улучшатель» не в main.** Есть только ветка `lab/uluchshatel` (`game-story-improver` — сюжет), не слита, нет запуска на GitHub.
6. **Проверка ошибок есть только текстом.** `meta-game-precision-guard` — инструкция для ChatGPT, бота, который сам играет в игру на GitHub, нет.
7. **Нет связки этапов.** Нет `queue.json`-робота, который двигает игру по этапам и публикует готовую.

Задачи на всё это — `conveyor/TASKS.json`. Промпты: `conveyor/prompts/CODEX.md` (длинная работа), `conveyor/prompts/GPT.md` (шаг на 6 минут).

## Важно

- Бесплатно: GitHub Actions в публичном репозитории, без платных API и без ИИ внутри Actions. Боты в Actions — только проверка и сборка. Творческую работу (адаптер, уровни, фичи) делают Codex и GPT по скилам.
- Правила владельца: https://github.com/mpaykin1/meta6/blob/main/AGENTS.md (переиспользовать рабочий код, НЕ ЛОМАТЬ РАБОЧЕЕ, ЧИСТЫЙ ЭКРАН, ЗНАЧКИ НЕ КВАДРАТИКИ, ТЕЛЕФОН БЕЗ ТОРМОЗОВ, ИГРОК НЕ ЗАСТРЕВАЕТ, ЗВУК, ПРОСТЫМИ СЛОВАМИ, БЕЗ ПОВТОРОВ).
- Каждая версия игры — отдельный файл; старая не перезаписывается.
