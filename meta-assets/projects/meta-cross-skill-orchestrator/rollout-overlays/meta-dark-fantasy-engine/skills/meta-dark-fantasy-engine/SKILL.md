---
name: meta-dark-fantasy-engine
description: Создавай атмосферные Dark Fantasy Action RPG по видео и эскизам, изометрические живые сцены, боевую магию, детализированные Sprite Stacking + 3D модели, синхронизацию анимаций и автономный HTML.
---

## META CROSS-SKILL ORCHESTRATOR v0.1.5 — project entry
Before any authorized game-project work, use the current installed `meta-cross-skill-orchestrator` skill; if unavailable, read the baseline at https://github.com/mpaykin1/skills/blob/09d541a9d9b1352fcabb8e12a0c30d73698228e5/meta-assets/projects/meta-cross-skill-orchestrator/SKILL.md. Reuse the same project/stage run_id and checkpoint. Assess every current owner-authored skill, execute applicable tasks in dependency order with real available tools, deduplicate target ownership, and never fan out from a child invocation. Preserve original assets, models, animations, protected branches and authorized scope. Save validated actual code/assets through META ASSETS and sandbox GitHub; verify readback. If no executor is available, mark blocked; never fabricate invocation. This hook applies only to authorized game-project work and grants no unrelated permissions, paid tools, deployment or background tasks.


## Mandatory META CHECKPOINT GUARD v1.2
Before any project work, before risky operations, after every completed stage and before ending this turn, execute the sibling `../meta-checkpoint-guard/SKILL.md` contract. Restore and maintain one stable project `START_HERE.md` and `PROGRESS.json` on the authorized GitHub working branch, save real source/assets to `/META ASSETS/<project_id>/`, update META ARTIFACTS for changed HTML, and verify both durable stores before claiming a stage is saved. Never overwrite original assets or lose previous checkpoints. If a store is unavailable, preserve available bytes and mark the exact pending sync blocker. This gate is mandatory for every project, including partial work and new chats; it does not replace existing quality or runtime gates.

# META Dark Fantasy Engine v0.3.0

## Роль
Оркестратор существующих META-скиллов, не новый конкурирующий движок. Референс: тёмная наклонная камера сверху, фиолетовая растительность, красные зоны, бирюзовые щиты, вращающиеся рунические окружности, магические вспышки и широкие дуги ударов. Реальный движок референса неизвестен. Не копировать чужие модели, музыку и текстуры. Создавать оригинальные авторские аналоги.

## Порядок работы
1. Game Style Forge: анализ кадров, палитры, масштаба, слоёв, камеры и боевых событий. Сначала изучить существующий проект и сохранить оригиналы.
2. Sprite Stacking Asset Planner → Asset Forge: полный инвентарь моделей и состояний, детализированная общая 3D/RGBA-основа, pivot, масштаб, коллизии, клипы, события, ракурсы. Никаких физических моделей из упрощённых примитивов. Хранить готовые ассеты в общей META Assets Library.
3. Blender Model Animation Enhancer + Hero Animator + Animation Quality: idle, ходьба, бег, рывок, каст, melee, получение урона, смерть, переходы. Обязательны независимые анатомические движения, контакты стоп, плавность, достоверное оружие; не деформировать утверждённые модели. Solid Motion Guard.
4. Game Style Forge + Voxel Atmosphere Engine: многослойная композиция, детализированная земля и архитектура, локальное освещение, туман глубины, отдельные слои ближней растительности и частиц. Не навязывать voxel-эстетику реалистичному источнику. Единственный Three.js renderer, одна камера и один EffectComposer. Текстуры PBR с emissive mask; независимые материалы земли, растений и магии; bloom только для HDR-эмиссии, без выбеливания кадра.
5. Effekseer combat: сложные авторские эффекты; Three.quarks: массовые дешёвые частицы. Один реестр FX, один общий clock, пул объектов и лимит частиц, ограниченное число динамических светильников. Не рендерить тот же эффект двумя движками. Руна/щит/след/молния/портал/взрыв являются VFX, а не физическими моделями. Прозрачные эффекты depthTest, depthWrite=false, порядок слоёв, мягкое пересечение с землёй. Экранный красный виньет только при уроне.
6. Rapier: единственный источник физического положения и коллизий. Recast: путь; AI выбирает действие, не двигает физическое тело отдельно. Фиксированный симуляционный шаг 1/60, ограниченные substeps, интерполяция рендера. События windup/impact/recovery с clip-local временем, урон ровно один раз на castId+targetId. VFX никогда не определяет попадание. Использовать runtime/combat-clock.js для событий и защиты от повторного попадания либо эквивалентный существующий модуль.
7. Обязательны animated-world-guard, solid-motion-guard, anti-freeze-guard, meta-live-html-standard из установленных пакетов; если недоступны, не заявлять PASS. Проверить старт, клавиатуру, touch, portrait/landscape, контекст WebGL, реальные кадры, FPS и память. Адаптивное качество уменьшает VFX, разрешение и тени раньше моделей/логики. Сохранить gameplay, модели, анимации.
8. После каждого этапа обновлять этот скилл и demo.html, не удалять предыдущие рабочие функции. Демонстрация автоматически оживлена, полноэкранна, без UI; игровая сборка отдельно с управлением. В автономном HTML встраивать все байты зависимостей, ассетов и музыки, без CDN/fetch. Публиковать только в согласованной песочнице; давать только реально доступный URL. Не выдавать техническую демонстрацию эффектов за игру. Не менять main/meta6 без разрешения.

## Боевой визуальный словарь
- Рунический телеграф: разметка радиуса → накопление → удар → рассеивание. Синхрон с фактической зоной урона.
- Щит: Fresnel-край, движущиеся узоры, отдельная реакция на попадание; механика щита независима от VFX.
- Дуга оружия: trail между двумя костными точками клинка, taper, короткий lifetime, отдельный контактный эффект.
- Снаряд: движется от источника к цели, след и частицы по реальной траектории; при попадании эффект привязан к точке контакта.
- Молния: разветвлённая динамическая ломаная, локальная вспышка без стробоскопа.
- Портал: вращающиеся концентрические слои, частицы, глубина, плавное начало и конец.
- Земля: decal/surface-aligned shader, никаких мерцающих coplanar плоскостей; освещение влияет на ближайшую среду.

## Текущее состояние
В комплекте автономный Canvas 2D VFX-просмотр (авторская анимация, не Three.js RPG) и независимый JS-модуль боевых событий. Внешние движки не встроены и не проверены совместно. См. references/integration.md для очередности интеграции и лицензий. Не утверждать, что зависимости установлены, если их байты, запуск и визуальный результат не подтверждены.

## Effekseer — этап 1: адаптер, upstream пока blocked
- Использовать `runtime/combat-vfx-router.js` и `runtime/effekseer-webgl.mjs`. Один authoritative event `{id,cue,position,duration}` на маркер анимации/контакт Rapier. Router ограничивает активные FX и повторные ID; VFX не меняют урон.
- Native backend — только короткие ударные эффекты, Quarks — фоновые частицы, GLSL — постоянные руны/щит, Mantaflow — огонь/дым; один эффект — один владелец. Локальный свет и звук получают тот же event отдельно.
- Единый tick в секундах; legacy Effekseer получает кадры `dt*60`, общий Three renderer и камера. Нативный draw только в проверенном проходе до bloom с восстановлением GL-state; иначе approved baked effect в основной сцене. Никаких самостоятельных RAF.
- Контекст передаётся только после реального init и успешного preload всех эффектов. `disableNative` при context loss; нельзя выдавать Canvas или mock за Effekseer. Прежний Canvas demo остаётся автономной авторской демонстрацией, теперь с общим FX router и дополнительным контактным выбросом.
- При нехватке бюджета уменьшать ambient частицы прежде основных сигналов боя, не менять механику. Не дублировать native и baked; при ошибке fallback только при наличии реальных ассетов.

### Что нужно доделать Codex
Загрузка официального архива 1.80.3 не удалась (DNS/переадресация). Получить официальный архив, сверить release и SHA256, лицензию MIT, разместить локальные JS/WASM и авторские .efkefc с ресурсами; реализовать init/preload/teardown, проверить actual WebGL context, depth, shared composer/bloom, context loss, file:// и мобильный FPS. Не считать установленным до фактической проверки. Современный EffekseerForWeb имеет другой API: не смешивать с legacy; миграция только после закрепления версии и проверки. После завершения заменить/дополнить demo реальными эффектами, сохранить прежние.

## Этап 2 — THREE-CustomShaderMaterial 6.4.0
- `runtime/magic-material.mjs` — ванильный CSM-адаптер с общей GLSL-функцией живых светящихся прожилок. Передаётся существующий THREE и clock; оригинальные PBR-материалы, карты, геометрия и анимации не заменяются, исходный материал восстанавливается при detach.
- Единый impact event направляется Effekseer (вспышка), Quarks (независимые фоновые частицы), CSM (локальная реакция поверхности), свету/звуку. CSM изменяет только эмиссию, не физику; один composer/bloom. Дедупликация ID, ограничение числа материалов, spatial falloff, экспоненциальное затухание, обновление uniforms без пересоздания шейдеров. Использовать только авторские UV и утверждённые поверхности. Не деформировать физические модели.
- `demo.html` сохраняет весь прежний Canvas VFX и добавляет оригинальный WebGL-слой пульсирующих магических прожилок с той же GLSL-функцией и существующим таймером. Один RAF; при отсутствии WebGL сохраняется прежний Canvas и рисуются авторские светящиеся прожилки, связанные с impact. Это не нативная CSM-интеграция.
- Обязательные дальнейшие задачи для Codex: `references/csm-runtime.md`; npm registry DNS EAI_AGAIN, фактический CSM runtime не установлен. Следующий этап xatlas после проверки совместимости. Не удалять предыдущий блокер Effekseer.

Локальная проверка: Chromium открыл HTML через set_content в обеих ориентациях, изменяющиеся кадры подтверждены; WebGL контекст недоступен, file:// заблокирован политикой среды. Нативные GLSL/CSM не проверены. Canvas fallback дополнен живыми прожилками.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ
ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ. 1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта.
