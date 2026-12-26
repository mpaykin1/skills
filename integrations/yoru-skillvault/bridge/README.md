# Yoru ↔ META: первый рабочий мост, W18
**Единственный диспетчер — существующий META CROSS-SKILL ORCHESTRATOR.** Это небольшой адаптер в существующем маршруте `dispatcher.py`; не новая служба, очередь, скилл или движок. `routes.json` описывает роль каждого инструмента и обратный маршрут дефекта; не утверждает исполнение ещё не подключённых категорий.

## Настоящий проход фонарей
Использованы три уже авторизованных оригинальных seed-модели Violet/Engraving, контрольные квитанции из 0.1.23. Сохраняем их SHA. Реальный генератор Engraving заново создаёт GLB. Yoru Reference Modeling выполняет native Blender dimension / topology check. Atlas Lithium запускает действующий исходный Meshoptimizer 0.25.0 (изменяется только список seed в копии staging). Декодер восстанавливает каждый GLB побайтно, Khronos проверяет raw и packed. Yoru Game Asset Modeling исполняет исходные функции чтения GLB, измерения граней, UV и сокетов. Yoru Reference Modeling повторно запускает три ортографических проверки по маскам точного master; проверяет также ошибочную трансформацию в контролируемом тесте, возвращает её владельцу размещения, восстанавливает старую трансформацию и повторяет проверку. Все данные сдаются через существующий диспетчер в локальное хэш-дедуплицированное хранилище. Готовый игровой мир и iPhone в этом проходе не менялись. Проверяется сохранение исходной модели, не паритет Eldermere.
```
python lantern_route.py --forge-dir /path/to/engraving/scripts/lantern-forge --reference-dir /path/to/approved-seed-receipts --dependencies /path/to/lantern/deps --staging /path/to/empty-staging --library /path/to/meta-assets --dispatcher /path/to/existing/dispatcher.py --run-id unique-run
```
Потребуются Python+NumPy, Blender 4.3.2 (Workbench), Node, локальные pinned meshoptimizer@0.25.0, gltf-validator@2.0.0-dev.3.10. Пин исходного генератора и пакера обязателен; неизвестную ревизию не запускать. При несовместимости версии, коде без лицензии, отсутствии доказательств или провале проверки возвращать HOLD, не создавать новый диспетчер.

## Настоящая диагностика движений титанов
```
python keyframe_route.py --source-dir /path/to/three-approved-titan-glbs --staging /path/to/empty-actor-staging --library /path/to/meta-assets --dispatcher /path/to/existing/dispatcher.py
```
Keyframe Coach читает реальные скелеты и Actions, проверяет циклы, квартернионы и движение стоп на имеющихся CC0 донорских движениях. Это **только диагностика**, она не генерирует анимацию, не правит утверждённые клипы и не даёт права на выпуск. Нецелые концы кадров upstream округляет вниз, поэтому seam-алерты требуют точной проверки в исходном времени; оценка скольжения стоп не заменяет проверку фактического рельефа и контактов мира. Все алерты возвращаются в Animation Quality + Hero Animator, далее применить разрешённый готовый донор и точный native QA или HOLD_TRANSFER_TO_CLAUDE.
 
## Обратная связь
`route_contract.plan` до запуска проверяет категорию, SHA, права и source-only правила. `feedback` возвращает структурированный HOLD и владельца конкретного этапа: геометрия → кузница/Yoru, размещение → Precision Guard, после сжатия → Atlas Lithium, свет → Living Light, анимация → Animation Quality, запуск → Game Repair. При повторном успехе обновлять **ту же карточку** META ASSETS, не утверждать импорт в другом проекте без его собственной нативной приёмки. Весь процесс использует одну существующую очередь META FINISH. Отдельные Python-проверки не доказывают всю игру или художественное качество. Для других категорий маршруты описаны, но программные связки поочерёдно надо выполнить на реальных моделях.
 
## Права и источники
- `vendor/{silhouette_metrics.py,mesh_report.py,silhouette_iou.py,validate_glb.py}` — неизменённые MIT-файлы из проверенного пользователем форка `mpaykin1/yoruskills`; исходный автор Colin Urban, MIT notice рядом. Исходная лицензия и точные blob SHA в SOURCE-PINS.json. Использовать только для разрешённых игровых объектов.
- `vendor/keyframe-coach/audit.py` — неизменённый MIT Guilherme Mateus, license рядом. Только read-only диагностика для нашей игры.
- Other Yoru original/NC/unknown code not vendored here; no automatic download/execution. No Skill Vault publishing or paid dependencies started.
- Все исходные GLB остаются в разрешённой библиотеке/локальном staging; публичная ветка содержит только исходный код адаптера и технические доказательства, не частные модели и не донорские клипы.
