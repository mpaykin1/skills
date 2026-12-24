# Движок «Гигантов»: функции ночей (`assets/giganty/03-dvizhok-giganty.min.js`)

Сборка движка новее, чем `assets/chasm-forge.min.js` и `assets/src/`: в ней есть всё старое и ещё функции ниже. Их исходник — только в сборке; здесь они выписаны читаемо, чтобы перенести в другую игру.

```js
// плавный рост: до потолка cap линейно, дальше медленно (степень k)
const grow = (n, a, b, cap, k = .5) => { const v = a + b * (n - 1); return v <= cap ? v : cap + Math.pow(v - cap, k) };
const giantSize  = n => grow(n, 4, .64, 40);                       // ×2 = рост гиганта ночи n в метрах
const chasmWidth = n => Math.min(22, grow(n, 2, .55, 15, .55));     // ширина главной пропасти ночи n
const toughness  = n => 1 + .07 * (n - 1);                          // здоровье монстров
const quickness  = n => 1 + .5 * (1 - Math.exp(-(n - 1) / 28));     // скорость монстров, не больше ×1,5
const price      = lvl => 5 + 3 * lvl;                              // цена усиления в углях
// земля ночи n: главная пропасть по ширине, гигантский овраг, ещё пропасти, мелкие овраги с 3-й и 6-й ночи
function nightGround(n, rnd = Math.random) {
  const w = chasmWidth(n), rav = Math.min(38, grow(n, 5.5, 1.15, 34, .4)), dep = grow(n, 1.2, .24, 8, .6), L = [];
  const big = { kind: 'ravine', len: [rav * .92, rav], wid: [rav * .38, rav * .44], depth: [dep * .9, dep] }, main = { kind: 'size', width: w, tries: 90 };
  n % 3 === 2 && rav > 14 ? L.push(big, main) : L.push(main, big);
  if (n >= 2) L.push({ kind: 'size', width: Math.max(1.8, w * .55) });
  if (n >= 4) L.push({ kind: 'size', width: Math.max(1.8, w * (.3 + rnd() * .3)) });
  const K = ['winding', 'double', 'narrow', 'normal'];
  for (let i = 0; i < Math.min(5, 1 + n / 4); i++) L.push({ kind: n < 3 ? 'narrow' : K[Math.floor(rnd() * K.length)] });
  if (n >= 3) L.push({ kind: 'ravine', len: [4, 4 + Math.min(6, n * .4)], wid: [2.8, 3.6], depth: [1, 1.8] });
  if (n >= 6) L.push({ kind: 'ravine', len: [2.9, 3.7], wid: [2.5, 3.1], depth: [1.1, 1.6] });
  return { chasms: L, cracks: Math.min(16, 5 + n), chasmDepth: Math.min(16, 7.5 + n * .12), slabs: Math.min(40, 12 + n * 3) };
}
```

Ещё в сборке: `judgeBeast` (отбраковка монстра: слишком много костей или глаз), `cutMesh` (сетка деревьев режется на куски для отсечения вне кадра), `inView` (куб в кадре?), `drawParts`, `rollBeast` с планом тела, `PLANS` — 6 планов тел.

Использование в игре: `createGround({...GOPT(), seed, ...nightGround(n, rnd)})` в `12-zemlya-derevya.js`, новая ночь — `regrow()` в `18-kamera.js`.
