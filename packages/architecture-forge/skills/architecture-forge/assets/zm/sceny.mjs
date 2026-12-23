// Шестнадцать миров на одном движке. Свой мир: скопируй похожую сцену, поменяй цвета, формы и количества.
import { MOTION, LOOK } from './dvizhok.mjs';
import { CITY_KEYS, makeCity } from './goroda.mjs';
import * as F from './formy.mjs';

let seed = 1;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const r = (a, b) => a + (b - a) * rnd(), TAU = Math.PI * 2;
const hex = h => [16, 8, 0].map(s => (parseInt(h.slice(1), 16) >> s & 255) / 255);
// Экземпляр: место, размер, поворот, личное число 0…1, сила, дополнительно.
const item = (x, y, z, size = 1, yaw = 0, power = 1, extra = 1, own = rnd()) => [x, y, z, size, yaw, own, power, extra];
// Разбросать n штук по квадрату area. Квадрат сам повторяется вокруг камеры без края.
const scatter = (n, area, make) => Array.from({ length: n }, () => make(r(0, area), r(0, area)));
const rows = (n, area, size, power, extra = 1, y = 0) => scatter(n, area, (x, z) => item(x, y, z, r(...size), r(0, TAU), power, extra));

class World {
  constructor(params) { Object.assign(this, { hill: 1, fog: 0.009, light: 1, groups: [], eyeHeight: 3.2 }, params); }
  add(mesh, motion, look, items, colors, o = {}) {
    const c = [].concat(colors).map(hex);
    const shadow = this.cycle && !o.place && ['herd', 'still', 'mill', 'flag', 'fleet'].includes(motion) && look !== 'ice'; // тени падают сами
    this.groups.push({ shadow, mesh, motion: MOTION[motion], look: LOOK[look], items: items.flat(), area: 100, place: 1, patch: 0,
      glow: 1, speed: 1, name: motion, lookName: look, ...o, colors: [c[0], c[1] || c[0], c[2] || c[1] || c[0]] });
    return this;
  }
  land(look, colors, patch = 0) { return this.add(F.grid(), 'ground', look, [item(0, 0, 0)], colors, { patch }); }
  pool(look, colors) { return this.add(F.grid(), 'ground', look, [item(0, 0, 0)], colors, { place: 2 }); }
  // Поле: густо рядом, кустами вдали. Всего два вызова отрисовки на десятки тысяч травинок.
  field(colors, { patch = 0.05, size = [0.45, 0.95], n = 12000, look = 'leaf', motion = 'grass', bend = 0.5, speed = 1 } = {}) {
    this.add(F.blade(), motion, look, rows(n, 46, size, bend), colors, { area: 46, patch, speed });
    const wide = size.map(s => s * 1.25);
    return this.add(F.tuft(), motion, look, rows(n * 0.42, 130, wide, bend), colors, { area: 130, patch, speed });
  }
  flowers(colors, n = 1600, patch = 0.07, size = [0.55, 0.95]) {
    const items = rows(n, 60, size, 0.4), o = { area: 60 };
    this.add(F.blade(0.02, 1, 0), 'grass', 'leaf', items, '#3f6b2c', o);
    this.add(F.petals(), 'grass', 'leaf', items, colors, { ...o, patch });
    return this.add(F.heart(), 'grass', 'leaf', items, '#ffd34d', o);
  }
  // Стаи: groups стай по n особей, радиус, высота.
  flock(kind, { groups = 3, n = 300, radius = 7, high = 12, size = [0.7, 1], colors = '#20242c', wings, place = 0, speed = 1,
    look = 'plain', body = true } = {}) {
    const items = Array.from({ length: groups * n }, (_, i) => {
      const a = r(0, TAU), b = Math.acos(r(-1, 1)), d = Math.cbrt(rnd());
      return item(Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d, Math.sin(b) * Math.sin(a) * d, r(...size), 0, radius,
        i % groups + 1 + high / 100);
    });
    const o = { place, speed };
    if (wings) this.add(wings, kind, look, items, colors, o);
    if (!body) return this;
    return this.add(kind === 'school' ? F.fishBody() : F.birdBody(), kind, look, items, colors, o);
  }
  // Большие стаи бабочек. Сколько цветов — столько стай, внутри стаи цвет один.
  butterflies(colors, n = 420, o = {}) {
    for (const color of colors) {
      this.swarm = (this.swarm || 20) + 1;
      const first = this.groups.length;
      this.flock('flock', { groups: 1, n, radius: 6.5, high: 3.5 + this.swarm % 3 * 1.3, size: [0.4, 0.7], colors: color, wings: F.butterfly(), body: false, look: 'wing', place: 1, speed: 0.8, ...o });
      const items = this.groups[first].items; for (let i = 7; i < items.length; i += 8) items[i] += this.swarm * 1.37 - (this.swarm * 1.37) % 1;
    }
    return this;
  }
  // Поле цветов одного цвета: вблизи настоящие цветы, дальше простые, у горизонта сплошной цвет земли.
  bloom({ color, leaf = '#4c7a34', soil = '#6a5440', parts, far = F.farBloom(), n = 2400, farN = 5200, size = [0.6, 0.9], rows: lines = false, motion = 'grass', bend = 0.35, area = 28.8 }) {
    this.add(F.grid(), 'ground', 'bloom', [item(0, 0, 0)], [soil, color, leaf], { patch: lines ? -1 : 0 });
    const plant = (count, side, grow) => scatter(count, side, (x, z) => item(x, -0.04, lines ? Math.floor(z / 2.4) * 2.4 + 1.2 + r(-0.42, 0.42) : z, r(...size) * grow, r(0, TAU), bend));
    const near = plant(n, area, 1), place = lines ? 5 : 1;
    for (const [mesh, tone] of parts) this.add(mesh, motion, 'leaf', near, tone || color, { area, place });
    return this.add(far, 'grass', 'leaf', plant(farN, area * 4, 1.15), color, { area: area * 4, place, from: area * 0.42 });
  }
  trees(n, colors, size = [4, 7], area = 170) {
    const list = rows(n, area, size, 0.12);
    this.add(F.trunk(), 'still', 'stone', list, '#4a362a', { area }).add(F.crown(), 'grass', 'leaf', list, colors, { area, shadow: true });
    return list;
  }
  herd(mesh, colors, { n = 40, speed = 4, size = [0.9, 1.2], jump = 0.35, band = 14, area = 150, look = 'plain', items } = {}) {
    const list = items || Array.from({ length: n }, () => {
      const g = Math.floor(r(0, 3)); return item(g * 50 + r(0, 34), 0, g * 47 + r(0, band), r(...size), 0, speed, jump);
    });
    this.add(mesh, 'herd', look, list, colors, { area }); return list;
  }
  air(kind, n, colors, o = {}) { // частицы: искры, дым, снег, песок, светлячки, дымка, дождь
    const { size = [0.1, 0.2], rate = [0.1, 0.25], y = [0.2, 1.5], extra = 1, area = 50, place = 1, at } = o;
    const make = (x, z) => item(x, r(...y), z, r(...size), 0, r(...rate), extra);
    const items = at ? at.flatMap(p => Array.from({ length: n }, () => item(p[0] + r(-0.3, 0.3), p[1] + r(...y), p[2] + r(-0.3, 0.3),
      r(...size), 0, r(...rate), extra))) : scatter(n, area, make);
    return this.add(F.sprite(), kind, kind === 'rain' ? 'streak' : 'soft', items, colors, { area, place, ...o });
  }
}

function meadow() {
  seed = 11;
  const w = new World({ cycle: true, hill: 2.2, river: true, water: -0.35, haze: hex('#cfd9c4'), top: hex('#3f86b8'), sun: [-0.6, 0.35, 0.5],
    sunColor: hex('#ffd9a0'), light: 1.12, fog: 0.011, eyeHeight: 3.4 });
  const grass = ['#4f9a35', '#d9b23c', '#b04a7c'];
  w.land('meadow', grass, 0.05).pool('water', ['#2a9a8c', '#0b3d50', '#8fe0c4']).field(grass);
  w.flowers(['#ff5d5d', '#ffffff', '#7c6bff']);
  w.add(F.fern(), 'grass', 'leaf', rows(260, 70, [0.6, 1.1], 0.3), ['#2f7a3a', '#4d8f2e'], { area: 70 });
  const reeds = scatter(260, 120, (x, z) => item(x, -0.3, (z > 60 ? 1 : -1) * r(5.5, 7.5), r(1, 1.8), r(0, 6), 0.3));
  w.add(F.tuft(), 'grass', 'leaf', reeds, ['#6f8f3a', '#9a8a3c'], { area: 120, place: 3 });
  const trees = rows(34, 160, [4, 7], 0.12), far = { area: 160 };
  w.add(F.trunk(), 'still', 'stone', trees, '#5a4030', far).add(F.crown(), 'grass', 'leaf', trees, ['#3d7a30', '#c98a2c', '#b5502c'], { ...far, shadow: true });
  w.add(F.petals(2, 0.12), 'leafFall', 'leaf', trees.flatMap(t => [1, 2, 3, 4].map(() => item(t[0] + r(-1.5, 1.5), t[3] * 0.8, t[2] + r(-1.5, 1.5), 1,
    0, r(0.1, 0.2), t[3] * 0.8))), ['#e0912c', '#c9502c'], far);
  const boats = [item(30, 0.2, 0, 1, 0, 1, 0.3, 0.3), item(95, 0.2, 1, 0.9, 0.3, 1, 0.7, 0.7)], river = { area: 130, place: 3 };
  w.add(F.hull(), 'hull', 'stone', boats, '#7a5030', river).add(F.sail(), 'sail', 'cloth', boats, '#f3e3c0', river);
  w.add(F.ball([], 0, 0, 0, 0.16, 0.03, 0.09, 5, 3), 'wake', 'plain', Array.from({ length: 60 }, () => item(28.5, 0.1, r(-0.4, 0.4), r(0.8, 1.5),
    0, 1, 0.3)), '#d8f0e4', river);
  w.add(F.fishBody(), 'fish', 'metal', scatter(60, 130, x => item(x, -0.12, r(-2, 2), 0.8, 1.57, 1)), '#e08a3c', river);
  const mills = [item(20, 0, 40, 1.4, 0.3), item(100, 0, 110, 1.6, -0.4)];
  w.add(F.millTower(), 'still', 'stone', mills, '#b9ab8c', far);
  const arms = mills.map(m => item(m[0] + Math.sin(m[4]) * -1.2, 2.8 * m[3], m[2] + 1.15 * m[3] * 0.8, m[3], m[4], 1));
  w.add(F.millArms(), 'mill', 'cloth', arms, '#f0e6cc', far);
  const flags = rows(9, 160, [1.2, 1.6], 1).map(f => { f[4] = 0; return f; });
  w.add(F.pole(3), 'still', 'stone', flags, '#6a4a30', far);
  w.add(F.cloth(), 'flag', 'cloth', flags.map(f => item(f[0], 3 * f[3], f[2], f[3], 0)), ['#c8402c', '#2c6ac8', '#e0b02c'], far);
  w.flock('flock', { groups: 4, n: 200, radius: 8, high: 13, wings: F.birdWings(), colors: ['#2a2e38', '#3a3f4c'] });
  w.add(F.birdWings(), 'bird', 'plain', scatter(16, 90, (x, z) => item(x, r(4, 7), z, 1.1)), '#f5f5f0', { area: 90, place: 0 });
  w.add(F.butterfly(), 'butterfly', 'wing', rows(130, 44, [0.5, 0.9], 1), ['#ff9d2e', '#5bb8ff', '#fff3a0'], { area: 44 });
  w.herd(F.beast(), ['#9a6a3c', '#7a5030', '#b58a5c'], { n: 42, speed: 5 });
  w.butterflies(['#ff8a1c', '#3c8aff'], 260);
  w.add(F.cloudShape(), 'cloud', 'cloud', scatter(14, 220, (x, z) => item(x, r(24, 34), z, r(2.5, 5))), '#ffffff', { area: 220, place: 0 });
  w.add(F.ball([], 0, 0, 0, 0.05, 0.05, 0.05, 4, 3), 'rise', 'flicker', rows(220, 46, [0.5, 1], 0.14, 1.6), '#fff2b0', { area: 46 });
  return w.air('mist', 60, '#f2f6ea', { size: [4, 8], glow: 0.14, rate: [0.03, 0.07], place: 3, y: [0.3, 0.8], area: 120 });
}

function sea() {
  seed = 23;
  const w = new World({ cycle: true, under: true, hill: 3, haze: hex('#12708c'), top: hex('#4fd0d8'), sun: [0.2, 0.95, 0.2], sunColor: hex('#b8fff0'), ridge: 0.8,
    light: 0.95, fog: 0.024, wind: [1, 0.5, 0.14, 0.3], eyeHeight: 4 });
  w.land('seabed', ['#c9b98a', '#5f9a8c', '#c8fff0']);
  w.field(['#1fa070', '#d86a9a', '#e0a83c'], { n: 8000, size: [0.35, 0.8], bend: 0.9, speed: 0.5, patch: 0.08 });
  w.add(F.kelp(), 'kelp', 'leaf', rows(520, 90, [4, 10], 1), ['#4a8a2c', '#8a8a2c', '#2c7a5a'], { area: 90 });
  w.add(F.crystal(), 'still', 'ice', rows(160, 90, [0.8, 2.4], 1), ['#ff7a9a', '#ff9d5c', '#ffd0e0'], { area: 90 });
  w.add(F.stone(), 'still', 'wetRock', rows(120, 110, [0.8, 3.4], 1), ['#3f5a5c', '#4f6a5c', '#8fe8dc'], { area: 110 });
  w.add(F.petals(9, 0.3), 'grass', 'glowLeaf', rows(500, 60, [0.4, 0.8], 0.9), ['#ff5d8a', '#b05dff', '#ffc0f0'], { area: 60, speed: 0.6 });
  // Косяк — всегда одна порода: своя форма, узор, высота и скорость. У сияющих свой способ светиться и мягкий ореол.
  let school = 0;
  const fish = (mesh, colors, n, radius, high, size, pattern = 0, shine = 0, speed = 1) => {
    school++; const first = w.groups.length, o = { place: 1, speed };
    w.flock('school', { groups: 1, n, radius, high, size, colors, wings: mesh, body: false, look: 'fish', ...o });
    const g = w.groups[first]; g.patch = pattern; g.glow = shine; for (let i = 7; i < g.items.length; i += 8) g.items[i] += school;
    if (shine) w.add(F.sprite(), 'school', 'halo', [g.items.filter((_, i) => Math.floor(i / 8) % Math.ceil(n / 60) === 0).map((v, i) => (i % 8 === 3 ? v * (shine === 7 ? 1.3 : 1.7) : v))], colors[2], { ...o, glow: 0.8, add: true });
  };
  fish(F.fish({ tall: 0.075, thick: 0.045, n: 4, rings: 3, low: 0 }), ['#5a8ca8', '#f4fcff'], 420, 6, 8, [0.6, 0.85], 0, 0, 1.2);              // сардины
  fish(F.fish({ tall: 0.13 }), ['#ff6a10', '#ffffff'], 90, 3, 3, [0.8, 1.1], 1);                                                              // клоуны
  fish(F.fish({ tall: 0.17, thick: 0.05 }), ['#1450ff', '#ffd400'], 110, 4, 6, [1, 1.3], 6);                                                   // синие хирурги
  fish(F.fish({ tall: 0.22, thick: 0.045, long: 0.23, fin: 0.07, low: 0.07 }), ['#ffe01c', '#fff08a'], 120, 4, 4.5, [0.9, 1.2], 7, 0, 0.9);    // жёлтые зебрасомы
  fish(F.fish({ tall: 0.21, thick: 0.04, long: 0.2, fin: 0.3, low: 0.28, tail: 0.12 }), ['#f4ecc8', '#16161c'], 60, 4, 7, [1.2, 1.6], 5, 0, 0.7); // скалярии
  fish(F.fish({ tall: 0.045, thick: 0.035, long: 0.42, tail: 0.1, fin: 0.05 }), ['#4a6472', '#dfeef4'], 34, 6, 10, [2.4, 3.2], 0, 0, 1.4);      // барракуды
  fish(F.fish({ tall: 0.15, thick: 0.085, fork: 0.2 }), ['#16b89a', '#ff5c9c', '#3c7aff'], 60, 4, 3.6, [1.4, 1.9], 3, 0, 0.8);                  // рыбы-попугаи
  fish(F.lionfish(), ['#8a1c14', '#fff0dc'], 22, 4, 2.6, [1.5, 2], 5, 0, 0.5);                                                                 // крылатки
  fish(F.puffer(), ['#c89a3c', '#fff6d8'], 24, 4, 4, [1, 1.5], 4, 0, 0.5);                                                                     // рыбы-ежи
  fish(F.seahorse(), ['#ff9a3c', '#ffd88a', '#ff6a2c'], 46, 3, 2.4, [1, 1.5], 7, 0, 0.35);                                                     // морские коньки
  fish(F.shark(), ['#4c606c', '#d4e0e4'], 9, 9, 13, [5, 7], 0, 0, 0.8);                                                                        // рыбы-молоты
  fish(F.fish({ tall: 0.07, thick: 0.04, n: 4, rings: 3, low: 0 }), ['#b01c3c', '#2c3c5c', '#1cf0ff'], 260, 4, 5, [0.6, 0.8], 7, 1, 1.1);       // неоны: голубая полоса
  fish(F.fish({ tall: 0.1, n: 4, rings: 4 }), ['#0c1a3a', '#12284c', '#b8ff5c'], 180, 5, 9, [0.8, 1.1], 7, 2);                                  // светящиеся анчоусы: бегущие огоньки
  fish(F.fish({ tall: 0.12, n: 4, rings: 4 }), ['#ffffff', '#ffffff', '#ff9af0'], 180, 5, 6.5, [0.8, 1.1], 7, 3, 1.2);                          // радужницы: цвет бежит по косяку
  fish(F.fish({ tall: 0.12 }), ['#1c2850', '#141c3c', '#a8d8ff'], 70, 4, 8.5, [1.2, 1.7], 7, 4, 0.7);                                           // рыбы-призраки: светится скелет
  fish(F.fish({ tall: 0.16, thick: 0.07, fin: 0.14 }), ['#4a0c14', '#2c0810', '#ff5a14'], 100, 4, 5.5, [0.9, 1.3], 7, 5);                       // угольки: косяк бьётся как сердце
  fish(F.eel(), ['#1c2440', '#2c3c6a', '#7af4ff'], 18, 5, 3.4, [2.4, 3.4], 7, 6, 0.7);                                                         // электрические угри: молнии
  fish(F.angler(), ['#6a4250', '#b88a84', '#ffe86a'], 8, 6, 3.4, [1.3, 1.9], 4, 7, 0.45);                                                     // удильщики с фонарями
  fish(F.squid(), ['#c83cff', '#ff5ac8', '#4a8aff'], 46, 5, 9.5, [1.4, 2], 7, 8, 0.8);                                                         // кальмары меняют цвет
  w.add(F.ray(), 'fleet', 'plain', [0, 1, 2, 3, 4].map(i => item((i - 2) * 5, 13, -Math.abs(i - 2) * 4, 2.2, 0, 0.35, 1)), '#2a4a5c', { place: 0 });
  w.add(F.jelly(), 'jelly', 'glowLeaf', scatter(60, 100, (x, z) => item(x, r(3, 12), z, r(0.7, 2))), ['#ff9ae0', '#8af0ff', '#d8c0ff'], { area: 100 });
  w.add(F.ball([], 0, 0, 0, 0.07, 0.07, 0.07, 5, 4), 'rise', 'metal', rows(240, 60, [0.5, 1.6], 0.12, 9), '#d0fff8', { area: 60 });
  return w.air('snow', 500, '#d8fff4', { size: [0.05, 0.12], rate: [0.02, 0.05], y: [2, 11], extra: 0.7, glow: 0.6 });
}

function city() {
  seed = 31;
  const w = new World({ hill: 0, haze: hex('#2a2140'), top: hex('#0b0d22'), sun: [0.4, 0.5, 0.6], sunColor: hex('#6a7ac8'), light: 0.75, ridge: 2.4,
    fog: 0.012, eyeHeight: 3.8, street: true, wind: [1, 0.2, 0.2, 0.9] });
  w.land('street', ['#15161f', '#2c2c38', '#9ad0ff']);
  const A = 168, o = { area: A, place: 0 }, blocks = [];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) for (const a of [-1, 1]) for (const b of [-1, 1]) blocks.push([i * 24 + 12 + a * 3.9, j * 24 + 12 + b * 3.9]);
  for (let k = 0; k < 4; k++) {
    const tall = [9, 15, 23, 34][k];
    w.add(F.box(F.box([], 0, 0, 0, 6.6, tall, 6.6), 0, tall, 0, 3, 1.6, 3), 'still', 'windows', blocks.filter((_, i) => (i * 7 + (i >> 2)) % 4 === k)
      .map(p => item(p[0], 0, p[1])), ['#2a2c40', '#33283c', '#243440'], o);
  }
  const lane = (x, sign, n, speed) => Array.from({ length: n }, () => { // потоки машин в обе стороны
    const along = r(0, A), cross = Math.floor(r(0, 7)) * 24 + sign * x;
    return rnd() < 0.5 ? item(along, 0, cross, 1, sign > 0 ? 0 : Math.PI, speed, 0) : item(-cross, 0, along, 1, sign > 0 ? -Math.PI / 2 : Math.PI / 2, speed, 0);
  });
  const cars = [...lane(1.5, 1, 150, 8), ...lane(1.5, -1, 150, 8)];
  w.add(F.car(), 'stream', 'metal', cars, ['#b02c3c', '#d8dce8', '#2c4a8a'], o);
  w.add(F.beam(), 'stream', 'beam', cars, '#ffd890', { ...o, glow: 0.35, add: true }).add(F.lamps(1, 0.13), 'stream', 'light', cars, '#fff3c8', o).add(F.lamps(-1, 0.1), 'stream', 'light', cars, '#ff2a2a', o);
  const walk = Array.from({ length: 640 }, () => item(r(0, A), 0, Math.floor(r(0, 7)) * 24 + (rnd() < 0.5 ? 4.1 : -4.1) + r(-0.45, 0.45), r(1, 1.2), 0, rnd() < 0.5 ? 1.2 : -1.2, 0.05));
  w.herd(F.person(), ['#4a4f6a', '#6a4a4f', '#3c5a5a'], { items: walk, area: A });
  w.herd(F.umbrella(), ['#ff4a6a', '#ffd02e', '#4ad0ff'], { items: walk.filter((_, i) => i % 3), area: A, look: 'rune' });
  const signs = blocks.flatMap((p, i) => (i % 4 === 3 ? [] : [item(p[0] + r(-2, 2), r(3.4, 9), p[1] + (i % 2 ? 4.1 : -4.1), r(0.8, 1.3), Math.PI / 2)]));
  w.add(F.ring(0.75, 0.09), 'still', 'rune', signs, ['#ff2ea0', '#2ee0ff', '#ffc02e'], o).add(F.disc(0.5), 'still', 'portal', signs, ['#1a0a30', '#a04aff'], o);
  const lines = []; for (let i = 0; i < 49; i++) lines.push(item(i % 7 * 24 + r(6, 18), r(7, 9), Math.floor(i / 7) * 24, 1.45, Math.PI / 2));
  w.add(F.rope(), 'rope', 'stone', lines, '#15151c', o);
  const hang = lines.flatMap(l => [-2, 0, 2].map(k => item(l[0], l[1] - (k ? 0.95 : 1.55), l[2] + k * 1.3, 1.2)));
  w.add(F.lantern(), 'lamp', 'stone', hang, '#3a2020', o).add(F.bulb(), 'lamp', 'flicker', hang, ['#ff7a3c', '#ffc46a'], o);
  w.add(F.cloth(1.2, 3.4, true), 'banner', 'cloth', blocks.filter((_, i) => i % 5 === 1).map(p => item(p[0], 6.5, p[1] + 3.5, 1)), ['#c82c4a', '#2c8ac8'], o);
  w.flock('flock', { groups: 5, n: 90, radius: 5, high: 13, wings: F.birdWings(), colors: ['#c8ccd8', '#8a8fa0'], size: [0.5, 0.7] });
  const drones = scatter(14, A, (x, z) => [x, r(16, 26), z]);
  w.add(F.ball([], 0, 0, 0, 0.14, 0.14, 0.14, 5, 3), 'orbit', 'flicker', drones.flatMap(d => Array.from({ length: 14 }, (_, i) => item(...d, 1, 0, r(2.6, 3), 1, i / 14))),
    ['#2effc0', '#ff2ea0', '#fff'], o);
  w.air('smoke', 110, '#8a86a8', { size: [1.4, 2.6], rate: [0.06, 0.12], glow: 0.16, y: [0, 0.2], area: 72, place: 0 });
  return w.air('rain', 1500, '#a8c8ff', { size: [0.5, 0.9], rate: [0.6, 1], y: [5, 13], extra: 1.4, glow: 0.7, area: 44, place: 0 });
}

function space() {
  seed = 47;
  const w = new World({ hill: 4, haze: hex('#1c1238'), top: hex('#05050f'), sun: [-0.5, 0.3, 0.7], sunColor: hex('#ffc890'), light: 0.95, stars: 1,
    ridge: 1.4, fog: 0.011, eyeHeight: 4, wind: [1, 0.6, 0.12, 0.8] });
  const glow = ['#1a6a7a', '#6a2a8a', '#2affc8'];
  w.land('seabed', ['#3a2c58', '#1c2a4a', '#4a8aff']);
  w.field(glow, { look: 'glowLeaf', n: 9000, size: [0.4, 1], patch: 0 });
  w.add(F.mushroom(), 'grass', 'glowLeaf', rows(420, 80, [0.6, 2.8], 0.1), ['#c84aff', '#ff6a9a', '#ffb0ff'], { area: 80 });
  w.add(F.crystal(), 'still', 'ice', rows(150, 120, [1.5, 7], 1), ['#2a6aff', '#8ac8ff', '#7affff'], { area: 120 });
  const belt = (n, dist, y, size, power, tilt) => Array.from({ length: n }, () => item(r(0, TAU), y + r(-4, 4), r(...dist), r(...size), 0, power * r(0.7, 1.3), tilt));
  w.add(F.pebble(), 'belt', 'stone', belt(900, [70, 130], 42, [0.4, 2.6], 0.02, 0.22), ['#a08a7a', '#7a6a8a', '#c8a070'], { place: 0 });
  w.add(F.crystal(), 'belt', 'ice', belt(200, [80, 120], 42, [1, 3], 0.02, 0.22), ['#7affff', '#4a6aff', '#fff'], { place: 0 });
  for (const [g, y, n] of [[1, 16, 9], [2.6, 24, 13], [4.4, 34, 17]]) { // клинья кораблей
    const items = Array.from({ length: n }, (_, i) => { const k = i - (n - 1) / 2; return item(k * 3.2, y, -Math.abs(k) * 2.6, 1.5, 0, 0, g); });
    w.add(F.ship(), 'fleet', 'metal', items, ['#c8d0e8', '#8a9ac8'], { place: 0 });
    w.add(F.ball([], 0, 0, -1.1, 0.16, 0.16, 0.6, 6, 4), 'fleet', 'flicker', items, '#4ad8ff', { place: 0 });
  }
  const gates = [item(40, 3, 30, 2.4, 0.3), item(110, 3, 100, 2.8, -0.5)], far = { area: 150 };
  w.add(F.ring(), 'rock', 'stone', gates, '#8a80a8', far).add(F.disc(), 'rock', 'portal', gates, ['#12305c', '#5ab0ff'], far);
  w.add(F.ball([], 0, 0, 0, 0.1, 0.1, 0.1, 5, 3), 'orbit', 'rune', gates.flatMap(g => Array.from({ length: 30 }, (_, i) => item(g[0], g[1], g[2], 1.5, 0, 3.6 * r(0.95, 1.1), 1, i / 30))), '#6affff', far);
  // энергетические стены между кристаллами
  const walls = rows(14, 120, [1.3, 2], 1);
  w.add(F.box([], 0, 0.1, 0, 3, 1.5, 0.03), 'still', 'portal', walls, ['#0c2048', '#4ab0ff'], { area: 120 });
  w.add([-1.5, 1.5].flatMap(x => F.crystal().map((v, i) => (i % 4 === 0 ? v * 1.6 + x : i % 4 === 1 ? v * 2 : v * 1.6))), 'still', 'ice', walls, ['#2a6aff', '#8ac8ff', '#7affff'], { area: 120 });
  // летающие острова, с половины стекают светящиеся водопады
  const isles = scatter(50, 130, (x, z) => item(x, r(6, 14), z, r(1.6, 3.6), r(0, 6)));
  w.add(F.stone(), 'rock', 'stone', isles, ['#5a4a7a', '#4a5a8a'], { area: 130 });
  w.add(F.fall(), 'rock', 'waterfall', isles.filter((_, i) => i % 2).map(i => [i[0], i[1] + 0.25 * i[3], i[2], i[3] * 0.5, ...i.slice(4)]), ['#2a4aff', '#9affff'], { area: 130 });
  w.flock('flock', { groups: 3, n: 200, radius: 6, high: 9, wings: F.butterfly(), colors: ['#7affe0', '#c08aff'], look: 'rune', size: [0.8, 1.2] });
  w.add(F.jelly(), 'jelly', 'glowLeaf', scatter(26, 130, (x, z) => item(x, r(9, 20), z, r(2, 4.5))), ['#4a8aff', '#ff6ac8', '#c8e0ff'], { area: 130 });
  return w.air('firefly', 420, ['#6affe0', '#ff9aff', '#fff'], { size: [0.1, 0.3], extra: 1.6, add: true });
}

function fire() {
  seed = 59;
  const w = new World({ hill: 3, water: -0.75, haze: hex('#5c1f1a'), top: hex('#160810'), sun: [0.5, 0.2, 0.6], sunColor: hex('#ff8a3c'), light: 0.9, ridge: 2.2,
    fog: 0.014, eyeHeight: 4.2, wind: [1, 0.2, 0.25, 1.1] });
  w.land('wetRock', ['#3a201c', '#3a201c', '#a0301a']).pool('lava', ['#2a0806', '#ff3a08', '#ffb03c']);
  w.field(['#8a2c14', '#e0641c', '#3c1c20'], { n: 9000, size: [0.35, 0.75], patch: 0.06 });
  w.add(F.stone(), 'still', 'stone', rows(180, 120, [0.8, 4], 1), ['#2c1a1c', '#40241f'], { area: 120 });
  const fires = rows(130, 110, [0.9, 2.4], 1), o = { area: 110 };
  w.add(F.flames(), 'fire', 'flame', fires, ['#e81c04', '#ffd85c'], o);
  w.air('ember', 8, '#ff8a2e', { at: fires, area: 110, size: [0.07, 0.16], rate: [0.3, 0.8], y: [0.4, 1], extra: 1.6, add: true });
  w.air('smoke', 3, '#2a1a1e', { at: fires, area: 110, size: [1, 2], rate: [0.08, 0.16], y: [1, 2], glow: 0.4 });
  const army = Array.from({ length: 360 }, (_, i) => item((i % 24) * 1.5 + r(-0.2, 0.2), 0, Math.floor(i / 24) * 1.5 + r(-0.2, 0.2), 1, 0, 1.6, 0.06));
  w.herd(F.person(), ['#5a5560', '#6a3a34', '#3c3a48'], { items: army, look: 'metal' });
  const front = army.filter((_, i) => i % 7 === 0), march = { area: 150 };
  const up = (list, y) => list.map(a => { const b = [...a]; b[1] = y; return b; });
  w.add(F.pole(2.6), 'stream', 'stone', front, '#2a1a16', march).add(F.cloth(1, 0.7), 'stream', 'cloth', up(front.filter((_, i) => i % 2), 2.6), '#c81c14', march);
  w.add(F.flames(), 'stream', 'flame', up(front.filter((_, i) => i % 2 === 0), 2.5), ['#ff3a08', '#ffe08a'], march);
  const posts = rows(26, 110, [1.2, 1.8], 1).map(p => { p[4] = 0; return p; });
  w.add(F.pole(2), 'still', 'stone', posts, '#2a1a16', o).add(F.flames(), 'torch', 'flame', posts.map(p => item(p[0], 2 * p[3], p[2], 0.8)), ['#ff3a08', '#ffe08a'], o);
  w.flock('flock', { groups: 5, n: 170, radius: 6, high: 11, wings: F.birdWings(), colors: '#12080c', speed: 1.5, size: [0.6, 0.9] });
  const eye = [[35, 0, 35], [95, 0, 80]];
  w.add(F.petals(3, 0.2), 'vortex', 'flicker', eye.flatMap(e => Array.from({ length: 420 }, () => item(...e, r(0.6, 1.5), 0, r(0.08, 0.2), 16))), ['#ff5a14', '#3a1a18', '#ffb04a'], o);
  return w.air('dust', 260, '#c8643c', { size: [0.6, 1.4], rate: [0.07, 0.16], y: [0.2, 1.6], glow: 0.12 });
}

function desert() {
  seed = 67;
  const w = new World({ cycle: true, hill: 5, haze: hex('#f0cf9c'), top: hex('#3a7ab0'), sun: [0.7, 0.4, 0.2], sunColor: hex('#ffe0a0'), light: 1.15, fog: 0.009, ridge: 1.5,
    water: -2.6, eyeHeight: 4.2, wind: [1, 0.3, 0.16, 1] });
  w.land('sand', '#d69a58').pool('water', ['#2ab8a8', '#0f5a6a', '#b8fff0']);
  w.field(['#c8b04a', '#8aa04a', '#e0c878'], { n: 4200, size: [0.5, 1.1], patch: 0.1 });
  const palms = rows(60, 140, [4, 7], 0.2), o = { area: 140 };
  w.add(F.pole(1), 'still', 'stone', palms.map(p => { const q = [...p]; q[3] *= 1.05; return q; }), '#8a6038', o);
  w.add(F.palm(), 'grass', 'leaf', palms.map(p => item(p[0], p[3] * 1.03, p[2], p[3] * 0.5, p[4], 0.2)), ['#4a8a38', '#6a9a3a'], { ...o, shadow: true });
  w.add(F.stone(), 'still', 'stone', rows(70, 150, [1, 7], 1), ['#c07a48', '#a86438'], { area: 150 });
  const camels = Array.from({ length: 46 }, (_, i) => item(i * 3.1, 0, 40 + 5 * Math.sin(i * 0.25), r(1.2, 1.6), 0, 1.5, 0.08));
  w.herd(F.camel(), ['#c89a5c', '#a87a48'], { items: camels });
  w.herd(F.person(), ['#f0f0e8', '#c8402c', '#2c5ac8'], { items: camels.map(c => item(c[0] + 1.6, 0, c[2] + 1.4, 1, 0, 1.5, 0.05)), look: 'cloth' });
  w.add(F.birdWings(), 'fleet', 'plain', Array.from({ length: 15 }, (_, i) => item((i - 7) * 2, 20, -Math.abs(i - 7) * 1.7, 1.9, 0, 0.8, 2)), '#4a3a34', { place: 0 });
  const tents = rows(12, 140, [1.6, 2.2], 1).map(t => { t[4] = 0; return t; });
  w.add(F.pole(2.4), 'still', 'stone', tents, '#6a4a30', o).add(F.cloth(2.2, 1), 'flag', 'cloth', tents.map(t => item(t[0], 2.4 * t[3], t[2], t[3])), ['#c8402c', '#e0a02c', '#2c8a8a'], o);
  w.add(F.petals(2, 0.2), 'vortex', 'sand', [[50, 0, 40], [110, 0, 100]].flatMap(e => Array.from({ length: 500 }, () => item(...e, r(0.5, 1.4), 0, r(0.08, 0.16), 14))), ['#e0b070', '#c08a50'], o);
  w.flock('flock', { groups: 3, n: 420, radius: 7, high: 5, wings: F.butterfly(), colors: ['#8a9a2c', '#c8a02c'], speed: 1.7, size: [0.25, 0.45], place: 1 });
  return w.air('dust', 700, '#ffe0ac', { size: [0.4, 1.3], rate: [0.07, 0.18], y: [0.1, 1.1], glow: 0.2 });
}

function winter() {
  seed = 83;
  const w = new World({ cycle: true, hill: 2.6, water: -0.7, haze: hex('#9db8d8'), top: hex('#14224e'), sun: [0.5, 0.3, 0.6], sunColor: hex('#ffd8e0'), light: 1.2, fog: 0.012,
    eyeHeight: 3.6, wind: [1, 0.3, 0.22, 0.8] });
  w.land('snow', '#eef6ff').pool('ice', ['#6aa8c8', '#d8f4ff', '#bff4ff']);
  w.field(['#b8ccd4', '#e8dcc0', '#8ab0c8'], { n: 5200, size: [0.4, 0.8], patch: 0.06 });
  const o = { area: 150 };
  for (const [n, area, tiers, lod] of [[64, 76, 8, { to: 37 }], [115, 150, 5, { from: 37 }]]) { // ели из «Зимнего экспресса»: рядом подробные, вдали простые
    const firs = rows(n, area, [3.5, 10], 0.05);
    w.add(F.fir(false, tiers, tiers), 'grass', 'plain', firs, ['#1c3a4c', '#24485a', '#1a3044'], { area, shadow: tiers > 5, ...lod }).add(F.fir(true, tiers, tiers), 'grass', 'snow', firs, ['#dcecff', '#c8dcf8'], { area, ...lod });
  }
  const ice = rows(130, 100, [0.8, 3.6], 1);
  w.add(F.crystal(), 'still', 'ice', ice, ['#4a9ae0', '#c0ecff', '#8affff'], { area: 100 });
  w.add(F.web(), 'web', 'web', rows(40, 100, [1, 1.8], 1, 1, 1.4), '#eafaff', { area: 100 });
  w.herd(F.beast(false), ['#5a6270', '#3c424e', '#c8d0d8'], { n: 40, speed: 6.5, size: [0.75, 0.95], jump: 0.5 });
  w.add(F.ball([], 0, 0, 0, 0.03, 0.12, 0.03, 4, 3), 'drop', 'metal', ice.flatMap(i => [1, 2].map(() => item(i[0], i[3], i[2], 1, 0, r(0.3, 0.7), i[3]))), '#d0f4ff', { area: 100 });
  // небесные фонарики: медленный подъём из атласа, но их сотни
  const lights = scatter(260, 130, (x, z) => item(x, r(0, 10), z, r(1.4, 2.4), 0, r(0.012, 0.03), 26));
  w.add(F.tube([], [0, -0.2, 0], [0, 0.25, 0], 0.13, 0.19, 6), 'rise', 'flicker', lights, ['#ff9a3c', '#ffc86a'], { area: 130 });
  w.add(F.petals(3, 0.12), 'vortex', 'snow', Array.from({ length: 500 }, () => item(50, 0, 50, r(0.4, 1), 0, r(0.08, 0.2), 13)), '#ffffff', { area: 100 });
  const pole = [item(30, 0, 20, 1.3), item(90, 0, 75, 1.3)];
  w.add(F.pole(3), 'still', 'stone', pole, '#4a4038', o);
  // сияние: то же полотнище, только огромное и в небе
  w.add(F.cloth(4, 0.5, false, 56), 'flag', 'aurora', [0, 1, 2, 3, 4].map(i => item(i * 70, 46 + i * 3, i * 63, 46, i * 1.3)), ['#2affa0', '#7a4aff'],
    { area: 320, place: 0, speed: 0.1, glow: 0.5, add: true });
  return w.air('snow', 1500, '#ffffff', { size: [0.07, 0.17], rate: [0.07, 0.15], y: [3, 9], extra: 1.1 });
}

function shore() { // море и берег: морская волна, водопады, чайки, флот парусников
  seed = 97;
  const w = new World({ cycle: true, hill: 5.5, water: 0.1, haze: hex('#f0c8a8'), top: hex('#4a6ab8'), sun: [-0.7, 0.16, 0.5], sunColor: hex('#ffb070'), light: 1.05, fog: 0.009,
    eyeHeight: 4 });
  const grass = ['#5a8a3c', '#a89a4a', '#3c7a5a'];
  w.land('meadow', grass, 0.06).pool('water', ['#2ab0a0', '#0c3c64', '#b0f0e0']).field(grass, { n: 9000 }).flowers(['#ff8ac0', '#fff0a0', '#8ac0ff'], 900);
  const boats = scatter(34, 170, (x, z) => item(x, 0.25, z, r(0.8, 1.7), r(-0.3, 0.3))), o = { area: 170, place: 4 };
  w.add(F.hull(), 'hull', 'stone', boats, ['#7a4a2c', '#4a3a34'], o).add(F.sail(), 'sail', 'cloth', boats, ['#fff3dc', '#e86a4a', '#f0c04a'], o);
  w.add(F.ball([], 0, 0, 0, 0.3, 0.2, 0.3, 6, 4), 'sea', 'flicker', scatter(90, 170, (x, z) => item(x, 0.1, z)), ['#ffb04a', '#ff7a4a'], o);
  w.add(F.stone(), 'still', 'wetRock', rows(110, 120, [0.8, 4], 1), ['#7a6a64', '#5a6a6c', '#b0e0d0'], { area: 120 });
  w.add(F.ball([], 0, 0, 0, 0.5, 0.1, 0.5, 8, 3), 'river', 'leaf', scatter(120, 80, (x, z) => item(x, 0.05, z, r(0.5, 1.1))), ['#3c8a4a', '#5aa04a'], { area: 80, place: 4 });
  w.flock('flock', { groups: 5, n: 130, radius: 6, high: 8, wings: F.birdWings(), colors: ['#ffffff', '#e8ecf4'], size: [0.8, 1.1], place: 1 });
  w.add(F.cloudShape(), 'cloud', 'cloud', scatter(14, 220, (x, z) => item(x, r(22, 34), z, r(2.5, 5))), '#ffe0cc', { area: 220, place: 0 });
  return w.air('mist', 70, '#ffe8d8', { size: [4, 8], glow: 0.12, rate: [0.03, 0.06], y: [0.3, 1], area: 120, place: 4 });
}

// ---- поля одного цвета (по эскизам владельца) ----
const field = o => new World({ hill: 1.8, cycle: true, haze: hex('#dcdcec'), top: hex('#4a86c8'), sun: [0.6, 0.4, 0.5], sunColor: hex('#ffe0b0'), fog: 0.006, eyeHeight: 2.2, ...o });
const valley = (w, color = '#ffffff') => w.air('mist', 90, color, { size: [7, 15], glow: 0.13, rate: [0.02, 0.04], y: [0.2, 1], area: 150 })
  .air('firefly', 260, '#ffe88a', { size: [0.1, 0.2], extra: 1, add: true });

function lavender() {
  seed = 101; const w = field({ hill: 2.4 });
  w.bloom({ color: '#7a4ae0', leaf: '#5c6a5c', soil: '#5a4a44', rows: true, n: 1900, farN: 9000, size: [0.8, 1.15], far: F.farSpike(), parts: [[F.lavender('stem'), '#5f7a50'], [F.lavender('spike')]] });
  w.trees(44, ['#3c5a34', '#4a6a3c']); w.butterflies(['#ffffff', '#ffd02e']); return valley(w);
}
function poppies() {
  seed = 103; const w = field({ hill: 2 });
  w.bloom({ color: '#f01c14', leaf: '#4a6a24', soil: '#4a5a24', n: 2900, farN: 9000, size: [0.65, 1.05], parts: [[F.poppy()], [F.blade(0.018, 1, 0), '#5a7a2c'], [F.heart(), '#1a1016']] });
  w.add(F.tuft(), 'grass', 'leaf', rows(2400, 28.8, [0.4, 0.75], 0.5), ['#5a7a2c', '#7a8a3a'], { area: 28.8 });
  w.trees(52, ['#2c4a24', '#3c5a2c']); w.butterflies(['#3c8aff', '#ffffff']); return valley(w);
}
function sunflowers() {
  seed = 107; const w = field({ hill: 1.6, eyeHeight: 3.1 });
  w.bloom({ color: '#ffb80c', leaf: '#3c6a24', soil: '#5a4a2c', rows: true, motion: 'sunward', n: 1000, farN: 5200, size: [1.5, 2], bend: 0.12, parts: [[F.sunHead('petals')], [F.sunHead('disc'), '#4a2410'], [F.bigLeaves(), '#4a8a2c']] });
  w.trees(30, ['#3c5a2c', '#4a6a34']); w.butterflies(['#ff6a1c', '#ffffff'], 380, { high: 5 });
  w.flock('flock', { groups: 3, n: 200, radius: 7, high: 14, wings: F.birdWings(), colors: '#22242c' }); return valley(w);
}
function tulips() {
  seed = 109; const w = field({ hill: 0.9, river: true, water: -0.35 });
  w.bloom({ color: '#ff3c8a', leaf: '#3c8a4a', soil: '#4a3a30', rows: true, n: 3600, farN: 9000, size: [0.6, 0.8], bend: 0.2, parts: [[F.tulip()], [F.blade(0.05, 1, 0.1), '#4aa05a']] });
  w.pool('water', ['#2a9a9c', '#0b3d60', '#9fe0e4']); const far = { area: 160 }, mills = rows(8, 160, [1.5, 2], 1).map(m => { m[4] = 0; return m; });
  w.add(F.millTower(), 'still', 'stone', mills, '#b0603c', far).add(F.millArms(), 'mill', 'cloth', mills.map(m => item(m[0], 2.8 * m[3], m[2] + 0.95 * m[3], m[3] * 1.2)), '#f4ecd8', far);
  w.butterflies(['#ffe02e', '#6ac8ff']); return valley(w);
}
function butterflies() { // белое поле и шесть огромных стай, каждая своего цвета
  seed = 113; const w = field({ hill: 2.2 });
  w.bloom({ color: '#ffffff', leaf: '#4a8a34', soil: '#4a6a2c', n: 3000, farN: 8000, size: [0.5, 0.75], parts: [[F.petals(8, 0.13)], [F.heart(), '#ffc81c'], [F.blade(0.018, 1, 0), '#4a8a34']] });
  w.add(F.tuft(), 'grass', 'leaf', rows(1800, 28.8, [0.35, 0.6], 0.5), ['#4a9a34', '#6aa83c'], { area: 28.8 });
  w.trees(30, ['#3c7a34', '#5a8a3c']); w.butterflies(['#1c6aff', '#ff7a0c', '#ffd80c', '#ff2c7a', '#8a3cff', '#12c8a0'], 520, { radius: 7 }); return valley(w);
}
function sakura() { // метель из лепестков
  seed = 127; const w = field({ hill: 2.4, haze: hex('#f4dce8'), eyeHeight: 2.8, water: -1.3 });
  w.land('meadow', ['#7a9a5c', '#e8b0c4', '#f4c8d8'], 0.06).pool('water', ['#4aa8b0', '#1c4a6a', '#f0d8ec']); w.field(['#7aa85c', '#8ab068', '#a8bc7c'], { n: 6000, size: [0.3, 0.55] });
  const trees = w.trees(84, ['#ff9ac4', '#ffb8d4', '#ffd4e4'], [4.5, 8], 150), o = { area: 150 };
  w.add(F.petals(1, 0.13), 'leafFall', 'leaf', trees.flatMap(t => Array.from({ length: 34 }, () => item(t[0] + r(-3, 3), t[3] * r(0.7, 1), t[2] + r(-3, 3), r(0.8, 1.3), 0, r(0.06, 0.13), t[3] * 0.85))), ['#ffb0cc', '#ffd0e0', '#ff90b8'], o);
  w.add(F.petals(1, 0.14), 'vortex', 'leaf', [[40, 30], [110, 90]].flatMap(e => Array.from({ length: 480 }, () => item(e[0], 0, e[1], r(0.8, 1.4), 0, r(0.06, 0.14), 11))), ['#ffb0cc', '#ffe0ec'], o);
  const hang = trees.map(t => item(t[0] + 1.2, t[3] * 0.72, t[2], 1.1)); w.add(F.lantern(), 'lamp', 'stone', hang, '#4a2020', o).add(F.bulb(), 'lamp', 'flicker', hang, ['#ff8a4a', '#ffc46a'], o);
  w.butterflies(['#ffffff', '#b06aff']); return valley(w, '#ffe8f2');
}
function ocean() { // киты, дельфины, чайки, парусники
  seed = 131; const w = field({ hill: 9, water: 3.6, fog: 0.007, eyeHeight: 4.2 }), o = { area: 170, place: 4 };
  w.land('meadow', ['#5a8a3c', '#8a9a4a', '#4a7a4a'], 0.06).pool('water', ['#1ca0a8', '#083a68', '#a0e8e8']).field(['#5a9a3c', '#a0a04a', '#4a8a4a'], { n: 6000 }); w.trees(60, ['#2c6a3c', '#4a8a3c'], [3, 6]);
  const splash = (list, drops) => { // у каждого кита и дельфина свои брызги: личное число и размер те же, поэтому всплеск точно совпадает с прыжком
    const all = list.flatMap(b => Array.from({ length: drops }, () => [b[0], 0, b[2], b[3], r(0, TAU), ...b.slice(5)]));
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    w.add(F.sprite(), 'splash', 'soft', all, ['#ffffff', '#e4f8ff'], { ...o, glow: 0.95, patch: -2 });
  };
  const skin = { ...o, patch: 8, glow: 0 }, whales = scatter(18, 170, (x, z) => item(x, 0, z, r(3, 5), 0, 1.4, 1.05)); w.add(F.whale(), 'leap', 'fish', whales, ['#26394e', '#c4d4dc'], skin); splash(whales, 190);
  const pods = [0, 1, 2, 3].flatMap(g => Array.from({ length: 22 }, () => item(g * 42 + r(0, 18), 0, g * 45 + r(0, 14), r(0.9, 1.25), 0, 5, 1.7))); w.add(F.whale(true), 'leap', 'fish', pods, ['#4c6c8c', '#e4eef4'], skin); splash(pods, 26);
  const boats = scatter(26, 170, (x, z) => item(x, 0.25, z, r(1, 2), r(-0.3, 0.3))); w.add(F.hull(), 'hull', 'stone', boats, '#7a4a2c', o).add(F.sail(), 'sail', 'cloth', boats, ['#ffffff', '#ffe0c0', '#e86a4a'], o);
  w.flock('flock', { groups: 6, n: 150, radius: 7, high: 10, wings: F.birdWings(), colors: '#ffffff', size: [0.8, 1.1], place: 1 }); return w;
}
function festival() { // днём сотни воздушных шаров, ночью салют и небесные фонарики
  seed = 137; const w = field({ hill: 2.6 });
  w.bloom({ color: '#e8b83c', leaf: '#b8983c', soil: '#8a7038', n: 100, farN: 100, parts: [[F.tuft()]] }); w.field(['#d8a838', '#e8c050', '#c89830'], { n: 9000, size: [0.6, 1] });
  const fly = scatter(90, 190, (x, z) => item(x, r(7, 42), z, r(1.8, 3.6))), o = { area: 190, place: 0 };
  w.add(F.balloon(), 'cloud', 'cloth', fly, ['#ff4a3c', '#ffc02e', '#3c8aff'], o).add(F.balloon('basket'), 'cloud', 'stone', fly, '#8a5a34', o);
  w.add(F.tube([], [0, -1.35, 0], [0, -0.95, 0], 0.1, 0.02, 5), 'cloud', 'flame', fly, ['#ff6a1c', '#ffe08a'], o);
  const sparks = []; for (let g = 1; g <= 9; g++) for (let i = 0; i < 90; i++) { const a = r(0, TAU), b = Math.acos(r(-1, 1)), d = r(0.85, 1); sparks.push(item(Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d, Math.sin(b) * Math.sin(a) * d, r(0.9, 1.7), 0, r(8, 10), g)); }
  w.add(F.sprite(), 'firework', 'soft', sparks, ['#ff5a3c', '#5ac8ff', '#ffe06a'], { place: 0, add: true, glow: 2 });
  w.add(F.tube([], [0, -0.2, 0], [0, 0.25, 0], 0.13, 0.19, 6), 'rise', 'flicker', scatter(180, 130, (x, z) => item(x, r(0, 10), z, r(1.2, 2), 0, r(0.012, 0.03), 26)), ['#ff9a3c', '#ffc86a'], { area: 130 });
  w.trees(26, ['#4a7a34', '#6a8a3c']); w.butterflies(['#ffffff']); return valley(w);
}

// Города: бесконечный город из всех стилей и 12 городов владельца. Всё в goroda.mjs
const towns = Object.fromEntries(CITY_KEYS.map(k => [k, () => makeCity(k, { city, hex, World })]));

export const WORLDS = { ...towns, lavender, poppies, sunflowers, tulips, butterflies, sakura, festival, ocean,
  meadow, shore, desert, winter, sea, city, space, fire };
