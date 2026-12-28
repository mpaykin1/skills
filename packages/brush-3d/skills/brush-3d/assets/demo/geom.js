// 3D-кисть · geom.js — геометрия кистей: протяжка профиля вдоль пути (Curve to Mesh),
// детали китбэша, геодезическая сфера для лепки. Только процессор и только при создании мазка,
// каждый кадр ничего не пересчитывается. Все сетки замкнутые (годятся для склейки manifold-3d).
import * as THREE from 'three';

const V = THREE.Vector3;

// ---------- случайность по seed (mulberry32): одинаковый seed — одинаковая деталь ----------
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- сборка BufferGeometry: позиции, индексы, нормали, aLife (жизнь щупалец) ----------
export function makeGeo(pos, idx, life) {
  const g = new THREE.BufferGeometry();
  const p = pos instanceof Float32Array ? pos : new Float32Array(pos);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const n = p.length / 3;
  const l = life ? (life instanceof Float32Array ? life : new Float32Array(life)) : new Float32Array(n * 2);
  g.setAttribute('aLife', new THREE.BufferAttribute(l, 2));
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
  orient(g);
  g.computeVertexNormals();
  return g;
}

// Замкнутая сетка должна смотреть наружу: если объём отрицательный, переворачиваем треугольники.
export function orient(g) {
  const p = g.attributes.position.array, ix = g.index.array;
  let vol = 0;
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3;
    vol += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1])
         - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c])
         + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  if (vol < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  return g;
}

// Плоские грани для жёстких деталей (болты, пластины): у каждого треугольника свои вершины.
export function flat(g) {
  const p = g.attributes.position.array, ix = g.index.array, L = g.attributes.aLife.array;
  const np = new Float32Array(ix.length * 3), nl = new Float32Array(ix.length * 2), ni = new Array(ix.length);
  for (let i = 0; i < ix.length; i++) {
    const v = ix[i];
    np[i * 3] = p[v * 3]; np[i * 3 + 1] = p[v * 3 + 1]; np[i * 3 + 2] = p[v * 3 + 2];
    nl[i * 2] = L[v * 2]; nl[i * 2 + 1] = L[v * 2 + 1]; ni[i] = i;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(np, 3));
  out.setAttribute('aLife', new THREE.BufferAttribute(nl, 2));
  out.setIndex(new THREE.BufferAttribute(ni.length > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), 1));
  out.computeVertexNormals();
  return out;
}

// Склеить несколько деталей в одну геометрию (каждая со своей матрицей).
export function combine(list) {
  let nv = 0, ni = 0;
  for (const [g] of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), L = new Float32Array(nv * 2), I = new Uint32Array(ni);
  let vo = 0, io = 0;
  const v = new V(), nm = new THREE.Matrix3();
  for (const [g, m] of list) {
    const p = g.attributes.position, n = g.attributes.normal, l = g.attributes.aLife, ix = g.index.array;
    if (m) nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); v.toArray(P, (vo + i) * 3);
      v.fromBufferAttribute(n, i); if (m) v.applyMatrix3(nm).normalize(); v.toArray(N, (vo + i) * 3);
      L[(vo + i) * 2] = l.getX(i); L[(vo + i) * 2 + 1] = l.getY(i);
    }
    for (let i = 0; i < ix.length; i++) I[io + i] = ix[i] + vo;
    vo += p.count; io += ix.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('aLife', new THREE.BufferAttribute(L, 2));
  g.setIndex(new THREE.BufferAttribute(nv > 65535 ? I : new Uint16Array(I), 1));
  return g;
}

// ---------- тело вращения (болт, заклёпка, присоска, позвонок): профиль [r, y] сверху вниз ----------
export function lathe(prof, seg, isFlat = false) {
  const pos = [], idx = [];
  const rings = [];
  for (const [r, y] of prof) {
    if (r < 1e-6) { rings.push([pos.length / 3]); pos.push(0, y, 0); continue; }
    const ring = [];
    for (let s = 0; s < seg; s++) {
      const a = s / seg * Math.PI * 2;
      ring.push(pos.length / 3); pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
    rings.push(ring);
  }
  for (let k = 0; k < rings.length - 1; k++) {
    const A = rings[k], B = rings[k + 1];
    if (A.length === 1 && B.length === 1) continue;
    for (let s = 0; s < seg; s++) {
      const s1 = (s + 1) % seg;
      if (A.length === 1) idx.push(A[0], B[s], B[s1]);
      else if (B.length === 1) idx.push(A[s], B[0], A[s1]);
      else idx.push(A[s], B[s], B[s1], A[s], B[s1], A[s1]);
    }
  }
  const g = makeGeo(pos, idx);
  return isFlat ? flat(g) : g;
}

// ---------- плита со скосом: контур (выпуклый, против часовой) → низ, бок, скос, верх (купол) ----------
export function slab(outline, h, bevel, dome = 0) {
  const pos = [], idx = [];
  const n = outline.length;
  let cx = 0, cz = 0; for (const [x, z] of outline) { cx += x; cz += z; } cx /= n; cz /= n;
  const ring = (k, y) => { const r = []; for (const [x, z] of outline) { r.push(pos.length / 3); pos.push(cx + (x - cx) * k, y, cz + (z - cz) * k); } return r; };
  const r0 = ring(1, 0), r1 = ring(1, h - bevel), r2 = ring(1 - bevel * 2.2, h);
  const c0 = pos.length / 3; pos.push(cx, 0, cz);
  const c1 = pos.length / 3; pos.push(cx, h + dome, cz);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    idx.push(c0, r0[j], r0[i]);
    idx.push(r0[i], r0[j], r1[j], r0[i], r1[j], r1[i]);
    idx.push(r1[i], r1[j], r2[j], r1[i], r2[j], r2[i]);
    idx.push(r2[i], r2[j], c1);
  }
  return flat(makeGeo(pos, idx));
}

export function roundRect(w, d, r, seg = 3) {
  const out = [];
  const cs = [[w / 2 - r, d / 2 - r, 0], [-w / 2 + r, d / 2 - r, Math.PI / 2], [-w / 2 + r, -d / 2 + r, Math.PI], [w / 2 - r, -d / 2 + r, Math.PI * 1.5]];
  for (const [x, z, a0] of cs) for (let s = 0; s <= seg; s++) { const a = a0 + s / seg * Math.PI / 2; out.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); }
  return out;
}

// ---------- протяжка профиля вдоль пути — сердце кистей-кривых (как Curve to Mesh) ----------
// P: точки пути, Up: «верх» в каждой точке (нормаль поверхности), prof: [{x,y,sharp}] замкнутый,
// opt: scale(t) толщина, twist(t) поворот профиля, life — амплитуда «дыхания» щупальца.
const _t = new V(), _s = new V(), _u = new V(), _q = new V();
export function sweep(P, Up, prof, opt = {}) {
  const n = P.length; if (n < 2) return null;
  const scale = opt.scale || (() => 1), twist = opt.twist || (() => 0), life = opt.life || 0;
  // развернуть острые углы профиля в пары вершин (чёткая грань)
  const ex = [], cut = [];
  for (const p of prof) { if (p.sharp) { cut[ex.length] = true; ex.push(p); ex.push(p); } else ex.push(p); }
  const M = ex.length;
  const len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + P[i].distanceTo(P[i - 1]));
  const L = len[n - 1] || 1;
  const pos = [], lif = [], idx = [];
  let prevUp = Up[0].clone();
  const frames = [];
  for (let i = 0; i < n; i++) {
    _t.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize();
    _u.copy(Up[i] || prevUp);
    _u.addScaledVector(_t, -_u.dot(_t));
    if (_u.lengthSq() < 1e-6) { _u.copy(prevUp).addScaledVector(_t, -prevUp.dot(_t)); }
    if (_u.lengthSq() < 1e-6) { _u.set(0, 1, 0).addScaledVector(_t, -_t.y); if (_u.lengthSq() < 1e-6) _u.set(1, 0, 0); }
    _u.normalize();
    if (_u.dot(prevUp) < 0 && i > 0) _u.negate();
    prevUp.copy(_u);
    _s.crossVectors(_t, _u).normalize();
    frames.push([_t.clone(), _u.clone(), _s.clone()]);
  }
  for (let i = 0; i < n; i++) {
    const t = len[i] / L, sc = scale(t), tw = twist(t), c = Math.cos(tw), s = Math.sin(tw);
    const [, u, sd] = frames[i];
    for (let j = 0; j < M; j++) {
      const px = ex[j].x * c - ex[j].y * s, py = ex[j].x * s + ex[j].y * c;
      _q.copy(P[i]).addScaledVector(sd, px * sc).addScaledVector(u, py * sc);
      pos.push(_q.x, _q.y, _q.z);
      lif.push(life * sc, len[i]);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < M; j++) {
    if (cut[j]) continue;
    const j1 = (j + 1) % M, a = i * M + j, b = i * M + j1, c = (i + 1) * M + j, d = (i + 1) * M + j1;
    idx.push(a, c, d, a, d, b);
  }
  // крышки: свои копии кольца → ровная нормаль торца
  for (const end of [0, n - 1]) {
    const sc = scale(len[end] / L);
    const base = pos.length / 3;
    for (let j = 0; j < M; j++) { const k = (end * M + j) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2]); lif.push(life * sc, len[end]); }
    const ctr = pos.length / 3; const bulge = end === 0 ? -1 : 1;
    const cap = opt.capBulge ? opt.capBulge * sc : 0;
    _q.copy(P[end]).addScaledVector(frames[end][0], bulge * cap);
    pos.push(_q.x, _q.y, _q.z); lif.push(life * sc, len[end]);
    for (let j = 0; j < M; j++) { if (cut[j]) continue; const j1 = (j + 1) % M; if (end === 0) idx.push(ctr, base + j, base + j1); else idx.push(ctr, base + j1, base + j); }
  }
  return makeGeo(pos, idx, lif);
}

// профили сечений
export const circle = (r, seg, lobes = 0, lobeAmp = 0) => Array.from({ length: seg }, (_, i) => {
  const a = i / seg * Math.PI * 2, rr = r * (1 + lobeAmp * Math.cos(a * lobes));
  return { x: Math.cos(a) * rr, y: Math.sin(a) * rr };
});
export const ibeam = (w, h) => {
  const f = h * 0.16, wb = w * 0.18;
  return [[w, h], [-w, h], [-w, h - f], [-wb, h - f], [-wb, -h + f], [-w, -h + f], [-w, -h], [w, -h], [w, -h + f], [wb, -h + f], [wb, h - f], [w, h - f]]
    .map(([x, y]) => ({ x: x / 2, y: y / 2, sharp: true })).reverse();
};
export const channel = (w, h) => {
  const t = h * 0.22;
  return [[-w, h], [-w, -h], [w, -h], [w, h], [w - t, h], [w - t * 0.7, -h + t], [w * 0.25, -h + t], [w * 0.25, -h + t * 1.8], [-w * 0.25, -h + t * 1.8], [-w * 0.25, -h + t], [-w + t * 0.7, -h + t], [-w + t, h]]
    .map(([x, y]) => ({ x: x / 2, y: y / 2, sharp: true }));
};

// ---------- геодезическая сфера (N делений ребра), вершины в порядке Мортона ----------
export function geodesic(N, R = 1) {
  const t = (1 + Math.sqrt(5)) / 2;
  const iv = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(a => new V(...a).normalize());
  const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const map = new Map(), pos = [], idx = [];
  const key = v => Math.round(v.x * 1e5) + ',' + Math.round(v.y * 1e5) + ',' + Math.round(v.z * 1e5);
  const get = v => { const k = key(v); let i = map.get(k); if (i === undefined) { i = pos.length / 3; map.set(k, i); pos.push(v.x * R, v.y * R, v.z * R); } return i; };
  const ab = new V(), ac = new V(), q = new V();
  for (const [a, b, c] of F) {
    const A = iv[a], B = iv[b], C = iv[c];
    ab.subVectors(B, A); ac.subVectors(C, A);
    const id = [];
    for (let i = 0; i <= N; i++) { id[i] = []; for (let j = 0; j <= N - i; j++) { q.copy(A).addScaledVector(ab, i / N).addScaledVector(ac, j / N).normalize(); id[i][j] = get(q); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) {
      idx.push(id[i][j], id[i + 1][j], id[i][j + 1]);
      if (j < N - i - 1) idx.push(id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]);
    }
  }
  return mortonOrder(new Float32Array(pos), new Uint32Array(idx));
}

// Соседние в пространстве вершины лежат рядом в памяти → при лепке в видеокарту уходят короткие куски.
export function mortonOrder(pos, idx) {
  const n = pos.length / 3;
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i * 3 + k]); mx[k] = Math.max(mx[k], pos[i * 3 + k]); }
  const spread = x => { x &= 1023; x = (x | (x << 16)) & 0x30000ff; x = (x | (x << 8)) & 0x300f00f; x = (x | (x << 4)) & 0x30c30c3; x = (x | (x << 2)) & 0x9249249; return x; };
  const code = new Uint32Array(n), order = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const q = k => Math.floor((pos[i * 3 + k] - mn[k]) / ((mx[k] - mn[k]) || 1) * 1023);
    code[i] = (spread(q(0)) | (spread(q(1)) << 1) | (spread(q(2)) << 2)) >>> 0; order[i] = i;
  }
  order.sort((a, b) => code[a] - code[b]);
  const inv = new Uint32Array(n), np = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { inv[order[k]] = k; np[k * 3] = pos[order[k] * 3]; np[k * 3 + 1] = pos[order[k] * 3 + 1]; np[k * 3 + 2] = pos[order[k] * 3 + 2]; }
  const ni = new Uint32Array(idx.length); for (let i = 0; i < idx.length; i++) ni[i] = inv[idx[i]];
  return { pos: np, idx: ni };
}

// ---------- библиотека деталей китбэша (локально: +Y — нормаль поверхности, +Z — вдоль мазка) ----------
// Стиль — из krieger-forge/chasm-forge: ветхий металл, болты, заклёпки, рёбра, броня; кость и плоть.
export function buildDetails() {
  const D = {};
  const rot = (g, x, y, z) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z)));
  const mv = (x, y, z, s = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(s, s, s));
  // болт: шайба + шестигранная головка с фаской
  const washer = lathe([[0, .07], [.6, .07], [.62, .0], [0, 0]], 16);
  const hex = lathe([[0, .42], [.36, .42], [.47, .34], [.47, .1], [0, .1]], 6, true);
  D.bolt = combine([[washer], [hex]]);
  D.rivet = lathe([[0, .24], [.17, .22], [.3, .13], [.36, .02], [.36, 0], [0, 0]], 10);
  // секция трубы с фланцами и болтами на фланце
  const tube = lathe([[0, -.5], [.38, -.5], [.4, -.44], [.4, -.36], [.28, -.36], [.28, .36], [.4, .36], [.4, .44], [.38, .5], [0, .5]], 14);
  rot(tube, Math.PI / 2, 0, 0); tube.translate(0, .42, 0);
  const fb = [];
  for (const z of [-.44, .44]) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; fb.push([D.rivet, mv(Math.cos(a) * .34, .42 + Math.sin(a) * .34, z + Math.sign(z) * .05, .22, Math.PI / 2 * Math.sign(z), 0, 0)]); }
  D.pipe = combine([[tube], ...fb]);
  // пластина со скосом и четырьмя заклёпками
  const plate = slab(roundRect(1, .72, .1), .1, .035, .015);
  const pr = [[.4, .26], [-.4, .26], [-.4, -.26], [.4, -.26]].map(([x, z]) => [D.rivet, mv(x, .1, z, .18)]);
  D.plate = combine([[plate], ...pr]);
  // ребро-арка поперёк мазка
  const arc = [], up = [];
  for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; arc.push(new V(Math.cos(a) * .55, Math.sin(a) * .62, 0)); up.push(new V(0, 0, 1)); }
  D.rib = sweep(arc, up, [{ x: -.06, y: -.05, sharp: true }, { x: .06, y: -.05, sharp: true }, { x: .06, y: .05, sharp: true }, { x: -.06, y: .05, sharp: true }], { scale: t => 1.25 - .5 * Math.sin(t * Math.PI) });
  // бронепластина-чешуйка (пятиугольник, выпуклая), кладётся внахлёст
  D.armor = slab([[.42, .3], [-.42, .3], [-.42, -.12], [0, -.48], [.42, -.12]].reverse(), .07, .03, .09);
  // позвонок: тело-катушка + остистый отросток + поперечные
  const vb = lathe([[0, .2], [.27, .2], [.33, .15], [.26, .02], [.26, -.12], [.33, -.18], [.27, -.22], [0, -.22]], 12);
  rot(vb, Math.PI / 2, 0, 0); vb.translate(0, .3, 0);
  const spine = lathe([[0, .55], [.05, .5], [.12, .1], [.14, 0], [0, 0]], 8);
  spine.applyMatrix4(mv(0, .42, -.05, 1, -.35, 0, 0));
  const tp = lathe([[0, .38], [.06, .3], [.1, 0], [0, 0]], 8);
  const tp1 = tp.clone().applyMatrix4(mv(.2, .32, 0, 1, 0, 0, -1.3)), tp2 = tp.clone().applyMatrix4(mv(-.2, .32, 0, 1, 0, 0, 1.3));
  D.vert = combine([[vb], [spine], [tp1], [tp2]]);
  // присоска
  D.cup = lathe([[0, .04], [.12, .03], [.2, .1], [.3, .13], [.37, .08], [.36, 0], [0, 0]], 16);
  // шип (изогнутый конус), зуб (сплюснутый, изогнутый), чешуя (капля)
  const spinePath = [], su = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; spinePath.push(new V(0, t * 1.3, -Math.pow(t, 2.2) * .35)); su.push(new V(0, 0, 1)); }
  D.spike = sweep(spinePath, su, circle(.32, 10), { scale: t => Math.max(.02, Math.pow(1 - t, 1.25)) });
  const toothPath = [], tu = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; toothPath.push(new V(0, t, Math.pow(t, 1.8) * .3)); tu.push(new V(0, 0, 1)); }
  D.tooth = sweep(toothPath, tu, circle(.22, 10).map(p => ({ x: p.x, y: p.y * .55 })), { scale: t => Math.max(.03, Math.pow(1 - t, .9)) });
  const drop = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const r = .4 * (1 - .35 * Math.max(0, -Math.sin(a))); drop.push([Math.cos(a) * r * .9, Math.sin(a) * r + (Math.sin(a) < 0 ? Math.sin(a) * .25 : 0)]); }
  D.scale = slab(drop, .05, .02, .06);
  return D;
}
