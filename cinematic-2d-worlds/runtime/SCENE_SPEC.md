# SceneSpec v1

Текущий импортёр читает один мир LDtk 1.5 с уровнями, вложенными в JSON. Масштаб по умолчанию 16 px/м. Координаты сцены в метрах, X вдоль улицы, Y вверх, Z в глубину. Импортёр складывает origin уровня, offset слоя и позицию сущности с поправкой на pivot.

| Сущность LDtk | Поля | Выход |
| --- | --- | --- |
| Building | Depth, Thickness, Material | assets |
| Collider | Depth, Thickness | colliders |
| Portal | Depth, Destination | portals |
| Light | Depth, Color, Intensity | lights |
| Ambient | Depth, Event | ambientEvents |
| Camera | Depth | cameraRail |

`Destination` содержит идентификатор уровня. `street.ldtk.json` — компактный тестовый экспорт совместимого поднабора, собранный из геометрии исходной сцены. Для редактирования в LDtk потребуется полноценный проект с определениями слоёв и сущностей. Камера, фасады, освещение и событие `steam` читаются рендерером. Коллайдеры и порталы пока представлены в данных.

Для производственных ассетов сохраните существующий контракт скилла для GLB, PNG-атласов, клипов, LOD, происхождения, прав и SHA-256. Для интеграции понадобится валидатор и загрузчик этих форматов.

## Источники

- `street-art.mjs` сохраняет генератор текстур дальнего плана из v0.1.0. Три фасада и мостовая загружаются из оригинальных PNG v0.2.0.
- `foundation-effects.mjs` — исходный модуль PNG Living 3D City из `packages/png-living-3d-city/skills/png-living-3d-city/runtime/foundation_effects.mjs` в коммите `be528c1c6e2e55ff9f68ea192081b50de566678b`. Сцена вызывает `installFoundationFX` и обновляет анимированный пар каждый кадр.
- Пины Three.js и postprocessing взяты из шаблона META Game Fusion. Физический и прочие модули скилла ожидают интеграции. Composer работает в единственном WebGL2-пайплайне.
