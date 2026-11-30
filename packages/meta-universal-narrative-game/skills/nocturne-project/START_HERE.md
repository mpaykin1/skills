# START HERE — NOCTURNE / Android Consciousness v0.6

## Контрольная точка
`demo.html` — 10489470 байт, SHA-256 `d370e91f2c61a56c46a10ce569699adb23d35c0e5ccdc189a4f3b03533090835`. Содержит код и встроенные ассеты. Сохранён без изменения байтов. Внешние исходники ригов/3D-геометрии в HTML не входят; не заявлять обратное.

## Что реализовано
2.5D Canvas, ночной город, дождь, молнии, НЛО, лодка, моральные дилеммы, фракции, автономные городские узлы, эвакуация, экономика, доставки, аудио Web Audio, сохранения. Предыдущая проверка: Chromium с ускоренным фиксированным шагом и имитацией хранилища; реальный смартфон не проверен.

## Скиллы и маршрутизация
Основной скилл и его поддерживающие скрипты находятся в этом же плагине. Остальные перечислены ссылками на уже установленные профильные навыки, не скопированы в этот пакет; проверяй наличие и версию перед запуском. Android Consciousness — встроенное в demo.html игровое ядро, не подтверждённый отдельный установленный скилл.
- `skills://plugins/meta-universal-narrative-game/meta-universal-narrative-game/skill.md` — сюжет, состояние, последствия.
- `skills://plugins/sprite-stacking-asset-forge/sprite-stacking-asset-forge/skill.md` — производство ассетов.
- `skills://plugins/hero-animator/hero-animator/skill.md` — персонажи и движение.
- `skills://plugins/hero-animator/animated-world-guard/skill.md` — живая сцена.
- `skills://plugins/animation-quality/animation-quality/skill.md` и `skills://plugins/animation-quality/solid-motion-guard/skill.md` — анатомия и контакты.
- `skills://plugins/meta-game-fusion/meta-game-fusion/skill.md` — интеграция.
- `skills://plugins/meta-game-repair/meta-game-repair/skill.md` — исправления и оптимизация.
- `skills://plugins/game-style-forge/game-style-forge/skill.md` — графика и атмосфера.
- `skills://plugins/music-skill/music/skill.md` — дальнейшая интеграция музыки; пока используется Web Audio.
- `skills://plugins/meta-game-fusion/meta-assets-library/skill.md` — общая библиотека кода и ассетов.

## Задание Claude / Codex
Продолжи demo.html с текущей точки. Прочитай основной SKILL.md и references/nocturne-rescue-blockers.md. Найди согласованный детальный риг NPC-01/GLB или создай соответствующий оригинальной модели источник; сделай walk/run/start/stop/turn/jump/land/stairs/interact/repair/combat/hit/death. Не деформируй и не скользи idle-кадрами. Подготовь гибрид Sprite Stacking + 3D, контакты стоп и разные ракурсы. Сделай проходимые крыши, улицы, лестницы, двери, лифты, интерьеры, столкновения и навигацию на основе реальной геометрии, не заменяя графику примитивами. Затем уникальные NPC, бой, MUSIC и оптимизация. Сохрани механику, сохранения, адаптивное управление, исходную стилистику. Используй бесплатные инструменты. Проверяй реальную работоспособность Blender/Rigify/экспортера: наличие скриптов проверки не доказывает установленное окружение. Возвращай автономный HTML без CDN и внешних загрузок. Не менять meta6 и main; отдельная песочница meta6-lab. Каждый этап сохраняй в META ASSETS и GitHub, а универсальные наработки — в соответствующих скиллах. Незакрытые блокеры фиксируй в исходнике и скилле. Не заявляй финальную готовность без проверки.

GitHub-публикация этой контрольной точки отдельно не подтверждена. Для Claude экспортируй этот проект и требуемые скиллы или передай ссылку на разрешённую GitHub-ветку после её фактического создания.
