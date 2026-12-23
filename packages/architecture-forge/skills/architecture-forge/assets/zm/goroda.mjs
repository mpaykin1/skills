// ГОРОДА БЕЗ КОНЦА. Кварталы считаются по своим координатам, строятся кусками 3×3 вокруг камеры и забываются позади.
// Основа: 12 городов владельца (планировка, парки, фонтаны, каналы, погода). Здания, окна, мосты и гиганты — arhitektura.mjs.
import * as F from './formy.mjs';

import { Builder, STYLES, building, connector, dice, dress, gateCity, giant, hash, solidMass, viaduct, TOWN_FRAGMENT, TOWN_VERTEX, TOWN_STRIDE } from './arhitektura.mjs';

const TAU = Math.PI * 2, S = 2, NEAR = 1, FAR = 4;
export const CITIES = { // название, шаг кварталов, дымка и верх неба днём, два цвета жизни
  endless: ['Бесконечный город', 28, '#b8c4d8', '#4478b8', '#ff8ac0', '#ffd28a'], nocturne: ['Неоновый мегаполис', 24, '#a8b4d0', '#4a6cae', '#ff48c2', '#52e6ff'], gothic: ['Город шпилей', 27, '#b4b4c4', '#586c94', '#ffb66c', '#a6ccf2'],
  foundry: ['Механический город', 30, '#d0b8a0', '#7c8090', '#ffac45', '#f4612c'], bionic: ['Бионический город', 28, '#b4dcd0', '#3c90a8', '#8bffbe', '#73dcff'], imperial: ['Город монументов', 34, '#e8d8bc', '#5c90c4', '#ffe0a0', '#f5b46f'],
  skybridges: ['Подвесной город', 32, '#c0d8ec', '#3c80cc', '#95f0ff', '#f8d9ad'], oldtown: ['Город старых крыш', 22, '#ecd8c0', '#6098c8', '#ffd093', '#e3b991'], fractal: ['Фрактальный город', 26, '#c4b0dc', '#5c50a8', '#c786ff', '#61e9ff'],
  bazaar: ['Город восточных рынков', 22, '#f0d4a0', '#5098c0', '#f9c95e', '#ee698e'], underworld: ['Подземный мегаполис', 24, '#7c8ca0', '#2c3c54', '#7dffdc', '#b26dff'], waterfront: ['Город каналов', 34, '#c8dce0', '#4c94c0', '#7ce6ed', '#ffd4a1'],
  gardencity: ['Город висячих садов', 31, '#d8e8c8', '#5ca0c8', '#c8ef87', '#ff9ec8'] };
export const CITY_KEYS = Object.keys(CITIES);
const PLANS = [[.18, .25, .20, .10, .15, .12], [.13, .12, .20, .30, .10, .15], [.15, .25, .12, .08, .28, .12], [.14, .12, .18, .15, .10, .31], [.11, .13, .10, .40, .08, .18], [.16, .28, .12, .13, .23, .08], [.12, .12, .29, .07, .28, .12], [.10, .21, .21, .14, .22, .12],
  [.12, .14, .30, .16, .12, .16], [.18, .28, .13, .13, .20, .08], [.12, .14, .17, .13, .18, .26], [.10, .10, .12, .12, .10, .46]];

export function makeCity(key, tools) {
  const { city, hex, World } = tools, style = CITY_KEYS.indexOf(key) - 1, [, cell, haze, top, accent, accent2] = CITIES[key], unit = cell / 24, A = cell * 7, inner = 7.2 * unit;
  const salt = style + 3, line = i => ((i % 7) + 7) % 7 === 3, plans = new Map();
  // Район: пятно в 4–5 кварталов со своим стилем. В именном городе стиль один, но каждый шестой дом — гость.
  const district = (i, j) => { if (style >= 0) return style; let best = 9e9, who = 0; const a = Math.floor(i / 4), b = Math.floor(j / 4); for (let x = a - 1; x <= a + 1; x++) for (let y = b - 1; y <= b + 1; y++) { const h = hash(x, y, 77), q = (x + (h % 97) / 97) * 4 - i, w = (y + (h % 89) / 89) * 4 - j, l = q * q + w * w; if (l < best) { best = l; who = h % 12; } } return who; };
  const inGate = i => hash(i, 5, salt) % 6 === 0 && !line(i) && !line(i + 1);
  function block(i, j) { // план квартала: что где стоит и какой высоты. Стройка потом
    const id = i + ',' + j; if (plans.has(id)) return plans.get(id); if (plans.size > 900) plans.clear();
    const d = dice(hash(i, j, salt)), st = district(i, j), cx = (i + 0.5) * cell, cz = (j + 0.5) * cell, out = { i, j, st, cx, cz, lots: [], parks: [], canal: false, giant: -1, gate: false };
    plans.set(id, out); const main = j === 0 || j === -1;
    if (main && inGate(i)) { out.gate = true; return out; }
    out.canal = st === 10 && ((j % 2) + 2) % 2 === 0 && !main;
    if (!out.canal && hash(i, j, salt, 9) % 100 < (style < 0 ? 22 : 17)) { out.giant = d.i(5); out.lots.push({ x: cx, z: cz, R: inner * 0.97, H: inner * 4, st, solid: true, seed: d.n() * 4e9, big: true }); return out; }
    let p = d.n(), pattern = 0; while (pattern < 5 && p > PLANS[st][pattern]) p -= PLANS[st][pattern++];
    const q = 4.0 * unit, at = [[[-q, -q], [q, -q], [-q, q], [q, q]], [[-q, 0], [q, 0]], [[-q, -q], [q, -q], [0, q]], [[0, 0]], [[-q, -q], [-q, q], [q, 0]], [[-q, -q], [q, q]]][pattern];
    at.forEach(([x, z], k) => {
      let R = (pattern === 3 ? d.r(4.6, 6.4) : d.r(2.5, 3.15)) * unit; if (out.canal) { if (Math.abs(x) < q * 0.6) x = k % 2 ? q : -q; R = (inner - 3.6) / 2; x = Math.sign(x) * (3.6 + R); }
      const mine = d.yes(style < 0 ? 0.75 : 0.84) ? st : d.i(12), look = STYLES[mine], mass = d.of(d.yes(0.85) ? look.mass : STYLES[d.i(12)].mass), H = look.tall * d.r(0.45, 1.15) * (d.yes(0.1) ? 1.7 : 1) * (pattern === 3 ? 1.3 : 1);
      out.lots.push({ x: cx + x, z: cz + z, R, H, st: mine, mass, solid: solidMass(mass), seed: d.n() * 4e9 });
    });
    if (pattern && !out.canal) { const s = [0, [0, q], [0, -q], [-q * 1.35, -q * 1.35], [q, q], [-q, q]][pattern]; if (pattern !== 3) out.parks.push([cx + s[0], cz + s[1]]); }
    return out;
  }
  function build(bx, bz, detail) { // кусок 3×3 квартала: один буфер, одна отрисовка
    const b = new Builder(detail);
    for (let i = bx * S; i < bx * S + S; i++) for (let j = bz * S; j < bz * S + S; j++) {
      const p = block(i, j);
      if (p.gate && j === -1) { const d = dice(hash(i, 1, salt)); b.at(p.cx, 0, 0); gateCity(b, d, inner * 0.85, cell - inner * 2, d.r(17, 24), 43); }
      if (p.gate) continue;
      for (const l of p.lots) { const d = dice(l.seed); b.at(l.x, 0, l.z, Math.floor(d.n() * 4) * Math.PI / 2); if (l.big) giant(b, d, l.R, p.giant); else { b.paint(l.st, d); building(b, l.st, d, l.R, l.H, l.mass); dress(b, d, l.R, l.H); } }
      const d = dice(hash(i, j, salt, 21)), join = (u, w, lo, hi, n) => { const t = Math.min(u.H, w.H, hi / 0.62) * 0.62; for (let k = 0; k < n; k++) if (t > lo + 1) { const y = d.r(lo, t); b.at(0, 0, 0).paint(d.i(12), d); connector(b, [u.x, y, u.z], [w.x, Math.max(lo, Math.min(t, y + d.r(-1.5, 1.5))), w.z], d, d.i(20), d.r(0.9, 2) * unit); } };
      const solid = p.lots.filter(l => l.solid), need = detail ? 1 : 0.6; b.at(0, 0, 0);
      if (solid.length > 1 && d.yes(0.75 * need)) join(solid[0], solid[1], 4, 30, 1 + d.i(2)); if (solid.length > 2 && d.yes(0.5 * need)) join(solid[1], solid[2], 5, 30, 1);
      for (const [other, over, chance] of [[block(i + 1, j), line(i + 1) ? 17 : 9.5, 0.4], [block(i, j + 1), line(j + 1) ? 20 : 10, j === -1 ? 0.95 : 0.4]]) { // перемычки через улицы
        if (!d.yes(chance)) continue; let best = null; for (const u of solid) for (const w of other.lots) { if (!w.solid) continue; const dx = Math.abs(u.x - w.x), dz = Math.abs(u.z - w.z), l = dx + dz; if (Math.min(dx, dz) < 3.2 && l < cell * 1.2 && (!best || l < best[2])) best = [u, w, l]; } if (best) join(best[0], best[1], over, 36, j === -1 && other.j === 0 ? 1 + d.i(3) : 1);
      }
      if (line(i)) { b.at(i * cell, 0, j * cell, Math.PI / 2); viaduct(b, cell, 10.5, 3.6 * unit, hash(i, 31, salt)); }
      if (line(j)) { b.at(i * cell, 0, j * cell); viaduct(b, cell, 16, 3.6 * unit, hash(j, 37, salt)); }
    }
    return { data: new Uint8Array(b.raw, 0, b.n * TOWN_STRIDE).slice(), count: b.n, top: b.top };
  }

  // ---- движущаяся жизнь исходного города: машины, люди, зонты, дождь, птицы ----
  const w = city(), only = (names, list) => list.includes(style) || (style < 0 && names);
  Object.assign(w, { cycle: true, street: true, cell, haze: hex(haze), top: hex(top), light: 1, fog: 0.0043, ridge: 2.4, eyeHeight: 3.8 });
  w.groups = w.groups.filter(g => !['windows', 'portal', 'stone', 'cloth'].includes(g.lookName) && !(g.lookName === 'rune' && g.name !== 'herd') && !(g.name === 'lamp' || g.name === 'rope'));
  if (!only(true, [0, 3, 5, 9, 10])) w.groups = w.groups.filter(g => g.name !== 'rain'); if ([4, 6, 8, 11].includes(style)) w.groups = w.groups.filter(g => !(g.name === 'herd' && g.lookName === 'rune'));
  for (const g of w.groups) { if (g.lookName === 'street') g.patch = cell; if (g.area === 168 && (g.name === 'stream' || g.name === 'herd')) { for (let i = 0; i < g.items.length; i += 8) { g.items[i] *= unit; g.items[i + 2] *= unit; } g.area = A; } if (g.name === 'herd' && g.lookName === 'plain') g.shadow = true; }
  const it = (x, y, z, size = 1, yaw = 0, power = 1, extra = 1, own = Math.random()) => [x, y, z, size, yaw, own, power, extra], o7 = { area: A, place: 0 };
  const cars = []; for (const [lane, dir, y] of [[-0.8, 1, 10.65], [0.8, -1, 10.65]]) for (let t = 0; t < 2; t++) for (let k = 0; k < 7; k++) { cars.push(it(3 * cell + lane * unit, y, t * A * 0.5 + k * 4.15 * dir, 1, dir > 0 ? -Math.PI / 2 : Math.PI / 2, 9, 0)); } // поезда на виадуках
  for (let k = 0; k < 8; k++) cars.push(it(k * 4.15, 16.15, 3 * cell - 0.8 * unit, 1, 0, 11, 0));
  const body = F.box([], 0, 0.1, 0, 4, 1.5, 1.35); F.box(body, 0, 1.6, 0, 3.6, 0.2, 1); const glass = []; for (let k = -1; k < 2; k++) F.box(glass, k * 1.2, 0.75, 0, 0.9, 0.55, 1.39);
  w.add(body, 'stream', 'metal', cars, ['#b83c3c', '#3c6cb8', '#e0c060'], o7).add(glass, 'stream', 'light', cars, '#ffe6a8', o7);
  if (only(true, [0, 5, 8, 11])) { const fly = Array.from({ length: 16 }, () => it(Math.random() * 200, 30 + Math.random() * 30, Math.random() * 200, 1.4 + Math.random() * 1.6)), o = { area: 200, place: 0 }; w.add(F.balloon(), 'cloud', 'cloth', fly, [accent, accent2, '#ffffff'], o).add(F.balloon('basket'), 'cloud', 'stone', fly, '#785139', o); }
  if (only(true, [0, 2, 5, 7, 9])) w.add(F.ship(), 'fleet', 'metal', Array.from({ length: 13 }, (_, i) => it((i - 6) * 2.6, 46, -Math.abs(i - 6) * 1.8, 1.2, 0, 0, 1)), [accent, accent2], { place: 0, speed: 0.7 });
  if (only(true, [3, 6, 8, 10, 11])) w.butterflies([accent, accent2], 70, { size: [0.3, 0.45], radius: 3, high: 6.5 });
  if ([1, 7].includes(style)) w.air('snow', 800, '#e3eaff', { size: [0.07, 0.14], rate: [0.07, 0.15], y: [3, 15], area: 65, place: 0, glow: 0.7 });
  if ([2, 9].includes(style)) w.air('ember', 200, '#ff9b4a', { size: [0.05, 0.15], rate: [0.2, 0.4], y: [0.1, 4], area: 72, place: 0, add: true }); if ([6, 8].includes(style)) w.air('dust', 240, '#cfb78b', { size: [0.12, 0.25], y: [0.2, 2.2], area: 65, place: 0, glow: 0.15 });
  w.air('firefly', 160, accent2, { size: [0.06, 0.14], y: [0.7, 4], area: 56, place: 0, add: true });

  // ---- жизнь кварталов: парки, фонтаны, фонари, каналы, вертушки ----
  const pool = [], basin = [], N = 16, ring = (i, r, y) => [Math.cos(i * TAU / N) * r, y, Math.sin(i * TAU / N) * r];
  for (let i = 0; i < N; i++) { F.tri(pool, [0, 0.14, 0], ring(i + 1, 1.65, 0.14), ring(i, 1.65, 0.14)); for (const [a, b, c, d] of [[1.65, 0, 1.65, 0.3], [1.65, 0.3, 1.95, 0.3], [1.95, 0.3, 1.95, 0]]) F.quad(basin, ring(i, a, b), ring(i + 1, a, b), ring(i + 1, c, d), ring(i, c, d)); }
  F.tube(basin, [0, 0.08, 0], [0, 1.57, 0], 0.23, 0.12, 8); F.tube(basin, [0, 1.48, 0], [0, 1.65, 0], 0.27, 0.25, 8);
  const canal = [], quay = [], half = inner; F.quad(canal, [-3.1, 0.12, -half], [-3.1, 0.12, half], [3.1, 0.12, half], [3.1, 0.12, -half]); for (const x of [-3.3, 3.3]) { F.box(quay, x, 0, 0, 0.35, 0.4, half * 2); for (let k = -3; k <= 3; k++) F.tube(quay, [x, 0.3, k * half / 3.2], [x, 1, k * half / 3.2], 0.075, 0.075, 5); } for (const z of [-half, half]) F.box(quay, 0, 0, z, 6.9, 0.4, 0.35);
  const post = F.tube([], [0, -3, 0], [0, 0, 0], 0.07, 0.055, 5), crown = F.crown(), trunk = F.trunk(), blade = F.blade(), petals = F.petals(), hull = F.hull(), sail = F.sail(), lantern = F.lantern(), bulb = F.bulb(), arms = F.millArms(), flames = F.flames(), sprite = F.sprite(), pole = F.pole(4.2);
  const lives = new Map();
  function life(bx, bz) { // списки экземпляров одного куска
    const id = bx + ',' + bz; if (lives.has(id)) return lives.get(id); if (lives.size > 60) lives.clear();
    const d = dice(hash(bx, bz, salt, 5)), L = { tree: [], green: [], petal: [], lamp: [], water: [], drop: [], canal: [], boat: [], fan: [], hub: [], fire: [] }, t = (x, y, z, s = 1, yaw = 0, p = 1, e = 1) => it(x, y, z, s, yaw, p, e, d.n()); lives.set(id, L);
    for (let i = bx * S; i < bx * S + S; i++) for (let j = bz * S; j < bz * S + S; j++) {
      const p = block(i, j), e = 4.45 * unit; for (const [x, z] of [[e, e], [cell - e, cell - e]]) L.lamp.push(t(i * cell + x, 3, j * cell + z, 1.1));
      if (p.canal) { L.canal.push(t(p.cx, 0.02, p.cz)); L.boat.push(t(p.cx, 0.42, p.cz, 0.8, Math.PI / 2, 0.5, 0.25)); }
      for (const [x, z] of p.parks) {
        const k = d.i([2, 9, 0].includes(p.st) ? 4 : 3);
        if (k === 0) { L.water.push(t(x, 0.02, z)); for (let n = 0; n < 18; n++) L.drop.push(t(x + d.r(-0.4, 0.4), 2.2, z + d.r(-0.4, 0.4), d.r(0.1, 0.2), 0, d.r(0.5, 1), 2)); continue; }
        if (k === 3) { L.fan.push(t(x, 0, z)); L.hub.push(t(x, 4.2, z + 0.15, 1, 0, 1)); continue; }
        for (let n = 0; n < 2; n++) L.tree.push(t(x + d.r(-2, 2), 0, z + d.r(-2, 2), d.r(2, 3.4), d.r(0, 6), 0.2)); if ([1, 4, 6, 8].includes(p.st)) L.fire.push(t(x, 0.1, z, 0.9));
        for (let n = 0; n < 46; n++) { const q = t(x + d.r(-2.4, 2.4), 0, z + d.r(-2.4, 2.4), d.r(0.35, 0.8), d.r(0, 6), 0.45); L.green.push(q); if (n % 3 === 0) L.petal.push(q); }
      }
    }
    return L;
  }
  const base = w.groups, opt = { place: 6, to: 78, chunk: true, shadow: false };
  let here = '', hereLife = '';
  w.refresh = (x, z) => { // что живёт рядом: меняется раз в три квартала
    const cx = Math.floor(x / (cell * S)), cz = Math.floor(z / (cell * S)), id = cx + ',' + cz; if (id === hereLife) return false; hereLife = id;
    const all = {}; for (let i = cx - 2; i <= cx + 2; i++) for (let j = cz - 2; j <= cz + 2; j++) { if (Math.abs(i - cx) + Math.abs(j - cz) > 3) continue; const l = life(i, j); for (const k in l) (all[k] = all[k] || []).push(...l[k]); }
    w.groups = []; const put = (mesh, motion, look, list, colors, o = {}) => { if (list.length) w.add(mesh, motion, look, list, colors, { ...opt, ...o }); };
    put(trunk, 'still', 'stone', all.tree, '#605044', { shadow: true }); put(crown, 'grass', 'leaf', all.tree, ['#6b9a52', '#477f58', style < 0 ? '#e08aa8' : '#a1b35d']); put(blade, 'grass', 'leaf', all.green, ['#547d49', '#77944f']); put(petals, 'grass', 'leaf', all.petal, [accent, accent2, '#ffffff']);
    put(post, 'still', 'metal', all.lamp, '#3a4048'); put(lantern, 'lamp', 'metal', all.lamp, '#3a4048'); put(bulb, 'lamp', 'flicker', all.lamp, ['#ffd89a', accent2]);
    put(pool, 'still', 'water', all.water, ['#1a7c94', '#173b58', '#80d8dc'], { patch: -1.65 }); put(basin, 'still', 'stone', all.water, '#b8b0a0', { shadow: true }); put(sprite, 'drop', 'soft', all.drop, '#d8f6ff', { glow: 0.8 });
    put(canal, 'still', 'water', all.canal, ['#1c8094', '#073b53', '#77c9d7'], { patch: -3.1 }); put(quay, 'still', 'stone', all.canal, '#aca58e'); put(hull, 'hull', 'stone', all.boat, '#976645'); put(sail, 'sail', 'cloth', all.boat, ['#f2ddbd', '#dd967a']);
    put(pole, 'still', 'metal', all.fan, '#707880', { shadow: true }); put(arms, 'mill', 'metal', all.hub, [accent, accent2]); put(flames, 'torch', 'flame', all.fire, ['#ff6b34', '#ffd070']);
    w.groups = [...base, ...w.groups]; return true;
  };
  // ---- куски зданий: рядом подробные, вдали простые. За кадр строится не больше одного ----
  const ready = new Map(); let order = [];
  w.town = { vertex: TOWN_VERTEX, fragment: TOWN_FRAGMENT, far: cell * S * FAR * 0.97, width: cell * S,
    list(x, z, rush) {
      const cx = Math.floor(x / (cell * S)), cz = Math.floor(z / (cell * S)), id = cx + ',' + cz;
      if (id !== here) { here = id; order = []; for (let i = -FAR; i <= FAR; i++) for (let j = -FAR; j <= FAR; j++) order.push([cx + i, cz + j, Math.max(Math.abs(i), Math.abs(j)) <= NEAR, Math.hypot(i, j)]); order.sort((a, b) => a[3] - b[3]); for (const [k, v] of ready) if (Math.max(Math.abs(v.x - cx), Math.abs(v.z - cz)) > FAR + 1) { v.gone = true; ready.delete(k); } }
      let work = rush ? 999 : 1; // сначала простой вид, рядом к нему добавляется подробный. Простой остаётся для теней
      const make = (k, i, j, near) => { const c = { x: i, z: j, simple: !near, covered: false, ...build(i, j, near) }; ready.set(k, c); work--; return c; };
      for (const [i, j] of order) if (work > 0 && !ready.has(i + ',' + j)) make(i + ',' + j, i, j, false);
      for (const [i, j, near] of order) { const k = i + ',' + j, low = ready.get(k), fine = ready.get(k + '!'); if (near && work > 0 && !fine && low) make(k + '!', i, j, true); if (low) low.covered = near && ready.has(k + '!'); if (!near && fine) { fine.gone = true; ready.delete(k + '!'); } }
      return ready.values();
    } };
  w.refresh(cell * 0.5, 0); w.build = build; w.block = block; return w;
}
