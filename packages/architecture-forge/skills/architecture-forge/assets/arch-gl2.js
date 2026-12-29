/* Кузница архитектуры · второе подключение: чистый WebGL2-движок «Живые поля и стаи» (meta6 zhivye-massy).
   Тот же уровень и тот же список живых мест, что в Three.js. Исходные модули движка не меняются: они лежат копией в zm/.
   const g = mountGL2(canvas, { ArchForge, ArchMesh }); g.show(L, { style, life }); каждый кадр: g.draw({ time, eye, target, hero }); g.dispose()
   Уровень становится одним «куском города» (одна отрисовка), дома «Бесконечной архитектуры» — со своими окнами.
   Живые места → группы движка на точных местах (place 6): капли, фонари, бельё, трава у стен, мотыльки, пыль на тропе. */
import { create, MOTION } from './zm/dvizhok.mjs';
import { WORLDS } from './zm/sceny.mjs';
import * as F from './zm/formy.mjs';
import { Builder, building, dress, dice, KIND, TOWN_VERTEX, TOWN_FRAGMENT, TOWN_STRIDE } from './zm/arhitektura.mjs';

const hexRGB = h => [16, 8, 0].map(s => (h >> s) & 255), hex3 = h => hexRGB(h).map(v => v / 255), css = h => '#' + h.toString(16).padStart(6, '0');
/* настроение каждого стиля в цветах движка: дымка, верх неба, солнце, ночь */
const MOOD = {
  day: { haze: 0xc9d6e6, top: 0x4f86c4, sun: [0.55, 0.6, 0.35], sunColor: 0xfff0d8, light: 1.05, fog: 0.0075, night: 0 },
  noir: { haze: 0x283044, top: 0x0c1020, sun: [0.3, 0.55, 0.5], sunColor: 0x8fa6d8, light: 0.72, fog: 0.012, night: 0.8 },
  horror: { haze: 0x384032, top: 0x1a1e16, sun: [0.4, 0.45, 0.5], sunColor: 0xb8c2a0, light: 0.6, fog: 0.022, night: 0.6 },
  voxel: null };
MOOD.voxel = MOOD.day;
MOOD.lantern = { haze: 0x07090e, top: 0x030408, sun: [0.3, 0.6, 0.4], sunColor: 0x41506e, light: 0.25, fog: 0.03, night: 1 };
MOOD.mist = { haze: 0x21414a, top: 0x1c3940, sun: [0.3, 0.6, 0.4], sunColor: 0x9ec6d2, light: 0.55, fog: 0.022, night: .6 };
/* какой «вид» поверхности движка подходит материалу уровня: 1 — ровный цвет с грязью, 2 — кровля, 3 — стекло, 4 — свет, 6 — ткань на ветру, 7 — металл, 11 — вода */
const KIND_OF = { roof: KIND.roof, glass: KIND.glass, lamp: KIND.neon, cloth: KIND.banner, metal: KIND.metal, water: KIND.water };

export function mountGL2(canvas, deps = {}) {
  const A = deps.ArchForge || globalThis.ArchForge, AM = deps.ArchMesh || globalThis.ArchMesh, engine = create(canvas), World = WORLDS.lavender().constructor;
  let scene = null, heroId = 'hero';
  function chunk(L, st) { /* весь уровень — один буфер «куска города» */
    const hands = deps.handTris ? deps.handTris(L) : null, B = AM.build(L, { decor: true, zguard: true, skip: p => p.shape === 'zm' || hands && p.gm }), kit = B.kit, b = new Builder(true), d0 = dice(A.hash(L.seed, 'gl2'));
    const col = A.MAT.map(name => hexRGB(st.mat[name] ?? 0x888888)), lamp = hexRGB(st.mat.lamp), moss = hexRGB(st.mat.moss);
    for (const p of L.parts) if (p.shape === 'zm') { const d = dice(p.seed >>> 0); b.at(p.p[0], p.p[1], p.p[2], p.turn || 0); const n0 = b.n; b.paint(p.style, d); building(b, p.style, d, p.R, p.H, p.mass ?? null); if (p.dress !== false) dress(b, d, p.R, p.H); AM.zmClamp(b.f, n0, b.n, p); }
    b.at(0, 0, 0);
    for (let t = 0; t < kit.K.length; t++) { const name = A.MAT[kit.K[t]], o = t * 9, sh = kit.S[t], wet = kit.W[t], mo = kit.G[t];
      const c = col[kit.K[t]].map((v, i) => Math.max(0, Math.min(255, Math.round((v * (1 - mo * .7) + moss[i] * mo * .7) * sh * (1 - wet * .22)))));
      b.mat = { wall: c, trim: c, light: lamp, win: 0, W: 1, fh: 1, seed: [(t * 7) & 255, (t * 13) & 255, 0] };
      const P = k => [kit.C[o + k * 3], kit.C[o + k * 3 + 1], kit.C[o + k * 3 + 2]], kind = KIND_OF[name] ?? KIND.trim;
      const a = P(0), bb = P(1), cc = P(2), q = name === 'water' ? .12 : 1; b.tri(a, bb, cc, kind, [a[0] * q, a[2] * q], [bb[0] * q, bb[2] * q], [cc[0] * q, cc[2] * q]); }
    /* лапы владельца (ладонь, палец-мост, ворота, спящая) — его модель, запечённая в позе из Three.js, вместо стержней */
    for (const h of hands || []) { const c = h.color.map(v => Math.round(v * 255)); b.mat = { wall: c, trim: c, light: lamp, win: 0, W: 1, fh: 1, seed: [31, 77, 0] }; const C = h.C;
      for (let o = 0; o < C.length; o += 9) { const a = [C[o], C[o + 1], C[o + 2]], bb = [C[o + 3], C[o + 4], C[o + 5]], cc = [C[o + 6], C[o + 7], C[o + 8]]; b.tri(a, bb, cc, KIND.trim, [a[0], a[2]], [bb[0], bb[2]], [cc[0], cc[2]]); } }
    return { x: -0.5, z: -0.5, simple: false, covered: false, data: new Uint8Array(b.raw, 0, b.n * TOWN_STRIDE).slice(), count: b.n, top: b.top, tris: b.n / 3, zguard: B.zguard };
  }
  function floorBelow(L, x, y, z) { const [i, j] = L.cellOf(x, z); let best = -1e9; for (const s of L.slabs(i, j)) { const t = L.top(s); if (t <= y + .05 && t > best) best = t; } if (best > -1e9) return best; const g = L.terrainH ? L.terrainH(x, z) : 0; return Math.max(g, L.waterY ?? -1e9); }
  /* живые места → группы движка, каждая на своём месте и в своём темпе */
  function life(w, L, st, on) { const r = A.rng(A.hash(L.seed, 'gl2-life')), it = (x, y, z, size = 1, yaw = 0, power = 1, extra = 1) => [x, y, z, size, yaw, r(), power, extra];
    const o = { place: 6, to: 90, shadow: false }, by = k => L.spots.filter(s => s.kind === k), add = (mesh, motion, look, list, colors, x = {}) => { if (list.length) w.add(mesh, motion, look, list, colors, { ...o, ...x }); };
    const why = [];
    if (on) {
      /* быстро: капли падают до пола под собой */ const drops = by('drip').flatMap(s => { const fall = Math.max(.5, s.pos[1] - floorBelow(L, s.pos[0], s.pos[1] - .1, s.pos[2])); why.push([s.id, 'капли', s.why]); return [0, 1].map(() => it(s.pos[0] + r.r(-.05, .05), s.pos[1], s.pos[2] + r.r(-.05, .05), r.r(.08, .14), 0, r.r(.55, 1.1), fall)); });
      add(F.sprite(), 'drop', 'soft', drops, '#cfe8ff', { glow: .8 });
      /* среднее: фонари качаются и мерцают */ const lamps = by('lamp').map(s => (why.push([s.id, 'фонарь', s.why]), it(s.pos[0], s.pos[1] + .48, s.pos[2], 1.1)));
      add(F.lantern(), 'lamp', 'metal', lamps, '#3a3530'); add(F.bulb(), 'lamp', 'flicker', lamps, [css(st.mat.lamp), '#ffb060']);
      /* среднее: бельё и лианы на ветру */ const cloth = by('hang').map(s => (why.push([s.id, 'ткань на ветру', s.why]), it(s.pos[0], s.pos[1] + .1, s.pos[2], Math.max(.5, Math.min(1.4, (s.size?.[0] ?? 1) * .6)), r.r(0, 6.28))));
      add(F.cloth(1.2, 1, true), 'banner', 'cloth', cloth, [css(st.mat.cloth), '#e8dcc0', '#6a8ab0']);
      /* медленно: трава у стен, в трещинах и на заросших дворах (растёт по нормали места, гнётся от героя) */
      const green = []; for (const s of [...by('foot'), ...by('crack'), ...by('yard')]) { const n = s.kind === 'yard' ? 24 : s.kind === 'foot' ? 9 : 4, rad = s.kind === 'yard' ? (s.size?.[0] ?? 1.4) * .5 : .35; why.push([s.id, 'трава', s.why]);
        for (let k = 0; k < n; k++) green.push(it(s.pos[0] + r.r(-rad, rad) + (s.normal?.[0] ?? 0) * .08, s.kind === 'crack' ? s.pos[1] : floorBelow(L, s.pos[0], s.pos[1] + .3, s.pos[2]) - .02, s.pos[2] + r.r(-rad, rad) + (s.normal?.[2] ?? 0) * .08, r.r(.25, .55) * (s.wet ? 1.2 : 1), r.r(0, 6.28), .45)); }
      add(F.blade(), 'grass', 'leaf', green, [css(st.mat.moss), '#7a9450']);
      /* медленно: голуби на карнизах и крышах — сидят, иногда поворачиваются */ const birds = [...by('ledge'), ...by('roof'), ...by('nest')].filter(() => r() < .45).map(s => (why.push([s.id, 'птица', s.why]), it(s.pos[0], s.pos[1] + .08, s.pos[2], 1.6, r.r(0, 6.28))));
      add(F.birdBody(), 'still', 'plain', birds, ['#3a3a40', '#7a7a80']);
      /* очень медленно: мотыльки у окон и фонарей, пыль и пыльца над тропой героя */
      const moths = [...by('window'), ...by('lamp')].map(s => [s.pos[0] + (s.normal?.[0] ?? 0) * .4, s.pos[1], s.pos[2] + (s.normal?.[2] ?? 0) * .4]);
      if (moths.length) w.air('firefly', 3, css(st.mat.lamp), { at: moths, size: [.04, .08], y: [-.4, .5], rate: [.1, .2], place: 6, add: true, to: 70 });
      const path = by('path').filter((_, k) => k % 2 === 0).map(s => [s.pos[0], s.pos[1], s.pos[2]]); if (path.length) w.air('dust', 2, '#d8c8a0', { at: path, size: [.05, .1], y: [.2, 1.6], rate: [.05, .12], place: 6, glow: .4, to: 60 });
    }
    w.air('mist', 40, css(st.mat.stone), { size: [6, 12], glow: .1, rate: [.02, .04], y: [-1, 2], area: 120, place: 0 });
    return why;
  }
  function show(L, opt = {}) { const styleName = opt.style || L.style || 'day', st = (opt.styles || {})[styleName] || opt.palette, m = MOOD[styleName] || MOOD.day;
    const w = new World({ hill: 0, haze: hex3(m.haze), top: hex3(m.top), sun: m.sun, sunColor: hex3(m.sunColor), light: m.light, fog: m.fog, eyeHeight: 2, night: m.night, wind: [1, .3, .2, .8] });
    const c = chunk(L, st); w.town = { vertex: TOWN_VERTEX, fragment: TOWN_FRAGMENT, far: 260, width: 400, list: () => [c] };
    const why = life(w, L, st, opt.life !== false);
    w.add(F.person(), 'still', 'plain', [[0, -99, 0, 1, 0, .5, 1, 1]], ['#c8b090', '#2a2a30'], { place: 6, id: heroId, shadow: false });
    scene = w; engine.load(w); return { tris: c.tris, zguard: c.zguard, groups: w.groups.length, why };
  }
  let last = null;
  function draw({ time, eye, target, hero, yaw = 0 }) { if (!scene) return null;
    if (hero) engine.move(heroId, [hero[0], hero[1], hero[2], 1, -yaw + Math.PI / 2, .5, 1, 1]);
    last = engine.draw({ time, eye, target, hero: hero ? [hero[0], hero[2], .16, 1] : [0, 0, 1, 0] }, 1); return last; }
  return { show, draw, engine, scene: () => scene, stats: () => last, dispose() { scene = null; } };
}
