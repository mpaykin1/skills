---
name: animated-world-guard
description: Required animated living-scene quality gate for game creation and mobile responsive gameplay. Trigger together with any playable HTML5 game, sprite/NPC motion, environment animation, or screen rotation request.
---


## Обязательный стандарт META GAMES — первый забег и прогрессия (06.12.2026)
При любой работе над игрой прочитать и применять [GAME_IMPROVEMENT_RULES.md](https://github.com/mpaykin1/skills/blob/main/GAME_IMPROVEMENT_RULES.md): мгновенный геймплей, визуальный туториал (максимум 3 механики за порцию), доступная демоверсия и очень плавная сложность, полезная смерть с мета-прогрессией за игровые ресурсы, лестница достижений с открытиями уже в первом забеге, измеримая воронка достижений и устранение точек оттока. Проверять применимые пункты на реальной игре, не имитировать аналитику и не ухудшать графику или управление. Для отдельного ассета сохранять эти свойства игрового цикла при интеграции.

# ANIMATED WORLD GUARD — MANDATORY FOR GAMES

Every time this plugin creates or modifies a PLAYABLE GAME, apply this contract. If character animation assets are missing, mark the game an incomplete preview, never silently ship a static scene. Preserve all source files and character identities.

# Живой мир — обязательное правило

1. КАЖДЫЙ персонаж, присутствующий на экране, должен иметь циклическую анимацию дыхания, изменения позы, действий или ходьбы. Статическая фигура, запечённая на фоне, считается ошибкой.
2. Никакие статические изображения, покачивание глобального спрайта на ±1px или мигание одной лампы не считаются полной анимацией мира. Нужны независимые покадровые деформации тела и убедительные действия, циклы продолжительностью не менее 1–8 секунд, разная фаза для каждого жителя.
3. В каждом жилом помещении в кадре должны происходить отдельные осмысленные события: персонажи общаются, готовят, читают, ходят; предметы реагируют, свет изменяется, частицы и погодные эффекты существуют. Действия героя — строго по команде пользователя.
4. Источник графики и личность героев неприкосновенны: один герой во всех ракурсах, без замены персонажей Canvas-фигурами; анимационные кадры готовы заранее и соответствуют авторской палитре.
5. Вертикальный телефонный экран полностью заполняется игрой (100dvh, safe-area), без чёрных полей и крохотного горизонтального окна. Поворот сразу перестраивает вид и управление в горизонтальную композицию; обзор пальцем, камера с сопровождением, кнопки доступного размера.
6. Перед выпуском игры запускайте браузер, наблюдайте несколько секунд и сравнивайте отдельные кадры внутри каждой комнаты: движения персонажей должны быть реально видны. Проверять портретную 390×844 и альбомную 844×390 ориентации. При отсутствии подтверждённых анимаций — блокировать релиз, не выдавать статический макет за живую игру.
7. HTML без внешних fetch/import/CDN при требовании автономной работы; запуск из file://. Нельзя заявлять о деплое без реального URL.


## Release gate
- All non-player characters are visibly active continuously: animated breathing, head, hands, interactions or looping physical motion. Moving an entire still image by one pixel is not enough.
- For source artwork, cut out each frozen person from the flattened original and rig/animate the same pixel identity, or use user-approved direction/action sprites. Never replace approved people with random new characters.
- Every occupied room has independent activity from multiple categories: interactions, object reactions, particle motion, lighting variation and environmental simulation.
- Do not drive hero actions without user input. Do not alter the hero on attack, standing, jump or turning.
- Mobile: full-screen portrait 100dvh with safe-area; real rotation adaptation to landscape; no dark margins; camera touch-pan and usable controls.
- Verify changes are *visible in the actual rendered frames* in portrait 390x844 and landscape 844x390, before delivering. If browser access fails, do not claim a visual PASS.
- Offline HTML must embed all engine, graphics and audio bytes when user demands autonomous HTML. Do not claim a public URL without deployment.

## BLACK SCREEN GUARD — mandatory release gate (ASH VEIL 2026-11-26)
- Never declare sceneReady or hide loading until at least two nonempty actual rendered frames have been verified. DOM/UI, a linked shader, native EGL or HTTP 200 alone is not proof. Probe distributed canvas pixels or inspect actual screenshots without UI; distinguish dark scenes from empty frames. Check shader compile/link, framebuffer, GL errors, texture limits, asset decode and context loss.
- Keep a visible compatible renderer during GPU initialization. On unavailable WebGL, shader/asset failure, blank frame, context loss or startup timeout, switch automatically to a playable fallback built from the SAME approved artwork and full action poses; use the same gameplay state and input. Clearly label degraded 2.5D mode, never claim it is full 3D. If fallback is not feasible show actionable error and block release. No primitive character replacements.
- Bound texture/memory budgets; decode big embedded base64 in chunks or typed-array loops, never Array.from/Uint8Array.from(atob(...)) for huge assets. Watchdog must cover initialization and runtime; recheck actual frames after resize, resume and renderer switching. Keep original assets immutable.
- Before delivery check real browser rendering, changing animation frames, movement/attack, normal and disabled GPU, context loss, desktop, portrait 390x844 and landscape 844x390. For standalone HTML check actual file:// where allowed. If unavailable mark that path unverified; do not claim release PASS. No reports unless requested.


## Animated fire — Mantaflow bridge
For burning scenes use the mantaflow-fire skill and verify actual changing flame frames in both rendering paths. Never use a still flame photograph. Preserve Black Screen Guard and approved art.

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, правило владельца 02.12.2026)
1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта. Полный текст: https://github.com/mpaykin1/meta6/blob/main/rules/01-stil-i-grafika/BEZ_PRIMITIVOV.md

## Hero Animator — additional release requirements
- Include a game in the ZIP only when **every on-screen character** has a visible looping action animation (or deliberate player-input-only state if the player character is standing still). NPCs: independent walk, idle, gesture, interaction clips; environment: lights, steam, wind/rain, details, reactions.
- For all static inhabitants in a provided reference picture, use cutouts/inpaint or recreate **approved** sprites preserving identity; NEVER leave characters frozen inside a flattened background.
- Confirm the animation loop is running before user action and continues during dialogue/idle; visible movement across repeated frames must be perceptible.
- Layout fills `100dvw × 100dvh` (respect CSS safe areas) in phone portrait; landscape adapts on rotation and stays playable. Camera crop must be navigable by touch pan or overview controls. Controls must remain reachable and keyboard must still work.
- When browser verification is available, verify UI in portrait `390×844` and landscape `844×390`, observe movement across multiple animation frames and no JS errors. If unverified, mark preview honestly, never PASS.
- No artist asset substitutes or self-triggered hero actions. Preserve preceding code, source, physics, identity and modules.
