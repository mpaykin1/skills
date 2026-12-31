# Встраивание в игру

Новый код добавляется слоем поверх старого. Одобренные эффекты игры не удалять: сначала рядом, замена — когда владелец увидел и принял.

## Игра на Three.js

```js
const fx = createFX(THREE, scene, { renderer, recipes: RECIPES, ambient: 0x9aa4b4 }); // ambient — цвет света сцены
fx.groundHeight = (x, z) => terrain(x, z);        // если земля не плоская
fx.onEvent = (имя, точка) => { if (имя === 'blast') bendGrass(точка); };

fx.play('explosion', pos, { scale: 1.2 });
fx.play('ricochet', hit, { normal, to: hit.clone().addScaledVector(reflected, 2) });
fx.play('electric', muzzle, { to: enemy.position, dir });
const o = { dir: car.forward };                     // живой вектор, меняйте его
const dust = fx.start('dustTrail', () => wheelWorldPos, o); // точка null — пауза; dust.stop() — конец

// кадр
const dt = raw * fx.timeScale;                      // без замедления: dt = raw
moveCamera(dt); camera.position.add(fx.shake(tmp)); // тряска после движения камеры
fx.update(dt, camera);
```

- Размеры в метрах. Игра в других единицах → `scale`.
- `scene` пишется один раз за кадр. Дополнительные лампы не создаются: при смене числа ламп Three.js пересобирает шейдеры и телефон дёргается. Если в игре уже есть постоянная лампа для вспышек, копируйте в неё `fx.light.position/color/intensity`; для своих шейдеров возьмите пример `uFP/uFC` из `assets/polygon.html`.
- Марево: `HEAT_GLSL` и `writeHeat` подключаются в уже существующую пост-обработку. Нет её — пропустить марево, второй раз сцену не рисовать.
- Three.js игры старше r159 не знает `addUpdateRange`: обновить Three или взять `assets/vendor/three.iife.js`.
- Слабый телефон: `fx.quality = .6`. Конец уровня: `fx.clear()`. Выход: `fx.dispose()`.

## Обычная 2D-игра, вид сверху

`assets/overlay2d.js` кладёт прозрачный слой над canvas игры, код игры не меняется:

```js
const O = createOverlay(T, gameCanvas, { recipes: RECIPES, ppm: 24 }); // 24 пикселя мира = 1 метр
O.play('explosion', x, y);
O.play('electric', x, y, { angle, toX, toY });
O.start('dustTrail', () => ({ x: car.x, y: car.y, angle: car.a }));
O.frame(dt, cameraLeft, cameraTop, zoom);          // в конце кадра
```

Меню и кнопки игры поднять выше слоя через `z-index`. Подобрать `ppm`: длина машины в пикселях / 4.

## Звук

```js
const snd = createSound({ files: { boom1: 'sounds/boom1.mp3', /* все 19 */ }, sounds: SOUNDS });
fx.sound = snd;                                    // дальше каждый fx.play и fx.start звучит сам
for (const e of ['click', 'touchend', 'pointerup', 'keydown']) addEventListener(e, () => snd.unlock(), { capture: true, passive: true });
```

- iPhone разрешает звук только на этих событиях, `pointerdown` не годится. Звать `unlock()` при каждом, а не один раз.
- До первого касания ни один браузер звук не даст. Если игра показывает сцену сама, поставить на экран большой пульсирующий значок динамика до первого касания (пример: `.ask` в `assets/polygon.html`), иначе игра кажется немой.
- Меню, реклама: `snd.pause(true)` / `snd.pause(false)`. Скрытая вкладка: `snd.pause(document.hidden, 'hidden')` — причину `hidden` снимает и касание, потому что приложения теряют сигнал «страница снова видна» и звук иначе молчит навсегда. Кнопка 🔊 в ☰: `snd.mute()`.
- Громкость и сторона считаются от камеры. Вид сверху: каждый кадр `O.listen(player.x, player.y)`.
- В игре уже есть свои звуки выстрелов → не удваивать: у этих рецептов `sound: null`.
- Жизнь сцены: `snd.loop('motor')`, `'roll'`, `'wind'` — у возвращённого объекта менять `p` (точка) и `speed` (м/с); разово `snd.play('farThunder', null)`, `'turret'`, `'click'`.
- Нет `fx.sound` — эффекты молчат, всё остальное работает.

## Отдача и дырки в крыльях

`assets/extra/shot-interactions.mjs` — модуль из Car Effects: `recoil(pivot, ось)` двигает ствол, `wingHole(mesh, u, v, r)` прорезает крыло. Его `render()` рисует сцену второй раз — не вызывать, марево брать отсюда.

## Один файл без интернета

`node scripts/build.mjs страница.html готово.html [новые-рецепты.js]`. В странице нужна метка `/*__IMPORTS__*/` внутри `<script type="module">`; после неё доступны `T`, `createFX`, `RECIPES`, `GROUPS`, `P`, `HEAT_GLSL`, `writeHeat`; `createOverlay`, если он упомянут; `createSound`, `SOUNDS` и `SOUND_FILES` (записи внутри файла), если упомянут `createSound`.


## Дополнительные волны от контакта колёс с водой

Для отдельного необязательного визуального слоя после уже совершившегося контакта см. [Optional wet-contact transaction](optional-wave-transaction/OPTIONAL-WAVE-TRANSACTION.md). Это не замена существующего FX-движка, коллизий, физики, воды или временной шкалы. Подключение только после исходных callback-ов; оригинальный эффект остаётся fallback. Unit-test и анонимизированная агрегированная проверка отдельного реального хоста не подтверждают целиком этот публичный движок, другие игры или FPS устройства. Предыдущий строгий HOLD сохранён; визуальная значимость измеренного эффекта мала.


### Optional solver-driven crest foam
Use [crest-foam/CREST-FOAM.md](crest-foam/CREST-FOAM.md) alongside the optional wave transaction guard. Original generic GLSL helper and scoped actual source aggregate, no extra texture reads, passes or geometry; preserve wet support and exact parent shader when disabled. Physical device and whole-game art gates remain open.
