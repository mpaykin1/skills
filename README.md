# META SKILLS

Публичная библиотека авторских игровых скилов META GAMES. Оригинальные инструкции и переносимые скрипты: `packages/<name>/skills/`.

Для автозадач: прочитайте `catalog.json`, затем оригинальный `SKILL.md` нужного пакета. Проверяйте наличие зависимостей и реальное исполнение. Исходные бинарные ресурсы, неразрешённые сторонние материалы и секреты не публикуются. Импорт выполняется поэтапно; исходники без всех зависимостей не считаются полностью готовыми к исполнению.

## Skill Nexus: развитие скилов

При работе над улучшениями скилов читайте `catalog.json`: поле `skill` задаёт основной SKILL.md, а `additional_skills` — дополнительные модули того же плагина. Для `skill-synergy-manager` модуль `nexus-oss-evolution` описывает поиск и проверку open-source, интеграцию, сохранение качества и согласованную публикацию в ChatGPT/GitHub. Скрипт `scripts/oss_upgrade_gate.py` проверяет метаданные кандидата, но не заменяет CI, визуальные испытания и проверку лицензий. Изменения в ChatGPT требуют отдельного доступного авторизованного Plugin Creator; GitHub snapshot сам по себе не обновляет ChatGPT. Не считайте PR релизом `main` до слияния.

### Обновление всех скилов и действующих игр

Каждый запуск Skill Nexus обязан сначала обновить живой список установленных и новых авторских плагинов; читать `catalog.json`, `skills/nexus-project-operator/SKILL.md` и `skills/nexus-oss-evolution/SKILL.md` (пути из `additional_skills`). Для безопасного слияния полного снимка с реестром используйте `packages/skill-synergy-manager/scripts/nexus_catalog_sync.py`; новые плагины нельзя помечать опубликованными, пока исходники не перенесены и не проверены. После инвентаризации выберите один уже активный игровой проект с подтверждённым назначением скила, найдите и устраните реальный дефект либо улучшите общую OSS-зависимость. Не конкурируйте с четырьмя задачами SYMPHONIA за одни файлы. Обновление самого реестра не подтверждает работу игры.

### Автоматический контроль автозадач Skill Nexus

Модуль `packages/skill-synergy-manager/skills/nexus-automation-supervisor/SKILL.md` требуется при каждом цикле Skill Nexus :48. Получи полный текущий реестр скилов и `Automations.peek` по всем активным задачам, затем отдельные `peek({jawbone_id})` с результатами запуска. Различай упоминание скила в инструкции и реально подтверждённый вызов/артефакт. Выявляй повторные нулевые прогоны, блокеры, нарушения ownership, неосуществлённые OSS-зависимости и исправляй одну проверенную первопричину. Для структурированного снимка доступен `scripts/nexus_automation_audit.py` (stdlib). `scripts/nexus_oss_venv.py` принимает только зафиксированный `==version` и SHA-256 lockfile, по умолчанию ничего не устанавливает, при `--execute` устанавливает только в изолированную среду. Реальный запуск CLI не доказывает работу исходных игровых инструментов. Четыре задачи SYMPHONIA не перенастраиваются без доказанного дефекта; не меняй их роль, расписания и защищённые пути.


## Current release mirror (2026-12-01)

`catalog-current.json` tracks the current owned ChatGPT packages, with per-release public source snapshots under `releases/<name>/<version>/`. `catalog.json` resolves to the current snapshots; previous `packages/` paths remain for compatibility. Repository-only skills are tracked separately. A version match is not full binary parity. For every update, apply the [Nexus release synchronization companion](packages/skill-synergy-manager/skills/nexus-release-sync/SKILL.md) and existing installed Nexus OSS Evolution gate; run `python scripts/check_current_catalog.py` after checkout. Never publish credentials, private assets or unchecked vendor content.
