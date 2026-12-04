# Кораблик владельца — эталон лодки (04.12.2026)

`RealASCII3d.html` — файл владельца: лодка с парусом и моряком на озере. Владелец хочет, чтобы ЭТОТ кораблик плыл по мирам Infinite Vertical Worlds.

Что брать из файла (переиспользовать формы и движения, не придумывать свои):
- Корпус: `hullRing`, кольца `keel/belly/rim/inner/floor` (N=24), скамьи, мачта, гик — строки «mesh=boatMesh…».
- Парус: функция `sail(u,v,side)`, сетка 9×12, двусторонний, тёмная кромка.
- Моряк: `heroMesh` — тело, голова, шапка, руки, ноги через `ell` и `limb`.
- Цвета материалов: `P.boat, P.wood, P.sail, P.sailDark, P.hero, P.skin, P.shadow`.
- Движение: качка `bob = .035·sin(2t)`, крен `roll = .065·sin(1.8t)`, курс по касательной пути (`yaw = atan2`), парус волнуется `.045·sin(2.6t + 2y + x)` сильнее к краю, моряк покачивается `.013·sin(1.6t)`.
- Отражение лодки в воде с дрожью от волны — как в файле.

НЕ брать: рисование процессором (`getContext('2d')`, циклы по клеткам, `fillText`). Лодка строится как 3D-меш Three.js и проходит через движок Real ASCII (см. ../README.md): корпус и дерево — `stone`, парус — `default`, моряк — `skin`.

Вода — как в https://mpaykin1.github.io/skills/infinite-vertical-worlds/ascii-microglyph-guard/demo.html (шейдер WebGL2 в `packages/infinite-vertical-worlds/skills/ascii-microglyph-guard/demo.html`) и скилл «ASCII Water Engine».
