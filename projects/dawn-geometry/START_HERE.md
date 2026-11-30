# Dawn Geometry — продолжение проекта
Снимок исходников, не готовая игра. Версия Dawn Geometry 0.17.0.
1. Прочитать plugins/dawn-geometry/skills/dawn-geometry/SKILL.md и CODEX-TODO.md; затем skills/meta-assets-library/SKILL.md в том же плагине.
2. Общая библиотека META ASSETS: 2 из 5 этапов завершены. Этап 3 — обязательное подключение всех авторских скиллов, затем 4 — наполнение, 5 — фактическое повторное использование другим скиллом. Общий протокол: https://github.com/mpaykin1/skills/tree/meta-assets-code-library-v1/meta-assets
3. Затем создать автономный demo.html рядом с SKILL.md Dawn Geometry: достоверно анимированный кот в огромном мире коробок, бег, прыжки, естественная анатомия, гибрид sprite stacking + 3D, стиль тонких световых линий на чёрном. CPU/free tools, не заменять кота примитивами. Сохранять прежние наработки.
4. Шесть интеграций Feline Motion Engine пройдены на уровне адаптеров: Rigify Cat/DeepLabCut/Anipose, MuJoCo, Pinocchio/Crocoddyl, Ruckig, Rapier, Ozz/ACL. Нативные установки и реальные клипы не завершены. Закрыть задачи CODEX-TODO.md, включая contact-aware Crocoddyl, IK, захват края, native audit и браузер. Main и meta6 не менять.
5. Зависимости: Skill Nexus 1.11.2, Animation Quality 0.21.14, Blender Model Animation Enhancer 1.10.6, Sprite Stacking Asset Forge 0.9.1, META Game Fusion 2.4.28, Hero Animator 0.20.2, Game Style Forge 1.16.5, Monster Anatomy 3D 2.1.1. См. добавленные исходники и инструкцию о неперенесённых зависимостях; нативные пакеты и weights необходимо получить из официальных источников.
6. Приватный архив концептов и кода: /META ASSETS/dawn-geometry/dawn-geometry-source-0.16.0.zip, manifest SHA256 f5513b2f830eb68b3ef8717865e278452eade219318b0cb1449e1cbddb47002c. Для доступа нужен владелец или авторизованная ChatGPT Library. Не публиковать приватные картинки, credentials или закрытые ресурсы. Реальных GLB/клипов ещё нет. Публичный GitHub содержит исходный текст; это не полная копия бинарных ассетов.

## Актуальная точка продолжения
https://github.com/mpaykin1/skills/blob/meta-assets-code-library-v1/meta-assets/RESUME.md
Этап 3 не закрыт. Индекс 1618 записей / 31 пакет; восстановление точного исходника проверено, выполнение нативного потребителя ещё нет. Сначала завершить библиотеку. Приватный checkpoint 20261201-01 сохранён в Library владельца.
