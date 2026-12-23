# Как встроить

Содержание: Three.js · настройки приёмов · Canvas 2D · свой WebGL · частые ошибки

## Three.js

Код вставить внутрь функции игры, чтобы имена не столкнулись со страницей. `life-core.js` и `life-three.js` целиком, затем слой:

```js
(() => {
  /* life-core.js */  /* life-three.js */
  const life = LifeThree({ THREE, scene, camera, seed: 7,
    hero: () => player.position,          // где герой; null — героя нет
    ground: (x, z) => heightAt(x, z),     // высота земли
    palette: { dark: 0x2a2430, warm: 0xb5652b, green: 0x4f7a2c, mid: 0x8d7f72, light: 0xe9dcc0, glow: 0xffd27a } });
  life.vary(crates, { yaw: .5, scale: .12 });
  life.patina(walls, { kind: 'stone' });
  life.sway(grass, { push: .9 });
  life.birds({ spots: [{ x: 4, z: -6 }], each: 6, over: 18 });
  const old = updateGame; updateGame = dt => { old(dt); life.update(dt); };   // один раз за кадр
})();
```

Модуль (`type="module"`) подключается так же: `updateGame` можно переназначить, если это `function`, а не `const`. Иначе добавить одну строку `life.update(dt)` в кадр. Палитру можно не задавать: слой прочитает её из материалов, но в играх с текстурами цвета лучше взять самому.

Мир пересоздаётся при рестарте — вызвать `life.dispose()` и собрать слой заново. На паузе `life.update` не вызывать.

`life.enabled = false` возвращает игру как была. `life.stats()` — цена слоя.

## Настройки приёмов

| Приём | Главное | На что смотреть |
|---|---|---|
| `patina(что, {kind, strength, base, moving, dark, warm, top, amt})` | `base` — высота земли. `amt` — [потёки, ржавчина, мох, трещины] 0…1 | Красит материал: изменятся все предметы с ним. Едущим предметам `moving:true`, иначе узор поползёт |
| `rough(что, {strength, tris, variants, keepBottom, budget})` | `tris` на предмет: ближнему 800, мелкому 200 | Сложные модели пропускает. Кирпичи одной стены, которые обязаны стыковаться, не трогать |
| `vary(что, {yaw, scale, tilt, sink, free, pick})` | `free:true` — камни, кусты, деревья | Только неподвижное. Не наклонять то, по чему ходят, и то, на чём стоит другое (колонна под балкой) |
| `sway(что, {power, push, from, speed, flutter, height, hang})` | `hang:true` — флаг, лампа, лиана. Дерево: ствол `power .12`, крона `power .34, from .55` | Плоскости нужны деления, иначе гнуться нечему |
| `react(предметы, {radius, lean, spring, damp, wind})` | таблички, вывески, кусты | До 40 штук, корень предмета внизу |
| `breathe(предметы, {bob, lean, turn, swell, tempo})` | стоящие персонажи, лодки, фонари | Прибавляется к движению игры |
| `flicker(лампы, {depth})` | `depth` до .3 | Если игра сама пишет яркость, не включать |
| `birds({spots, each, spread, size, radius, over, height, roam})` | `roam.find(h)` — стайка следует за героем в большом мире | Места сухие, ровные, на виду с дороги |
| `air(вид, {count, area, colors, size, y})` | два-три вида вместе, 60–120 штук | `y` — низ объёма |
| `critters({kind, count, home, range, size, blocked})` | `home` может быть функцией | `blocked` обязателен: стены и вода |
| `litter({around, points, kinds, per, max, reach, colors, blocked})` | `around` — предметы, у чьих ног лежит мелочь | Пучок травы 27 треугольников: 1000 штук = 27 000 |
| `tracks({size, gap, step, life, color, shape})` | `shape:'wheel'` — колёса | На камне и полу ослабить `opacity` |

События в мире: `life.director = Life.director([...])`, условия — `life.context = () => ({ night, tension })`. Звук на событие: `onEvent(имя, что)` в настройках `LifeThree` получает `birds`, `critter`, `touch`.

Порывы: плавно менять `Life.wind.power` от .4 до 1.8 и поворачивать `Life.wind.turn(угол)`.

## Canvas 2D

```js
const T = Life2D.tiles(tileImg, 7), B = Life2D.tinted(bushImg, [null, '#c98b2a', '#24401d'], .3);
const leaves = Life2D.ambient({ kind: 'leaf', count: 30 }), steps = Life2D.tracks();
const looks = bushes.map(b => Life2D.look(b.id));             // один раз, не в кадре
function draw(dt) { Life.wind.tick(dt);
  g.drawImage(Life2D.tileAt(T, cx, cy), x, y);                // пол без одинаковых соседей
  steps.walk(hero.x, hero.y); steps.draw(g);
  Life2D.draw(g, B, b.x, b.y, 64, 64, looks[i], { sway: 1, push });
  leaves.draw(g, W, H, { cam, hero: { x: heroOnScreenX, y: heroOnScreenY } }); }
```

`tiles` и `tinted` зовутся один раз при загрузке. Пиксельная игра: `g.imageSmoothingEnabled = false`, `lean: 0` и малый `sway`, иначе пиксели размажет.

## Свой WebGL

`Life.GLSL.wind`, `.noise`, `.patina` — готовые куски шейдера. Передать `lfTime = Life.wind.time` и `lfWind = [Life.wind.x, Life.wind.z, Life.wind.power, 0]`. Массы травы и птиц — экземплярами (`drawArraysInstanced`), движение считает вершина.

## Частые ошибки

- Слой создан до загрузки мира: `litter` и `birds` лягут на нулевую высоту.
- `ground` возвращает верх дерева или воды: зверьки пойдут по кронам.
- Герой мельче или крупнее человека: размеры в метрах, поправить `size`, `radius`, `step`.
- Туман или постобработка съели мелочь: увеличить размер, а не число.
- Имя `Life` уже занято: слой не был обёрнут в функцию.
