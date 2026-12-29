# Набор деталей: `AfterlightDetail`

`const AD = AfterlightDetail(THREE, { seed, density, phone, texSize, chunk })` — `seed` меняет всю кладку; `density` 1 для телефона, 1.6 для витрины на компьютере (камень мельче, около 210 тысяч треугольников вместо 148); `phone` сам определяется по пальцу; `texSize` 512; `chunk` 14 м, по кускам прячется невидимое.

## `AD.upgrade(scene, o)` — коробки в настоящие вещи

Находит простые меши и строит на их месте деталь. Старый меш невидим, но остаётся в сцене: столкновения и лучи работают.

| Простой меш | Что появляется |
|---|---|
| высокая тонкая коробка | кладка, цоколь, пояс |
| `ExtrudeGeometry` с дырами | кладка в обход проёмов, клинья, витраж; круглый проём — кольцо с болтами |
| столб | база в три ступени, курсы камня, хомуты, капитель |
| плоская коробка внизу / наверху | плиты / фермы с досками или стеклянный свод |
| огромная плоская коробка | неровная земля |
| труба, тор, конус | труба с фланцами, кольцо, плафон |
| икосаэдр | скала с гребнями |

Материал узнаётся по имени меша или материала: `wall`, `plaster`, `stone`, `column`, `tile`, `pool`, `metal`, `rust`, `wood`, `rock`. Неузнанное остаётся в `AD.log.left` — просмотри и доделай руками.

Настройки: `inside` точка внутри зала; `floorY`; `roof: 'glass'` и `rise` высота свода; `broken` доля выбитых стёкол; `both: true` обрабатывать обе стороны стен; `skip: mesh => bool`; `waterDip` на сколько плитка видна под водой. Меш с `userData.keep` не трогается, с `userData.dynamic` — деталь едет вместе с ним.

## `AD.dress(o)` — то, чего в игре не было

| Ключ | Пример |
|---|---|
| `machines` | `{ at: [4.5, 0, -8], n: [-.6, 0, .8], scale: 1 }` — котёл, шестерни 36/26, барабан с тросом, сфера. Главный предмет. |
| `regulators` | `{ at, n, scale }` — то же на стену |
| `lanterns` | `{ at, scale, power, range }` — фонарь и его запечённый свет |
| `gauges` | `{ at, n, r }` |
| `pipes` | `{ path: [[x,y,z], …], r, every }` |
| `cables` | `[[x,y,z], [x,y,z], провис]` |
| `rubble` | `{ area: [x0, x1, z0, z1], n, size: [.06, .34] }` |
| `crags` | `{ at, size: [x,y,z] }` |
| `glows` | `{ at, dir, color, power, range, soft }` — бесплатный запечённый свет: окна, небо, вода, дальние лампы |

## Остальное

- `AD.build(scene)` — собрать в общие сетки и запустить текстуры в отдельном потоке: сначала 128, потом 512, экран не замирает.
- `AD.bakeLight(renderer, scene, { moon, moonPower, probe, bounds, envPower })` — тень луны и отражения запекаются один раз, живых теней нет. После каждого пересоздания `AfterlightHorror.apply` вызвать снова.
- `AD.water(mesh, { color, rain, box, lights, power })` — отражение зала, дорожки до трёх ламп, круги от капель.
- `AD.tick(t)` каждый кадр; `AD.show(false)` вернуть коробки («до»); `AD.stats()`, `AD.log.tri` — кто сколько ест.
- `AD.kit.*` для своих вещей: `prism, bar, bolt, tube, ring, masonry, backing, voussoirs, glazing, column, drum, lump, planks, plateIron, flange, pipe, cable, gauge, lantern, gear, truss, crag, rubble, regulator, machine, wallFace, frame, chip`. Вызывать до `AD.build`.

```js
// своя вещь: чугунная печь из тех же деталей
const K = AD.kit, f = K.frame([2, 1, -4], [1, 0, 0], [0, 1, 0]);
K.plateIron(f, 1.4, 1.8, .2); K.ring('brass', [2, 1.1, -3.86], [0, 0, 1], [[.3, 0], [.36, 0], [.36, .05], [.3, .05]], 26); K.pipe([[2, 1.9, -4], [2, 3.2, -4.1], [2.4, 5, -4]], .12);
```

## Если не влезает в 150 000 треугольников

По `AD.log.tri` найди самое тяжёлое. Крупнее ряды наверху и вдали, `skip` для того, чего игрок не увидит, меньше `rubble`, `crags` с `detail: 2`. Кладку перед носом не упрощай.

## Атмосфера: `AfterlightHorror.apply(THREE, renderer, scene, camera, o)`

`mood`: `tower`, `flood`, `abyss`, `pool`, `greenhouse`. `colors` перекрывает настроение: `hemi`, `moon`, `exp`, `mist`. `lamps: [{ position, power, cone, real, glowSize }]` — живыми на телефоне делай не больше четырёх, остальным `real: false` и `glows` в `dress`. `windows: [{ from, to, radius, top, power, round, fan }]` — лучи. `moonDir`, `waterY`, `waterBox`. `rainArea: { min, max }` — где идёт дождь: по умолчанию вокруг камеры, для зала поставь коробку снаружи окон. `sharp` — чёткость на телефоне, по умолчанию 1.6 со сглаживанием, как в Башнях; если телефон не тянет, она сама чуть опускается (`autoSharp: false` выключает). `AfterlightHorror.glRecover(canvas, make, { swap })` поднимает картинку после потери видеокарты.
