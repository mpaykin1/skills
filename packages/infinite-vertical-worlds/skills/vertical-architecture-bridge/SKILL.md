---
name: vertical-architecture-bridge
description: Rebuild existing suspension bridges in Infinite Vertical Worlds using the actual META Living Architecture timeline and the host shore solver; keep all prior traversal mechanics.
---

## Обязательный стандарт оптимизации ASCII — 30 правил (06.12.2026)
При любой работе над ASCII-игрой или её ассетом обязательно прочитать и применять [ASCII_OPTIMIZATION_RULES.md](https://github.com/mpaykin1/skills/blob/main/ASCII_OPTIMIZATION_RULES.md). GPU-first, устойчивые мировые глифы, инстансинг, карта материалов, LOD/impostors, culling, streaming, кэширование, 16-bit модели, клетки 3,6 CSS px мобильный / 3,0 ПК / минимум 2,4, адаптивная частота и обязательный гейт «ТЕЛЕФОН БЕЗ ТОРМОЗОВ». Не чередовать половины кадра, не ухудшать исходную графику, физику или анимации. Для отдельного ассета применять относящиеся к нему пункты, для релиза — все применимые; цели размера и FPS подтверждать измерениями.




## Обязательный стандарт META GAMES — первый забег и прогрессия (06.12.2026)
При любой работе над игрой прочитать и применять [GAME_IMPROVEMENT_RULES.md](https://github.com/mpaykin1/skills/blob/main/GAME_IMPROVEMENT_RULES.md): мгновенный геймплей, визуальный туториал (максимум 3 механики за порцию), доступная демоверсия и очень плавная сложность, полезная смерть с мета-прогрессией за игровые ресурсы, лестница достижений с открытиями уже в первом забеге, измеримая воронка достижений и устранение точек оттока. Проверять применимые пункты на реальной игре, не имитировать аналитику и не ухудшать графику или управление. Для отдельного ассета сохранять эти свойства игрового цикла при интеграции.
# Vertical architecture bridge
Read the installed META CROSS-SKILL ORCHESTRATOR, META FINISH, META CHECKPOINT GUARD, META ASSETS, META Game Repair, Solid Motion Guard and Animated World Guard at the outer project boundary. Preserve existing assets, controls, game logic, original world geometry and authorized sandbox. Use no paid tools. Do not modify protected main/meta6 or unrelated branches.
The real consumer is `../infinite-vertical-worlds/`: `architecture-construction.js` (original META Living Architecture timeline, exact-end fix), `architecture-site.js` (authoritative transaction), `architecture-bridge.js` (consumer). `Voyage.tick` drives construction at the existing fixed timestep. B or bridge icon starts only at a stationary stair hub, closes this tier's shore access and bridge support, and opens them after abutments, deck and rail stages complete. One active job; monotonic revision, no duplicate stage event IDs within the job. Other tiers and traversal controllers remain available. The renderer samples the original bridge geometry in stage order and retains the host deformation. No second physical world or renderer. This is guided replacement, not rigid-body fracture. Use the existing host to handle other structures. Do not assert Rapier/CSG integration or complete 3D physics. The active build is in-memory only; persistent saves across reload are still pending. Actual browser file navigation is blocked in the current environment; content was loaded offline in Chromium. No new graphical placeholders. Run `python ../infinite-vertical-worlds/build.py` to regenerate the two HTML modes; preserve the automatic demo without UI. Check safe start, route gate, final exact progress, duplicate rejection and crossing both ways; verify both screen orientations. Save candidate sources and HTML to META ASSETS and authorized GitHub, update META ARTIFACTS; do not treat source sync as full visual acceptance.

## Persistent bridge checkpoint
BridgeAssembly.snapshot/read/write/restore stores one validated tier-scoped record under meta.cascades.bridge.v1. Restore uses Voyage.create(tier), existing authority and reconstructed event ledger, never re-emits completed stage events. The host uses actual localStorage if accessible; saves every 0.25 simulation seconds and at pagehide; storage errors fail without stopping gameplay. Demo does not save. Native persistence unverified, isolated Chromium storage substitute validated. Full player save is out of scope.

# ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, все игры и все скиллы, 02.12.2026)

Решение владельца 02.12.2026 (ASCII-версия «Острова сумерек»): «Когда включается карта, объекты обозначены примитивными квадратиками. Такого быть никогда не должно. Нельзя использовать примитивы. Объекты на карте нужно обозначать похожими на эти объекты значками». И в тот же день: «Нужно, чтобы промпт искал примитивные решения в игре и заменял на классные, интересные, графичные».

## Правило

1. **Запрещены примитивы** вместо настоящих объектов — в мире, на карте, на мини-карте и в интерфейсе. Это квадраты, прямоугольники, кубы-, круги- и шары-заглушки, плоские одноцветные полоски (здоровье, комбо, прогресс), простые кнопки и рамки без рисунка, плоские вспышки и эффекты, одноцветные частицы, пустые фоны, резкие появления без анимации.
2. **Карта и мини-карта:** каждый объект (герой, враги, дома, деревья, сундуки, предметы, цели, порталы, вода) обозначается **узнаваемым значком, похожим на сам объект**: силуэтом или маленькой пиктограммой из ассетов игры. В ASCII-версиях значок — узнаваемый символ объекта, а не квадрат.
3. **Сам ищи примитивы.** При каждой работе с игрой пройди все экраны (старт, игра, бой, карта, меню, финал) и составь список примитивных решений. Каждое замени на классное, интересное, графичное решение в стиле этой игры: рисованные значки и пиктограммы, полоски из рисованных элементов (сердца, руны, звенья), живые анимированные эффекты со свечением и частицами, кнопки с рисунком и откликом на нажатие.
4. **Только из своего.** Замены собираются из ассетов и кода, которые уже есть в игре (правило переиспользования из AGENTS.md). Эталон не ломать: замена кладётся слоем поверх (правило НЕ ЛОМАТЬ РАБОЧЕЕ), лишняя нагрузка на телефон запрещена (ТЕЛЕФОН БЕЗ ТОРМОЗОВ).
5. **Бот-проверка перед выдачей:** бот открывает все экраны и карту и ищет одноцветные квадраты, прямоугольники, круги и плоские полоски без рисунка, а также меши-заглушки (BoxGeometry, PlaneGeometry, SphereGeometry одного цвета без текстуры) на месте настоящих объектов. Найден хоть один — исправь сам, потом выдавай. «Нашёл примитив» без исправления — не отчёт.
6. **Список «было → стало»** сохраняется в прогрессе проекта (PROGRESS.json или журнал игры). Владельцу показываются картинки «было → стало».
7. **Скиллы:** это правило дословно входит в инструкции каждого скилла владельца (ChatGPT и mpaykin1/skills).

## ЗАКРЕПЛЁННЫЙ ЭКРАН

ЗАКРЕПЛЁННЫЙ ЭКРАН. На телефоне страница, canvas, HUD и кнопки игры жёстко неподвижны: ничего не тянется, не прокручивается, не прыгает, не масштабируется, нет резинового отскока и белых полос — ни от джойстика, ни от двух пальцев, ни от поворота телефона. 3D-камера при этом плавно сопровождает героя; джойстик двигает только героя. Перед выдачей бот 20+ секунд двигает джойстик на iPhone (WebKit) и Android (Chromium) эмуляторах и проверяет: scrollX=scrollY=0, размер и положение canvas и кнопок не изменились ни на пиксель, нет залипших касаний. Провал — исправь сам, потом выдавай. Полный текст: https://github.com/mpaykin1/meta6/blob/main/fix.md (камера — по graf.md §26).
