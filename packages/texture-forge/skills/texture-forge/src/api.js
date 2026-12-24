// ===== Кузница текстур · texture-forge · JS-часть =====
// Всё в своей области видимости; наружу один объект TextureForge.
// Зерно -> параметры формы (uTfP0, uTfP1) и палитра (uTfC0..uTfC2). Шейдер один на все зёрна: смена зерна = смена чисел, без перекомпиляции.
(function (root) {
  'use strict';
  const GLSL = { core: '/*CORE*/', recipes: '/*RECIPES*/', wear: '/*WEAR*/', live: '/*LIVE*/', atmos: '/*ATMOS*/', atmos2: '/*ATMOS2*/', city: '/*CITY*/', beast: '/*BEAST*/', eyes: '/*EYES*/', breach: '/*BREACH*/' };
  const NAMES = ['stone', 'brick', 'concrete', 'plaster', 'metal', 'rust', 'wood', 'fabric', 'tiles', 'glass'];
  // город: номера 10–14 (вид сверху и с улицы)
  const CITY = ['asphalt', 'roof', 'water', 'lawn', 'carpaint'];
  // твари и оружие: номера 15–20
  const BEAST = ['skin', 'fur', 'fang', 'eye', 'gunmetal', 'grip'];
  // дыры в стенах, фасад с неодинаковыми окнами, ели: номера 21–23 (glsl({breach:true}))
  const BREACH = ['holewall', 'housefront', 'fir'], ALL = NAMES.concat(CITY, BEAST, BREACH);
  const LIVE = { breath: 1, bloodBack: 2, scratch: 4, veins: 8, paper: 16, faces: 32, hands: 64, rustGrow: 128, stepCrack: 256, uvBlood: 512, fogText: 1024, eyes: 2048 };
  // диспетчер: один шейдер на все рецепты
  // в switch только то, что включено: лишние ветки (даже пустые заглушки) делают шейдер в 2–3 раза медленнее на слабых видеокартах
  // слои по порядку; glsl({layers:[...]}) берёт только перечисленные (безопасный запуск включает их по одному)
  const LAYERS = ['wear', 'holes', 'live', 'weather', 'city', 'beast'].filter(n => n !== 'holes' || 'breach' in GLSL);
  const LAY = o => LAYERS.filter(n => !(o && o.layers) || o.layers.includes(n)).map(n => 'tf' + n[0].toUpperCase() + n.slice(1) + '(m,s);').join('');
  const DISPATCH = o => 'uniform int uTfRecipe;\nTFm tfRecipe(int r,TFs s){switch(r){' +
    NAMES.concat(o && o.city === false ? [] : CITY, o && o.beast ? BEAST : [], o && o.breach ? BREACH : []).map(n => `case ${ALL.indexOf(n)}:return tf_${n}(s);`).join('') + '}return tf_plaster(s);}\n' +
    'TFm tfSurface(TFs s){tfUse();tfAtmosUse();tfBsK=0.;TFm m=tfRecipe(uTfRecipe,s);' + LAY(o) + 'return m;}\n';
  // город можно выключить (glsl({city:false})): шейдер меньше и быстрее; городские рецепты тогда рисуют штукатурку, слой города пустой
  const CITY_STUB = 'uniform vec4 uTfCy0,uTfCy1,uTfCy2;uniform vec4 uTfMark[8];void tfCity(inout TFm m,TFs s){}' + CITY.map(n => `TFm tf_${n}(TFs s){return tf_concrete(s);}`).join('');
  // твари и оружие (~29 КБ) включаются только по просьбе: glsl({beast:true}). Без них рецепты 15–20 рисуют бетон, слой tfBeast пустой —
  // и остальные материалы не платят за тварей (большой шейдер медленнее на телефоне даже там, где тварей нет). Глаза в тумане есть всегда.
  const BEAST_STUB = 'uniform vec4 uTfBs0,uTfGun;float tfBsK;void tfBeast(inout TFm m,TFs s){}' + BEAST.map(n => `TFm tf_${n}(TFs s){return tf_concrete(s);}`).join('');
  // дыры, фасад и ели (~N КБ) — тоже только по просьбе: glsl({breach:true})
  const BREACH_STUB = 'uniform vec4 uTfHo0,uTfHo1,uTfHo2,uTfFc;void tfHoles(inout TFm m,TFs s){}vec4 tfKidX(vec2 p,float fw,float ecc){return tfKid(p,fw);}void tfFaceX(inout TFm m,TFs s,vec2 p,float fw){tfFace0(m,s,p,fw);}' + BREACH.map(n => `TFm tf_${n}(TFs s){return tf_plaster(s);}`).join('');
  const glsl = o => (o && o.lite ? '#define TF_LITE\n' : '') + GLSL.core + '\n' + GLSL.recipes + '\n' + GLSL.wear + '\n' + GLSL.live + '\n' + GLSL.atmos + '\n' + GLSL.atmos2 + '\n' + (o && o.city === false ? CITY_STUB : GLSL.city) + '\n' + GLSL.eyes + '\n' + (o && o.beast ? GLSL.beast : BEAST_STUB) + '\n' + (o && o.breach ? GLSL.breach : BREACH_STUB) + '\n' + DISPATCH(o);

  // детерминированный генератор (mulberry32)
  function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  // семьи палитр: [основной, второй, тёмный/шов]
  const PAL = {
    stone: [['#77736d', '#9a948a', '#3a3632'], ['#8f7454', '#b39673', '#45372a'], ['#3d3d3f', '#5a5853', '#1c1b1a'], ['#5c5f4e', '#7d7b66', '#2a2c22'], ['#6e5f5a', '#8d7c72', '#2c2421']],
    brick: [['#7a2f22', '#9a4632', '#2c2a27'], ['#5e3a26', '#7c5236', '#2a241f'], ['#a88b5a', '#c2a36d', '#3d3a33'], ['#6b6b66', '#83827b', '#2b2a27'], ['#4a2420', '#693128', '#1d1a18']],
    concrete: [['#7c7b77', '#9a9893', '#3d3c3a'], ['#6f716f', '#8e908b', '#33352f'], ['#857a6c', '#a29684', '#3e382f'], ['#5d5e5f', '#78797a', '#262728']],
    plaster: [['#5d7d6e', '#b8ad97', '#8a8678'], ['#a8874f', '#c2b8a3', '#8c8270'], ['#7a93a3', '#c4bcaa', '#8b8679'], ['#c9c2b0', '#9c937f', '#7e7766'], ['#9a6a68', '#c0b19c', '#857b6c'], ['#3f4d58', '#b3a993', '#7f7a6d']],
    metal: [['#8a8d90', '#6d7073', '#333'], ['#3c5a4a', '#2f4a3c', '#222'], ['#5d6266', '#4a4e52', '#222'], ['#2f3134', '#45484c', '#111'], ['#6b4a3a', '#7d5a46', '#2a1c14']],
    rust: [['#6b2d10', '#9c4a1c', '#2c140a'], ['#5a2a14', '#8a5428', '#1f0f08'], ['#7a3a1a', '#b0622a', '#3a1a0c']],
    wood: [['#5a3d22', '#7a5532', '#2a1a0e'], ['#3b2617', '#55382a', '#1a100a'], ['#6e6a60', '#8a857a', '#2e2b26'], ['#8a6a3e', '#a8854f', '#3e2c16'], ['#4a3526', '#664a33', '#3a4a40']],
    fabric: [['#5a2f2f', '#7a4a3a', '#6a5a3a'], ['#2f3d55', '#4a5a6a', '#5a4a3a'], ['#6a6650', '#8a8668', '#4a3a2a'], ['#4a4a4a', '#7a7a72', '#5a2a2a'], ['#7a6a55', '#9a8a70', '#3a2a1a']],
    tiles: [['#d9d6cc', '#c9c6bb', '#5a564e'], ['#5e8a72', '#d0cfc2', '#3e3c36'], ['#e0ddd2', '#202020', '#4a4740'], ['#6a8aa8', '#d8d6cc', '#45423b'], ['#b9a37a', '#8a6a4a', '#3a342a']],
    glass: [['#1a2226', '#6a6558', '#000'], ['#16201c', '#5e6450', '#000'], ['#221c1a', '#6e5e50', '#000']],
    asphalt: [['#2a2b2d', '#4a4a48', '#151515'], ['#3a3a38', '#5a5852', '#1e1d1b'], ['#4a4642', '#6a645a', '#262320'], ['#5a5a58', '#7a7a74', '#2e2e2c'], ['#5a544a', '#7a7266', '#2e2a24'], ['#232528', '#3c4044', '#101214']],
    roof: [['#2a2826', '#3a3734', '#111111'], ['#5a5650', '#77716a', '#2a2826'], ['#6a6e70', '#8a8e90', '#333333'], ['#7a3a2a', '#9a4a34', '#3a1a12'], ['#6a6a66', '#88867e', '#3a3a38'], ['#3a4a3a', '#5a6a5a', '#1a221a'], ['#4a5a6a', '#6a7a8a', '#22282e']],
    water: [['#0c1418', '#1e2c30', '#000000'], ['#3a3426', '#5a5038', '#000000'], ['#16241a', '#2c3a24', '#000000'], ['#0a0a0c', '#1a1a1e', '#000000'], ['#0e1a22', '#24384a', '#000000']],
    lawn: [['#2e4a1e', '#4a6a2a', '#000000'], ['#3a4a22', '#5e6e2e', '#000000'], ['#556a2a', '#7a8a3a', '#000000'], ['#24401a', '#3e5e26', '#000000'], ['#40502a', '#6a7a3e', '#000000']],
    carpaint: [['#8a1010', '#e0e0d8', '#5a2a10'], ['#101418', '#c08020', '#5a2a10'], ['#e0ddd2', '#20406a', '#5a2a10'], ['#2a4a6a', '#d0d0c8', '#5a2a10'], ['#3a5a2a', '#c8b080', '#5a2a10'], ['#c8a020', '#202020', '#5a2a10'], ['#5a2a6a', '#d8c8e0', '#5a2a10'], ['#8a8a86', '#30302e', '#5a2a10']],
    // твари: [основной, второй, тёмный (жилы, мясо, кожа под шерстью)]
    skin: [['#c9c2b4', '#a89f92', '#4a2228'], ['#7a8466', '#5e6a4e', '#2e2018'], ['#7d8590', '#5d6370', '#2e1826'], ['#4a3a30', '#6a5244', '#22120e'], ['#c8b890', '#a8946c', '#402418'], ['#6a6864', '#8a8680', '#281414']],
    fur: [['#2a2420', '#4a3e34', '#b89890'], ['#5a5650', '#8a847a', '#a88a82'], ['#4a2e1c', '#7a4e2e', '#a07a6a'], ['#141212', '#2a2624', '#8a6a6a'], ['#a8a090', '#c8c0ae', '#b08a7a'], ['#3e4234', '#5e6250', '#9a8070']],
    fang: [['#d8cfa8', '#a8946a', '#3a2014'], ['#c8b48a', '#8a6a42', '#2a1408'], ['#e0dcc8', '#b0a888', '#401810'], ['#b8a070', '#6a5030', '#200c06']],
    // глаз: [свечение, склера, кожа вокруг] — красные, жёлтые, зелёные
    // стены с дырами, фасады, ели: [основной, второй, шов/рама]
    holewall: [['#8a8478', '#a29a8a', '#3a3632'], ['#6e6e6a', '#8a8a84', '#2a2a28'], ['#5a4a3a', '#7a6650', '#2a2018'], ['#7a3626', '#94503a', '#3a3530'], ['#5e6a6e', '#7c8a8e', '#2c3234'], ['#8a7a5e', '#a8967a', '#3e3426']],
    housefront: [['#6e6a62', '#8a857a', '#3a3a38'], ['#5a6670', '#76828a', '#2a2e30'], ['#7a5a4a', '#946e5a', '#3a2a22'], ['#6a2e22', '#84402e', '#2e2a26'], ['#8a8670', '#a29e86', '#4a463a'], ['#4a4e46', '#626858', '#262a24'], ['#5e4e5e', '#7a687a', '#2e2630']],
    fir: [['#0c1a14', '#1a2c1e', '#000000'], ['#101c12', '#22341e', '#000000'], ['#0e1612', '#1e2a26', '#000000'], ['#141c10', '#283420', '#000000']],
    eye: [['#ff2a10', '#d8c89a', '#3a2a26'], ['#ffb818', '#c8b880', '#2e2a22'], ['#58ff28', '#c8c8a0', '#2a2e24'], ['#ff4018', '#b8a080', '#1e1614'], ['#c8ff40', '#d0c8a8', '#34302a'], ['#ffd040', '#e0d0b0', '#42302a']]
  };
  // палитры по виду (у металла и рукоятей цвет зависит от того, что это: латунь не бывает воронёной)
  const KP = {
    gunmetal: [[['#1c2026', '#2a303a', '#08090b'], ['#181a1e', '#262a32', '#060708']], [['#454a44', '#565a52', '#1a1c18'], ['#3a3c3e', '#4a4c4e', '#161718']],
      [['#5a5c5e', '#727476', '#24201c'], ['#6a6660', '#807a72', '#2a241c']], [['#8a6a30', '#a8843e', '#3a2a10'], ['#7a5a28', '#9a7434', '#2e1e0a']],
      [['#3e4630', '#56603e', '#1c2016'], ['#4a4a44', '#5e5e56', '#1e1e1a'], ['#5a4a32', '#6e5c40', '#221a10']]],
    grip: [[['#5a3a1e', '#7a5232', '#1e1208'], ['#3e2a1a', '#5e4028', '#140c06'], ['#7a5a36', '#946e44', '#2a1a0a']], [['#1a1a1a', '#2a2a2a', '#000000'], ['#1e1e1a', '#2e2e28', '#000000'], ['#2a2420', '#3a322c', '#000000']],
      [['#101010', '#1a1a1a', '#000000'], ['#2a3a5a', '#1a2a4a', '#000000'], ['#5a1a14', '#3a120e', '#000000'], ['#3a3a2a', '#2a2a1e', '#000000']],
      [['#4a2e1a', '#c8b890', '#1a0e06'], ['#2a1e16', '#a89878', '#0e0804'], ['#5a4030', '#d0c0a0', '#1e140c']], [['#5a2a12', '#3a1608', '#1a0a04'], ['#2a1a14', '#4a2e20', '#0a0604'], ['#6a4a20', '#4a3010', '#1a1004']]]
  };
  const R = (r, a, b) => a + (b - a) * r();
  // форма из зерна: каждая строка — что меняется от зерна
  const SHAPE = {
    stone: r => [[R(r, .18, .45), R(r, 0, .8), r(), R(r, .6, 1)], [r(), 0, 0, 0]],
    brick: r => [[R(r, .85, 1.25), R(r, .9, 1.35), r(), R(r, .006, .016)], [r(), r(), 0, 0]],
    concrete: r => [[0, r(), R(r, 1.2, 2.4), R(r, .6, 1.2)], [r() < .6 ? 1 : 0, R(r, .3, 1), 0, 0]],
    plaster: r => [[r(), R(r, .6, 1.6), r(), r()], [0, 0, 0, 0]],
    metal: r => [[R(r, .8, 2), R(r, .6, 1.6), R(r, .5, 2), r() < .6 ? 1 : 0], [r() < .55 ? 1 : 0, 0, 0, 0]],
    rust: r => [[R(r, .6, 1.6), R(r, .7, 1.4), r(), 0], [0, 0, 0, 0]],
    wood: r => [[R(r, .09, .2), R(r, 1.2, 3), R(r, 4, 12), R(r, .5, 1.5)], [r() < .3 ? 1 : 0, 0, 0, 0]],
    fabric: r => [[R(r, .6, 1.4), R(r, .5, 2), r(), r()], [r(), r(), 0, 0]],
    tiles: r => [[R(r, .1, .3), 0, r(), R(r, .003, .008)], [r(), R(r, .7, 1.), 0, 0]],
    glass: r => [[r(), R(r, .3, 1), r(), 0], [0, 0, 0, 0]],
    // город: [вид, сила 1, сила 2, вид 2], [доп. числа]
    asphalt: r => [[Math.floor(r() * 5), R(r, .1, 1), R(r, 0, 1), Math.floor(r() * 4)], [1, R(r, 0, .8), 0, R(r, 3.2, 3.8)]],
    roof: r => [[Math.floor(r() * 5), R(r, 0, .8), R(r, .15, .6), R(r, .05, .4)], [R(r, 0, 1), 0, 0, 0]],
    water: r => [[Math.floor(r() * 4), R(r, 0, 1), R(r, .05, .4), 1], [0, 0, 0, 0]],
    lawn: r => [[Math.floor(r() * 4), R(r, 0, 1), R(r, 0, .8), R(r, 0, .5)], [0, R(r, 1.2, 3), 0, 0]],
    carpaint: r => [[Math.floor(r() * 4), 0, 0, 0], [0, 0, 0, 0]],
    // твари и оружие: [вид, ...]
    skin: r => [[Math.floor(r() * 5), R(r, .2, .9), 0, 0], [0, 0, 0, 0]],
    fur: r => [[Math.floor(r() * 5), r(), r(), 0], [0, 0, 0, 0]],
    fang: r => [[Math.floor(r() * 5), R(r, 0, .7), 0, 0], [0, 0, r() < .5 ? 1 : 0, 0]],
    eye: r => [[Math.floor(r() * 6), 0, R(r, .6, 1), R(r, .04, .07)], [0, 0, 0, 0]],
    gunmetal: r => [[Math.floor(r() * 5), R(r, .12, .4), R(r, .06, .2), R(r, .2, .9)], [R(r, .2, 1), R(r, .1, .9), R(r, .4, 1), 0]],
    grip: r => [[Math.floor(r() * 5), 0, 0, 0], [0, 0, 0, 0]],
    // стена: вид (0 штукатурка, 1 бетон, 2 доски, 3 кирпич); фасад: этаж, пролёт, разруха, стиль | снег, -, -, кирпич; ель: рост, ярусы, густота, слом | наклон, двойная, сухие ветки и снег, рыжая
    holewall: r => [[Math.floor(r() * 4), 0, 0, 0], [0, 0, 0, 0]],
    housefront: r => [[r(), r(), R(r, .2, .9), r()], [R(r, .2, 1), 0, 0, r() < .45 ? 1 : 0]],
    fir: r => [[r(), r(), r(), r()], [r(), r(), r(), r()]]
  };
  function jitter(c, r) { // небольшой сдвиг тона/насыщенности/яркости
    const v = R(r, .86, 1.14), w = R(r, -.04, .04);
    return [Math.min(1, c[0] * v + w), Math.min(1, c[1] * v + w * .5), Math.min(1, c[2] * v - w * .5)];
  }
  // главное: рецепт + зерно -> все числа для шейдера. kind (необязательно) — нужный вид (0..), палитра подберётся под него
  function params(recipe, seed, kind) {
    const id = typeof recipe === 'number' ? recipe : ALL.indexOf(recipe), name = ALL[id];
    const r = rng((seed | 0) * 31 + id * 7919 + 1);
    let fam, P0, P1;
    if (KP[name]) { [P0, P1] = SHAPE[name](r); if (kind != null) P0[0] = kind % KP[name].length; const l = KP[name][P0[0]]; fam = l[Math.floor(r() * l.length)]; }
    else { fam = PAL[name][Math.floor(r() * PAL[name].length)]; [P0, P1] = SHAPE[name](r); if (kind != null) P0[0] = kind; }
    return { recipe: id, seed: seed % 100000, P0, P1, C0: jitter(hex(fam[0]), r), C1: jitter(hex(fam[1]), r), C2: jitter(hex(fam[2]), r) };
  }
  // дыры в стене: зерно -> 10 параметров. o: amount, size, life, wires, snow, age, inside, marks, section(-1), groups, shape(-1), clean
  function holes(seed, o) { o = o || {}; const r = rng((seed | 0) * 29 + 911), v = (k, a, b) => o[k] != null ? o[k] : R(r, a, b);
    return { Ho0: [v('amount', .55, .95), v('size', .7, 1.3), v('life', .3, 1), v('wires', .3, 1)], Ho1: [v('snow', 0, 1), v('age', .2, 1), v('inside', .4, 1), v('marks', .3, 1)],
      Ho2: [o.section != null ? o.section : -1, v('groups', .4, 1), o.shape != null ? o.shape : -1, v('clean', 0, .5)] }; }
  // лица в сырости, детские рисунки, краска домов: faces 0..1, kids 0..1, paint (true = по зерну, число = краска 0..11), kidsAge 0..1
  const wallLife = o => [o.faces === true ? .8 : +o.faces || 0, o.kids === true ? .8 : +o.kids || 0, o.paint === true ? .5 : typeof o.paint === 'number' ? 1 + (((o.paint | 0) % 12) + 12) % 12 : 0, o.kidsAge != null ? o.kidsAge : .5];
  // номер краски для дома на сетке улиц: соседи по x, y и диагонали никогда не одного цвета (12 красок, шаг 5)
  const paintIndex = (x, y, s) => { s = (s | 0) % 12; return ((((x + 5 * y + s) % 12 + 12) % 12) * 11 + s * 7) % 12; };
  // износ: уровень 0..1 -> силы слоёв (у каждого зерна своя смесь)
  function wear(level, seed, only) {
    const r = rng((seed | 0) * 13 + 77), f = () => level * R(r, .45, 1);
    const w = { W0: [f(), f(), f(), f() * .8], W1: [f() * .9, f() * .8, f(), f() * .7] };
    if (only) { const keys = ['chips', 'cracks', 'grime', 'crumble', 'blood', 'claws', 'mold', 'rust']; keys.forEach((k, i) => { if (!only.includes(k)) (i < 4 ? w.W0 : w.W1)[i % 4] = 0; }); }
    return w;
  }
  // атмосфера и погода из зерна (небо, туман, ореолы, вид мокрого) — те же пределы, что tfAtmosVary
  const SKY = [['#0d121f', '#262d3a', '#fff5dc'], ['#0f140f', '#2a3128', '#f2f0d8'], ['#170a0d', '#33232a', '#ff7350'], ['#0a0c14', '#1f2333', '#dfe6ff']];
  function atmos(seed, o) { const r = rng((seed | 0) * 17 + 401), f = SKY[Math.floor(r() * SKY.length)];
    const A = { A0: [R(r, .2, .95), R(r, .3, 1.3), r(), r() * r()], A1: [R(r, .004, .034), R(r, -.2, .4), R(r, .7, 2.3), R(r, .3, 1.3)],
      A2: [Math.floor(r() * 4), R(r, .3, 1.2), R(r, .5, 1.3), Math.floor(r() * 5)], A3: [r(), R(r, .4, 1.2), r(), R(r, .3, 1)],
      sky: hex(f[0]), fog: hex(f[1]), moon: hex(f[2]) };
    A.Wx = [0, 0, r() * 6.283, .3]; A.B0 = [0, 0, 0, 0]; A.B1 = [0, 0, 0, 0]; A.B2 = [0, 1, 0, 0];
    if (o) { if (o.halo != null) A.A2[0] = o.halo; if (o.wet != null) A.A2[3] = o.wet; if (o.fog != null) A.A1[0] = o.fog; if (o.cloud != null) A.A0[0] = o.cloud;
      // погода 2 (всё по умолчанию выключено)
      const s = (a, i, k) => { if (o[k] != null) a[i] = o[k]; };
      s(A.Wx, 0, 'sleet'); s(A.Wx, 1, 'phase'); s(A.Wx, 2, 'windAng'); s(A.Wx, 3, 'wind');
      s(A.B0, 0, 'aurora'); s(A.B0, 1, 'moonK'); s(A.B0, 2, 'bliz'); s(A.B0, 3, 'drift');
      s(A.B1, 1, 'crack'); s(A.B1, 2, 'win'); s(A.B1, 3, 'steam'); s(A.B2, 0, 'rays'); s(A.B2, 1, 'rayK'); s(A.B2, 2, 'motes');
      if (o.moonK === 1) A.moon = [1, .25, .12];
      if (o.dawn) { A.sky = hex('#3a2a36'); A.fog = hex('#5a4038'); A.moon = [1, .7, .45]; }
      if (o.bliz || o.drift === 1) A.fog = A.fog.map(v => v * 1.25 + .02); }
    return A; }
  // погода по зерну для района: каждый раз свой набор (и всё равно цельный: метель идёт с позёмкой, сияние — с ясным небом)
  function weather(seed) { const r = rng((seed | 0) * 29 + 911), k = Math.floor(r() * 6), o = {};
    if (k === 0) Object.assign(o, { sleet: .8, wet: 1, win: .5, rays: 1, rayK: 1 });
    else if (k === 1) Object.assign(o, { aurora: 1 + Math.floor(r() * 3), cloud: .25, steam: 1 + Math.floor(r() * 3), drift: 1, win: .35, wet: 2 });
    else if (k === 2) Object.assign(o, { bliz: 1 + Math.floor(r() * 3), drift: 1, wet: 5, crack: Math.floor(r() * 3), win: .3, rays: 2 });
    else if (k === 3) Object.assign(o, { moonK: 1 + Math.floor(r() * 2), steam: 3, wet: 1, win: .45, rays: 3, motes: .5, cloud: .6 });
    else if (k === 4) Object.assign(o, { wet: 5, crack: Math.floor(r() * 3), drift: 2 + Math.floor(r() * 2), steam: 2, rays: 1, motes: .7, win: .4 });
    else Object.assign(o, { wet: 0, sleet: .6, aurora: 3, steam: 1, win: .6, rays: 2, cloud: .4 });
    o.windAng = r() * 6.283; o.gust = Math.floor(r() * 4); return o; }
  // 15 общий порыв ветра: одно число на кадр для всех эффектов (пар, позёмка, метель, хлопья, лужи, паутина, ветки).
  // вид: 0 ровный ветер, 1 порывы, 2 буря нарастает и стихает, 3 крутит (меняет сторону)
  function gust(t, seed, type, ang0) { const s = (seed | 0) % 97, b = Math.sin(t * .11 + s) * .5 + .5; let k, a = ang0 || 0;
    if (type === 1) { const p = Math.max(0, Math.sin(t * .37 + s) * Math.sin(t * .13 + s * 2)); k = .2 + .8 * p * p; }
    else if (type === 2) { k = .15 + .85 * Math.pow(Math.sin(t * .045 + s) * .5 + .5, 2); }
    else if (type === 3) { k = .35 + .4 * b; a += Math.sin(t * .09 + s) * 1.6; }
    else k = .3 + .1 * b;
    return { ang: a, k }; }
  const SHADE = { window: 1, branches: 2, blinds: 3, figure: 4, corners: 5, trees: 6, blocks: 7 }, WEB = { orb: 0, sheet: 1, strands: 2, dusty: 3, span: 4, grass: 5 },
    DUST = { film: 0, hands: 1, steps: 2, corners: 3 }, FROST = { fern: 0, feather: 1, star: 2 }, CRACK = { star: 0, web: 1, lines: 2 };
  // город: виды следов (uTfMark[i] = x, y, вид, время) и сезоны
  const MARK = { tires: 0, casings: 1, glass: 2, blood: 3, blast: 4, bullet: 5, dent: 6 }, SEASON = { none: 0, autumn: 1, winter: 2, spring: 3 };
  // «город помнит»: кольцевой список следов на 8 мест. add(x, y, вид) — новый след, tick(dt) — старение. arr — сразу в uniform uTfMark
  class Marks { constructor() { this.arr = new Float32Array(32); for (let i = 0; i < 8; i++) this.arr[i * 4 + 3] = -1; this.n = 0; }
    add(x, y, kind) { this.arr.set([x, y, kind, 0], (this.n++ % 8) * 4); }
    tick(dt) { for (let i = 0; i < 8; i++) if (this.arr[i * 4 + 3] >= 0) this.arr[i * 4 + 3] += dt; } }
  // твари и оружие: силы слоя tfBeast. Без o — свой набор от зерна (у каждой твари свои вены, раны, швы, гниль);
  // o переопределяет: veins, wet, frost, rot, wounds, scars, stitched, glow, heat, blood, dirt, worn (всё 0..1)
  function beast(seed, o) { const r = rng((seed | 0) * 23 + 607), z = () => r() < .45 ? 0 : R(r, .3, 1);
    const b = { veins: z(), wet: z(), frost: 0, rot: z() * .8, wounds: z(), scars: z(), stitched: R(r, .2, .9), glow: R(r, .3, 1), heat: 0, blood: z() * .8, dirt: z() * .7, worn: R(r, 0, .6) };
    Object.assign(b, o || {});
    return { Bs0: [b.veins, b.wet, b.frost, b.rot], Bs1: [b.wounds, b.scars, b.stitched, b.glow], Gun: [b.heat, b.blood, b.dirt, b.worn] }; }
  // нагрев ствола от стрельбы: shot() на каждый выстрел, tick(dt) раз в кадр; k — в uTfGun.x (греется быстро, стынет медленно)
  class Heat { constructor(per = .07, cool = .12) { this.k = 0; this.per = per; this.cool = cool; } shot() { this.k = Math.min(1, this.k + this.per); } tick(dt) { this.k = Math.max(0, this.k - this.cool * dt * (.4 + this.k)); return this.k; } }
  const ACC = { snow: 0, frost: 1, mud: 2, ash: 3 };
  // строки надписей (белым по чёрному). Холст рисуется один раз и уходит в видеокарту.
  function textCanvas(lines) {
    lines = lines || ['НЕ ОБОРАЧИВАЙСЯ', 'ОН ЗА ТОБОЙ', 'ВЫПУСТИ НАС', 'ПОМОГИ МНЕ'];
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#fff'; g.textBaseline = 'middle';
    lines.slice(0, 4).forEach((s, row) => {
      let size = 52; g.font = `bold ${size}px Georgia, 'Times New Roman', serif`;
      while (g.measureText(s).width > 960 && size > 20) { size -= 2; g.font = `bold ${size}px Georgia, serif`; }
      let x = (1024 - g.measureText(s).width) / 2; const r = rng(row * 101 + 5);
      for (const ch of s) { g.save(); g.translate(x, row * 64 + 32 + R(r, -4, 4)); g.rotate(R(r, -.12, .12)); g.fillText(ch, 0, 0); g.restore(); x += g.measureText(ch).width; }
    });
    return c;
  }

  // «Пока игрок не смотрит»: один расчёт на предмет за кадр (угол между взглядом камеры и предметом)
  class Watcher {
    constructor() { this.items = []; this.steps = []; for (let i = 0; i < 8; i++) this.steps.push([0, 0, 0, -1]); this.stepArr = new Float32Array(32); }
    // o: {pos:[x,y,z], r: радиус, pts: [[x,y,z]...] точки предмета, grow: скорость в сек^-1, decay, passR}
    add(o) { const it = Object.assign({ r: 1, grow: .08, decay: .35, passR: 2.2, prog: 0, seenT: 0, near: false, pass: 0, seen: false }, o); this.items.push(it); return it; }
    // cam: [x,y,z], dir: единичный взгляд, halfFov: радианы (берите по большей стороне экрана)
    update(dt, cam, dir, halfFov) {
      const lim = Math.cos(halfFov * .92);
      for (const it of this.items) {
        const pts = it.pts || [it.pos]; let seen = false;
        for (const p of pts) { const vx = p[0] - cam[0], vy = p[1] - cam[1], vz = p[2] - cam[2], d = Math.hypot(vx, vy, vz) || 1e-6; if ((vx * dir[0] + vy * dir[1] + vz * dir[2]) / d > lim) { seen = true; break; } }
        it.seen = seen;
        if (seen) { it.seenT += dt; it.prog = Math.max(0, it.prog - it.decay * dt); }
        else { it.seenT = 0; it.prog = Math.min(1, it.prog + it.grow * dt); }
        const c = it.pos, d = Math.hypot(c[0] - cam[0], c[2] - cam[2]);
        if (d < it.passR) it.near = true; else if (it.near && !seen) it.pass = Math.min(1, it.pass + dt * .25);
      }
      for (const s of this.steps) if (s[3] >= 0) s[3] += dt;
      this.steps.forEach((s, i) => this.stepArr.set(s, i * 4));
    }
    // шаг героя (координаты пола). Самый новый — первый.
    step(x, z) { this.steps.pop(); this.steps.unshift([x, z, 0, 0]); }
    uTfLv(it, row) { return [it.prog, it.seenT, it.pass, row || 0]; }
  }


  // ===== БЕЗОПАСНЫЙ ЗАПУСК: чёрного экрана не бывает =====
  // 1) первый кадр — лёгкий шейдер (glsl({layers:[], lite:true})); 2) тяжёлые слои включаются по одному в первые секунды;
  // 3) слой, на котором шейдер не собрался или пропала видеокарта, выключается только он и запоминается (localStorage);
  // 4) на webglcontextlost игра сама делает новый холст и рендерер за 0,25–3 с, не ждёт restored и не перезагружает страницу.
  const SAFE_KEY = 'tf-safe-1';
  const safe = { cur: null, t: 0,
    load() { try { return JSON.parse(localStorage.getItem(SAFE_KEY) || '{}'); } catch (e) { return {}; } },
    save(x) { try { localStorage.setItem(SAFE_KEY, JSON.stringify(x)); } catch (e) { } },
    isBad(n) { return !!this.load()[n]; }, bad() { return Object.keys(this.load()).filter(k => k[0] !== '_'); },
    fail(n, why) { const x = this.load(); x[n] = why || 'fail'; delete x._try; this.save(x); if (this.cur === n) this.cur = null; },
    trying(n) { this.cur = n; this.t = Date.now(); const x = this.load(); x._try = n; this.save(x); },
    ok(n) { if (this.cur === n) this.cur = null; const x = this.load(); if (x._try === n) { delete x._try; delete x['_d' + n]; } this.save(x); },
    // видеокарту отняли, пока включался слой и страница видна — виноват этот слой
    lost() { if (this.cur && document.visibilityState !== 'hidden') this.fail(this.cur, 'lost'); },
    // прошлый запуск умер на шаге: два раза подряд на одном шаге — шаг выключается (один раз мог быть просто закрытой вкладкой)
    boot() { const x = this.load(); if (x._try) { const k = '_d' + x._try; x[k] = (x[k] || 0) + 1; if (x[k] >= 2) { x[x._try] = 'crash'; delete x[k]; } delete x._try; this.save(x); } },
    reset() { this.save({}); } };
  // новый холст за ms (по умолчанию 0,25 с, не больше 3 с): rebuild() игры создаёт canvas и рендерер заново
  function guard(canvas, rebuild, ms) { if (!canvas || canvas.__tfGuard) return; canvas.__tfGuard = 1;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); safe.lost(); if (rebuild) setTimeout(rebuild, Math.min(ms == null ? 250 : ms, 3000)); }, false); }
  // Three.js: вызвать сразу после создания материалов TF.three и ДО первого кадра
  function safeStart(THREE, renderer, scene, camera, o) { o = o || {}; safe.boot(); guard(renderer.domElement, o.rebuild, o.ms);
    let stop = false; renderer.domElement.addEventListener('webglcontextlost', () => { stop = true; }, false);   // старый запуск больше не трогает слои
    const steps = (o.steps || LAYERS).filter(n => !safe.isBad(n)); three.layers = []; three.lite = true; relayer();
    let err = false; const prev = renderer.debug.onShaderError; renderer.debug.checkShaderErrors = true;
    // Three проверяет сборку при первом рисовании, а не в compileAsync: отказ в любой момент шага выключает слой, который сейчас пробуется
    renderer.debug.onShaderError = function () { if (stop) return; err = true; const n = safe.cur; console.info('texture-forge: слой не собрался и выключен', n); if (n) { safe.fail(n); three.layers = three.layers.filter(x => x !== n); relayer(); } };
    function relayer() { (three.mats || []).forEach(m => { m.needsUpdate = true; }); }
    async function next() { if (stop) return; const n = steps.shift(); if (!n) { renderer.debug.onShaderError = prev || null; return; }
      const before = three.layers; three.layers = before.concat(n); three.lite = false; safe.trying(n); err = false; relayer();
      try { if (renderer.compileAsync) await renderer.compileAsync(scene, camera); else renderer.compile(scene, camera); } catch (e) { err = true; }
      if (err) { if (safe.isBad(n) === false) safe.fail(n); three.layers = three.layers.filter(x => x !== n); relayer(); setTimeout(next, o.gap || 700); return; }
      // проверен, когда им нарисовано 20 кадров и прошло 0,9 с (на медленном телефоне — дольше)
      const f0 = renderer.info.render.frame, t0 = Date.now(), w = () => stop ? 0 : safe.cur !== n ? setTimeout(next, o.gap || 300) : (renderer.info.render.frame - f0 >= 20 && Date.now() - t0 > 900) ? (safe.ok(n), setTimeout(next, o.gap || 300)) : setTimeout(w, 150); w(); }
    setTimeout(next, o.delay || 600);
    return { get layers() { return three.layers.slice(); }, bad: () => safe.bad() }; }
  // Подключение к Three.js: MeshStandardMaterial получает рецепт, износ и живые слои.
  // Все материалы делят ОДНУ программу (один ключ кэша), различаются только числами.
  function three(THREE, mat, o) {
    o = Object.assign({ recipe: 'plaster', seed: 1, wear: 0, live: 0, scale: [1, 1, 1], y0: 0, bump: 1, row: 0 }, o);
    const g = three.globals || (three.globals = makeGlobals(THREE));
    const useB = three.beast !== false && (BEAST.includes(typeof o.recipe === 'number' ? ALL[o.recipe] : o.recipe) || !!o.beast);
    const useH = BREACH.includes(typeof o.recipe === 'number' ? ALL[o.recipe] : o.recipe) || !!o.holes || !!o.faces || !!o.kids || o.paint != null;   // дыры и окна — своя программа
    const ho = o.holes ? (o.holes.Ho0 ? o.holes : holes(o.seed, o.holes === true ? {} : o.holes)) : { Ho0: [0, 1, 0, 0], Ho1: [0, 0, 0, 0], Ho2: [-1, 0, -1, 0] };   // твари — своя программа, остальные её не грузят
    const p = params(o.recipe, o.seed, o.kind), w = wear(o.wear, o.seed, o.wearOnly);
    const u = {
      uTfRecipe: { value: p.recipe }, uTfSeed: { value: p.seed }, uTfP0: { value: new THREE.Vector4(...p.P0) }, uTfP1: { value: new THREE.Vector4(...p.P1) },
      uTfC0: { value: new THREE.Color(...p.C0) }, uTfC1: { value: new THREE.Color(...p.C1) }, uTfC2: { value: new THREE.Color(...p.C2) },
      uTfW0: { value: new THREE.Vector4(...w.W0) }, uTfW1: { value: new THREE.Vector4(...w.W1) }, uTfLive: { value: o.live | 0 },
      uTfLv: { value: new THREE.Vector4(0, 0, 0, o.row) }, uTfAcc: { value: new THREE.Vector4(...(o.acc || [0, 0, 0, 0])) }, uTfTouch: { value: new THREE.Vector4(0, 0, 0, -1) },
      uTfTxt: { value: new THREE.Vector2(...(o.txt || [0, 0])) },
      uTfIce: { value: new THREE.Vector4(...(o.ice || [0, 0, 0, 0])) }, uTfBox: { value: new THREE.Vector4(...(o.box || [0, 0, 1, 1])) }, uTfHeat: { value: new THREE.Vector4(...(o.heat || [0, 0, 0, 0])) },
      uTfSh: { value: new THREE.Vector4(...(o.shade || [0, 0, 0, 1])) }, uTfShP: { value: new THREE.Vector4(...(o.shadeP || [0, 0, 0, 0])) },
      uTfWeb: { value: new THREE.Vector4(...(o.web || [0, 0, .5, 0])) }, uTfDust: { value: new THREE.Vector4(...(o.dust || [0, 0, 0, 0])) },
      uTfCy0: { value: new THREE.Vector4(...(o.cy0 || [0, 0, 0, 0])) }, uTfCy1: { value: new THREE.Vector4(...(o.cy1 || [0, 0, 0, 0])) }, uTfCy2: { value: new THREE.Vector4(...(o.cy2 || [0, 0, 0, 0])) },
      uTfBs0: { value: new THREE.Vector4(...((o.beast && o.beast.Bs0) || [0, 0, 0, 0])) }, uTfBs1: { value: new THREE.Vector4(...((o.beast && o.beast.Bs1) || [0, 0, 0, 0])) }, uTfGun: { value: new THREE.Vector4(...((o.beast && o.beast.Gun) || [0, 0, 0, 0])) }, uTfHo0: { value: new THREE.Vector4(...ho.Ho0) }, uTfHo1: { value: new THREE.Vector4(...ho.Ho1) }, uTfHo2: { value: new THREE.Vector4(...ho.Ho2) }, uTfVar: { value: o.variety === false ? 0 : 1 }, uTfFc: { value: new THREE.Vector4(...wallLife(o)) },
      uTfScale: { value: new THREE.Vector3(...o.scale) }, uTfY0: { value: o.y0 }, uTfBump: { value: o.bump }
    };
    mat.userData.tf = u; mat.metalness = 1; mat.roughness = 1; if (!(three.mats || (three.mats = [])).includes(mat)) three.mats.push(mat);
    const LY = () => three.layers, has = n => !LY() || LY().includes(n);
    mat.customProgramCacheKey = () => 'texture-forge-1' + (three.city === false ? 'n' : '') + (useB ? 'b' : '') + (useH ? 'h' : '') + (LY() ? 'L' + LY().join('.') : '') + (three.lite ? 'l' : '');
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u, g.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uTfScale;varying vec3 vTfL,vTfN,vTfW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTfL=position*uTfScale;vTfN=normal;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 tw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ntw=instanceMatrix*tw;\n#endif\nvTfW=(modelMatrix*tw).xyz;}');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTfL,vTfN,vTfW;uniform float uTfY0,uTfBump;uniform vec3 uTfCamDir,uTfLight,uTfLightDir;uniform vec2 uTfCone;uniform float uTfFov;\n' + glsl({ city: three.city, beast: useB && has('beast'), breach: useH && has('holes'), layers: LY(), lite: three.lite }))
        .replace('#include <map_fragment>', `#include <map_fragment>
float tfWl;vec3 tfn=normalize(vTfN);vec2 tfp=tfPlanar(vTfL,tfn,tfWl);TFs tfs;tfs.p=tfp;tfs.lp=vTfL;tfs.n=tfn;tfs.fw=length(fwidth(vTfL));tfs.wall=tfWl;tfs.y=vTfL.y-uTfY0;
vec3 tfL=vTfW-uTfLight;float tfd=length(tfL);tfs.beam=smoothstep(uTfCone.x,uTfCone.y,dot(tfL/tfd,uTfLightDir))*clamp(3./(1.+tfd*tfd*.3),0.,1.);
float tfk=dot(normalize(vTfW-cameraPosition),uTfCamDir);tfs.look=tfk;tfs.ecc=clamp((1.-tfk)/(1.-uTfFov),0.,1.);
vec4 tfD0=diffuseColor;TFm tfm=tfSurface(tfs);diffuseColor.rgb*=tfm.c*(1.-.35*tfm.wet);diffuseColor.a*=tfm.a;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*mix(tfm.r,.08,tfm.wet);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*tfm.m;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=tfBump(-vViewPosition,normal,tfm.h*uTfBump);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(uTfAcc.x>0.){tfAccum(tfm,tfs,normalize((vec4(normal,0.)*viewMatrix).xyz));diffuseColor=tfD0*vec4(tfm.c*(1.-.35*tfm.wet),tfm.a);roughnessFactor=roughness*mix(tfm.r,.08,tfm.wet);metalnessFactor=metalness*tfm.m;}\ntotalEmissiveRadiance+=tfm.e;');
    };
    mat.needsUpdate = true; return u;
  }
  function makeGlobals(THREE) {
    const tex = new THREE.CanvasTexture(textCanvas()); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.colorSpace = THREE.NoColorSpace;
    const u = {
      uTfTime: { value: 0 }, uTfText: { value: tex }, uTfSteps: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, -1)) },
      uTfCamDir: { value: new THREE.Vector3(0, 0, -1) }, uTfLight: { value: new THREE.Vector3() }, uTfLightDir: { value: new THREE.Vector3(0, 0, -1) },
      uTfCone: { value: new THREE.Vector2(.82, .95) }, uTfFov: { value: .8 },
      uTfL: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uTfLc: { value: Array.from({ length: 8 }, () => new THREE.Vector4(1, 1, 1, 0)) }
    };
    const at = atmos(1); Object.assign(u, { uTfA0: { value: new THREE.Vector4(...at.A0) }, uTfA1: { value: new THREE.Vector4(...at.A1) }, uTfA2: { value: new THREE.Vector4(...at.A2) }, uTfA3: { value: new THREE.Vector4(...at.A3) },
      uTfSkyC: { value: new THREE.Vector3(...at.sky) }, uTfFogC: { value: new THREE.Vector3(...at.fog) }, uTfMoonC: { value: new THREE.Vector3(...at.moon) },
      uTfWx: { value: new THREE.Vector4(...at.Wx) }, uTfB0: { value: new THREE.Vector4() }, uTfB1: { value: new THREE.Vector4() }, uTfB2: { value: new THREE.Vector4() },
      uTfHit: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, -1)) }, uTfSteam: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
      uTfMark: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, -1)) }, uTfEyes: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, -1)) } });
    return { u };
  }
  // раз в кадр для Three: время, камера, фонарь, шаги, прогресс «не смотрит»
  // погода для всех материалов Three сразу: A — ответ atmos(seed, {...}); gust — ответ gust(...)
  three.weather = (A, g) => { const u = three.globals && three.globals.u; if (!u) return;
    ['A0', 'A1', 'A2', 'A3', 'Wx', 'B0', 'B1', 'B2'].forEach(k => A[k] && u['uTf' + k].value.set(...A[k])); if (A.sky) { u.uTfSkyC.value.set(...A.sky); u.uTfFogC.value.set(...A.fog); u.uTfMoonC.value.set(...A.moon); }
    if (g) { u.uTfWx.value.z = g.ang; u.uTfWx.value.w = g.k; } };
  three.tick = (THREE, camera, t, watcher, light) => {
    const g = three.globals; if (!g) return; const u = g.u; u.uTfTime.value = t;
    camera.getWorldDirection(u.uTfCamDir.value);
    const hf = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(1, camera.aspect)); u.uTfFov.value = Math.cos(hf);
    if (light) { light.getWorldPosition(u.uTfLight.value); if (light.target) { const tp = new THREE.Vector3(); light.target.getWorldPosition(tp); u.uTfLightDir.value.copy(tp).sub(u.uTfLight.value).normalize(); } u.uTfCone.value.set(Math.cos(light.angle || .6), Math.cos((light.angle || .6) * (1 - (light.penumbra || .3)))); }
    if (watcher) watcher.steps.forEach((s, i) => u.uTfSteps.value[i].set(s[0], s[1], s[2], s[3]));
  };

  const API = { glsl, LAYERS, safe, guard, safeStart, NAMES, CITY, BEAST, BREACH, holes, wallLife, paintIndex, beast, Heat, LIVE, ACC, SHADE, WEB, DUST, FROST, CRACK, MARK, SEASON, Marks, params, wear, atmos, weather, gust, textCanvas, Watcher, three, rng, version: '1.6.0' };
  root.TextureForge = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
