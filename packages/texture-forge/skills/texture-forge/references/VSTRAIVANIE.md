# Встраивание

**Сначала прочитать [TELEFON_NE_CHERNEET.md](TELEFON_NE_CHERNEET.md): слои вставлять только ступенями, первый кадр без них.**

Вход шейдера — `TFs s`:
`p` координаты поверхности (м), `lp` локальная точка, `n` локальная нормаль, `fw` метров на пиксель, `wall` 1 для стен, `y` высота над низом предмета, `beam` луч фонаря 0..1, `ecc` край глаза 0..1, `look` cos угла от оси взгляда.
Выход — `TFm m`: `c` цвет, `r` шероховатость, `m` металл, `h` рельеф (м), `wet`, `e` свечение, `a` прозрачность.

## 1. Three.js, MeshStandardMaterial
`TextureForge.three(THREE, mat, {recipe, seed, wear, wearOnly, live, row, txt, scale, y0, bump})` → вставка через `onBeforeCompile`: цвет в `diffuseColor`, шероховатость/металл, рельеф `tfBump` по `-vViewPosition` (без касательных и UV), свечение в `totalEmissiveRadiance`. Раз в кадр `TextureForge.three.tick(THREE, camera, t, watcher, spotLight)`. Проверено на three r170: 0 ошибок.
`scale` — если геометрия в своих единицах, чтобы узор был в метрах. Для `InstancedMesh` берётся `instanceMatrix`.

## 2. Свой шейдер игры (ShaderMaterial)
Как в «Живом грузе» (`primer-sloy-dlya-svoego-sheydera.js`): перехват `onBeforeCompile` у прототипа `ShaderMaterial`, поиск уникальной строки шейдера, вставка `TextureForge.glsl()` перед `void main(){` и куска после расчёта цвета игры. Цвет игры не заменять, а смешивать (`b = mix(b, m.c*(.5+.5*яркость_игры/яркость_текстуры), .62)`) — стиль игры сохраняется.
Для экземпляров: `tfUse(); tfVary(рецепт, зерно_экземпляра); m = tfRecipe(рецепт, s); tfWear(m, s); tfLive(m, s);`.
Без камеры: `s.ecc` из `gl_FragCoord.xy / размер_экрана`; `s.beam` из света фонаря игры.

## 3. Чистый WebGL2
`#version 300 es` + `precision highp float; precision highp int;` + `TextureForge.glsl()` в фрагментный шейдер, `TFm m = tfSurface(s)` (берёт числа из uniform `uTfRecipe`, `uTfSeed`, `uTfP0`…). Пример с цилиндрической раскладкой (трубы, бочки), прозрачным стеклом, фонарём, туманом — `src/demo.js`.

## 4. ASCII
Сцена рисуется в половинный буфер, затем проход-символы: цвет берётся в центре клетки (символ не мигает), яркость → один из 12 символов ` .,:;-=+*#%@`, атлас символов рисуется один раз. Клетка 5–7 px. Пример — `AFS` в `src/demo.js`. Для настоящих ASCII-игр — правило ASCII ОПТИМИЗАЦИЯ (30 методов) и скилл real-ascii-converter.

## 5. Запекание (если телефон слабый)
Вызвать тот же шейдер на плоском квадрате в текстуру 512² один раз при загрузке (рендер в `WebGLRenderTarget`, мипмапы), дальше брать готовую. Живые слои при этом не работают — запекать только материал + постоянный износ.
