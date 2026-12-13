---
name: meta-architecture-system
description: Собирает из присланных готовых архитектурных элементов (дворцы, мосты, арки, башни) разнообразную проходимую сеть на нескольких уровнях с пандусами, двухъярусными виадуками и боковыми ветками; убирает Z-fighting и добавляет мелкое свечение. Используй, когда есть одобренные модели и по ним должен бежать герой.
---
# META ARCHITECTURE SYSTEM v0.1.0

Сеть из одобренных элементов: элементы не переписываются, детализация не падает. Меняется только то, как они стоят в сети: уровень, пандус, второй ярус, поворот, вариант параметров. Всё на GPU (WebGL2), геометрия строится в Web Worker, бесплатно, без CDN.

## Опирается на скилы библиотеки (не дублирует их)
- [META INFINITE ARCHITECTURE](../../../../meta-assets/projects/meta-sdf-csg/skills/meta-infinite-architecture/SKILL.md): правило разнообразия — новый элемент отличается от трёх последних своего семейства, Jaccard занятых ячеек 24×18×14 не меньше 0.13. Здесь тот же отпечаток (`fingerprint`, `jaccard`).
- [META SDF ARCHITECTURE](../../../../meta-assets/projects/meta-sdf-csg/skills/meta-sdf-architecture/SKILL.md): детерминированный seed, проверка доступного пути.
- [Infinite Vertical Worlds](../../../infinite-vertical-worlds/skills/infinite-vertical-worlds/SKILL.md) и [Vertical architecture bridge](../../../infinite-vertical-worlds/skills/vertical-architecture-bridge/SKILL.md): уровни, стриминг вперёд и выгрузка позади.
- [Solid Motion Guard](../../../animation-quality/skills/solid-motion-guard/SKILL.md): герой и его анимация не трогаются; пол сети даёт `groundAt`.
- [META Living Architecture](../../../meta-living-architecture/skills/meta-living-architecture/SKILL.md): элемент — дерево частей с родителями (pivot, bbox, центр).
- [PNG multiview guard](../../../skill-synergy-manager/skills/png-architecture-multiview-guard/SKILL.md) и [Hybrid Atlas Lithium](../../../meta-hybrid-atlas-lithium/skills/meta-hybrid-atlas-lithium/SKILL.md): проверка картинкой с нескольких точек.

Открытый код, на который опираются методы (код не копировался, переписан): Wave Function Collapse — правила соседства (mxgmn/WaveFunctionCollapse, MIT); SAT — теорема о разделяющей оси; жадная раскраска графа; дробление рёбер пополам без Т-стыков.

## Файлы
- `engine/archsys.js` — движок (UMD `ArchSys`, 18 KB): части, уровни, Z-GUARD, коридор, отпечаток, свечение, упаковка, планировщик.
- `engine/micro-glow.glsl` — мелкие искры на гранях (`archMicroGlow`), 1.4 KB.
- `engine/glow-points.glsl` — точки-огоньки (секции `// @@VS`, `// @@FS`), 1.1 KB.
- `elements/crystal-elements.js` — пример набора элементов: одобренные дворец и мост, обёрнутые в части. Байт в байт как в одобренной сцене (проверяет тест).
- `examples/crystal-deer/` — полная сцена с оленем: `geo-glue.js` (кухня воркера), `scene.template.html`, `build.js`.
- `test/test-archsys.js` + `test/reference.json` — самопроверка: `node test/test-archsys.js`.

## Порядок работы (универсальный)
1. **Элементы как части.** Каждый примитив элемента вызывай через `kit.wrap`, тогда у грани есть часть, у части родитель. Ничего в геометрии не меняй.
```js
const kit = ArchSys.createKit();
const pillar = kit.wrap((x, z, h) => { /* kit.tri(a, b, c, kind) ... */ });
const arch   = kit.wrap((x0, x1, y) => { pillar(x0, 0, y); pillar(x1, 0, y); /* свод */ });
arch(-3, 3, 4);           // часть «арка» с двумя дочерними «колоннами»
```
2. **Правила соседства (WFC).** Дворец → мост; мост → дворец или ещё мост (не больше двух подряд). Уровень меняется только на мостах. Структурная подпись (`'b'+пролёты+':'+подъём+':'+ярус`) не повторяет три последние своего семейства.
3. **Уровни, пандусы, ярусы.** `deckRemap` поднимает всё, что выше настила, на высоту `deck(x)`, а опоры под настилом растягивает. Короткие части (уже 3 единиц) едут целиком, длинные гнутся. Для пандуса сначала `subdivide`, только длинным частям.
```js
const deck = x => D + hOut + (hIn - hOut) * ArchSys.sst(-.72 * half, .72 * half, x);
if (hIn !== hOut) ArchSys.subdivide(kit, 2.4, (a, b, c, k, leaf) => isLong(leaf));
ArchSys.deckRemap(kit, D, deck, { rigid: 3, tier: twoTier ? .42 : null });   // tier: копия опор становится нижней аркадой
```
4. **Разнообразие.** После сборки элемента: `fingerprint` и сравнение с тремя последними. Меньше 0.13 — берётся следующий вариант параметров (см. `pickElement` в `geo-glue.js`). Размер элемента вдоль пути при этом не меняется.
5. **Z-GUARD — ни одной мерцающей грани.**
```js
const z = ArchSys.zguard(kit, { eps: .012, snap: 512 });   // {before: 1107, after: 0}
```
   Что делает: привязывает к сетке Int16 (что реально получит GPU) → ищет пары граней в одной плоскости с перекрытием (SAT) → раскрашивает граф конфликтов → сдвигает слой наружу на `слой·eps`, сдвиг по ключу (часть, позиция), поэтому стыки не рвутся → снова привязка → повтор до 5 проходов. Две разные цельные детали, касающиеся спинами, не трогает (их грани скрыты). Одна деталь, сложенная сама на себя, — конфликт.
6. **Коридор героя.** `corridorHits(kit, floor, {halfW, H, lift})` — 0 пересечений на мостах (lift .06) и во дворце (lift .3, сквозной проход).
7. **Мелкое свечение.** `glowPoints(kit, {rate: .028, lift: .04})` — огоньки на гранях рам и фонарей; шейдер `glow-points.glsl` рисует их аддитивно с проверкой глубины, 4 разных темпа, размер 1.5–7 px. `archMicroGlow` даёт искру 1 px с ореолом 3 px на гранях, гаснет вдали (fwidth). Без ряби и мерцания экрана.
8. **Упаковка и воркер.** `pack(kit)` → Int16 ×512, `packPoints` → огоньки; передача из воркера с transfer, без копий.
```js
self.onmessage = e => { const r = buildSegment(e.data); self.postMessage(r, [r.buf.buffer, r.glow.buffer]); };
```
9. **Сцена.** Ближняя плоскость камеры 0.5 (точность глубины), отражение рисуется без искр, свечение — после архитектуры. На слабом устройстве (tier 3) искры выключены, огоньков вдвое меньше, боковые ветки дальше 60 не рисуются.

## Проверка перед выдачей
- `node test/test-archsys.js` → ALL OK: элементы не изменились, мерцающих граней 0 (независимый счётчик), коридор свободен, сборка повторяема, соседи разные, блок героя байт в байт.
- Браузерный бот (headless Chromium, WebGL) на 1280×720 и 390×844: `crystalRoute()` показывает у всех готовых сегментов `zAfter: 0`, под героем сегмент готов, нет ошибок в консоли. Хуки: `#tier=N`, `#skip=S`, `#view=dx,y,z,tx,ty,tz`.
- Сборка: `node examples/crystal-deer/build.js out.html`. Пример весит 92 KB (одобренная сцена 66 KB: +26 KB на движок, свечение и сеть).

## Ограничения
Сеть идёт по прямой с боковыми ветками; `bend`/`arcPose` для дуг есть, в примере не включены. Тест Z-fighting проверяет плоскости с допуском 0.004 и перекрытием больше 0.001; касание по линии не считается.
