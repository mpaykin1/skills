# Встраивание в игру

## Three.js
```js
// подключить: archsys.js, arch-core.js, arch-types.js, arch-mesh.js, arch-three.js (+ arch-giant.js, arch-flora.js, arch-hero.js по желанию; life-forge: life-core.js, life-three.js)
const L = ArchForge.level('castle', seed);               // план + места + руки + двор
const A = ArchThree({ THREE, scene, camera });
const V = A.show(L, { style: 'noir', life: true, hero: () => heroPos });
// в цикле: V.update(dt, heroPos); пол под героем: V.ground(x, z, y); при смене уровня: V.dispose()
```
Опции `show`: `style` (day/noir/horror/voxel/lantern), `life`, `lifeOn`, `decor`, `zguard`, `giants`, `portal`, `windows`, `flora`, `rain` (true/false, иначе по seed), `fogK` (множитель тумана).
`V.portal` — ворота на цели (`pos`, `yaw`); шаг в завесу — повод открыть следующий уровень. `V.windows`, `V.flora.count`, `V.rain` — что вышло.
`V.breatheAt(x, z, t)` — на сколько поднята дышащая земля; прибавить к высоте героя.
Герой: `ArchHero({ THREE }).make(seed)` путник (свет фонаря — `light`, `update(dt, t, speed, horror)`), `.makeMonk(seed)` балахон (`update(dt, t, speed, horror, wind)`).

## Движение
`const st = ArchForge.walker(L, x, z, y)` → каждый кадр `ArchForge.move(L, st, dx, dz)`; проверка пути ботом `ArchForge.autopilot(L, path, { speed })`. Ступень 0.38, спуск 1.25, радиус 0.28, рост 2.15.

## WebGL2 «Живых полей и стай»
`mountGL2(canvas, { ArchForge, ArchMesh })` → `show(L, { style })`, каждый кадр `draw({ time, eye, target, hero, yaw })`. Дома `zm` строит `Builder` движка, жизнь — группы движка (капли, фонари, флаги, трава, птицы, светлячки, пыль, туман).

## Полигон
`node scripts/build_polygon.mjs выход.html` — одна страница, код в одной функции. Параметры в адресе: `#type=castle&seed=3&style=lantern&years=150&hero=monk&engine=gl2`.

## Бюджет
Полигон: 28–60 отрисовок, 25–85 тыс. треугольников. Каждый слой (трава, окна, вороны, лучи, морось, ворота) — 1–2 отрисовки и всё движение в шейдере.

## Модели владельца (лапа, лес, замки)
```js
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
// models-data.js (ArchModelData: node scripts/models_data.mjs > models-data.js) и arch-models.js — подключить до arch-three.js
const models = ArchModels({ THREE, GLTFLoader, MeshoptDecoder, cloneSkinned }); models.preload();
const A = ArchThree({ THREE, scene, camera, models });   // руки уровня — его лапа, тип forest — его лес и замки
```
Лапа загружается один раз, у каждой руки свой скелет и своя анимация (`GIANT_REACH_BREATHE`). Тянущаяся подходит только туда, где над героем открытое небо (нет пола и крыши в его клетке). Цена: лапа 34 тыс. треугольников и 6 отрисовок, спящая и ворота по 4 тыс.; лес — 9 видов деревьев, 8 валунов и замок инстансами, по одной отрисовке на вид. Всё вместе 559 КБ.
