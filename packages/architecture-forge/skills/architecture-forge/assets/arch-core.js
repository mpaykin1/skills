/* Кузница архитектуры · ядро (без движка). Порядок всегда один:
   маршрут → помещения и ярусы → объёмы и проёмы → опоры → живые места → свет.
   Уровень — это данные: клетки пола (несколько ярусов в одной клетке), закрытые рёбра, части здания,
   живые места, маршрут туда и обратно, цель, тайник, развилка, отдых. Метры, +Y вверх.
   const L = ArchForge.level('castle', 17);   // одно и то же место всегда строится одинаково */
var ArchForge = (() => {
'use strict';
const TAU = Math.PI * 2, C = 2, STEP = .38, DROP = 1.25, HEAD = 2.15, RISE = 1.05;
/* ---------- случай: одно число места → всё остальное ---------- */
const hash = (...n) => { let h = 2166136261; for (const v of n) { const s = typeof v === 'string' ? [...v].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 7) : Math.round(v * 1000) | 0; h = Math.imul(h ^ s, 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); } return (h ^ h >>> 15) >>> 0; };
function rng(seed) { let a = seed >>> 0; const n = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return Object.assign(n, { r: (a, b) => a + (b - a) * n(), i: k => Math.floor(n() * k), int: (a, b) => a + Math.floor(n() * (b - a + 1)), of: l => l[Math.floor(n() * l.length)], yes: p => n() < p, sign: () => n() < .5 ? -1 : 1,
    shuffle: l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(n() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; } }); }
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
/* ---------- материалы и виды живых мест (один формат на оба скила) ---------- */
const MAT = ['stone', 'brick', 'plaster', 'concrete', 'metal', 'wood', 'roof', 'glass', 'rock', 'ground', 'water', 'cloth', 'lamp', 'dark', 'asphalt', 'soil', 'moss'];
const M = Object.fromEntries(MAT.map((k, i) => [k, i]));
const SPOT_KINDS = ['ledge', 'foot', 'crack', 'drip', 'hang', 'nest', 'window', 'lamp', 'path', 'roof', 'yard'];
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/* ---------- уровень: сетка клеток 2×2 м, в клетке несколько плит на разной высоте ---------- */
class Level {
  constructor(type, seed, N) { Object.assign(this, { type, seed, N, C, x0: -N * C / 2, z0: -N * C / 2, cells: new Map(), closed: new Map(), parts: [], spots: [], rooms: [], lights: [], marks: {}, water: null, abyss: null, ground: 0, edge: 'terrain', years: 0, notes: [] }); this.r = rng(hash(type, seed)); }
  key(i, j) { return i * 512 + j; }
  cx(i) { return this.x0 + (i + .5) * C; } cz(j) { return this.z0 + (j + .5) * C; }
  cellOf(x, z) { return [Math.floor((x - this.x0) / C), Math.floor((z - this.z0) / C)]; }
  in(i, j) { return i >= 0 && j >= 0 && i < this.N && j < this.N; }
  slabs(i, j) { return this.cells.get(this.key(i, j)) || []; }
  /* плита пола. ramp: направление подъёма 0..3 или -1; rise — на сколько поднимается за клетку */
  floor(i, j, y, o = {}) { if (!this.in(i, j)) return null; const k = this.key(i, j), l = this.cells.get(k) || []; for (const s of l) if (Math.abs(s.y - y) < HEAD) { Object.assign(s, { y, ...o }); return s; }
    const s = { i, j, y, ramp: -1, rise: 0, kind: 'floor', mat: M.stone, room: -1, ...o }; l.push(s); l.sort((a, b) => a.y - b.y); this.cells.set(k, l); return s; }
  unfloor(i, j, y) { const k = this.key(i, j), l = this.cells.get(k); if (!l) return; const n = l.filter(s => Math.abs(s.y - y) > .5); n.length ? this.cells.set(k, n) : this.cells.delete(k); }
  rect(i0, j0, i1, j1, y, o) { const out = []; for (let i = Math.min(i0, i1); i <= Math.max(i0, i1); i++) for (let j = Math.min(j0, j1); j <= Math.max(j0, j1); j++) out.push(this.floor(i, j, y, o)); return out; }
  /* закрыть ребро клетки на высоте y (стена, перила, решётка) */
  close(i, j, d, y) { const add = (a, b, dd) => { const k = this.key(a, b) * 4 + dd, l = this.closed.get(k) || []; l.push(y); this.closed.set(k, l); }; add(i, j, d); add(i + DIR[d][0], j + DIR[d][1], (d + 2) % 4); }
  isClosed(i, j, d, y) { const l = this.closed.get(this.key(i, j) * 4 + d); return !!l && l.some(v => Math.abs(v - y) < 1.2); }
  /* высота плиты в точке (u,v — доля внутри клетки 0..1) */
  heightAt(s, u, v) { if (s.ramp < 0) return s.y; const t = [u, v, 1 - u, 1 - v][s.ramp]; return s.y + s.rise * t; }
  edgeH(s, d) { const [u, v] = [[1, .5], [.5, 1], [0, .5], [.5, 0]][d]; return this.heightAt(s, u, v); }
  top(s) { return s.y + Math.max(0, s.rise); }
  /* можно ли шагнуть из плиты s в соседнюю клетку по направлению d. Ответ: плита или null; drop — только вниз */
  step(s, d) { const i = s.i + DIR[d][0], j = s.j + DIR[d][1], h = this.edgeH(s, d); if (this.isClosed(s.i, s.j, d, s.y)) return null; let best = null, bd = 9;
    for (const t of this.slabs(i, j)) { if (t.blocked) continue; const g = this.edgeH(t, (d + 2) % 4), dh = g - h; const ok = Math.abs(dh) <= STEP || (dh < 0 && -dh <= DROP); if (ok && Math.abs(dh) < bd) { bd = Math.abs(dh); best = t; } } return best; }
  /* узлы графа */
  nodes() { const out = []; for (const l of this.cells.values()) for (const s of l) if (!s.blocked) out.push(s); return out; }
  all() { const out = []; for (const l of this.cells.values()) out.push(...l); return out; }
  id(s) { return this.key(s.i, s.j) * 8 + this.slabs(s.i, s.j).indexOf(s); }
  byId(n) { const k = Math.floor(n / 8); return this.cells.get(k)?.[n % 8]; }
  /* кратчайший путь (A*). avoid — множество узлов с наказанием */
  path(a, b, avoid = null, w = 6) { if (!a || !b) return null; const ia = this.id(a), ib = this.id(b), g = new Map([[ia, 0]]), from = new Map(), open = [[0, ia]], H = s => Math.abs(s.i - b.i) + Math.abs(s.j - b.j);
    while (open.length) { let m = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[m][0]) m = k; const [, cur] = open.splice(m, 1)[0]; if (cur === ib) break; const s = this.byId(cur);
      for (let d = 0; d < 4; d++) { const t = this.step(s, d); if (!t) continue; const it = this.id(t), c = g.get(cur) + 1 + (t.cost || 0) + (avoid?.has(it) ? w : 0) + Math.abs(t.y - s.y) * .3; if (c < (g.get(it) ?? Infinity)) { g.set(it, c); from.set(it, cur); open.push([c + H(t), it]); } } }
    if (!g.has(ib)) return null; const p = [ib]; while (p[0] !== ia) p.unshift(from.get(p[0])); return p.map(n => this.byId(n)); }
  reach(a) { const seen = new Set([this.id(a)]), q = [a]; while (q.length) { const s = q.pop(); for (let d = 0; d < 4; d++) { const t = this.step(s, d); if (t && !seen.has(this.id(t))) { seen.add(this.id(t)); q.push(t); } } } return seen; }
  at(i, j, y = 0) { let best = null; for (const s of this.slabs(i, j)) if (!best || Math.abs(s.y - y) < Math.abs(best.y - y)) best = s; return best; }
  /* часть здания: форма для сетки + что это за деталь. solid — твёрдое (бот проверяет коридор героя) */
  part(shape, o) { const p = { id: this.parts.length, shape, mat: M.stone, part: 'wall', age: .5, wet: 0, solid: true, ...o }; this.parts.push(p); return p; }
  /* живое место — формат общий с life-forge: {id, kind, pos, normal, size, part, material, wet, age, shelter, light, traffic, room, phase} */
  spot(kind, pos, normal, o = {}) { const p = o.part != null ? this.parts[o.part] : null; const s = { id: this.spots.length, kind, pos: pos.map(v => +v.toFixed(3)), normal, size: o.size || [1, .4, .4], part: o.part ?? -1,
      material: MAT[o.mat ?? p?.mat ?? 0], wet: +(o.wet ?? p?.wet ?? 0).toFixed(2), age: +(o.age ?? p?.age ?? .5).toFixed(2), shelter: +(o.shelter ?? 0).toFixed(2), light: +(o.light ?? .5).toFixed(2), traffic: +(o.traffic ?? 0).toFixed(2), room: o.room ?? -1, phase: o.phase ?? 0, why: o.why || kind };
    this.spots.push(s); return s; }
  light(pos, o = {}) { this.lights.push({ pos, color: o.color ?? 0xffc070, power: o.power ?? 1, part: o.part ?? -1 }); }
}
/* ---------- инструменты генераторов: всё ставит и деталь, и живые места на ней ---------- */
const T = {
  wallH(L, x0, z0, x1, z1, y, h, o = {}) { const th = o.th ?? .5, len = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, nx = -Math.sin(yaw), nz = Math.cos(yaw), r = L.r;
    const p = L.part(o.jag ? 'jagwall' : 'box', { p: [cx, y, cz], s: [len, h, th], yaw, mat: o.mat ?? M.stone, part: o.part || 'wall', age: o.age ?? r.r(.3, .9), wet: o.wet ?? 0, jag: o.jag ? hash(L.seed, cx, cz) : 0, solid: true });
    if (o.spots !== false) { const n = Math.max(1, Math.floor(len / 3)); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t), side = r.sign(), topY = y + h * (o.jag ? r.r(.55, 1) : 1);
        if (r.yes(o.ledge ?? .45) && h > 2) L.spot('ledge', [x, topY, z], [0, 1, 0], { part: p.id, size: [1.4, .3, th], shelter: 0, light: .8, why: 'верх стены' });
        if (r.yes(o.foot ?? .5)) L.spot('foot', [x + nx * side * (th / 2 + .2), y, z + nz * side * (th / 2 + .2)], [nx * side, 0, nz * side], { part: p.id, size: [1.2, .3, .4], wet: p.wet, why: 'стык стены и пола' });
        if (p.age > .55 && r.yes(.35)) L.spot('crack', [x + nx * side * th / 2, y + r.r(.4, Math.min(h, 3) - .3), z + nz * side * th / 2], [nx * side, 0, nz * side], { part: p.id, size: [.3, .9, .1], why: 'старая кладка' }); } }
    return p; },
  /* стена вдоль ребра клетки: закрывает проход и ставит деталь на самом ребре */
  edgeWall(L, i, j, d, y, h, o = {}) { L.close(i, j, d, y); const x = L.cx(i) + DIR[d][0] * C / 2, z = L.cz(j) + DIR[d][1] * C / 2, ex = DIR[d][1] * C / 2, ez = DIR[d][0] * C / 2;
    return T.wallH(L, x - ex, z - ez, x + ex, z + ez, y, h, { th: .4, ...o }); },
  rail(L, i, j, d, y, o = {}) { L.close(i, j, d, y); const x = L.cx(i) + DIR[d][0] * (C / 2 - .08), z = L.cz(j) + DIR[d][1] * (C / 2 - .08), ex = DIR[d][1] * C / 2, ez = DIR[d][0] * C / 2;
    const p = L.part('rail', { p: [x, y, z], a: [x - ex, y, z - ez], b: [x + ex, y, z + ez], h: o.h ?? 1, mat: o.mat ?? M.metal, part: 'rail', solid: false, age: o.age ?? .5 });
    if (L.r.yes(o.hang ?? .12)) L.spot('hang', [x, y + (o.h ?? 1) - .05, z], [0, -1, 0], { part: p.id, size: [.6, .8, .1], why: 'перила' }); if (L.r.yes(o.ledge ?? .15)) L.spot('ledge', [x, y + (o.h ?? 1), z], [0, 1, 0], { part: p.id, size: [.8, .1, .1], why: 'поручень' }); return p; },
  /* лестница/пандус: n клеток от (i,j) в направлении d, от высоты y до y+rise*n */
  climb(L, i, j, d, y, n, rise, o = {}) { let cur = null; for (let k = 0; k < n; k++) { const a = i + DIR[d][0] * k, b = j + DIR[d][1] * k; cur = L.floor(a, b, y + rise * k, { ramp: rise >= 0 ? d : (d + 2) % 4, rise: Math.abs(rise), kind: o.kind || 'stair', mat: o.mat ?? M.stone, room: o.room ?? -1 });
      if (rise < 0) cur.y = y + rise * (k + 1); } return [i + DIR[d][0] * n, j + DIR[d][1] * n, y + rise * n]; },
  /* опора под плитой до земли */
  pier(L, x, z, y0, y1, o = {}) { if (y1 - y0 < .3) return null; return L.part(o.shape || 'box', { p: [x, y0, z], s: [o.w ?? .5, y1 - y0, o.w ?? .5], r: o.w ?? .3, mat: o.mat ?? M.stone, part: 'pier', age: o.age ?? .6, solid: true, n: o.n ?? 6 }); },
  lamp(L, x, y, z, o = {}) { const p = L.part('lamp', { p: [x, y, z], r: o.r ?? .16, mat: M.lamp, part: 'lamp', solid: false, hang: o.hang ?? 0 }); L.spot('lamp', [x, y, z], [0, -1, 0], { part: p.id, size: [.3, .3, .3], light: 1, why: 'крепление света' }); L.light([x, y, z], { part: p.id, color: o.color, power: o.power ?? 1 }); return p; },
  window(L, x, y, z, nx, nz, w, h, o = {}) { const p = L.part('pane', { p: [x + nx * .04, y, z + nz * .04], s: [w, h], yaw: Math.atan2(nx, nz), mat: M.glass, part: 'window', solid: false, lit: o.lit ?? L.r.yes(.4) });
    L.spot('window', [x + nx * .06, y + h / 2, z + nz * .06], [nx, 0, nz], { part: p.id, size: [w, h, .1], light: p.lit ? 1 : .2, shelter: .6, room: o.room ?? -1, why: 'проём' }); return p; }
};
/* ---------- генераторы типов подключаются из arch-types.js ---------- */
const TYPES = {};
function define(name, o) { TYPES[name] = o; }
/* общий финал: проверка маршрута, развилка, тайник, отдых, следы на дороге, укрытие и свет у мест */
function finish(L) { const m = L.marks, pick = a => { if (!a) return null; const s = L.at(...a); if (s && !s.blocked) return s; let best = null, bd = 1e9; for (const t of L.nodes()) { const d = Math.abs(t.i - a[0]) + Math.abs(t.j - a[1]) + Math.abs(t.y - a[2]) * 2; if (d < bd) { bd = d; best = t; } } return best; };
  m.start = pick(m.start); m.goal = pick(m.goal);
  let route = L.path(m.start, m.goal), back = route && L.path(m.goal, m.start);
  if (!route || !back) { L.broken = true; return L; }
  /* развилка: второй путь, расходящийся с первым */
  const avoid = new Set(route.slice(2, -2).map(s => L.id(s))), alt = L.path(m.start, m.goal, avoid, 50), set = new Set(route.map(s => L.id(s)));
  m.fork = alt ? alt.filter(s => !set.has(L.id(s))).length : 0;
  /* тайник: дальний от маршрута достижимый узел */
  const reach = [...L.reach(m.start)].map(n => L.byId(n)); let best = null, bd = -1; for (const s of reach) { if (set.has(L.id(s))) continue; let d = 1e9; for (const t of route) d = Math.min(d, Math.abs(t.i - s.i) + Math.abs(t.j - s.j) + Math.abs(t.y - s.y)); if (d > bd) { bd = d; best = s; } }
  m.cache = m.cache ? pick(m.cache) : best; m.rest = m.rest ? pick(m.rest) : route[Math.floor(route.length * .45)];
  L.route = route; L.back = back; L.alt = alt; L.reachable = reach.length; L.walkable = L.nodes().length;
  /* сколько ходят: маршрут 1, развилка .6, у маршрута .3 */
  const tr = new Map(); for (const s of route) tr.set(L.id(s), 1); if (alt) for (const s of alt) tr.set(L.id(s), Math.max(tr.get(L.id(s)) || 0, .6));
  L.traffic = tr; for (const s of route.filter((_, k) => k % 2 === 0)) L.spot('path', [L.cx(s.i), L.top(s), L.cz(s.j)], [0, 1, 0], { size: [1.2, 0, 1.2], traffic: 1, mat: s.mat, why: 'дорога героя' });
  /* укрытие и свет у каждого места считаются по деталям сверху и лампам рядом */
  for (const sp of L.spots) { let sh = sp.shelter; for (const p of L.parts) { if (!p.s || p.shape === 'pane') continue; const [x, y, z] = p.p, w = Math.max(p.s[0], p.s[2]) / 2 + .2; if (Math.abs(sp.pos[0] - x) < w && Math.abs(sp.pos[2] - z) < w && y + p.s[1] > sp.pos[1] + 1.2 && y > sp.pos[1] + .5) { sh = Math.max(sh, .8); break; } }
    sp.shelter = +sh.toFixed(2); let li = sp.light; for (const l of L.lights) { const d = Math.hypot(l.pos[0] - sp.pos[0], l.pos[1] - sp.pos[1], l.pos[2] - sp.pos[2]); li = Math.max(li, clamp(1 - d / 7)); } sp.light = +li.toFixed(2); sp.traffic = Math.max(sp.traffic, near(L, sp)); }
  giants(L); wetCourt(L); palmRest(L);
  return L; }
/* ---------- существа уровня из «Когтей тумана»: где рука тянется из тумана, где спит на обходном пути, где дышит под двором, где ворота из пальцев.
   Только места и причины — форму строит arch-giant.js. Всё по seed: у каждого уровня свой набор. */
function giants(L) { const r = rng(hash('giants', L.type, L.seed)), route = L.route, out = [], free = (x, z) => { const [i, j] = L.cellOf(x, z); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (L.slabs(i + a, j + b).length) return false; return true; };
  const mid = route[Math.floor(route.length * (.35 + r() * .3))], ground = (x, z) => Math.max(L.terrainH ? L.terrainH(x, z) : 0, L.waterY ?? -99);
  /* 1. рука из тумана: в 12–22 м от середины пути, на пустом месте; если пустого нет (лес, город) — лапа висит в воздухе над кронами и крышами */ for (let t = 0; t < 80; t++) { const a = r() * 6.283, d = 12 + r() * 10, x = L.cx(mid.i) + Math.cos(a) * d, z = L.cz(mid.j) + Math.sin(a) * d; if (t < 40 && !free(x, z) || Math.hypot(x, z) > 60 || ground(x, z) > mid.y + .5) continue; out.push({ pose: 'reach', seed: hash(L.seed, 'reach'), pos: [x, Math.min(ground(x, z), mid.y - 1), z], scale: .7 + r() * .4, why: 'тянется к герою из тумана' }); break; }
  /* 9. спящая рука на обходном пути: фигура в балахоне проходит, путника она будит и отталкивает */ const set = new Set(route.map(s => L.id(s))), only = (L.alt || []).filter(s => !set.has(L.id(s)));
  if (only.length > 2) { const s = only[Math.floor(only.length / 2)]; out.push({ pose: 'sleep', seed: hash(L.seed, 'sleep'), cell: L.id(s), pos: [L.cx(s.i), s.y + .02, L.cz(s.j)], yaw: r() * 6.283, scale: .3, why: 'спит поперёк обходного пути' }); }
  /* 5. ворота из пальцев перед целью: разжимаются, когда герой рядом. Только там, где над дорогой и сбоку пусто (рука не входит в стены) */
  const clear = (x, z, y, rad) => { for (const p of L.parts) { if (!p.p || !p.s || p.solid === false && p.shape !== 'box') continue; const w = Math.max(p.s[0], p.s[2] ?? p.s[0]) / 2; if (Math.abs(p.p[0] - x) < w + rad && Math.abs(p.p[2] - z) < w + rad && p.p[1] + (p.s[1] || 0) > y + .3 && p.p[1] < y + 6) return false; }
    const [i0, j0] = L.cellOf(x, z), k = Math.ceil(rad / C); for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) for (const t of L.slabs(i0 + a, j0 + b)) if (t.y > y + .5 && t.y < y + 6) return false; return true; };
  for (let q = route.length - 3; q > Math.max(2, route.length - 14); q--) { const s = route[q - 1], n = route[q]; if (n.kind === 'stair' || s.kind === 'stair' || Math.abs(n.y - s.y) > .05) continue; const yaw = Math.atan2(L.cx(n.i) - L.cx(s.i), L.cz(n.j) - L.cz(s.j)), px = L.cx(s.i) - Math.cos(yaw) * 2.4, pz = L.cz(s.j) + Math.sin(yaw) * 2.4;
    if (!clear(L.cx(s.i), L.cz(s.j), s.y, 1.2) || !clear(px, pz, s.y, 1.4)) continue; out.push({ pose: 'gate', seed: hash(L.seed, 'gate'), pos: [L.cx(s.i), s.y - .6, L.cz(s.j)], yaw, scale: .38, why: 'пальцы сомкнуты над дорогой к цели' }); break; }
  /* 4. дышащая земля: под самым большим открытым куском пола у маршрута */ let best = null, bn = 0; for (const s of route) { let n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (L.slabs(s.i + a, s.j + b).some(t => Math.abs(t.y - s.y) < .2 && t.kind !== 'stair')) n++; if (n > bn) { bn = n; best = s; } }
  if (best && bn >= 14 && r() < .85) L.breathe = { x: L.cx(best.i), z: L.cz(best.j), y: best.y, r: 5.5, amp: .16, why: 'под двором дышит рука' };
  /* борозды когтей (Когти тумана, 10): на стенах рядом с тянущейся рукой — 3–4 косые параллельные борозды, в них мох; на полу у спящей руки — плоские борозды; колонны рядом сколоты. Всё плоское, проход свободен */
  const claws = (x, z, y, rad, floorToo) => { let made = 0;
    for (const p of [...L.parts]) { if (made >= 3) break; if (!(p.shape === 'box' || p.shape === 'jagwall') || !p.s || p.s[1] < 2 || p.solid === false || !['wall', 'house', 'tower'].includes(p.part)) continue; const d = Math.hypot(p.p[0] - x, p.p[2] - z); if (d > rad) continue;
      const c = Math.cos(p.yaw || 0), sn = Math.sin(p.yaw || 0), long = p.s[0] >= p.s[2], half = (long ? p.s[2] : p.s[0]) / 2, ax = long ? [c, sn] : [-sn, c], nr = long ? [-sn, c] : [c, sn], side = ((x - p.p[0]) * nr[0] + (z - p.p[1 + 1]) * nr[1]) > 0 ? 1 : -1, n = [nr[0] * side, nr[1] * side];
      { const fy = p.p[1] + Math.min(p.s[1] - .8, 2.3), qx = p.p[0] + n[0] * (half + .6), qz = p.p[2] + n[1] * (half + .6), [ci, cj] = L.cellOf(qx, qz); if (L.slabs(ci, cj).some(t => !t.blocked && t.y > fy - HEAD - 1.2 && t.y < fy + .5)) continue; } /* у этой стороны стены ходят — борозды не там */
      const y0 = p.p[1] + Math.min(p.s[1] - .8, r.r(1.6, 3)), tilt = r.r(.35, .7) * r.sign(), k = r.int(3, 4), len = Math.min(r.r(1.4, 2.4), (long ? p.s[0] : p.s[2]) * .7), gap = r.r(.18, .28), yaw = Math.atan2(-ax[1], ax[0]);
      for (let q = 0; q < k; q++) { const off = (q - (k - 1) / 2) * gap, cx = p.p[0] + n[0] * (half + .015), cz = p.p[2] + n[1] * (half + .015);
        const gx = cx + ax[0] * off * .3, gz = cz + ax[1] * off * .3, gy = y0 + off, hx = ax[0] * len / 2, hz = ax[1] * len / 2, hy = tilt * len / 2;
        L.part('root', { p: [gx - hx, gy - hy, gz - hz], to: [gx + hx, gy + hy, gz + hz], r: .05, sides: 4, mat: M.dark, part: 'groove', solid: false, nodecor: true });
        if (r.yes(.7)) { const m = r.r(.4, .8); L.part('root', { p: [gx - hx * m + n[0] * .02, gy - hy * m - .07, gz - hz * m + n[1] * .02], to: [gx + hx * m * .5 + n[0] * .02, gy + hy * m * .5 - .07, gz + hz * m * .5 + n[1] * .02], r: .035, sides: 4, mat: M.moss, part: 'groove-moss', solid: false, nodecor: true }); } }
      L.spot('crack', [p.p[0] + n[0] * (half + .02), y0, p.p[2] + n[1] * (half + .02)], [n[0], 0, n[1]], { part: p.id, mat: p.mat, why: 'борозда от когтя' }); made++; }
    for (const p of L.parts) if (p.shape === 'cyl' && p.part !== 'far' && Math.hypot(p.p[0] - x, p.p[2] - z) < rad * .8 && r.yes(.6)) { const a = r() * 6.283, rr = p.r || (p.s ? p.s[0] / 2 : .4); L.part('box', { p: [p.p[0] + Math.cos(a) * rr * .85, p.p[1] + r.r(.8, 2.2), p.p[2] + Math.sin(a) * rr * .85], s: [.32, .45, .18], yaw: -a, mat: M.dark, part: 'chip', solid: false, nodecor: true }); }
    if (floorToo) { const yaw = r() * 6.283; for (let q = 0; q < 4; q++) { const off = (q - 1.5) * .3, px = x + Math.cos(yaw + 1.57) * off + Math.cos(yaw) * 1.6, pz = z + Math.sin(yaw + 1.57) * off + Math.sin(yaw) * 1.6, [i, j] = L.cellOf(px, pz), t = L.slabs(i, j).find(t => Math.abs(t.y - y) < .3 && t.ramp < 0);
      const gl = r.r(1.6, 2.6), endOk = t && [-1, 1].every(e => { const ex = px + Math.cos(yaw) * gl / 2 * e, ez = pz + Math.sin(yaw) * gl / 2 * e, [ei, ej] = L.cellOf(ex, ez); return L.slabs(ei, ej).some(u => Math.abs(L.top(u) - L.top(t)) < .03 && u.ramp < 0); });
      if (t && endOk) L.part('box', { p: [px, L.top(t) + .004, pz], s: [gl, .012, .09], yaw: -yaw, mat: M.dark, part: 'groove', solid: false, nodecor: true }); } } };
  for (const g of out) { if (g.pose === 'reach') claws(g.pos[0], g.pos[2], g.pos[1], 11, false); if (g.pose === 'sleep') claws(g.pos[0], g.pos[2], g.pos[1], 6, true); }
  /* лужи под когтями (Когти тумана, 7): у спящей и у ворот — на плитах рядом, у тянущейся — на земле у основания; плоские, вода стоит в продавленных бороздах */
  for (const g of out) { const n = g.pose === 'reach' ? 3 : 2; for (let q = 0; q < n; q++) { const a = r() * 6.283, d = g.pose === 'reach' ? r.r(2, 5) : r.r(.8, 1.8), x = g.pos[0] + Math.cos(a) * d, z = g.pos[2] + Math.sin(a) * d, [i, j] = L.cellOf(x, z);
      const t = L.slabs(i, j).find(u => u.ramp < 0 && !u.blocked && Math.abs(u.y - g.pos[1]) < 1.2); let y = t ? L.top(t) : (g.pose === 'reach' && !L.slabs(i, j).length && L.terrainH ? L.terrainH(x, z) : null); if (y == null || (L.waterY != null && y < L.waterY)) continue;
      const pd = L.part('puddle', { p: [x, y + .016, z], r: r.r(.35, .7), mat: M.water, part: 'claw-puddle', solid: false, wet: 1, age: 1 }); L.spot('foot', [x, y, z], [0, 1, 0], { part: pd.id, wet: 1, size: [1, .2, 1], why: 'лужа под когтями' }); } }
  L.giants = out; return out; }
/* ладонь-площадка (Когти тумана, 2): окаменевшая ладонь гиганта лежит у пути ладонью вверх; на неё можно зайти (одна ступень), пальцы и большой палец загибаются вверх по краю, на них не наступить */
function palmRest(L) { const r = rng(hash(L.seed, L.type, 'palm')); if (!['ruins', 'rockcity', 'castle', 'cathedral', 'househouse', 'city'].includes(L.type) || !r.yes(.6)) return null;
  const onR = new Set([...L.route, ...(L.back || []), ...(L.alt || []), ...['cache', 'rest', 'start', 'goal'].map(k => L.marks[k]).filter(Boolean)].map(s => L.id(s))), ok = (i, j, y) => { const l = L.slabs(i, j); if (l.length !== 1) return null; const t = l[0]; if (t.blocked || t.ramp >= 0 || Math.abs(t.y - y) > .05 || onR.has(L.id(t)) || (L.traffic?.get(L.id(t)) || 0) > .2) return null;
    return L.parts.some(p => p.p && p.solid !== false && p.shape !== 'none' && Math.abs(p.p[0] - L.cx(i)) < 1.9 && Math.abs(p.p[2] - L.cz(j)) < 1.9 && p.p[1] < t.y + 3 && p.p[1] + (p.s?.[1] ?? p.h ?? 1) > t.y - .2) ? null : t; };
  for (const s of r.shuffle([...L.route])) { if (s.ramp >= 0 || s.kind === 'stair') continue; for (const d of r.shuffle([0, 1, 2, 3])) { const sd = (d + 1) % 4, a = DIR[d], b = DIR[sd];
    const cells = [[1, 0], [1, 1], [2, 0], [2, 1]].map(([u, v]) => ok(s.i + a[0] * u + b[0] * v, s.j + a[1] * u + b[1] * v, s.y)), rim = [[3, 0], [3, 1], [1, 2], [2, 2]].map(([u, v]) => ok(s.i + a[0] * u + b[0] * v, s.j + a[1] * u + b[1] * v, s.y));
    if (cells.some(c => !c) || rim.some(c => !c)) continue;
    /* ниже ладони рядом никто не ходит: иначе камень встанет над чужой головой */ let low = false; for (let u = 0; u <= 3 && !low; u++) for (let v = -1; v <= 2 && !low; v++) for (const t of L.slabs(s.i + a[0] * u + b[0] * v, s.j + a[1] * u + b[1] * v)) if (t.y < s.y - .05 && t.y > s.y - 3.5) low = true; if (low) continue;
    const up = r.r(.26, .34), y = s.y + up, cx = (L.cx(cells[0].i) + L.cx(cells[3].i)) / 2, cz = (L.cz(cells[0].j) + L.cz(cells[3].j)) / 2, look = r.of([M.stone, M.rock, M.plaster]), h = r.r(.8, 1.3);
    for (const c of cells) { c.y = y; c.kind = 'debris'; c.mat = look; c.cost = 6; /* зайти можно, но путь по ладони не срезают */ } cells[2].blocked = cells[3].blocked = true; /* дальняя половина — основания пальцев */ for (const c of rim) c.blocked = true;
    const palm = L.part('rock', { p: [cx, y - h * 1.02, cz], r: r.r(1.9, 1.98), h, flat: true, mat: look, part: 'palm', solid: false, nodecor: true, gm: 1, seed: hash(L.seed, 'palm') });
    /* с моделями вместо камня и стержней ложится настоящая лапа владельца ладонью вверх, пальцы в сторону основания пальцев */ palm.hand = { pose: 'palm', pos: [cx, y, cz], yaw: Math.atan2(a[0], a[1]), seed: hash(L.seed, 'palm-hand'), scale: r.r(.46, .56), curl: r.r(0, 1) };
    const fx = a[0], fz = a[1], gx = b[0], gz = b[1], nf = r.int(3, 4), cur = r.r(.5, 1);
    for (let k = 0; k < nf; k++) { const o = (k - (nf - 1) / 2) * r.r(.6, .75), bx = cx + fx * 1.55 + gx * o, bz = cz + fz * 1.55 + gz * o, len = r.r(1.4, 2.2), rr = r.r(.22, .27);
      const m = [bx + fx * len * .6, y + len * .7, bz + fz * len * .6], t = [m[0] - fx * len * .35 * cur, m[1] + len * .25, m[2] - fz * len * .35 * cur];
      L.part('root', { p: [bx, y - .15, bz], to: m, r: rr, sides: 10, mat: look, part: 'giant-finger', solid: true, nodecor: true, gm: 1 }); L.part('root', { p: [m[0] + fx * .12, m[1] - .12, m[2] + fz * .12], to: t, r: rr * .85, sides: 10, mat: look, part: 'giant-finger', solid: true, nodecor: true, gm: 1 });
      L.part('root', { p: t, to: [t[0] - fx * .35, t[1] - .25, t[2] - fz * .35], r: rr * .45, sides: 6, mat: M.dark, part: 'claw', solid: false, nodecor: true, gm: 1 });
      if (r.yes(.5)) L.spot('ledge', [m[0], m[1] + rr, m[2]], [0, 1, 0], { part: L.parts.length - 2, size: [.4, .2, .4], why: 'сустав пальца' }); }
    const th = [cx + gx * 1.6 + fx * 1.0, y - .1, cz + gz * 1.6 + fz * 1.0], tm = [th[0] + gx * .9 + fx * .6, y + .9, th[2] + gz * .9 + fz * .6];
    L.part('root', { p: th, to: tm, r: .3, sides: 10, mat: look, part: 'giant-finger', solid: true, nodecor: true, gm: 1 });
    L.spot('yard', [cx, y, cz], [0, 1, 0], { part: palm.id, size: [3, 0, 3], mat: M.moss, why: 'мох в ладони' }); L.spot('crack', [cx + fx * .6, y, cz + fz * .6], [0, 1, 0], { part: palm.id, why: 'линия ладони' });
    L.palm = { x: cx, z: cz, y, why: 'ладонь гиганта у пути' }; return L.palm; } }
  return null; }
/* затопленный двор (Синий туман): в низком открытом куске у маршрута стоит вода — лужи и канал вдоль плит, мох вокруг воды, тропа героя мокрая и темнее; всё плоское, проход свободен */
function wetCourt(L) { const r = rng(hash(L.seed, L.type, 'court')); if (['flooded', 'bridges', 'station', 'roofs'].includes(L.type) || !r.yes(.65)) return null;
  const route = L.route, onR = new Set(route.map(s => L.id(s))), br = L.breathe; let best = null, bn = 0;
  for (const s of route) { if (s.kind === 'stair' || s.ramp >= 0) continue; if (br && Math.hypot(L.cx(s.i) - br.x, L.cz(s.j) - br.z) < 9) continue; let n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (L.slabs(s.i + a, s.j + b).some(t => Math.abs(t.y - s.y) < .15 && t.ramp < 0 && !t.blocked)) n++; n += r() * .5; if (n > bn) { bn = n; best = s; } }
  if (!best || bn < 9) return null; const cells = [];
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const t of L.slabs(best.i + a, best.j + b)) if (Math.abs(t.y - best.y) < .15 && t.ramp < 0 && !t.blocked) cells.push(t);
  const busy = t => L.parts.some(p => p.p && p.s && p.solid !== false && Math.abs(p.p[0] - L.cx(t.i)) < 1.4 && Math.abs(p.p[2] - L.cz(t.j)) < 1.4 && p.p[1] < t.y + 2 && p.p[1] + (p.s[1] || 0) > t.y);
  let n = 0; for (const t of cells) { if (onR.has(L.id(t))) { t.wet = .85; continue; } t.overgrow = Math.max(t.overgrow || 0, .55); if (busy(t) || !r.yes(.6)) continue;
    const x = L.cx(t.i) + r.r(-.35, .35), z = L.cz(t.j) + r.r(-.35, .35), y = L.top(t) + .016, p = L.part('puddle', { p: [x, y, z], r: r.r(.45, .85), mat: M.water, part: 'puddle', solid: false, wet: 1, age: 1 }); t.wet = 1; n++;
    L.spot('foot', [x, L.top(t), z], [0, 1, 0], { part: p.id, wet: 1, size: [1, .2, 1], why: 'лужа во дворе' }); }
  /* канал: вдоль одной оси через двор по клеткам вне маршрута, обрывается у тропы */
  const ax = r.yes(.5), side = r.of([-2, 2]); let run = 0;
  for (let k = -2; k <= 2; k++) { const i = best.i + (ax ? k : side), j = best.j + (ax ? side : k), t = L.slabs(i, j).find(t => Math.abs(t.y - best.y) < .15 && t.ramp < 0 && !t.blocked); if (!t || onR.has(L.id(t)) || busy(t)) { run = 0; continue; }
    const p = L.part('box', { p: [L.cx(i), L.top(t) + .004, L.cz(j)], s: ax ? [C, .014, .42] : [.42, .014, C], mat: M.water, part: 'channel', solid: false, nodecor: true, wet: 1 }); t.wet = 1; run++; if (run === 2) L.spot('foot', [L.cx(i), L.top(t), L.cz(j)], [0, 1, 0], { part: p.id, wet: 1, size: [2, .1, .4], why: 'канал во дворе' }); }
  L.court = { x: L.cx(best.i), z: L.cz(best.j), y: best.y, puddles: n, why: 'низкий двор, вода стоит' }; return L.court; }
function near(L, sp) { const [i, j] = L.cellOf(sp.pos[0], sp.pos[2]); let t = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of L.slabs(i + a, j + b)) if (Math.abs(s.y - sp.pos[1]) < 2.5) t = Math.max(t, (L.traffic.get(L.id(s)) || 0) * (a || b ? .3 : 1)); return +t.toFixed(2); }
/* ---------- обратная связь «жизнь → архитектура»: годы меняют сам уровень, не только краску ----------
   Возвращает НОВЫЙ уровень с теми же координатами. Каждая перемена записана с причиной (L.changes). */
function evolve(L, years = 30, life = {}) { const E = level(L.type, L.seed, { years }), r = rng(hash('years', L.type, L.seed, years)); E.changes = []; if (E.broken || years <= 0) return E;
  const add = (what, why, sp, part) => E.changes.push({ what, why, at: sp?.pos || part?.p, spot: sp?.id ?? -1, part: part?.id ?? -1 });
  const k = clamp(years / 40);
  const clearBox = (x, y, z, hw, hd, yaw, h = 0) => { const c = Math.cos(yaw), s2 = Math.sin(yaw); for (const [a, b] of [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) for (const yy of [y, y + h]) if (!clear(x + a * hw * c - b * hd * s2, yy, z + a * hw * s2 + b * hd * c)) return false; return true; };
  /* перемена жизни не входит в проход героя: точка свободна, если под ней нет плиты, по которой ходят, ближе роста героя */
  const clear = (x, y, z) => { const [i, j] = E.cellOf(x, z), u = (x - E.x0) / C - i, v = (z - E.z0) / C - j; if (u < .14 || u > .86 || v < .14 || v > .86) return true; return !E.slabs(i, j).some(t => !t.blocked && y > t.y + .1 && y < t.y + HEAD + .25); };
  for (const sp of [...E.spots]) {
    if (sp.kind === 'crack' && sp.traffic < .5 && r.yes(.55 * k)) { /* корень расширил трещину: рядом плита пола приподнялась и наклонилась, но осталась проходимой */
      const [i, j] = E.cellOf(sp.pos[0] + sp.normal[0], sp.pos[2] + sp.normal[2]), s = E.at(i, j, sp.pos[1]); if (s && s.ramp < 0 && Math.abs(s.y - sp.pos[1]) < .3) { s.heave = +(r.r(.08, .2) * k + .05).toFixed(2); s.tilt = r.i(4); const root = E.part('roots', { p: [sp.pos[0], sp.pos[1], sp.pos[2]], to: [sp.pos[0] + sp.normal[0] * .3, s.y, sp.pos[2] + sp.normal[2] * .3], normal: sp.normal, seed: hash(E.seed, sp.id), r: .065, mat: M.wood, part: 'root', solid: false, age: 1 }); add('плита поднялась', 'корень из трещины', sp, root); } }
    if (sp.kind === 'nest' && r.yes(.8 * k)) { /* гнездо → навес над ним, а если навес встал бы в проход — тёмный лаз в стене */ const n = sp.normal, x = sp.pos[0] + n[0] * .35, z = sp.pos[2] + n[2] * .35, y = sp.pos[1] + .55;
      if (clearBox(x, y, z, .45, .35, Math.atan2(n[0], -n[2]), .08)) { const p = E.part('box', { p: [x, y, z], s: [.9, .08, .7], yaw: Math.atan2(n[0], -n[2]), mat: M.wood, part: 'awning', solid: false, age: .8 }); add('навес над гнездом', 'гнездо', sp, p); }
      else { const p = E.part('pane', { p: [sp.pos[0] + n[0] * .035, sp.pos[1] - .15, sp.pos[2] + n[2] * .035], s: [.55, .38], yaw: Math.atan2(n[0], n[2]), mat: M.dark, part: 'burrow', solid: false }); add('лаз в стене', 'гнездо у пола', sp, p); } }
    if (sp.kind === 'window' && r.yes(.5 * k)) { /* жильцы → бельё, заплата, огонь в окне */ const n = sp.normal, ropeOk = [-1.2, 0, 1.2].every(t => clear(sp.pos[0] + n[0] * .5 - n[2] * t, sp.pos[1] - .9, sp.pos[2] + n[2] * .5 + n[0] * t)); if (ropeOk && r.yes(.5)) { const p = E.part('rope', { a: [sp.pos[0] - n[2] * 1.2 + n[0] * .5, sp.pos[1] - .2, sp.pos[2] + n[0] * 1.2 + n[2] * .5], b: [sp.pos[0] + n[2] * 1.2 + n[0] * .5, sp.pos[1] - .2, sp.pos[2] - n[0] * 1.2 + n[2] * .5], mat: M.cloth, part: 'laundry', solid: false, age: .3 }); E.spot('hang', [sp.pos[0] + n[0] * .5, sp.pos[1] - .3, sp.pos[2] + n[2] * .5], [0, -1, 0], { part: p.id, size: [2.2, .6, .1], why: 'бельё жильцов', mat: M.cloth }); add('бельё на верёвке', 'жильцы', sp, p); }
      else { E.parts[sp.part].lit = true; sp.light = 1; const p = E.part('box', { p: [sp.pos[0] + n[0] * .05, sp.pos[1] - .9, sp.pos[2] + n[2] * .05], s: [.7, .5, .06], yaw: Math.atan2(n[0], -n[2]), mat: M.wood, part: 'patch', solid: false, age: .4 }); add('заплата и свет', 'жильцы', sp, p); } }
    if (sp.kind === 'crack' && sp.part >= 0 && Math.abs(sp.normal[1]) < .5 && r.yes(.7 * k)) { /* плющ из трещины: 2–4 плети вниз по стене, плоско у стены */ const n = sp.normal, side = [-n[2], 0, n[0]];
      for (let q = 0, m = r.int(2, 4); q < m; q++) { const o = r.r(-.6, .6), x = sp.pos[0] + side[0] * o + n[0] * .04, z = sp.pos[2] + side[2] * o + n[2] * .04, y = sp.pos[1] + r.r(-.2, .4), l = r.r(1, 2.6); const v = E.part('root', { p: [x, y, z], to: [x + side[0] * r.r(-.4, .4), Math.max(y - l, y - 3), z + side[2] * r.r(-.4, .4)], r: .03, sides: 4, mat: M.moss, part: 'ivy', solid: false, nodecor: true }); if (!q) add('плющ по стене', 'трещина и сырость', sp, v); } }
    if (sp.kind === 'drip' && r.yes(.85 * k)) { /* вода → лужа, мох, ржавчина */ const [i, j] = E.cellOf(sp.pos[0], sp.pos[2]), s = E.at(i, j, sp.pos[1] - 2); if (s) { const p = E.part('puddle', { p: [sp.pos[0], E.heightAt(s, .5, .5) + .015, sp.pos[2]], r: r.r(.4, .8), mat: M.water, part: 'puddle', solid: false, age: 1, wet: 1 }); E.spot('foot', [sp.pos[0], s.y, sp.pos[2]], [0, 1, 0], { part: p.id, wet: 1, size: [1, .2, 1], why: 'лужа под каплей' }); add('лужа и мох', 'капля', sp, p); } }
  }
  /* заколоченные окна: часть стрельчатых окон закрыта 2–3 досками снаружи */
  { let mx = 0, mz = 0, nn = 0; for (const t of E.nodes()) { mx += E.cx(t.i); mz += E.cz(t.j); nn++; } mx /= nn || 1; mz /= nn || 1;
    for (const p of [...E.parts]) if (p.shape === 'lancet' && !p.sill && r.yes(.35 * k)) { const c = Math.cos(p.yaw || 0), sn = Math.sin(p.yaw || 0); let n = [-sn, c]; if ((p.p[0] - mx) * n[0] + (p.p[2] - mz) * n[1] < 0) n = [sn, -c]; const off = (p.d ?? .16) + .06; if (!clearBox(p.p[0] + n[0] * off, p.p[1] + p.h * .15, p.p[2] + n[1] * off, p.w * .7, .1, p.yaw || 0, p.h * .5)) continue;
      for (let q = 0, m = r.int(2, 3); q < m; q++) { const b = E.part('box', { p: [p.p[0] + n[0] * off, p.p[1] + p.h * r.r(.15, .6), p.p[2] + n[1] * off], s: [p.w * 1.3, .16, .04], yaw: p.yaw || 0, mat: M.wood, part: 'boards', solid: false, nodecor: true, age: .6 }); if (!q) add('окно заколочено', 'стекло разбито', null, b); } } }
  /* где ходят — пол стёрт, мха нет; где не ходят — заросло (это читают патина и трава) */
  for (const s of E.nodes()) { const t = E.traffic.get(E.id(s)) || 0; s.wear = +(t * k).toFixed(2); s.overgrow = +((1 - t) * k * (s.kind === 'floor' || s.kind === 'roof' ? 1 : .4)).toFixed(2); }
  for (const s of E.route) if (s.overgrow > .1) s.overgrow = 0;
  /* протоптанная короткая тропа: срез угла маршрута, если соседняя клетка свободна и проходима */
  let cut = 0; for (let q = 1; q < E.route.length - 1 && cut < 2; q++) { const a = E.route[q - 1], b = E.route[q + 1]; if (a.i !== b.i && a.j !== b.j && r.yes(.25 * k)) { const s = E.at(a.i === E.route[q].i ? b.i : a.i, a.i === E.route[q].i ? a.j : b.j, a.y); if (s && !E.traffic.get(E.id(s)) && Math.abs(s.y - a.y) < .2) { s.wear = k * .8; s.overgrow = 0; s.trail = 1; add('протоптанный срез', 'ходят напрямик', null, { p: [E.cx(s.i), s.y, E.cz(s.j)] }); cut++; } } }
  /* третий возраст — руина (100+ лет): стены осыпаются зубцами, крыши проваливаются, окна над обломом исчезают, кладка лежит у подножия, только вне прохода */
  if (years >= 100) { const kk = clamp((years - 60) / 90), cut = new Map();
    for (const p of [...E.parts]) { if ((p.part === 'wall' || p.part === 'tower' || p.part === 'house') && p.shape === 'box' && p.s && p.s[1] > 2.6 && r.yes(.8 * kk)) { const was = p.s[1]; p.shape = 'jagwall'; p.jag = hash(E.seed, p.id, 'ruin'); p.s = [p.s[0], was * r.r(.4, .85), p.s[2]]; p.role = null; cut.set(p.id, p);
        add('стена осыпалась', 'время и дожди', null, p);
        for (let q = 0, n = r.int(2, 5); q < n; q++) { const a = r() * 6.283, d = r.r(.9, 2.2), x = p.p[0] + Math.cos(a) * d, z = p.p[2] + Math.sin(a) * d, [i, j] = E.cellOf(x, z); const gy = E.slabs(i, j)[0]?.y ?? (E.terrainH ? Math.max(E.terrainH(x, z), E.waterY ?? -99) : 0), sz = [r.r(.45, .9), r.r(.28, .45), r.r(.3, .5)], yw = r() * 3.14; if (!clearBox(x, gy + .1, z, sz[0] / 2 + .05, sz[2] / 2 + .05, yw, .3) || [[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9]].some(([dx, dz]) => { const [ii, jj] = E.cellOf(x + dx, z + dz); return E.slabs(ii, jj).some(t => !t.blocked && t.y > gy - 1.3 && t.y < gy + 2.4); })) continue;
          const b = E.part('box', { p: [x, gy - .08, z], s: sz, yaw: yw, mat: p.mat, part: 'course', solid: false, nodecor: true, age: 1 }); if (r.yes(.4)) E.spot('foot', [x, gy + .2, z], [0, 1, 0], { part: b.id, why: 'выпавшая кладка' }); } }
      if (p.shape === 'zm' && r.yes(.6 * kk)) { p.H *= r.r(.35, .7); p.s = [p.s[0], p.H, p.s[2]]; p.dress = false; cut.set(p.id, { ...p, shape: 'jagwall', p: p.p, s: [p.R * 2, p.H / .3 * .3, p.R * 2] }); E.spots = E.spots.filter(sp => sp.part !== p.id || sp.pos[1] < p.H - .3); add('дом осел и обвалился сверху', 'время', null, p); }
      if (['roof', 'roofplate'].includes(p.part) && r.yes(.85 * kk)) { p.shape = 'none'; p.s = [0, 0, 0]; p.p = [0, -99, 0]; add('крыша провалилась', 'сгнили балки', null, p); } }
    const near = (x, z) => { let best = null, bd = 1.6; for (const w of cut.values()) { const d = Math.hypot(w.p[0] - x, w.p[2] - z) - Math.max(w.s[0], w.s[2]) / 2; if (d < bd) { bd = d; best = w; } } return best; };
    for (const p of E.parts) if (['lancet', 'rose', 'pane'].includes(p.shape)) { const w = near(p.p[0], p.p[2]); if (w && p.p[1] + (p.h || p.r || 1) * .5 > w.p[1] + w.s[1] * .3) { p.shape = 'none'; p.s = [0, 0, 0]; p.p = [0, -99, 0]; } }
    E.spots = E.spots.filter(sp => { if (sp.part < 0) return true; const p = E.parts[sp.part]; if (!p || p.shape === 'none') return false; if (cut.has(p.id) && sp.pos[1] > p.p[1] + p.s[1] * .3) return false; if (sp.kind !== 'path' && sp.kind !== 'yard' && sp.kind !== 'foot') { const w = near(sp.pos[0], sp.pos[2]); if (w && sp.pos[1] > w.p[1] + w.s[1] * .3 && Math.hypot(sp.pos[0] - w.p[0], sp.pos[2] - w.p[2]) < Math.max(w.s[0], w.s[2]) / 2 + .4) return false; } return true; }); E.spots.forEach((sp, k) => sp.id = k);
    for (const s of E.nodes()) if (!E.route.includes(s)) s.overgrow = Math.min(1, s.overgrow + .4 * kk); }
  E.years = years; return E; }
/* ---------- построить уровень ---------- */
function level(type, seed = 1, opt = {}) { const G = TYPES[type]; if (!G) throw Error('нет типа ' + type); let L;
  /* редкий план, где путь к цели оборвался, строится заново из той же цифры со вторым кругом случая: уровень всегда проходим и всё равно один и тот же для seed */
  for (let k = 0; k < 12; k++) { L = new Level(type, seed >>> 0, G.N || 26); if (k) L.r = rng(hash(type, seed, 'again', k)); L.style = opt.style || G.style || 'day'; G.build(L, T, opt); finish(L); L.title = G.ru; L.rebuilt = k; if (!L.broken && (L.marks.fork ?? 9) >= 4) break; } /* без развилки тоже строится заново: у уровня всегда есть обход */
  return L; }
/* ---------- ходок: одно движение для игры, полигона и бота ----------
   st = {x, z, y, s}; s — плита под ногами. Возвращает true, если упёрся. */
function walker(L, x, z, y = 0) { const [i, j] = L.cellOf(x, z); return { x, z, y, s: L.at(i, j, y), vy: 0, stuck: 0, fell: 0 }; }
function move(L, st, dx, dz, R = .28) { let hit = false; const sub = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .25));
  for (let k = 0; k < sub; k++) for (const ax of [0, 1]) { const d = (ax ? dz : dx) / sub; if (!d) continue; const nx = st.x + (ax ? 0 : d), nz = st.z + (ax ? d : 0), s = st.s;
      const bx = L.x0 + s.i * C, bz = L.z0 + s.j * C, lo = (ax ? bz : bx), hi = lo + C, pos = ax ? nz : nx, edge = d > 0 ? hi - R : lo + R;
      if ((d > 0 && pos > edge) || (d < 0 && pos < edge)) { const dir = ax ? (d > 0 ? 1 : 3) : (d > 0 ? 0 : 2), t = L.step(s, dir), crossing = (d > 0 && pos > hi) || (d < 0 && pos < lo);
        /* стена/обрыв: остановиться у края клетки с запасом радиуса героя */
        if (!t) { if (ax) st.z = edge; else st.x = edge; hit = true; continue; }
        /* угол: соседняя клетка по диагонали тоже должна держать героя */
        if (crossing) st.s = t; }
      if (ax) st.z = nz; else st.x = nz === undefined ? nx : nx; }
  const s = st.s, u = clamp((st.x - L.x0) / C - s.i), v = clamp((st.z - L.z0) / C - s.j), h = L.heightAt(s, u, v) + (s.heave ? s.heave * .5 : 0);
  if (h < st.y - .05) { st.y = Math.max(h, st.y - DROP); if (st.y - h > .01) st.fell++; } st.y = h; return hit; }
/* автопилот: идёт по узлам, поворачивая плавно. Возвращает {ok, stuck, time} */
function autopilot(L, path, o = {}) { const sp = o.speed ?? 3.2, dt = o.dt ?? 1 / 30, st = walker(L, L.cx(path[0].i), L.cz(path[0].j), path[0].y); st.s = path[0]; let k = 1, t = 0, still = 0, lx = st.x, lz = st.z, worst = 0;
  while (k < path.length && t < path.length * 3 + 10) { const g = path[k], tx = L.cx(g.i), tz = L.cz(g.j), dx = tx - st.x, dz = tz - st.z, d = Math.hypot(dx, dz);
    if (d < .25 || (st.s === g && d < .7)) { k++; continue; } const m = Math.min(d, sp * dt); move(L, st, dx / d * m, dz / d * m); t += dt;
    if (Math.hypot(st.x - lx, st.z - lz) < sp * dt * .2) still += dt; else still = 0; lx = st.x; lz = st.z; worst = Math.max(worst, still); if (still > 1.5) return { ok: false, stuck: true, at: [st.x, st.z, st.y], k, time: t }; }
  return { ok: k >= path.length, stuck: false, time: t, end: [st.x, st.z, st.y], worst }; }
/* ---------- метрики для бота ---------- */
function signature(L) { let s = 0; for (const p of L.parts) s = hash(s, p.shape, ...(p.p || [0]), ...(p.s || [0])); for (const n of L.nodes()) s = hash(s, n.i, n.j, n.y); return s; }
function occupancy(L, G = 1) { /* занятые ячейки 1×1×1 м: плиты, части (по их коробкам) */ const set = new Set(), add = (x, y, z) => set.add(Math.floor(x / G) + ',' + Math.floor(y / G) + ',' + Math.floor(z / G));
  for (const s of L.nodes()) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) add(L.x0 + s.i * C + a + .5, s.y - .5, L.z0 + s.j * C + b + .5);
  for (const p of L.parts) { if (!p.p) continue; const [x, y, z] = p.p, s = p.s || [p.r * 2 || .5, p.h || p.r * 2 || .5, p.r * 2 || .5], c = Math.abs(Math.cos(p.yaw || 0)), sn = Math.abs(Math.sin(p.yaw || 0)), w = (s[0] * c + (s[2] ?? s[0]) * sn) / 2, d = (s[0] * sn + (s[2] ?? s[0]) * c) / 2, h = s[1] ?? 1;
    for (let X = x - w; X < x + w; X += G) for (let Y = y; Y < y + h; Y += G) for (let Z = z - d; Z < z + d; Z += G) add(X + G / 2, Y + G / 2, Z + G / 2); }
  return set; }
function jaccard(A, B) { let i = 0; for (const k of A) if (B.has(k)) i++; const u = A.size + B.size - i; return u ? 1 - i / u : 0; }
return { level, evolve, define, TYPES, T, Level, walker, move, autopilot, signature, occupancy, jaccard, hash, rng, clamp, lerp, MAT, M, SPOT_KINDS, DIR, C, STEP, DROP, HEAD, RISE, TAU };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ArchForge;
