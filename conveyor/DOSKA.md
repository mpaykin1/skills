# ДОСКА ASCII — все задачи по ASCII в одном месте (Claude, 04.12.2026)

Одна доска для всех работ по ASCII: конвейер игр, ASCII-бот, Бесконечные вертикальные миры (IVW) с корабликом и водой, бот-кузнец «ASCII-Кузница», правила в скилах.
Каждая задача принадлежит ровно ОДНОЙ полосе: **GPT** (короткий шаг до 6 минут) или **CODEX** (долгая работа). Чужую полосу не брать никогда, даже если задача свободна или брошена — так задачи не пересекаются.

Промпты (запускать только их):
- ChatGPT: https://github.com/mpaykin1/meta6-lab/blob/main/automation/prompts/ASCII_GPT.md
- Codex: https://github.com/mpaykin1/meta6-lab/blob/main/automation/prompts/ASCII_CODEX.md

Старые промпты (`real-ascii-parallel.md`, `real-ascii-finish.md`, `real-ascii-0.7.0.md`, `real-ascii-update-in-gpt.md`, `real-ascii-codex-universal.md`, `conveyor/prompts/GPT.md`, `conveyor/prompts/CODEX.md`, `IVW_ASCII_MNOGO_CHATOV.md`, `IVW_KORABLIK_I_VODA.md`, `ascii-forge-bot.md`) больше не запускать. Они остаются только **описаниями участков** (что именно сделать в участке E3, B2, P-dragon-tail и т.п.); кто и в каком порядке берёт — решает эта доска.

## Что Claude нашёл при проверке 04.12.2026 (и как решено)

1. **Код ASCII-скила переехал в `main`** (C01, PR #187). 13 старых PR всё ещё смотрят в мёртвую ветку `lab/real-ascii-converter-v010`: #130 (T7), #132 (T3), #134 (T4), #162 (T11), #163 (T5), #164 (T12), #176, #178, #179, #180, #181, #182, #188 (T-improve). → Их полезное переносит в `main` задача **C02/C03 (Codex)**, после переноса PR закрывается с комментарием «перенесено в #…». Новые PR в `lab/real-ascii-converter-v010` не открывать.
2. **C04 откатил бы IVW назад.** В `main` уже IVW 0.7.5 (PR #199), а ветка C04 импортирует старую 0.6.0. → C04 переделан: 0.6.0 не импортировать, подключать к конвейеру то, что уже в `main` (+ подъёмники PR #203).
3. **Правила «Каскадов»** (свечение, дымка, инерция камеры, резкость, «ничто не просвечивает сквозь другое») делаются в ветке `lab/real-ascii-converter-cascades-v4-layer-contract`, тоже от мёртвой `lab/…-v010`. → участок **R-cascades (GPT)**: перенести в `main` в SKILL.md скила Real ASCII.
4. **Кузница: развитие раньше основы.** Слова-свойства (F-word-ash, -dawn, -fireflies, -rain, -snow) сделаны, а сборщика F3 нет, и даже F1/F2 не влиты в `main`. → F1, F2 и F-word-* вливает **Codex (F-merge)**, затем F3. Новые F-word-* до первой цели не брать.
5. **IVW 0.8 (E1–E11) никто не начинал**, а кораблик и вода (W0, W1, B1, B5) идут. → E-участки идут в GPT-полосе по порядку, сборку/бота/выпуск делает Codex.
6. **C08** правил старый `conveyor/prompts/GPT.md`, который заменён новым промптом. → C08 закрыт как ненужный (PR #202 закрыть).
7. Все ветки стоят с ~08:30 UTC 04.12 — работа остановилась, ничего не потеряно: продолжать по NEXT.md.

## Полоса CODEX (долгая работа) — брать по порядку

| ID | Что сделать | Ветка / PR | Зависит от |
|---|---|---|---|
| C02 | Универсальный ASCII-переводчик без ручного адаптера + бот берёт игры из `conveyor/inbox` и очереди + `manifest.json` «бот не повторяется» (полное описание — `conveyor/TASKS.json`). Перенести в `main` полезное из PR #132, #134, #162, #163, #164 и T-improve #176, #178–#182, #188, затем закрыть их. Только эта задача меняет `.github/workflows/real-ascii-daily.yml`. | `work/conveyor/C02-ascii-from-inbox`, PR #189. Реальный план — в `conveyor/NEXT.md` этой ветки (корневой NEXT.md там старый, от C01). | — |
| C03 | Бот графики «не хуже эталона «Сумерки и пепел II»» + замер скорости (бывший T7, PR #130 перенести и закрыть). | `work/conveyor/C03-look-bot`, PR #195 | — |
| C06 | Бот проверки ошибок (meta-game-precision-guard). | `work/conveyor/C06-skill-qa-bot` | — |
| C07 | Робот конвейера `conveyor.yml`. | `work/conveyor/C07-conveyor-robot`, PR #197 | C02, C03, C06 |
| C04 | **Исправлено:** НЕ импортировать IVW 0.6.0 (откат). Убрать импорт 0.6.0 из ветки, взять IVW из `main` (0.7.5) + подъёмники PR #203 (после V-203), подключить к этапу `levels`. | `work/conveyor/C04-skill-levels` | C07 |
| C05 | Пакет `game-story-improver` 0.3.7 в `main` + этап `improve`. | `work/conveyor/C05-skill-improver` | C07 |
| F-merge | Кузница: влить в `main` meta6-lab ветки F1, F2 (с тестом 50 фраз), затем F-word-ash/-dawn/-fireflies/-rain/-snow (PR #478) как модификаторы, не ломая друг друга. Страница https://mpaykin1.github.io/meta6-lab/ascii-forge/ отвечает 200. | meta6-lab `work/ascii-forge/F-merge` | — |
| F3 | Кузница: сборщик `assembler.js` по сокетам + рецепты первой цели (`ascii-forge/PARTS.md`). | meta6-lab `work/ascii-forge/F3` | F-merge |
| F8 | Кузница: бот-проверщик 30 фраз (описание — `ascii-forge-bot.md`). | meta6-lab `work/ascii-forge/F8` | F-merge |
| F10 | Кузница в ASCII «Острове сумерек» отдельным слоем (эталон 0.7.7 не трогать). | meta6-lab `work/ascii-forge/F10` | F3, F8 |
| E7 | IVW 0.8: сборка `v080/play.html` (описание — `IVW_ASCII_MNOGO_CHATOV.md`). | skills `work/ivw/E7` | E2–E6 |
| E8 | IVW 0.8: бот `ivw-ascii-check.yml` (+ проверки кораблика B5 в нём же). | skills `work/ivw/E8` | — |
| E11+B7 | IVW 0.8: выпуск в `main` и gh-pages одним PR вместе с корабликом. | skills `work/ivw/E11` | E7–E10, B1–B6 |
| K-dev | Когда всё выше сдано: прогонять игры очереди по всем этапам, усиливать боты, новые виды уровней. Новая проблема → новая строка в этой доске (полоса CODEX). | — | — |

## Полоса GPT (шаг до 6 минут) — брать по порядку

| ID | Что сделать | Где занимать (claim) | Описание участка |
|---|---|---|---|
| V-<PR> | Независимая проверка любого открытого PR с этой доски (не своего). Сначала: #201 (W0), #203 (подъёмники), #189, #195, #197. Верно — «проверено» + скриншот; ошибка — точная причина и исправление в комментарии. Чужие ветки не править. | skills `claim/real-ascii/V-<PR>` (PR репозитория meta6-lab — `V-lab-<PR>`) | `real-ascii-parallel.md` (V) |
| R-cascades | Перенести правила «Каскадов» из `lab/real-ascii-converter-cascades-v4-layer-contract` в SKILL.md скила Real ASCII в `main` (свечение, дымка, инерция камеры, кинопост, контуры и резкость; **ни один объект не просвечивает сквозь другой** — например вода дырами внутри лодки). Отдельный PR в `main`, файл workflow не трогать. | skills `claim/real-ascii/R-cascades` | эта строка |
| R-<скил> | Правила «НИКАКИХ ПРИМИТИВОВ» и «ЗАКРЕПЛЁННЫЙ ЭКРАН» в скилах внутри ChatGPT — только те, у которых нет `done/real-ascii/R-…`. | skills `claim/real-ascii/R-<скил>` | `real-ascii-parallel.md` (R) |
| T2 | Правило ЗАКРЕПЛЁННЫЙ ЭКРАН во все SKILL.md: PR #136 в конфликте с `main` — влить свежий `main`, разрешить конфликты, сохранив чужое. | skills `claim/real-ascii/T2` | `real-ascii-parallel.md` (T2) |
| T6 | Закрепление экрана в подводной игре (meta6). | skills `claim/real-ascii/T6` | `real-ascii-parallel.md` (T6) |
| G-<игра> | Проверка опубликованной ботом игры `https://mpaykin1.github.io/skills/real-ascii-auto/<игра>/`: скриншоты оригинал / ASCII, телефон; одна проблема → точное исправление комментарием в PR C02. Код не менять. | skills `claim/real-ascii/G-<игра>` | `real-ascii-parallel.md` (G) |
| W1, B1–B6 | Вода и кораблик IVW (W0 — PR #201 ждёт V-проверки). | skills `claim/ivw-boat/<ID>` | `IVW_KORABLIK_I_VODA.md` |
| E1–E6, E9, E10 | IVW 0.8 на движке Real ASCII и с кнопками как в эталоне, по порядку E1, E2, E10, E3, E5, E6, E4, E9. | skills `claim/ivw/<ID>` | `IVW_ASCII_MNOGO_CHATOV.md` |
| F2b, P-<деталь> | Кузница: словарь деталей и детали из PARTS.md (первая цель: архитектура, драконы, огнестрел, персонажи; потом мосты, статуи, растения, огонь). До F3 деталь проверяется на временной подставке. | meta6-lab `claim/ascii-forge/<ID>` | `ascii-forge-bot.md`, `ascii-forge/PARTS.md` |
| F6, F7 | Кузница: свойства/глаголы и звук. | meta6-lab `claim/ascii-forge/<ID>` | `ascii-forge-bot.md` |
| S-<игра> | Один шаг этапа `rework`/`levels`/`improve` для игры из `conveyor/queue.json` по SKILL.md нужного скила. | skills `claim/conveyor/S-<игра>-<этап>` | `conveyor/README.md` |
| D-<коротко> | Постоянное развитие, когда всё выше занято: новая деталь Кузницы (F-word — только после первой цели), новый тип воды, ловушка для бота. Каждый раз новое и непохожее. | там же, где участок | — |

**Закрыто, не брать:** T1a–T1d, T3, T4, T5, T7, T8, T11, T12, T13 (их работа — в C02/C03), C01 (сдан), C08 (не нужен), новые F-word-* до сдачи F3.

## Состояние (обновляет каждый, кто сдал задачу: одна строка, дата, ID, ссылка)

- 2026-12-04 · Claude · доска создана, полосы разделены; старые промпты помечены «только описание участков».
