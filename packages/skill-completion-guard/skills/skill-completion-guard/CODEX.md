# Codex — незавершённые работы v1.3.0

Основная очередь: [Issue #92](https://github.com/mpaykin1/skills/issues/92). Реальные открытые события: `completion-events.jsonl`.

1. В разрешённой сетевой среде выполнить полный pipeline на checkout, проверить кандидаты по всем пакетам, исключить примеры и устаревшие блокеры. Проверить корректность схемы, детерминированные ключи, исключение дубликатов, неполную инвентаризацию и отсутствие секретов.
2. Изолировать конфликт moviepy/Pillow, только если он влияет на нужный скилл; не менять общий Python. Проверить фактический импорт/потребитель, а не только pip check.
3. Подключить фактический вызов из Nexus, затем dispatch через существующий GitHub connector. Не создавать второй планировщик; не дублировать #92. Установку и закрытие подтверждать по точному HEAD.
4. Дополнительные OSS: pipdeptree (граф зависимостей, если uv недостаточно), Tenacity (ограниченные повторы исключительно временных ошибок), gh (только как резерв коннектору), actionlint (если изменяется Actions), OSV-Scanner (по lockfiles), XState (переиспользовать существующий Nexus Progress Guard, не создавать конкурирующий state machine). Их установка и рабочая интеграция не подтверждены. Закрепить upstream/версии и проверять реального потребителя; не ставить ради количества.
5. Установленный ChatGPT-плагин и GitHub main не обновлены. После проверок синхронизировать существующую/новую авторизованную релизную идентичность, не создавать дубль.

## Stage 1.2.0 — concrete remaining work
- pipdeptree and Tenacity absent; uv offline install failed, PyPI DNS exit 6. In approved network environment pin and install them into isolated runtime, prove optional graph and retry backends execute. Do not change shared Python.
- `uv pip tree` fallback actually ran (913 lines, exit 0); warning confirms MoviePy/Pillow conflict, not resolved. Inspect affected consumer before changing dependencies.
- Verify exact new `dependency_retry.py` and pipeline on checkout, including retry counts, absence of network by default, local-only graph file and repeat issue deduplication. Do not treat source adapters as installed OSS.
- Next after these blockers: GitHub CLI optional transport, with connector preference; check exact marker and issue body before writes. Do not duplicate existing Issue #92.

## Stage 1.3.0 — dispatch
- gh absent; direct GitHub DNS exit 6. Install pinned verified GitHub CLI in an authorized connected environment, authenticate without storing secrets in skill, verify pagination and exact committed dispatcher. Existing connector can read and update #92, marker confirmed. No new issue required for that key. Nexus automation remains unverified.
- Verify offline snapshot, open/closed/duplicate markers, malformed queues, redaction, legacy overlaps, lock and uncertain write recovery; enforce one dispatcher across hosts. Do not retry failed writes or fall back to connector until inventory reconciled.
- Connect existing authorized Nexus cycle to dispatcher; do not create new schedule. Preserve source queue when transport unavailable. Confirm a second run reuses the first issue.
- Next OSS: actionlint for actual Actions workflows, then OSV-Scanner for real lockfiles; reuse existing Nexus XState gate rather than duplicating it.
