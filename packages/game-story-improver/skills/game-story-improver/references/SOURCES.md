# Источники Z24
- Канонические правила 1.0, blob SHA 36ba152798d97934180b6a547a5f1318500dc742: https://github.com/mpaykin1/meta6-lab/blob/main/automation/uluchshatel/PRAVILA.md . Читай целиком через GitHub fetch_file, путь automation/uluchshatel/PRAVILA.md, ref main; сравни версию и SHA. В GitHub-пакете точная копия references/PRAVILA.md, при обновлении синхронизировать её с каноном. Не использовать краткое изложение вместо оригинала.
- https://github.com/mpaykin1/meta6-lab/blob/main/automation/uluchshatel/ISTOCHNIKI.md
- https://github.com/mpaykin1/meta6-lab/blob/main/reports/uluchshatel/PROGRESS.md
- https://github.com/mpaykin1/meta6-lab/blob/main/GPT.md
- https://github.com/mpaykin1/meta6/blob/main/AGENTS.md
- https://github.com/mpaykin1/meta6-lab/blob/main/rules/06-rabota-ii-s-kodom/KONTUR_BEZ_OSHIBOK.md
- https://github.com/mpaykin1/skills/blob/main/catalog.json
- https://github.com/mpaykin1/meta6-lab/blob/main/ETALONY.md
- https://github.com/mpaykin1/skills/tree/meta-assets-code-library-v1/meta-assets

Канонический PRAVILA 1.0, blob SHA `36ba152798d97934180b6a547a5f1318500dc742`; точная копия в `mpaykin1/skills`, ветка `lab/uluchshatel`, путь `packages/game-story-improver/skills/game-story-improver/references/PRAVILA.md`. Для новой версии правил требуется сверить новую каноническую версию и обновить pin.

Автосинхронизация: `node scripts/sync-rules.mjs`; проверка локальной копии без сети: `node scripts/sync-rules.mjs --check`. При недоступной сети читать канон через GitHub connector, не заявлять что файл встроен.
