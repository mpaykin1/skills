---
name: meta-hybrid-atlas-lithium
description: Mandatory procedural hybrid native WebGL2 architecture for game worlds and standalone HTML.
---

## META HYBRID × ATLAS × LITHIUM v1.0.0 — обязательный контракт
Для каждого нового игрового мира, автономного HTML и оптимизации существующих визуальных проектов по умолчанию использовать HYBRID × ATLAS × LITHIUM. Перед генерацией классифицировать ассеты и определить бюджет размера и качества.
- HYBRID: единый simulation clock, raWind/raBend с закреплёнными корнями и точками крепления, GLSL-деформация, вода/каустики, потоки и частицы. Для оригинальных сложных персонажей сохранять mesh, rig, точные клипы, контакты и идентичность. Не заменять оригинальную модель примитивом.
- ATLAS: нативный WebGL2/GLSL, процедурная детальная геометрия и фактуры из seed/параметров, общие атласы материалов/глифов, индексированные буферы, GPU instancing, batching, одноразовая загрузка. Не включать Three.js или иной тяжёлый runtime, если его функции полностью покрывает нативный renderer. Для защищённых существующих проектов допускается переходный слой до проверки паритета. Сохранять утверждённую композицию, масштаб, свет, стиль, анимации и управление.
- LITHIUM: чанки, детерминированные terrain/voxel-генераторы, шесть уровней LOD, frustum/distance culling, ограниченный бюджет генерации, освобождение GPU-ресурсов, контроль швов. Для строительства/разрушения применять voxel/CSG backend только при реальной реализации. Не выдавать браузерную адаптацию за полный native Lithium.
- Оптимизация: убрать дубли и неиспользуемые буферы, заменить подходящие данные генераторами и функциональными полями; сложные оригиналы хранить в компактном сжатом пакете, декодировать один раз. Не сокращать обязательные ассеты ради размера. Измерять фактические байты HTML, память, draw calls и производительность; не обещать фиксированный размер до сборки.
- Gate: сравнивать исходную и новую сцену при одинаковой камере/фазе; проверять все типы ассетов и движений, реальные кадры, offline file://, обе мобильные ориентации, отсутствие ошибок, контакты/физику и отказ WebGL. Если паритет не подтверждён — сохранять старую сборку, новую маркировать кандидатом. Не утверждать качество по факту загрузки моделей. Не ослаблять прежние guard-правила.
- Delivery: после каждого цикла передавать фактическое автономное HTML-вложение или проверенный attachment-download, никогда raw/blob/source URL. Сохранять Blender/GLB-исходники и прошлые сборки. Основной каталог игр не менять без разрешения.
Справочный пример: SAND THRONE, переходный нативный WebGL2-гибрид 45 семейств: сжатая исходная сложная геометрия, skeletal clips, процедурные вода/ветер, streaming LOD. Это не полный процедурный перенос всех моделей или готовая игра.

## Protected architecture and rollback
Before replacing any geometry, capture its semantic walkable surfaces, portal clearance and original mesh/collider transform. For each generated bridge or palace, require a connected path for the intended agent's actual radius and height, including both entry and exit, and verify it on the same collider used in the game. Reject a smaller build if it breaks traversal or introduces blocked openings; retain the last accepted build. This is an acceptance contract, not evidence of runtime implementation.
