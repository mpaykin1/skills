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
2. **ASCII-бот умеет одну игру.** Workflow `real-ascii-daily.yml` уже в `main` и запускается каждые 15 минут, публикует в gh-pages `real-ascii-auto/<игра>/` (сейчас только «Остров»: https://mpaykin1.github.io/skills/real-ascii-auto/island/). Код скилла ещё в ветке `lab/real-ascii-converter-v010` (задача C01). Адаптеров других игр нет, бот не смотрит в `conveyor/inbox/` (задача C02).
3. **Нет бота графики «не хуже эталона».** `check-ascii-look.cjs` сравнивает ASCII с оригиналом той же игры, а не с качеством эталона. Нет отправки на переработку.
4. **«Многоуровневый» не в main.** Готовый скил `infinite-vertical-worlds` v0.6.0 (ярусы, по которым спускаются и поднимаются; 29 механик подъёма/спуска; обратимые маршруты; вода между ярусами; стриминг для телефона; совместим с Real ASCII) лежит только в ветках `lab/infinite-vertical-worlds-v0X0`. Его надо перенести, а не писать заново (C04).
5. **«Улучшатель» не в main.** Готовый скил `game-story-improver` v0.3.7 (тупики, непонятные места, повторы, сюжет, диалоги, фичи из ассетов игры, доказательство ботом) лежит только в ветке `lab/uluchshatel`. Его надо перенести, а не писать заново (C05).
6. **Проверка — готовый скил `meta-game-precision-guard` v2.16** (все действия игрока и последствия, первопричины ошибок, оптимизация без роста размера, Anti-Freeze, микродетали физики/анимации/звука/NPC/интерфейса). Не хватает только бота, который выполняет его автоматизируемую часть на GitHub (C06).
7. **Нет связки этапов.** Нет `queue.json`-робота, который двигает игру по этапам и публикует готовую.

Задачи на всё это — `conveyor/TASKS.json`. Промпты: `conveyor/prompts/CODEX.md` (длинная работа), `conveyor/prompts/GPT.md` (шаг на 6 минут).

## Зоны (чтобы задачи не мешали друг другу)

- Конвейер (ветки `claim/conveyor/*`): всё по ASCII-переводу, ботам и скилам — C01–C07 и дальше.
- Промпт https://github.com/mpaykin1/meta6/blob/main/work-notes/ai/prompts/real-ascii-parallel.md (ветки `claim/real-ascii/*`): только правила в скиллах ChatGPT (R), проверки PR (V), проверка опубликованных игр (G), T2, закрепление экрана подводной игры (T6), T9.

## Важно

- Бесплатно: GitHub Actions в публичном репозитории, без платных API и без ИИ внутри Actions. Боты в Actions — только проверка и сборка. Творческую работу (адаптер, уровни, фичи) делают Codex и GPT по скилам.
- Правила владельца: https://github.com/mpaykin1/meta6/blob/main/AGENTS.md (переиспользовать рабочий код, НЕ ЛОМАТЬ РАБОЧЕЕ, ЧИСТЫЙ ЭКРАН, ЗНАЧКИ НЕ КВАДРАТИКИ, ТЕЛЕФОН БЕЗ ТОРМОЗОВ, ИГРОК НЕ ЗАСТРЕВАЕТ, ЗВУК, ПРОСТЫМИ СЛОВАМИ, БЕЗ ПОВТОРОВ).
- Каждая версия игры — отдельный файл; старая не перезаписывается.
