# META Living Architecture v0.9.0
Сохрани весь актуальный SKILL.md релиза 0.4.2 и прежний demo.html. Для интерактивной архитектуры используй соседний модуль `../architecture-interactive-hud/SKILL.md`, `play.html` и `runtime/interactive-hud.js`, `runtime/interactive-hud.css`, `runtime/roof-repair.js`. Прежний demo.html — автоматическая сцена без интерфейса; play.html — ручное строительство, безопасное повреждение крыши после выхода жителя, затем ручное восстановление.
Восстановление: частный checkpoint v0.5.0 содержит overlay к релизу 0.4.2, прежний checkpoint v0.4.0 хранит исходную сцену. Полный архив текущего релиза недоступен из-за DNS; не перезаписывать его SKILL.md старой копией. Следующее действие: реальный peer-потребитель, Rapier/CSG при доступности.

Новый реальный потребитель: `../architecture-vertical-bridge/SKILL.md`, `runtime/vertical-bridge.js`, Infinite Vertical Worlds v0.7.0. Прежний дом сохранён; исправлена точная граница завершения таймлайна.

## Сохранение моста
В игровом режиме сохраняется только последняя стройка (ярус, ревизия, время). При повторном открытии возвращение на безопасную площадку соответствующего яруса; не полное сохранение героя/мира. Демо не записывает сохранения. В браузере с подставным Storage проверены восстановление в середине стройки, блокировка маршрута и завершение с тремя уникальными событиями. Нативный localStorage и file:// ещё не проверены: навигация среды заблокирована.

## Dawn Geometry
`../architecture-dawn-light/SKILL.md` и автономный demo.html: второе межскиловое подключение, исходный таймлайн и световой модуль. Основная игра и мост сохранены. Checkpoint: /META ASSETS/meta-living-architecture/checkpoints/v0.8.0-dawn.

## Real ASCII
`../architecture-real-ascii/SKILL.md` и `demo.html`: третья интеграция, оригинальная геометрия дома в исходном семантическом рендерере. Checkpoint /META ASSETS/meta-living-architecture/checkpoints/v0.9.0-real-ascii. Прежние демонстрации сохранены.
