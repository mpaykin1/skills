// БЕСКОНЕЧНАЯ АРХИТЕКТУРА. Каждое здание собирается по своему числу: план × объём × крыша × материал × окна.
// Одно и то же место всегда даёт одно и то же здание, поэтому город можно строить кусками вокруг камеры без конца.
import { COMMON } from './dvizhok.mjs';

const TAU = Math.PI * 2, STRIDE = 40;
const rgb = h => [16, 8, 0].map(s => parseInt(h.slice(1), 16) >> s & 255);
export const hash = (...n) => { let h = 2166136261; for (const v of n) { h = Math.imul(h ^ (v | 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); } return (h ^ h >>> 15) >>> 0; };
export function dice(seed) { // личный кубик здания
  let a = seed >>> 0;
  const n = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return { n, r: (a, b) => a + (b - a) * n(), i: k => Math.floor(n() * k), of: list => list[Math.floor(n() * list.length)], yes: p => n() < p };
}

// ---- что рисует шейдер на каждой поверхности ----
export const KIND = { wall: 0, trim: 1, roof: 2, glass: 3, neon: 4, green: 5, banner: 6, metal: 7, screen: 8, shop: 9, clock: 10, water: 11 };
export const WINDOWS = ['прямоугольник', 'бойница', 'лента', 'круг', 'арка', 'стрельчатое', 'ромб', 'соты', 'треугольник', 'овал', 'четырёхлистник', 'замочная скважина', 'веер',
  'капсула', 'стеклянная стена', 'восьмиугольник', 'мозаика разных размеров', 'глаз', 'крест', 'звезда'];
export const WALLS = ['штукатурка', 'кирпич', 'тёсаный камень', 'бетонные плиты', 'металл', 'плитка', 'доски', 'чешуя', 'полосы', 'мрамор', 'светящиеся схемы', 'живая кожа', 'фахверк', 'ромбы'];

// 12 стилей владельца: какие объёмы, крыши, окна, стены и цвета чаще. Пятая часть зданий берёт чужие приметы.
export const STYLES = [
  { tall: 30, mass: [0, 1, 3, 7, 15, 23, 26, 11, 14], roof: [0, 7, 15, 10, 17, 11], win: [0, 2, 14, 16, 1, 13], wall: [3, 4, 10, 8, 5], color: ['#3c4668', '#5a3c70', '#2c5c74', '#70788c', '#8a4058'], trim: ['#20263c', '#c8d0e0', '#e0489c'], light: ['#ffb45c', '#58e8ff', '#ff58c8', '#a078ff', '#fff0c8'] },
  { tall: 27, mass: [22, 27, 14, 2, 28, 1, 22], roof: [2, 6, 1, 8, 14], win: [5, 5, 10, 1, 4, 19], wall: [2, 1, 9, 2], color: ['#7c6c78', '#5c5468', '#948878', '#6a5a50', '#a09aa0'], trim: ['#3c3444', '#c0b090', '#2c3c50'], light: ['#ffb050', '#ff7040', '#8ac0ff', '#d070ff'] },
  { tall: 22, mass: [31, 14, 26, 7, 16, 10, 31], roof: [11, 0, 7, 6, 16], win: [0, 15, 3, 2, 18], wall: [4, 1, 3, 4], color: ['#8c5c48', '#6a5c58', '#a07850', '#54606a', '#7c4438'], trim: ['#3c3430', '#c88a3c', '#58483c'], light: ['#ff9c34', '#ffcf70', '#ff5c28', '#9cf0a0'] },
  { tall: 25, mass: [16, 19, 25, 6, 4, 21, 13], roof: [9, 3, 16, 13, 4], win: [3, 9, 17, 7, 13], wall: [11, 7, 11, 0], color: ['#58a08c', '#78b480', '#5c80a0', '#c8d8b8', '#9870b0'], trim: ['#e0f0d8', '#2c6858', '#f0a8c0'], light: ['#8cffc0', '#70e0ff', '#f8ff90', '#ff98e0'] },
  { tall: 24, mass: [17, 28, 1, 9, 12, 20, 22], roof: [3, 17, 12, 2, 8], win: [4, 0, 12, 1, 3], wall: [9, 2, 0, 2], color: ['#d8c4a0', '#c0a080', '#e8e0d0', '#a89078', '#c8b8c0'], trim: ['#f4ead0', '#b08838', '#70584c'], light: ['#ffe0a0', '#ffc068', '#fff6e0'] },
  { tall: 33, mass: [11, 12, 16, 25, 13, 3, 26], roof: [10, 7, 9, 13, 16], win: [14, 2, 13, 7, 9], wall: [4, 3, 5, 8], color: ['#7890ac', '#a8c0d0', '#586c90', '#d8e0e8', '#8c84b0'], trim: ['#e8f4ff', '#405878', '#f0c070'], light: ['#98f0ff', '#ffe4b0', '#b0a8ff', '#ffffff'] },
  { tall: 13, mass: [24, 24, 27, 17, 14, 8, 24], roof: [5, 6, 1, 12, 4], win: [0, 4, 0, 3, 12], wall: [12, 1, 0, 12, 6], color: ['#c87c58', '#e0b47c', '#a85848', '#f0dcb8', '#88a088', '#d09ca0'], trim: ['#5c3424', '#f4e8d0', '#40584c'], light: ['#ffcc80', '#ffb050', '#fff0b8'] },
  { tall: 27, mass: [30, 18, 3, 7, 20, 13, 30], roof: [1, 8, 13, 16, 2], win: [6, 8, 7, 19, 16, 18], wall: [13, 10, 5, 8], color: ['#7c5c9c', '#503c88', '#a878b8', '#385c98', '#c090a8'], trim: ['#281c48', '#f0c8ff', '#60e8ff'], light: ['#cc88ff', '#60e8ff', '#ff70b0', '#b8ff70'] },
  { tall: 15, mass: [17, 14, 10, 9, 27, 8, 17], roof: [4, 4, 3, 14, 6], win: [11, 4, 10, 19, 5], wall: [13, 5, 0, 2], color: ['#e0b070', '#c88858', '#f0d8a8', '#58a8a0', '#d87868'], trim: ['#1c8890', '#f8e8c0', '#b03848'], light: ['#ffcc60', '#ff7c98', '#60e0d0', '#ffa040'] },
  { tall: 19, mass: [25, 29, 31, 5, 16, 23, 29], roof: [0, 8, 7, 11, 16], win: [7, 3, 18, 2, 8], wall: [10, 4, 2, 3], color: ['#48586c', '#645c74', '#54706c', '#3c4454', '#806070'], trim: ['#1c2430', '#70ffd8', '#a080c0'], light: ['#78ffdc', '#b870ff', '#ff6080', '#e0ff70'] },
  { tall: 17, mass: [24, 17, 0, 28, 22, 1, 12], roof: [5, 1, 3, 12, 14], win: [4, 12, 5, 0, 10], wall: [0, 1, 9, 8], color: ['#e8b0a0', '#88b0b0', '#f0d8b0', '#b86858', '#a0b8d0'], trim: ['#fff4e0', '#386078', '#804838'], light: ['#ffd8a0', '#80e8f0', '#ffb070'] },
  { tall: 23, mass: [9, 10, 4, 16, 7, 21, 9], roof: [9, 9, 13, 3, 11], win: [9, 14, 4, 13, 3], wall: [0, 6, 7, 11], color: ['#b8c498', '#88a070', '#e0d8b8', '#709888', '#d0a890'], trim: ['#f0f4e0', '#587838', '#c87858'], light: ['#ccf088', '#ff9ccc', '#ffe8a0'] },
];
const HOLLOW = new Set([12, 13, 28, 14, 18]); // к центру этих зданий мост не крепим

// ---- строитель: копит вершины одного куска города ----
export class Builder {
  constructor(detail = true) { this.size = 4096; this.raw = new ArrayBuffer(this.size * STRIDE); this.views(); this.n = 0; this.detail = detail; this.at(0, 0, 0); this.mat = null; this.top = 0; }
  views() { this.f = new Float32Array(this.raw); this.b = new Uint8Array(this.raw); }
  at(x, y, z, yaw = 0) { this.o = [x, y, z, Math.cos(yaw), Math.sin(yaw)]; return this; }
  inside(x, y, z, yaw, run) { // вложенная система координат: дом на террасе, домик на мосту
    const p = this.o, [X, Y, Z] = this.place(x, y, z), a = Math.atan2(p[4], p[3]) + yaw; this.o = [X, Y, Z, Math.cos(a), Math.sin(a)]; const v = run(); this.o = p; return v;
  }
  place(x, y, z) { const o = this.o; return [o[0] + x * o[3] - z * o[4], o[1] + y, o[2] + x * o[4] + z * o[3]]; }
  paint(style, d, o = {}) { // материал здания: 14 стен, 20 форм окон, цвета и ещё три личных байта для шейдера
    const s = STYLES[style], any = d.yes(0.2) ? STYLES[d.i(12)] : s, shift = (c, k) => c.map(v => Math.max(0, Math.min(255, Math.round(v * (1 + k) + d.r(-12, 12)))));
    const win = any.win[d.i(any.win.length)], big = win === 14 || win === 2 ? 1.5 : win === 1 ? 0.6 : 1;
    this.mat = { wall: shift(rgb(d.of(s.color)), d.r(-0.2, 0.2)), trim: shift(rgb(d.of(s.trim)), d.r(-0.1, 0.1)), light: rgb(d.of(any.light)), win, W: d.r(0.75, 1.7) * big, fh: d.r(1.15, 2.2), seed: [d.i(256), d.i(256), any.wall[d.i(any.wall.length)]], ...o };
    return this;
  }
  v(p, u, w, kind) {
    if (this.n >= this.size) { const old = this.b; this.size *= 2; this.raw = new ArrayBuffer(this.size * STRIDE); this.views(); this.b.set(old); }
    const k = this.n * 10, q = this.n++ * STRIDE + 20, m = this.mat, g = this.place(p[0], p[1], p[2]); this.top = Math.max(this.top, g[1]);
    this.f[k] = g[0]; this.f[k + 1] = g[1]; this.f[k + 2] = g[2]; this.f[k + 3] = u; this.f[k + 4] = w;
    const b = this.b; b[q] = m.wall[0]; b[q + 1] = m.wall[1]; b[q + 2] = m.wall[2]; b[q + 3] = kind; b[q + 4] = m.trim[0]; b[q + 5] = m.trim[1]; b[q + 6] = m.trim[2]; b[q + 7] = m.win;
    b[q + 8] = m.light[0]; b[q + 9] = m.light[1]; b[q + 10] = m.light[2]; b[q + 11] = m.W * 60; b[q + 12] = m.seed[0]; b[q + 13] = m.seed[1]; b[q + 14] = m.seed[2]; b[q + 15] = m.fh * 60;
  }
  tri(a, b, c, kind, ua = [a[0], a[2]], ub = [b[0], b[2]], uc = [c[0], c[2]]) { this.v(a, ...ua, kind); this.v(b, ...ub, kind); this.v(c, ...uc, kind); }
  quad(a, b, c, d, kind, w = 1, h = 1, u0 = 0, v0 = 0) { this.tri(a, b, c, kind, [u0, v0], [u0 + w, v0], [u0 + w, v0 + h]); this.tri(a, c, d, kind, [u0, v0], [u0 + w, v0 + h], [u0, v0 + h]); }
  // Стены по плану и сечениям [y, sx, sz, поворот, dx, dz]. Окон на стене всегда целое число.
  extrude(plan, secs, kind = KIND.wall, { cap = true, capKind = KIND.roof, base = false } = {}) {
    if (!this.detail && plan.length >= 10 && !plan.sharp) plan = plan.filter((_, i) => i % 2 === 0); // вдали форма проще
    const m = this.mat, n = plan.length, ring = s => { const c = Math.cos(s[3] || 0), q = Math.sin(s[3] || 0); return plan.map(([x, z]) => { const X = x * s[1], Z = z * s[2]; return [(s[4] || 0) + X * c - Z * q, s[0], (s[5] || 0) + X * q + Z * c]; }); };
    const rings = secs.map(ring), smooth = n >= (this.detail ? 10 : 7) && n !== 8 && !plan.sharp, len = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), wide = secs.reduce((a, s, i) => (s[1] + s[2] > secs[a][1] + secs[a][2] ? i : a), 0);
    const edge = plan.map((_, i) => len(rings[wide][i], rings[wide][(i + 1) % n])), around = Math.max(3, Math.round(edge.reduce((a, b) => a + b, 0) / m.W));
    for (let j = 0; j < rings.length - 1; j++) {
      const lo = rings[j], hi = rings[j + 1], up = secs[j + 1][0] - secs[j][0], out = Math.max(Math.abs(secs[j + 1][1] - secs[j][1]), Math.abs(secs[j + 1][2] - secs[j][2]));
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n, flat = kind === KIND.wall && Math.abs(up) < out * 0.8, cells = smooth ? around / n : Math.round(edge[i] / m.W), thin = kind === KIND.wall && !smooth && cells < 1;
        const kk = flat ? KIND.roof : thin ? KIND.trim : kind, u = smooth ? i * around / n : 0, w = kind === KIND.wall ? Math.max(cells, thin ? 1 : smooth ? cells : 1) : edge[i];
        if (Math.abs(up) + out < 0.001) continue;
        this.tri(lo[i], lo[k], hi[k], kk, [u, secs[j][0] / m.fh], [u + w, secs[j][0] / m.fh], [u + w, secs[j + 1][0] / m.fh]);
        this.tri(lo[i], hi[k], hi[i], kk, [u, secs[j][0] / m.fh], [u + w, secs[j + 1][0] / m.fh], [u, secs[j + 1][0] / m.fh]);
      }
    }
    const lid = (r, s) => { if (s[1] < 0.06) return; const c = [s[4] || 0, s[0], s[5] || 0]; for (let i = 0; i < n; i++) this.tri(c, r[i], r[(i + 1) % n], capKind); };
    if (cap) lid(rings[rings.length - 1], secs[secs.length - 1]); if (base) lid(rings[0], secs[0]);
  }
  box(x, y, z, w, h, d, kind = KIND.trim, yaw = 0) { this.extrude(PLAN.box, [[y, w / 2, d / 2, yaw, x, z], [y + h, w / 2, d / 2, yaw, x, z]], kind, { capKind: kind === KIND.wall ? KIND.roof : kind, base: y > 0.5 }); }
  rod(a, b, r0, r1 = r0, kind = KIND.trim, n = 5) { // круглая балка между двумя точками
    if (!this.detail) { if (Math.max(r0, r1) < 0.09) return; n = 3; }
    const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d) || 1, e = d.map(v => v / l), up = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; let s = cr(e, up); const sl = Math.hypot(...s); s = s.map(v => v / sl); const t = cr(e, s);
    const at = (c, r, i) => c.map((v, k) => v + r * (s[k] * Math.cos(i * TAU / n) + t[k] * Math.sin(i * TAU / n)));
    for (let i = 0; i < n; i++) this.quad(at(a, r0, i), at(a, r0, i + 1), at(b, r1, i + 1), at(b, r1, i), kind, 1, l);
  }
  ball(x, y, z, rx, ry, kind = KIND.trim, n = 8, from = 0) { // from=0 целый шар, 0.5 купол
    if (!this.detail) { if (rx < 0.35) return; n = Math.min(n, 7); } const k = this.detail ? (from ? 4 : n < 7 ? 3 : 6) : 3, secs = []; for (let i = 0; i <= k; i++) { const a = -Math.PI / 2 + Math.PI * (from + (1 - from) * i / k); secs.push([y + Math.sin(a) * ry, Math.max(0.03, Math.cos(a) * rx), Math.max(0.03, Math.cos(a) * rx), 0, x, z]); }
    this.extrude(PLAN.round(n), secs, kind, { cap: false });
  }
}

// ---- планы: вид дома сверху ----
const poly = (n, f = () => 1, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + i * TAU / n, r = f(i, a); return [Math.cos(a) * r, Math.sin(a) * r]; });
const sharp = p => Object.assign(p, { sharp: true });
export const PLAN = {
  box: [[-1, -1], [1, -1], [1, 1], [-1, 1]], slab: [[-1, -0.58], [1, -0.58], [1, 0.58], [-1, 0.58]], round: n => poly(n),
  list: [[[-1, -1], [1, -1], [1, 1], [-1, 1]], [[-1, -0.62], [1, -0.62], [1, 0.62], [-1, 0.62]], poly(6), poly(8, undefined, Math.PI / 8), poly(14), poly(3, () => 1.1, 0.5), poly(5),
    sharp([[-0.45, -1], [0.45, -1], [0.45, -0.45], [1, -0.45], [1, 0.45], [0.45, 0.45], [0.45, 1], [-0.45, 1], [-0.45, 0.45], [-1, 0.45], [-1, -0.45], [-0.45, -0.45]]), // крест
    sharp(poly(10, i => (i % 2 ? 0.62 : 1.05))), sharp(poly(16, i => (i % 2 ? 0.76 : 1.04))), poly(18, (i, a) => 0.82 + 0.2 * Math.cos(a * 3)), poly(20, (i, a) => 0.84 + 0.16 * Math.cos(a * 5)),
    poly(16, (i, a) => Math.min(1.15, 0.92 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))))), // квадрат с круглыми углами
    [[-0.6, -1], [0.6, -1], [1, -0.6], [1, 0.6], [0.6, 1], [-0.6, 1], [-1, 0.6], [-1, -0.6]], poly(14, (i, a) => 1 - 0.45 * Math.abs(Math.sin(a)))], // со срезанными углами, линза
};
const snap = (y, f) => Math.max(1, Math.round(y / f)) * f;

// ---- 18 крыш ----
function roof(b, kind, r, y, d, plan = PLAN.box) {
  const K = KIND, big = b.detail;
  if (kind === 0) { b.extrude(plan, [[y, r * 1.03, r * 1.03], [y + 0.35, r * 1.03, r * 1.03]], K.trim); if (big) for (let i = 0; i < 3; i++) b.box(d.r(-0.5, 0.5) * r, y + 0.3, d.r(-0.5, 0.5) * r, r * d.r(0.2, 0.4), d.r(0.4, 1), r * 0.3, K.metal); return 0.5; }
  if (kind === 1) { b.extrude(plan, [[y, r * 1.1, r * 1.1], [y + r * d.r(0.6, 1.5), 0.04, 0.04]], K.roof); return 0; }
  if (kind === 2) { const h = r * d.r(2.2, 4); b.extrude(plan, [[y, r, r], [y + h * 0.12, r * 0.6, r * 0.6], [y + h, 0.03, 0.03]], K.roof); if (big) b.ball(0, y + h, 0, 0.12, 0.2, K.neon, 5); return 0; }
  if (kind === 3) { b.extrude(PLAN.round(12), [[y, r * 0.86, r * 0.86], [y + r * 0.25, r * 0.86, r * 0.86]], K.trim, { cap: false }); b.ball(0, y + r * 0.25, 0, r * 0.84, r * d.r(0.7, 1), d.yes(0.4) ? K.glass : K.roof, 12, 0.5); b.rod([0, y + r, 0], [0, y + r * 1.8, 0], 0.07, 0.02, K.metal); return 0; }
  if (kind === 4) { b.extrude(PLAN.round(12), [[y, r * 0.6, r * 0.6], [y + r * 0.3, r * 0.62, r * 0.62], [y + r * 0.75, r * 0.95, r * 0.95], [y + r * 1.15, r * 0.8, r * 0.8], [y + r * 1.6, r * 0.28, r * 0.28], [y + r * 2.2, 0.03, 0.03]], K.roof); if (big) b.ball(0, y + r * 2.25, 0, 0.1, 0.16, K.neon, 5); return 0; }
  if (kind === 5) { const h = r * d.r(0.8, 1.6), e = r * 1.12, A = [-e, y, -e], B = [e, y, -e], C = [e, y, e], D = [-e, y, e], M = [0, y + h, -e], N = [0, y + h, e]; b.quad(D, A, M, N, K.roof, e * 2, h * 1.4); b.quad(B, C, N, M, K.roof, e * 2, h * 1.4); b.tri(A, B, M, K.trim); b.tri(C, D, N, K.trim); if (big) b.box(r * 0.5, y, r * 0.4, 0.4, h * 1.1, 0.4, K.trim); return 0; }
  if (kind === 6) { b.extrude(PLAN.round(9), [[y, r * 1.15, r * 1.15], [y + r * d.r(1.6, 2.8), 0.03, 0.03]], K.roof); return 0; }
  if (kind === 7) { b.box(0, y, 0, r, 0.7, r, K.metal); const h = r * d.r(1.5, 3.5); b.rod([0, y + 0.6, 0], [0, y + h, 0], 0.12, 0.03, K.metal); b.ball(0, y + h, 0, 0.14, 0.14, K.neon, 5); if (big) for (let i = 1; i < 4; i++) b.rod([-0.5 / i, y + h * i / 4, 0], [0.5 / i, y + h * i / 4, 0], 0.04, 0.04, K.metal, 3); return 0; }
  if (kind === 8) { const n = big ? 8 : 4; b.extrude(plan, [[y, r, r], [y + 0.3, r * 1.08, r * 1.08], [y + 0.5, r * 1.08, r * 1.08]], K.trim); for (let i = 0; i < n; i++) { const a = i * TAU / n; b.rod([Math.cos(a) * r * 0.85, y + 0.3, Math.sin(a) * r * 0.85], [Math.cos(a) * r * 0.95, y + r * (i % 2 ? 1 : 1.6), Math.sin(a) * r * 0.95], r * 0.1, 0.02, K.trim, 4); } return 0; }
  if (kind === 9) { b.extrude(plan, [[y, r * 1.05, r * 1.05], [y + 0.3, r * 1.05, r * 1.05]], K.trim, { capKind: K.green }); for (let i = 0; i < (big ? 7 : 2); i++) b.ball(d.r(-0.65, 0.65) * r, y + 0.5, d.r(-0.65, 0.65) * r, r * d.r(0.15, 0.32), r * d.r(0.2, 0.5), K.green, 6); return 0.4; }
  if (kind === 10) { b.extrude(PLAN.round(14), [[y, r * 0.4, r * 0.4], [y + 0.7, r * 1.25, r * 1.25], [y + 0.9, r * 1.25, r * 1.25]], K.metal); b.extrude(PLAN.round(14), [[y + 0.91, r * 1.27, r * 1.27], [y + 1, r * 1.27, r * 1.27]], K.neon, { cap: false }); return 1; }
  if (kind === 11) { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.rod([x * r * 0.45, y, z * r * 0.45], [x * r * 0.35, y + r * 0.6, z * r * 0.35], 0.06, 0.06, K.metal, 4); b.extrude(PLAN.round(10), [[y + r * 0.6, r * 0.55, r * 0.55], [y + r * 1.3, r * 0.55, r * 0.55], [y + r * 1.65, 0.04, 0.04]], K.roof); return 0; }
  if (kind === 12) { const s = r * 0.62, h = s * 2.2; b.box(0, y, 0, s * 2, h, s * 2, K.trim); for (const q of [0, 1, 2, 3]) b.inside(0, y + h * 0.55, 0, q * Math.PI / 2, () => b.quad([-s * 0.75, -s * 0.75, s * 1.03], [s * 0.75, -s * 0.75, s * 1.03], [s * 0.75, s * 0.75, s * 1.03], [-s * 0.75, s * 0.75, s * 1.03], K.clock)); b.extrude(PLAN.box, [[y + h, s * 1.2, s * 1.2], [y + h + s * 2, 0.03, 0.03]], K.roof); return 0; }
  if (kind === 13) { b.extrude(plan, [[y, r, r], [y + r * d.r(0.7, 1.6), 0.05, 0.05]], K.glass); return 0; }
  if (kind === 14) { b.extrude(plan, [[y, r, r], [y + 0.3, r * 1.12, r * 1.12], [y + 0.8, r * 1.12, r * 1.12]], K.trim); const n = big ? 10 : 4; for (let i = 0; i < n; i++) { const a = i * TAU / n; b.box(Math.cos(a) * r, y + 0.75, Math.sin(a) * r, r * 0.26, 0.6, r * 0.26, K.trim, a); } return 0.8; }
  if (kind === 15) { b.extrude(plan, [[y, r, r], [y + 0.3, r, r]], K.trim); const a = d.i(4) * Math.PI / 2, h = r * d.r(0.8, 1.4); b.inside(0, y + 0.3, 0, a, () => { for (const x of [-0.7, 0.7]) b.rod([x * r, 0, 0], [x * r, 0.8, 0], 0.08, 0.08, K.metal, 4); b.box(0, 0.6, 0, r * 1.9, h, 0.2, K.metal); for (const z of [-0.12, 0.12]) b.quad([-r * 0.9 * Math.sign(z), 0.7, z], [r * 0.9 * Math.sign(z), 0.7, z], [r * 0.9 * Math.sign(z), 0.5 + h, z], [-r * 0.9 * Math.sign(z), 0.5 + h, z], K.screen); }); return 0; }
  if (kind === 16) { b.extrude(plan, [[y, r, r], [y + 0.4, r * 0.9, r * 0.9]], K.trim); const n = big ? 7 : 4; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const at = k => [s * r * (0.75 - 0.75 * Math.pow(k, 2.2) + 0.35 * Math.sin(k * 3)), y + r * 2.1 * k, 0]; b.rod(at(i / n), at((i + 1) / n), r * 0.2 * (1 - i / n) + 0.03, r * 0.2 * (1 - (i + 1) / n) + 0.02, K.trim, 5); } return 0; }
  let s = r; for (let i = 0; i < 4; i++) { b.extrude(plan, [[y + i * r * 0.35, s, s], [y + (i + 1) * r * 0.35, s, s]], i % 2 ? K.neon : K.trim, { capKind: K.roof }); s *= 0.72; } b.rod([0, y + r * 1.4, 0], [0, y + r * 2.6, 0], 0.12, 0.02, K.metal); return 0;
}

// ---- арка любого профиля: 0 круглая, 1 стрельчатая, 2 пологая, 3 подкова, 4 парабола, 5 трёхлистная ----
function archCurve(type, k) { // k 0…1 слева направо, ответ [x −1…1, y 0…1]
  const a = Math.PI * (1 - k), x = Math.cos(a), s = Math.sin(a);
  if (type === 1) return [x, Math.pow(1 - Math.abs(x), 0.62)]; if (type === 2) return [x, s * 0.45]; if (type === 3) return [x * (1 - 0.18 * Math.cos(Math.abs(x) * Math.PI)) * 0.9, s];
  if (type === 4) return [1 - 2 * (1 - k), 1 - Math.pow(2 * k - 1, 2)]; if (type === 5) return [x, s * (0.82 + 0.18 * Math.abs(Math.cos(a * 1.5)))]; return [x, s];
}
// Пролёт: столбы, арка с толщиной и стена над ней до настила. Начало в (0,0), вдоль x.
export function archBay(b, w, h, deep, type, kind = KIND.trim, pier = 0.16, y0 = 0) {
  const n = b.detail ? 7 : 3, half = w / 2 * (1 - pier), rise = Math.min(half * (type === 2 ? 0.9 : type === 1 ? 1.35 : 1), h * 0.6), foot = Math.max(0, h * 0.94 - rise * (type === 2 ? 0.45 : 1)), D = deep / 2;
  for (const s of [-1, 1]) { const x = s * (w / 2 + half) / 2; b.box(x, y0, 0, w / 2 - half, h, deep, kind); }
  const P = i => { const c = archCurve(type, i / n); return [c[0] * half, y0 + foot + c[1] * rise]; };
  for (let i = 0; i < n; i++) { const p = P(i), q = P(i + 1), T = y0 + h; for (const z of [-D, D]) b.quad([p[0], p[1], z], [q[0], q[1], z], [q[0], T, z], [p[0], T, z], kind, 1, 1); b.quad([p[0], p[1], -D], [q[0], q[1], -D], [q[0], q[1], D], [p[0], p[1], D], kind); }
}

// ---- 32 объёма. R — полуширина участка, H — высота ----
export function building(b, style, d, R, H, mass = null) {
  const K = KIND, s = STYLES[style], q = d.yes(0.2) ? STYLES[d.i(12)] : s; if (mass === null) mass = d.of(s.mass);
  const f = b.mat.fh, plan = d.of(PLAN.list), topRoof = d.of(q.roof), big = b.detail, S = y => snap(y, f); H = S(H);
  let top = H, flat = R * 0.6, r = R;
  const finish = (rr, y, pl = plan) => { const up = roof(b, topRoof, rr, y, d, pl); top = y + up; flat = up ? rr * 0.75 : 0; };
  const hat = (x, z, rr, y, kind = topRoof) => b.inside(x, 0, z, 0, () => roof(b, kind, rr, y, d, PLAN.round(8)));
  const ext = (secs, pl = plan, kind = K.wall, o) => b.extrude(pl, secs, kind, o);
  switch (mass) {
    case 0: ext([[0, R, R], [H, R, R]], plan, K.wall, { cap: false }); finish(R, H); break;
    case 1: { const n = 3 + d.i(3), k = d.r(0.7, 0.86); let y = 0; for (let i = 0; i < n; i++) { const e = i === n - 1 ? H : S(H * (1 - Math.pow(0.5, i + 1)) + f); if (e <= y) continue; ext([[y, r, r], [e, r, r], [e + 0.2, r * 1.04, r * 1.04], [e + 0.35, r * 1.04, r * 1.04]]); y = e; if (i < n - 1) r *= k; } finish(r * 0.95, H + 0.35); break; }
    case 2: { const k = d.r(0.35, 0.7); ext([[0, R, R], [H, R * k, R * k]], plan, K.wall, { cap: false }); finish(R * k, H); break; }
    case 3: { const tw = d.r(0.8, 3.4) * (d.yes(0.5) ? 1 : -1), n = big ? 14 : 6, k = d.r(0.55, 1); ext(Array.from({ length: n + 1 }, (_, i) => [H * i / n, R * 0.92 * (1 + (k - 1) * i / n), R * 0.92 * (1 + (k - 1) * i / n), tw * i / n])); b.inside(0, 0, 0, tw, () => finish(R * 0.9 * k, H)); break; }
    case 4: { const n = big ? 12 : 6, w = d.r(0.25, 0.45); ext(Array.from({ length: n + 1 }, (_, i) => { const k = R * (1 - w + w * Math.sin(Math.PI * (0.12 + 0.82 * i / n))); return [H * i / n, k, k]; }), PLAN.round(14)); finish(R * (1 - w), H, PLAN.round(12)); break; }
    case 5: { const n = big ? 12 : 6; ext(Array.from({ length: n + 1 }, (_, i) => { const k = R * (0.5 + 0.5 * Math.pow(Math.abs(2 * i / n - 0.95), 1.5)); return [H * i / n, k, k, i * 0.05]; }), PLAN.round(14)); finish(R * 0.95, H, PLAN.round(12)); break; }
    case 6: { const n = big ? 18 : 8, w = d.r(2, 4), a = d.r(0.1, 0.22); ext(Array.from({ length: n + 1 }, (_, i) => { const k = R * (0.8 - 0.25 * i / n + a * Math.sin(i / n * w * TAU)); return [H * i / n, k, k, i / n, R * 0.14 * Math.sin(i / n * 5), 0]; }), PLAN.list[10 + d.i(2)]); finish(R * 0.5, H, PLAN.round(10)); break; }
    case 7: { let y = 0; const n = 4 + d.i(4); for (let i = 0; i < n; i++) { const h = S(H / n * d.r(0.7, 1.3)), w = R * d.r(0.55, 0.88), z = R * d.r(0.55, 0.88); ext([[y, w, z, 0, d.r(-1, 1) * (R - w), d.r(-1, 1) * (R - z)], [y + h, w, z, 0, 0, 0]].map((t, j, l) => [t[0], t[1], t[2], 0, l[0][4], l[0][5]]), PLAN.box, K.wall, { base: i > 0, capKind: d.yes(0.4) ? K.green : K.roof }); y += h; } finish(R * 0.45, y, PLAN.box); break; }
    case 8: { const n = 3 + d.i(5), h = S(H / n); for (let i = 0; i < n; i++) { r = R * 0.72 * (1 - i / n * 0.55); const y = i * h; ext([[y, r, r], [y + h * 0.78, r, r]], plan, K.wall, { cap: false }); ext([[y + h * 0.72, r * 1.5, r * 1.5], [y + h * 0.82, r * 1.15, r * 1.15], [y + h, r * 0.8, r * 0.8]], plan, K.roof); } top = n * h; b.rod([0, top, 0], [0, top + R * 1.4, 0], r * 0.2, 0.02, K.metal); flat = 0; break; }
    case 9: { const n = 4 + d.i(4), h = S(H / n); for (let i = 0; i < n; i++) { r = R * (1 - i / n * 0.85); ext([[i * h, r * 0.94, r * 0.94], [i * h + h, r * 0.94, r * 0.94], [i * h + h, r, r], [i * h + h + 0.3, r, r]], plan, K.wall, { capKind: K.green }); if (big && i < n - 1) for (let j = 0; j < 6; j++) { const a = j * TAU / 6 + i; b.ball(Math.cos(a) * r * 0.85, i * h + h + 0.4, Math.sin(a) * r * 0.85, R * 0.1, R * 0.16, K.green, 5); } } finish(R * 0.14, n * h + 0.3); break; }
    case 10: { // башня со спиральной дорогой
      const k = d.r(0.3, 0.5), n = big ? 60 : 20, turns = d.r(3, 6); ext([[0, R * 0.85, R * 0.85], [H, R * k, R * k]], PLAN.round(14)); const at = (i, o) => { const u = i / n, a = u * turns * TAU, w = R * (0.85 + (k - 0.85) * u) * 0.98 + o; return [Math.cos(a) * w, u * H * 0.96, Math.sin(a) * w]; }, w = R * 0.22;
      for (let i = 0; i < n; i++) { const A = at(i, 0), B = at(i + 1, 0), C = at(i + 1, w), D = at(i, w), up = (p, y) => [p[0], p[1] + y, p[2]]; b.quad(A, B, C, D, K.trim); b.quad(up(D, -0.25), up(C, -0.25), up(C, 0.4), up(D, 0.4), K.trim, 1, 0.6); b.quad(up(A, -0.5), up(B, -0.5), up(C, -0.25), up(D, -0.25), K.trim); }
      finish(R * k, H, PLAN.round(10)); break; }
    case 11: { const w = R * 0.42, n = 1 + d.i(3), h2 = S(H * d.r(0.7, 1)); for (const [x, h] of [[-R * 0.56, H], [R * 0.56, h2]]) { ext([[0, w, w * 1.3, 0, x], [h, w * 0.8, w, 0, x]], plan, K.wall, { cap: false }); hat(x, 0, w * 0.85, h); } for (let i = 1; i <= n; i++) connector(b, [-R * 0.56, h2 * i / (n + 1), 0], [R * 0.56, h2 * i / (n + 1), 0], d, d.i(8), R * 0.3); top = H; flat = 0; break; }
    case 12: { const leg = R * 0.3, y = S(H * 0.62); for (const x of [-R * 0.7, R * 0.7]) ext([[0, leg, R * 0.7, 0, x], [y, leg, R * 0.7, 0, x]], PLAN.box, K.wall, { cap: false }); ext([[y, R, R * 0.75], [H, R, R * 0.75]], PLAN.box, K.wall, { cap: false, base: true }); b.inside(0, y - R * 0.95, 0, 0, () => archBay(b, R * 0.82, R * 0.95, R * 1.36, d.i(6), K.trim, 0.04)); finish(R * 0.74, H, PLAN.box); break; }
    case 13: { // дом-кольцо
      const n = big ? 22 : 12, rr = Math.min(H * 0.42, R * 1.5), cy = rr + R * 0.3, w = R * 0.26, dz = R * 0.45, at = (i, o) => { const a = i * TAU / n - Math.PI / 2; return [Math.cos(a) * (rr + o) * Math.min(1, R * 1.05 / (rr + w)), cy + Math.sin(a) * (rr + o)]; };
      for (let i = 0; i < n; i++) { const a = at(i, -w), c = at(i + 1, -w), e = at(i + 1, w), g = at(i, w); for (const z of [-dz, dz]) b.quad([a[0], a[1], z], [c[0], c[1], z], [e[0], e[1], z], [g[0], g[1], z], K.wall, 1, 1, i, 0); b.quad([g[0], g[1], -dz], [e[0], e[1], -dz], [e[0], e[1], dz], [g[0], g[1], dz], K.glass); b.quad([a[0], a[1], -dz], [c[0], c[1], -dz], [c[0], c[1], dz], [a[0], a[1], dz], K.trim); if (i % 2) b.box((a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 0.1, 0, 0.2, 0.2, dz * 2.05, K.neon); }
      b.box(0, 0, 0, R * 1.5, R * 0.5, R * 1.3, K.trim); top = cy + rr + w; flat = 0; break; }
    case 14: { const n = 4 + d.i(5); top = 0; for (let i = 0; i < n; i++) { const a = i * 2.4, o = i ? R * 0.58 : 0, w = R * d.r(0.24, 0.42), h = S(H * (i ? d.r(0.4, 0.85) : 1)); ext([[0, w, w, 0, Math.cos(a) * o, Math.sin(a) * o], [h, w, w, 0, Math.cos(a) * o, Math.sin(a) * o]], PLAN.round(10), K.wall, { cap: false }); hat(Math.cos(a) * o, Math.sin(a) * o, w, h); top = Math.max(top, h); } flat = 0; break; }
    case 15: { const p = S(H * 0.16); ext([[0, R, R], [p, R, R]], PLAN.box, K.wall, { capKind: K.green }); ext([[p, R * 0.62, R * 0.62], [H, R * 0.58, R * 0.58]], plan, K.wall, { cap: false }); finish(R * 0.58, H); break; }
    case 16: { // дом-дерево: ствол и диски
      b.extrude(PLAN.round(10), [[0, R * 0.5, R * 0.5], [H * 0.15, R * 0.22, R * 0.22], [H, R * 0.16, R * 0.16]], K.trim); const n = 3 + d.i(4); for (let i = 0; i < n; i++) { const y = H * (0.28 + 0.66 * i / n), w = R * d.r(0.6, 1) * (1 - i / n * 0.35), h = Math.max(f, H / n * 0.45), x = d.r(-0.2, 0.2) * R; ext([[y - h * 0.5, w * 0.3, w * 0.3, 0, x], [y, w, w, 0, x], [y + h, w, w, 0, x], [y + h * 1.4, w * 0.6, w * 0.6, 0, x]], PLAN.round(12), K.wall, { capKind: K.green }); } finish(R * 0.3, H, PLAN.round(8)); break; }
    case 17: { const h = S(H * 0.45); ext([[0, R, R], [h, R, R], [h + 0.3, R * 1.06, R * 1.06], [h + 0.6, R * 1.06, R * 1.06]], PLAN.list[d.of([0, 3, 12])]); const w = R * 0.7, h2 = h + S(H * 0.2); ext([[h + 0.6, w, w], [h2 + 0.6, w, w]], PLAN.round(14), K.wall, { cap: false }); b.ball(0, h2 + 0.6, 0, w * 1.05, w * d.r(0.9, 1.3), d.yes(0.25) ? K.glass : K.roof, 14, 0.5); top = h2 + w * 1.2; b.rod([0, top, 0], [0, top + w, 0], 0.12, 0.02, K.metal); if (big) for (const x of [-1, 1]) for (const z of [-1, 1]) b.inside(x * R * 0.85, h + 0.6, z * R * 0.85, 0, () => roof(b, d.of([4, 6, 3]), R * 0.2, 0, d)); flat = 0; break; }
    case 18: { const n = 4 + d.i(4); for (let i = 0; i < n; i++) { const a = i * 2.4 + d.n(), o = i ? R * 0.42 : 0, h = H * (i ? d.r(0.35, 0.8) : 1), w = R * d.r(0.28, 0.45), x = Math.cos(a), z = Math.sin(a); b.extrude(PLAN.list[d.of([2, 6, 5])], [[0, w, w, a, x * o, z * o], [h * 0.78, w * 0.85, w * 0.85, a, x * (o + h * 0.05), z * (o + h * 0.05)], [h, 0.04, 0.04, a, x * (o + h * 0.07), z * (o + h * 0.07)]], i % 2 ? K.glass : K.wall); } flat = 0; break; }
    case 19: { const n = 3 + d.i(3); let y = 0; for (let i = 0; i < n; i++) { const w = R * (0.95 - i * 0.16), h = w * d.r(0.75, 1.1); ext(Array.from({ length: 9 }, (_, k) => { const a = -1.25 + 2.5 * k / 8; return [y + h * (1 + Math.sin(a)), w * Math.cos(a), w * Math.cos(a)]; }), PLAN.round(14)); y += h * 1.85; } top = y; finish(R * 0.2, y, PLAN.round(8)); break; }
    case 20: { const g = d.yes(0.5) ? K.glass : K.wall, h = Math.min(H, R * 3); b.extrude(PLAN.box, [[0, R, R], [h, 0.05, 0.05]], g); if (big) for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.rod([x * R, 0, z * R], [0, h, 0], 0.14, 0.05, K.neon, 4); top = h; flat = 0; break; }
    case 21: { const n = big ? 14 : 7, lean = d.r(0.15, 0.35); ext(Array.from({ length: n + 1 }, (_, i) => { const k = i / n, w = R * Math.cos(k * 1.35) * 0.9 + 0.1; return [H * k, w, R * (0.55 - 0.3 * k), 0, R * lean * Math.sin(k * 2.6)]; }), PLAN.list[14]); top = H; flat = 0; break; }
    case 22: { // собор
      const h = S(H * 0.42), w = R * 0.5; ext([[0, w, R * 0.95], [h, w, R * 0.95]], PLAN.box, K.wall, { cap: false }); b.inside(0, h, 0, 0, () => { const u = w * 1.8, e = R; b.quad([-w * 1.1, 0, e], [-w * 1.1, 0, -e], [0, u, -e], [0, u, e], K.roof, R * 2, u); b.quad([w * 1.1, 0, -e], [w * 1.1, 0, e], [0, u, e], [0, u, -e], K.roof, R * 2, u); for (const z of [-e, e]) b.tri([-w, 0, z], [w, 0, z], [0, u, z], K.trim); });
      for (const x of [-1, 1]) { ext([[0, R * 0.24, R * 0.24, 0, x * R * 0.62, R * 0.7], [S(H * 0.7), R * 0.22, R * 0.22, 0, x * R * 0.62, R * 0.7]], PLAN.list[3], K.wall, { cap: false }); hat(x * R * 0.62, R * 0.7, R * 0.24, S(H * 0.7), 2); if (big) for (let i = 0; i < 4; i++) { const z = -R * 0.8 + i * R * 0.4; b.rod([x * R * 0.95, 0, z], [x * R * 0.95, h * 0.7, z], 0.16, 0.12, K.trim, 4); b.rod([x * R * 0.95, h * 0.65, z], [x * w, h * 0.95, z], 0.1, 0.1, K.trim, 4); } }
      hat(0, -R * 0.2, R * 0.24, h + w * 1.4, 2); if (big) b.quad([-w * 0.6, h * 0.5, R * 0.98], [w * 0.6, h * 0.5, R * 0.98], [w * 0.6, h * 0.5 + w * 1.2, R * 0.98], [-w * 0.6, h * 0.5 + w * 1.2, R * 0.98], K.clock); top = H; flat = 0; break; }
    case 23: { ext([[0, R * 0.42, R * 0.42], [H, R * 0.42, R * 0.42]], PLAN.box, K.metal); const n = big ? Math.min(34, Math.round(H * 1.1)) : 10; for (let i = 0; i < n; i++) { const a = d.i(4) * Math.PI / 2, y = (0.04 + 0.9 * i / n) * H, w = R * d.r(0.26, 0.42), o = R * 0.95 - w; b.inside(0, y, 0, a, () => b.box(o, 0, d.r(-0.3, 0.3) * R, w * 2, f * d.r(0.9, 1.4), w * 1.9, K.wall)); } finish(R * 0.42, H, PLAN.box); break; }
    case 24: { const h = S(Math.max(f * 2, H * 0.6)); let y = 0, n = 0; r = R * 0.78; while (y < h - 0.1) { ext([[y, r, r], [y + f, r, r]], PLAN.box, K.wall, { base: n > 0, cap: false }); b.box(0, y + f - 0.12, 0, r * 2.06, 0.2, r * 2.06, K.trim); y += f; r = Math.min(R, r * 1.05); n++; if (n > 9) break; } roof(b, d.of([5, 5, 1, 12]), r, y + 0.08, d, PLAN.box); top = y + r * 0.6; flat = 0; break; }
    case 25: { const k = d.r(0.25, 0.4), y = S(H * 0.45); ext([[0, R * 0.6, R * 0.6], [H * 0.1, R * k, R * k], [y, R * k, R * k], [y + H * 0.12, R, R], [H, R, R]], d.of([PLAN.round(14), plan])); finish(R * 0.9, H); break; }
    case 26: { // стеклянное тело в сетке балок
      const p = PLAN.round(8), k = d.r(0.5, 0.9), n = Math.max(2, Math.round(H / R / 1.3)); b.extrude(p, [[0, R * 0.86, R * 0.86], [H, R * 0.86 * k, R * 0.86 * k]], K.wall, { cap: false }); const at = (i, j) => { const u = j / n, w = R * 0.98 * (1 + (k - 1) * u), a = (i + (j % 2) * 0.5) * TAU / 8; return [Math.cos(a) * w, u * H, Math.sin(a) * w]; }; if (big) for (let j = 0; j < n; j++) for (let i = 0; i < 8; i++) { b.rod(at(i, j), at(i, j + 1), 0.11, 0.11, K.trim, 4); b.rod(at(i, j), at(i + (j % 2 ? 1 : -1), j + 1), 0.11, 0.11, K.trim, 4); } finish(R * 0.86 * k, H, p); break; }
    case 27: { const h = S(H * 0.5); ext([[0, R * 0.8, R * 0.8], [h, R * 0.8, R * 0.8]], PLAN.box, K.wall, { cap: false }); roof(b, 14, R * 0.8, h, d, PLAN.box); for (const x of [-1, 1]) for (const z of [-1, 1]) { const t = S(H * d.r(0.55, 0.8)); ext([[0, R * 0.26, R * 0.26, 0, x * R * 0.74, z * R * 0.74], [t, R * 0.22, R * 0.22, 0, x * R * 0.74, z * R * 0.74]], PLAN.round(10), K.wall, { cap: false }); hat(x * R * 0.74, z * R * 0.74, R * 0.25, t, d.of([6, 14, 4])); } ext([[h, R * 0.36, R * 0.36], [H, R * 0.34, R * 0.34]], plan, K.wall, { cap: false }); finish(R * 0.36, H); break; }
    case 28: { const p = PLAN.round(14), n = big ? 12 : 6, h = Math.min(H, R * 3); ext([[0, R, R], [0.6, R, R]], p, K.trim); b.extrude(p, [[0.6, R * 0.55, R * 0.55], [h * 0.6, R * 0.55, R * 0.55]]); for (let i = 0; i < n; i++) { const a = i * TAU / n; b.rod([Math.cos(a) * R * 0.85, 0.6, Math.sin(a) * R * 0.85], [Math.cos(a) * R * 0.85, h * 0.6, Math.sin(a) * R * 0.85], R * 0.08, R * 0.065, K.trim, 6); } ext([[h * 0.6, R * 0.98, R * 0.98], [h * 0.68, R * 0.98, R * 0.98]], p, K.trim, { base: true }); roof(b, d.of([3, 6, 4]), R * 0.95, h * 0.68, d); top = h; flat = 0; break; }
    case 29: { // скала, в которой вырублены дома
      const n = 9, p = poly(13, () => d.r(0.75, 1.08)); ext(Array.from({ length: n }, (_, i) => { const k = i / (n - 1), w = R * (1 - k * 0.72) * d.r(0.86, 1.05); return [H * k, w, w, d.r(-0.15, 0.15), d.r(-0.1, 0.1) * R, d.r(-0.1, 0.1) * R]; }), p, K.wall, { capKind: K.green }); if (big) for (let i = 0; i < 7; i++) { const a = d.r(0, TAU), y = d.r(0.1, 0.7) * H, o = R * (1 - y / H * 0.72) * 0.85; b.inside(Math.cos(a) * o, y, Math.sin(a) * o, d.i(4) * Math.PI / 2, () => { b.box(0, 0, 0, R * 0.4, f * 1.4, R * 0.4, K.wall); roof(b, d.of([1, 6, 3]), R * 0.2, f * 1.4, d); }); } top = H; flat = 0; break; }
    case 30: { // кубы растут из кубов
      const grow = (x, y, z, w, deep) => { b.box(x, y, z, w * 2, w * 2, w * 2, K.wall, deep * 0.3); if (w < R * 0.14 || deep > (big ? 3 : 1)) return; grow(x, y + w * 2, z, w * 0.72, deep + 1); if (d.yes(0.8)) { const a = d.i(4) * Math.PI / 2; grow(x + Math.cos(a) * w * 1.1, y + w * d.r(0.6, 1.4), z + Math.sin(a) * w * 1.1, w * 0.42, deep + 1); } }; const base = S(Math.max(f, H - R * 4)); ext([[0, R * 0.7, R * 0.7], [base, R * 0.7, R * 0.7]], PLAN.box); grow(0, base, 0, R * 0.6, 0); top = base + R * 3.6; flat = 0; break; }
    default: { const h = S(H * 0.4), n = 3; ext([[0, R, R * 0.9], [h, R, R * 0.9]], PLAN.box, K.wall, { cap: false }); for (let i = 0; i < n; i++) { const a = -R + i * R * 2 / n, e = a + R * 2 / n, z = R * 0.9, u = h + R * 0.45; b.quad([a, h, z], [a, h, -z], [a, u, -z], [a, u, z], K.glass); b.quad([a, u, z], [a, u, -z], [e, h, -z], [e, h, z], K.roof, 3, 3); for (const s of [-z, z]) b.tri([a, h, s], [e, h, s], [a, u, s], K.trim); } for (let i = 0; i < 1 + d.i(3); i++) { const x = R * (-0.6 + i * 0.6), t = H * d.r(0.75, 1.1); b.rod([x, 0, -R * 0.55], [x, t, -R * 0.55], R * 0.16, R * 0.1, K.trim, 9); b.extrude(PLAN.round(9), [[t * 0.9, R * 0.16, R * 0.16, 0, x, -R * 0.55], [t * 0.93, R * 0.16, R * 0.16, 0, x, -R * 0.55]], K.neon, { cap: false }); } top = H; flat = 0; }
  }
  return { top, flat };
}
// Вывески, экраны, флаги, балконы. Каждая начинается внутри стены, поэтому ничего не висит в воздухе.
export function dress(b, d, R, H) {
  if (!b.detail) return; const K = KIND;
  for (let i = 0; i < 3; i++) if (d.yes(0.5)) {
    const a = d.i(4) * Math.PI / 2, y = d.r(3.2, Math.max(3.6, Math.min(H * 0.5, 11))), t = d.i(4);
    b.inside(0, y, 0, a, () => {
      if (t === 0) { const h = d.r(1.6, 4); b.rod([R * 0.5, h * 0.8, 0], [R + 0.7, h * 0.8, 0], 0.05, 0.05, K.metal, 3); b.box(R + 0.45, 0, 0, 0.7, h, 0.16, K.screen); }
      if (t === 1) { b.rod([R * 0.5, 2, 0], [R + 1, 2.2, 0], 0.05, 0.04, K.metal, 3); const w = 0.8; b.quad([R + 0.15, -0.6, 0], [R + 0.15 + w, -0.6, 0], [R + 0.15 + w, 2.1, 0], [R + 0.15, 2.1, 0], K.banner); }
      if (t === 2) { for (let k = 0; k < 12; k++) { const p = j => [R + 0.5, 0.7 + 0.6 * Math.cos(j * TAU / 12), 0.6 * Math.sin(j * TAU / 12)]; b.rod(p(k), p(k + 1), 0.06, 0.06, K.neon, 3); } b.rod([R * 0.5, 0.1, 0], [R + 0.5, 0.1, 0], 0.05, 0.05, K.metal, 3); }
      if (t === 3) { b.box(R * 0.75, 0, 0, R * 0.9, 0.16, R * 0.8, K.trim); b.box(R * 1.18, 0.16, 0, 0.06, 0.6, R * 0.8, K.metal); for (const z of [-0.3, 0, 0.3]) b.ball(R * 1.1, 0.35, z * R, 0.22, 0.3, K.green, 5); }
    });
  }
}

// ---- 20 перемычек между зданиями. a и b — точки внутри зданий ----
export const LINKS = ['мостик с перилами', 'стеклянная галерея', 'каменная арка', 'крытый мост', 'ферма', 'висячий мост', 'вантовый мост', 'прозрачная труба', 'верёвочный мост', 'мост с домами', 'связка труб', 'мост-сад', 'двухэтажный мост',
  'спираль', 'неоновые дуги', 'гирлянда фонарей', 'аркада', 'подпорная дуга', 'мост с водой', 'галерея с башенкой'];
export function connector(b, p, q, d, type = d.i(20), W = d.r(0.9, 2)) {
  const K = KIND, dx = q[0] - p[0], dz = q[2] - p[2], L = Math.hypot(dx, dz), rise = q[1] - p[1], yaw = Math.atan2(dz, dx), n = b.detail ? Math.max(5, Math.min(14, Math.round(L / 1.7))) : 3, h = W / 2; if (!b.detail) type = [0, 1, 2, 3, 0, 0, 0, 7, 8, 1, 10, 11, 12, 0, 0, 8, 2, 17, 0, 3][type];
  b.inside(p[0], p[1], p[2], yaw, () => {
    const sag = type === 8 ? -L * 0.09 : type === 15 ? -L * 0.14 : type === 17 || type === 2 ? L * 0.04 : 0, Y = u => rise * u + sag * 4 * u * (1 - u), P = (u, y, z) => [u * L, Y(u) + y, z];
    const each = run => { for (let i = 0; i < n; i++) run(i / n, (i + 1) / n, i); };
    const deck = (w = h, t = 0.25, kind = K.trim, y = 0) => each((u, v) => { b.quad(P(u, y, -w), P(v, y, -w), P(v, y, w), P(u, y, w), kind, 1, 1, u * n); b.quad(P(u, y - t, -w), P(v, y - t, -w), P(v, y - t, w), P(u, y - t, w), K.trim); for (const z of [-w, w]) b.quad(P(u, y - t, z), P(v, y - t, z), P(v, y, z), P(u, y, z), K.trim); });
    const rail = (y0 = 0, top = 0.75, w = h) => { if (b.detail) for (const z of [-w, w]) each((u, v) => { b.rod(P(u, y0 + top, z), P(v, y0 + top, z), 0.04, 0.04, K.metal, 3); b.rod(P(u, y0, z), P(u, y0 + top, z), 0.03, 0.03, K.metal, 3); }); };
    const lid = (y, up, kind = K.roof, w = h * 1.2) => each((u, v) => { b.quad(P(u, y, w), P(v, y, w), P(v, y + up, 0), P(u, y + up, 0), kind); b.quad(P(u, y + up, 0), P(v, y + up, 0), P(v, y, -w), P(u, y, -w), kind); });
    const side = (kind, y, t) => { const cells = Math.max(2, Math.round(L / b.mat.W)); for (const z of [-h, h]) each((u, v) => b.quad(P(u, y, z), P(v, y, z), P(v, y + t, z), P(u, y + t, z), kind, cells / n, 1, u * cells, 3)); };
    const tube = (r, kind, y, off = () => [0, 0]) => each((u, v) => { const o = off(u), e = off(v); b.rod(P(u, y + o[0], o[1]), P(v, y + e[0], e[1]), r, r, kind, b.detail ? 8 : 5); });
    const under = (t, deep) => b.inside(L / 2, -deep - 0.2, 0, 0, () => archBay(b, L, deep, W * 0.8, t, K.trim, 0.03));
    switch (type) {
      case 0: deck(); rail(); break;
      case 1: deck(); side(K.wall, 0, b.mat.fh); deck(h * 1.08, 0.2, K.roof, b.mat.fh + 0.2); break;
      case 2: deck(); rail(0, 0.6); under(d.of([0, 2, 4]), Math.min(4, L * 0.24)); break;
      case 3: deck(); side(K.wall, 0, b.mat.fh); lid(b.mat.fh, W * 0.6); under(2, Math.min(2.5, L * 0.16)); break;
      case 4: deck(); rail(); for (const z of [-h, h]) each((u, v, i) => { b.rod(P(u, 1.9, z), P(v, 1.9, z), 0.08, 0.08, K.metal, 4); b.rod(P(u, i % 2 ? 1.9 : 0, z), P(v, i % 2 ? 0 : 1.9, z), 0.07, 0.07, K.metal, 4); b.rod(P(u, 0, z), P(u, 1.9, z), 0.06, 0.06, K.metal, 4); }); break;
      case 5: deck(); rail(); for (const z of [-h, h]) { const c = u => 0.5 + L * 0.2 * Math.pow(2 * u - 1, 2); each((u, v) => { b.rod(P(u, c(u), z), P(v, c(v), z), 0.07, 0.07, K.metal, 4); b.rod(P(u, 0, z), P(u, c(u), z), 0.025, 0.025, K.metal, 3); }); } break;
      case 6: deck(); rail(); for (const z of [-h, h]) { b.rod(P(0.5, -1, z), P(0.5, L * 0.35, z * 0.3), 0.14, 0.08, K.trim, 5); each(u => { if (Math.abs(u - 0.5) > 0.06) b.rod(P(0.5, L * 0.34, z * 0.3), P(u, 0, z), 0.03, 0.03, K.neon, 3); }); } break;
      case 7: deck(h * 0.7, 0.12); tube(W * 0.75, K.glass, W * 0.5); if (b.detail) each(u => { for (let i = 0; i < 8; i++) { const o = j => P(u, W * 0.5 + W * 0.78 * Math.sin(j * TAU / 8), W * 0.78 * Math.cos(j * TAU / 8)); b.rod(o(i), o(i + 1), 0.05, 0.05, K.metal, 3); } }); break;
      case 8: deck(h * 0.6, 0.08, K.roof); rail(0, 0.8, h * 0.6); break;
      case 9: deck(h * 1.3, 0.4); under(2, Math.min(3, L * 0.18)); { const k = Math.max(2, Math.floor(L / 2.4)), keep = b.mat; for (let i = 0; i < k; i++) { b.paint(d.i(12), d); const w = L / k * 0.46, t = b.mat.fh * (1 + d.i(3)); b.inside((i + 0.5) * L / k, Y((i + 0.5) / k), 0, 0, () => { b.extrude(PLAN.box, [[0, w, h], [t, w, h]]); roof(b, d.of([5, 1, 6, 3, 9]), Math.min(w, h), t, d); }); } b.mat = keep; } break;
      case 10: for (let i = 0; i < 4; i++) tube(W * d.r(0.1, 0.2), i % 2 ? K.metal : K.trim, (i - 1.5) * W * 0.28); if (b.detail) each(u => b.box(u * L, Y(u) - W * 0.6, 0, 0.12, W * 1.2, W * 0.5, K.metal)); break;
      case 11: deck(h, 0.4, K.green); rail(); if (b.detail) each((u, v, i) => { b.ball(u * L, Y(u) + 0.4, (i % 2 ? 1 : -1) * h * 0.6, 0.4, 0.5, K.green, 6); b.quad(P(u, -0.4 - (i * 7 % 5) * 0.3, h), P(v, -0.4 - (i * 3 % 5) * 0.4, h), P(v, 0, h), P(u, 0, h), K.green); b.quad(P(u, -0.6 - (i * 5 % 4) * 0.4, -h), P(v, -0.5 - (i * 2 % 5) * 0.3, -h), P(v, 0, -h), P(u, 0, -h), K.green); }); break;
      case 12: deck(); deck(h, 0.25, K.trim, 2.4); rail(2.4); each((u, v, i) => { if (i) for (const z of [-h, h]) b.rod(P(u, 0, z), P(u, 2.2, z), 0.1, 0.1, K.trim, 5); }); break;
      case 13: deck(h * 0.6); for (const s of [0, Math.PI]) for (let i = 0; i < n * 2; i++) { const o = k => P(k / n / 2, W * 0.5 + W * Math.sin(k * 0.7 + s), W * Math.cos(k * 0.7 + s)); b.rod(o(i), o(i + 1), 0.09, 0.09, s ? K.neon : K.metal, 4); } break;
      case 14: deck(); rail(); if (b.detail) each(u => { for (let i = 0; i < 8; i++) { const o = j => P(u, W * 1.1 * Math.sin(j * Math.PI / 8), h * Math.cos(j * Math.PI / 8)); b.rod(o(i), o(i + 1), 0.06, 0.06, K.neon, 3); } }); break;
      case 15: each((u, v) => { b.rod(P(u, 0, 0), P(v, 0, 0), 0.035, 0.035, K.metal, 3); b.ball(u * L, Y(u) - 0.35, 0, 0.2, 0.26, K.neon, 6); }); break;
      case 16: { const k = Math.max(2, Math.round(L / 3)); deck(); rail(); for (let i = 0; i < k; i++) b.inside((i + 0.5) * L / k, Y((i + 0.5) / k) - 2.6, 0, 0, () => archBay(b, L / k, 2.4, W * 0.8, d.i(6), K.trim, 0.18)); break; }
      case 17: each((u, v) => b.rod(P(u, 0, 0), P(v, 0, 0), W * 0.24, W * 0.24, K.trim, 6)); deck(h * 0.5, 0.2, K.trim, W * 0.3); break;
      case 18: deck(h, 0.7); for (const z of [-h, h]) each((u, v) => b.rod(P(u, 0.35, z), P(v, 0.35, z), 0.16, 0.16, K.trim, 4)); each((u, v) => b.quad(P(u, 0.25, -h), P(v, 0.25, -h), P(v, 0.25, h), P(u, 0.25, h), K.water, L / n, W, u * L)); under(0, Math.min(3.5, L * 0.2)); break;
      default: deck(); side(K.wall, 0, b.mat.fh); lid(b.mat.fh, W * 0.5); b.inside(L / 2, Y(0.5) + b.mat.fh * 0.8, 0, 0, () => { b.extrude(PLAN.list[3], [[0, h * 1.1, h * 1.1], [b.mat.fh * 1.6, h * 1.1, h * 1.1]], K.wall, { base: true }); roof(b, d.of([2, 4, 12, 6]), h * 1.1, b.mat.fh * 1.6, d); });
    }
  });
}

// ---- виадук: один пролёт длиной L вдоль x, настил на высоте Y. Одинаковое число — одна непрерывная линия ----
export function viaduct(b, L, Y, W, seed) {
  const d = dice(seed), K = KIND, type = d.i(7), arch = d.i(6), n = type < 3 ? 3 : 2, style = d.i(12); b.paint(style, d);
  const bays = (count, y, h, deep) => { for (let i = 0; i < count; i++) b.inside(-L / 2 + (i + 0.5) * L / count, y, 0, 0, () => archBay(b, L / count * 1.001, h, deep, arch, K.trim, 0.12)); }; // середина пролёта над дорогой, опоры всегда в квартале
  if (type < 3) { const tiers = type + 1; for (let k = 0; k < tiers; k++) bays(n * (k + 1), Y * k / tiers, Y / tiers, W * (1 - k * 0.1)); } // каменные аркады в 1–3 яруса
  else if (type === 3) for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n; b.rod([x, 0, 0], [x, Y * 0.6, 0], 0.5, 0.35, K.trim, 8); for (const s of [-1, 1]) b.rod([x, Y * 0.55, 0], [x, Y, s * W * 0.45], 0.28, 0.2, K.trim, 6); } // опоры-вилки
  else if (type === 4) for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n; for (const z of [-W * 0.42, W * 0.42]) { b.rod([x, 0, z], [x, Y, z], 0.16, 0.16, K.metal, 5); b.rod([x, Y * 0.5, z], [x + L / n / 2, Y, z], 0.1, 0.1, K.metal, 4); b.rod([x, Y * 0.5, z], [x - L / n / 2, Y, z], 0.1, 0.1, K.metal, 4); } b.rod([x, 0, -W * 0.42], [x, Y, W * 0.42], 0.08, 0.08, K.metal, 4); b.rod([x, 0, W * 0.42], [x, Y, -W * 0.42], 0.08, 0.08, K.metal, 4); } // стальная эстакада
  else if (type === 5) for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n; for (let k = 0; k < 6; k++) { const a = k * TAU / 6; b.rod([x, 0, 0], [x + Math.cos(a) * L / n * 0.4, Y, Math.sin(a) * W * 0.45], 0.3, 0.12, K.trim, 5); } } // опоры-деревья
  else for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n; b.extrude(PLAN.box, [[0, 0.55, W * 0.45, 0, x], [Y, 0.55, W * 0.45, 0, x]], K.wall); } // жилые опоры с окнами
  b.box(0, Y - 0.3, 0, L * 1.001, 0.35, W, K.trim); for (const z of [-1, 1]) { b.box(0, Y, z * W * 0.5, L * 1.001, 0.45, 0.14, K.trim); if (b.detail) { b.quad([-L / 2, Y - 0.16, z * W * 0.508], [L / 2, Y - 0.16, z * W * 0.508], [L / 2, Y - 0.06, z * W * 0.508], [-L / 2, Y - 0.06, z * W * 0.508], K.neon); for (const s of [-0.5, 0.5]) b.box(0, Y + 0.05, z * W * 0.22 + s * 0.8, L, 0.09, 0.08, K.metal); } }
}

// ---- гигантские конгломераты: город, выросший сам на себе из разных стилей ----
export const GIANTS = ['гора домов', 'вавилонская башня', 'ярусный город', 'каменный исполин', 'сросшиеся небоскрёбы', 'ворота над улицей'];
export function giant(b, d, R, kind = d.i(5)) {
  const K = KIND, towers = [], low = !b.detail;
  const plant = (x, y, z, r, h, deep = 0) => { // дом на доме: на плоской крыше может вырасти следующий, уже другого стиля
    const st = d.i(12); b.paint(st, d); const keep = b.detail; if (r < 1.9) b.detail = false; const t = b.inside(x, y, z, d.i(4) * Math.PI / 2, () => building(b, st, d, r, h)); b.detail = keep; if (deep === 0) towers.push([x, y, z, t.top]);
    if (t.flat > 0.6 && deep < 2 && d.yes(0.8)) plant(x, y + t.top - 0.1, z, t.flat, h * d.r(0.4, 0.7), deep + 1);
  };
  const tier = (y, h, r, plan, o) => { b.paint(d.i(12), d); h = snap(h, b.mat.fh); b.extrude(plan, [[y, r, r], [y + h, r * 0.96, r * 0.96], [y + h, r * 1.03, r * 1.03], [y + h + 0.4, r * 1.03, r * 1.03]], K.wall, { capKind: d.yes(0.5) ? K.green : K.roof, ...o }); return y + h + 0.4; };
  const around = (y, n, o, r, h) => { for (let i = 0; i < n; i++) { const a = (i + d.r(-0.15, 0.15)) * TAU / n; plant(Math.cos(a) * o, y - 0.1, Math.sin(a) * o, r, h * d.r(0.6, 1.4)); } };
  if (kind === 0) { // гора домов
    let y = 0, r = R; const plan = d.of([PLAN.list[13], PLAN.round(12), PLAN.list[3]]), n = 3 + d.i(2);
    for (let i = 0; i < n; i++) { y = tier(y, R * d.r(0.7, 1.2), r, plan); const next = r * d.r(0.62, 0.74); around(y, low ? 4 : 7 - i, (r + next) / 2, (r - next) * 0.46, R * 0.9); r = next; } plant(0, y - 0.1, 0, r * 0.95, R * d.r(2.5, 4));
  } else if (kind === 1) { // вавилонская башня: дорога вокруг, на дороге дома
    b.paint(d.of([4, 8, 1, 9]), d); const H = R * d.r(5, 7), turns = 4 + d.i(3), n = low ? 40 : 110, k = 0.3, rad = u => R * (0.82 + (k - 0.82) * u), main = b.mat;
    b.extrude(PLAN.round(18), [[0, rad(0), rad(0)], [H, rad(1), rad(1)]]); const at = (i, o, y = 0) => { const u = i / n, a = u * turns * TAU; return [Math.cos(a) * (rad(u) + o), u * H * 0.97 + y, Math.sin(a) * (rad(u) + o)]; }, w = R * 0.2;
    for (let i = 0; i < n; i++) { b.quad(at(i, -0.2), at(i + 1, -0.2), at(i + 1, w), at(i, w), K.trim); b.quad(at(i, w, -0.9), at(i + 1, w, -0.9), at(i + 1, w, 0.45), at(i, w, 0.45), K.trim); b.quad(at(i, -0.2, -1.6), at(i + 1, -0.2, -1.6), at(i + 1, w, -0.9), at(i, w, -0.9), K.trim); if (i % (low ? 9 : 4) === 1 && i < n - 6) { const p = at(i, w * 0.35); plant(p[0], p[1] - 0.1, p[2], w * 0.5, w * d.r(1.4, 3), 2); b.mat = main; } }
    plant(0, H - 0.1, 0, rad(1), R * 2);
  } else if (kind === 2) { // ярусный город: стволы держат плиты, на каждой плите квартал
    const n = 3 + d.i(2), step = R * d.r(1.2, 1.5), H = n * step; b.paint(d.i(12), d); for (let i = 0; i < 5; i++) { const a = i * TAU / 5, o = i ? R * 0.55 : 0; b.rod([Math.cos(a) * o, 0, Math.sin(a) * o], [Math.cos(a) * o * 0.8, H, Math.sin(a) * o * 0.8], R * 0.11, R * 0.08, K.trim, 8); }
    for (let i = 1; i <= n; i++) { const r = R * (1.02 - 0.14 * i) * d.r(0.9, 1.05), y = i * step; b.paint(d.i(12), d); b.extrude(d.of([PLAN.round(16), PLAN.list[13], PLAN.list[10]]), [[y - 0.8, r * 0.8, r * 0.8], [y - 0.3, r, r], [y, r, r]], K.trim, { base: true, capKind: K.green }); around(y, low ? 3 : 6, r * 0.66, r * 0.23, step * 0.62); } plant(0, H - 0.1, 0, R * 0.3, R * 2.6);
    around(0, low ? 2 : 5, R * 0.75, R * 0.22, step * 0.7);
  } else if (kind === 3) { // каменный исполин: скала, вся в домах
    b.paint(d.of([9, 1, 8]), d, { seed: [d.i(256), d.i(256), 2] }); const H = R * d.r(3.5, 5); building(b, 9, d, R, H, 29); for (let i = 0; i < (low ? 6 : 16); i++) { const a = i * 2.4, u = (i + 1) / 18, o = R * (1 - u * 0.72) * 0.8; plant(Math.cos(a) * o, u * H - 0.6, Math.sin(a) * o, R * 0.17, R * d.r(0.5, 1.3), 1); } plant(0, H * 0.96, 0, R * 0.26, R * 2.2);
  } else { // сросшиеся небоскрёбы
    tier(0, R * 0.8, R, PLAN.list[13]); const n = 4 + d.i(2); for (let i = 0; i < n; i++) { const a = i * TAU / n + 0.4; plant(Math.cos(a) * R * 0.6, R * 0.7, Math.sin(a) * R * 0.6, R * 0.33, R * d.r(2.5, 6)); } plant(0, R * 0.7, 0, R * 0.36, R * d.r(5, 8));
  }
  const pairs = kind === 1 ? 0 : low ? 3 : 9; for (let i = 0; i < pairs && towers.length > 2; i++) { // внутренние мосты
    const p = d.of(towers), q = d.of(towers), lo = Math.max(p[1], q[1]) + 1.5, hi = Math.min(p[1] + p[3], q[1] + q[3]) * 0.82, far = Math.hypot(p[0] - q[0], p[2] - q[2]); if (far < R * 0.35 || hi < lo + 1) continue;
    const y = d.r(lo, hi); b.paint(d.i(12), d); connector(b, [p[0], y, p[2]], [q[0], y + d.r(-1, 1), q[2]], d, d.i(20), d.r(0.7, 1.4));
  }
}
// Ворота: две башни по сторонам дороги держат целый квартал над улицей. Вдоль z, ширина дороги span.
export function gateCity(b, d, R, span, Y, limit) {
  const K = KIND, far = span / 2 + R, st = d.i(12); b.paint(st, d); Y = snap(Y, b.mat.fh);
  for (const s of [-1, 1]) { b.paint(d.i(12), d); b.extrude(d.of([PLAN.box, PLAN.list[13], PLAN.list[3]]), [[0, R * 1.15, R, 0, 0, s * far], [Y, R * 1.05, R * 0.95, 0, 0, s * far]]); }
  b.paint(d.i(12), d); b.inside(0, Y - Math.min(Y * 0.45, span * 0.5), 0, Math.PI / 2, () => archBay(b, span * 1.04, Math.min(Y * 0.45, span * 0.5), R * 1.8, d.i(6), K.trim, 0.03));
  const h = b.mat.fh * 2; b.extrude(PLAN.box, [[Y, R * 1.2, far + R], [Y + h, R * 1.2, far + R], [Y + h, R * 1.3, far + R * 1.1], [Y + h + 0.3, R * 1.3, far + R * 1.1]], K.wall, { base: true, capKind: K.green });
  const n = b.detail ? 7 : 4; for (let i = 0; i < n; i++) for (const x of b.detail ? [-0.55, 0.55] : [0]) { const s = d.i(12), z = -far - R * 0.6 + (i + 0.5) * (far + R * 0.6) * 2 / n, hh = Math.max(3, Math.min(limit - Y - h - 8, d.r(3, 9))); b.paint(s, d); b.inside(x * R, Y + h + 0.2, z, 0, () => building(b, s, d, R * 0.48, hh, d.of([24, 17, 0, 8, 27, 14, 9]))); }
}

// ==== Шейдеры города ====
export const TOWN_VERTEX = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec2 cell; layout(location=2) in vec4 wallIn; layout(location=3) in vec4 trimIn; layout(location=4) in vec4 lightIn; layout(location=5) in vec4 seedIn;
out vec3 world; out vec2 uv; flat out vec3 wall, trim, lamp; flat out ivec3 id; flat out vec2 size; flat out vec4 A, B; uniform float uShadow;
void main(){
  world=p; uv=cell; wall=wallIn.rgb; trim=trimIn.rgb; lamp=lightIn.rgb; id=ivec3(wallIn.a*255.+.5,trimIn.a*255.+.5,seedIn.b*255.+.5); size=vec2(lightIn.a,seedIn.a)*255./60.;
  vec2 s=seedIn.rg*255.; A=vec4(raHash(s+.5),raHash(s+7.3),raHash(s+19.1),raHash(s+31.7)); B=vec4(raHash(s+43.9),raHash(s+59.2),raHash(s+71.4),raHash(s+83.8));
  if(id.x==6){world.x+=.22*(1.-cell.y)*sin(t*2.3+p.y*2.+p.x); world.z+=.3*(1.-cell.y)*sin(t*1.9+p.y*1.6+p.z);}
  if(uShadow>.5){world.xz-=uSun.xz/max(uSun.y,.55)*world.y; world.y=.04;}
  gl_Position=project(world); if(uShadow>.5)gl_Position.z-=.0006*gl_Position.w;
}`;
export const TOWN_FRAGMENT = COMMON + `
in vec3 world; in vec2 uv; flat in vec3 wall, trim, lamp; flat in ivec3 id; flat in vec2 size; flat in vec4 A, B; out vec4 o; uniform float uShadow, uFar;
vec3 hue(float h){return clamp(abs(fract(h+vec3(0,.667,.333))*6.-3.)-1.,0.,1.);}
float boxD(vec2 q,vec2 b){vec2 d=abs(q)-b; return max(d.x,d.y);}
// 20 форм окна. Меньше нуля — внутри стекла, размеры в метрах.
float shapeD(int k,vec2 q,vec2 b){
  float r=min(b.x,b.y); vec2 a=abs(q);
  if(k==3)return length(q)-r; if(k==6)return (a.x/b.x+a.y/b.y-1.)*r*.7; if(k==7)return max(a.x*.866+a.y*.5,a.y)-r;
  if(k==8)return max(a.x*.87+q.y*.5,-q.y)-r*.55; if(k==9)return (length(q/b)-1.)*r; if(k==15)return max(max(a.x,a.y),(a.x+a.y)*.707)-r;
  if(k==4||k==12){float y0=k==12?-b.y*.2:b.y-b.x; return q.y>y0?length(vec2(q.x,q.y-y0))-b.x:boxD(q-vec2(0,(y0-b.y)*.5),vec2(b.x,(y0+b.y)*.5));}
  if(k==5){float y0=b.y-b.x*1.6; return q.y>y0?length(vec2(a.x+b.x*.78,q.y-y0))-b.x*1.78:boxD(q-vec2(0,(y0-b.y)*.5),vec2(b.x,(y0+b.y)*.5));}
  if(k==10)return min(length(a-vec2(r*.5,0))-r*.5,length(a-vec2(0,r*.5))-r*.5);
  if(k==11)return min(length(q-vec2(0,b.y-r*.85))-r*.85,max(a.x-r*(.42-.18*q.y/b.y),a.y-b.y));
  if(k==13){vec2 d=a-(b-r); return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
  if(k==17)return length(vec2(q.x,a.y+b.x*.75))-b.x*1.25; if(k==18)return min(boxD(q,vec2(b.x*.36,b.y)),boxD(q-vec2(0,b.y*.2),vec2(b.x,b.x*.36)));
  if(k==19){float an=atan(q.x,q.y), s=cos(floor(.5+an/1.2566)*1.2566-an)*length(q); return mix(length(q),s,.75)-r*.6;}
  return boxD(q,b);
}
float line(float x,float w,float aa){return 1.-smoothstep(w,w+aa,abs(fract(x)-.5)*2.);}
void main(){
  vec3 V=normalize(eye-world), N=normalize(cross(dFdx(world),dFdy(world))); if(dot(N,V)<0.)N=-N; float D=length(eye-world);
  if(uShadow>.5){o=vec4(uTop*.12,.4*(1.-uNight)*exp(-D*uFog*1.4)); return;}
  if(D<2.6&&raHash(gl_FragCoord.xy)>smoothstep(.6,2.6,D))discard; // вплотную к камере растворяется
  int kind=id.x, mat=id.z; vec2 m=uv*size, am=fwidth(m); float far=1.-smoothstep(.12,.4,max(am.x,am.y)), lit=0.; vec3 col=wall, glow=vec3(0);
  float shade=.46+.54*max(dot(N,uSun),0.)+.1*N.y, lamps=mix(.1,1.,uNight);
  vec2 g=abs(N.y)>.7?world.xz:abs(N.x)>abs(N.z)?world.zy:world.xy; float dirt=.82+.3*fb(g*.35+A.x*9.);
  if(kind==0){
    // ---- стена: 14 материалов, вдали рисунок гаснет и не рябит ----
    if(mat==1){vec2 b=m*vec2(2.2,5.); b.x+=.5*mod(floor(b.y),2.); col*=mix(1.,(.84+.3*raHash(floor(b)))*(1.-.4*max(step(.9,fract(b.x)),step(.84,fract(b.y)))),far);}
    if(mat==2){vec2 b=m*vec2(.9,1.7); b.x+=.5*mod(floor(b.y),2.); col*=mix(1.,(.85+.25*raHash(floor(b)+A.y))*(1.-.45*max(step(.95,fract(b.x)),step(.92,fract(b.y)))),far);}
    if(mat==3)col*=1.-.3*far*max(line(uv.x*.5,.02,.02),line(uv.y*.5,.02,.02));
    if(mat==4)col*=1.+far*.18*sin(m.x*16.); if(mat==5){vec2 b=floor(m*2.5); col=mix(col,mix(wall,trim,.65),far*step(.5,raHash(b+A.z*50.)));}
    if(mat==6)col*=1.-far*.35*step(.86,fract(m.y*3.2))+far*.16*(raHash(vec2(floor(m.y*3.2),3.))-.5);
    if(mat==7){vec2 b=m*vec2(2.4,3.); b.x+=.5*mod(floor(b.y),2.); col*=1.-.38*far*smoothstep(.35,.6,length(fract(b)-vec2(.5,.75)));}
    if(mat==8)col=mix(wall,trim,.75*step(.5,fract(uv.y*.25+A.y))); if(mat==9)col*=.8+.45*smoothstep(.35,.6,fb(g*.9+3.*fb(g*.4)));
    if(mat==12)col=mix(col,trim,far*max(max(step(.9,fract(uv.x+.05)),step(.92,fract(uv.y+.04))),step(abs(abs(fract(uv.x)-.5)-abs(fract(uv.y)-.5)),.05)*step(.6,raHash(floor(uv)+A.w*9.))));
    if(mat==13){vec2 b=abs(fract(m*1.3)-.5); col=mix(col,trim,far*.7*step(.33,b.x+b.y)*step(b.x+b.y,.46));}
    if(mat==10){vec2 b=m*1.6, c=floor(b); float r=raHash(c+A.x*40.), w=r>.5?abs(fract(b.x)-.5):abs(fract(b.y)-.5); glow+=lamp*far*smoothstep(.07,.02,w)*pow(.5+.5*sin(t*1.5+c.x*.6+c.y*.9),4.)*.8*lamps;}
    if(mat==11){float c=lsCaustic(g+A.x*30.,t*.25,vec2(.02),.16); col=mix(col,trim,c*.45); glow+=lamp*pow(c,2.)*.35*lamps*(.6+.4*sin(t+world.y*.4));}
    col*=dirt;
    // ---- окно: форма, размер, сдвиг, пропуски, свой ритм ----
    int k=id.y; vec2 c=uv; if(B.x>.82&&k!=2&&k!=14)c.x+=.5*mod(floor(c.y),2.); vec2 n=floor(c), q=(fract(c)-.5)*size; float r=raHash(n+A.xy*60.), r2=raHash(n*1.7+A.zw*60.);
    vec2 b=size*vec2(mix(.24,.43,A.x),mix(.24,.42,A.y)); if(k==1)b.x=size.x*.16; if(k==2)b=vec2(size.x*.6,size.y*mix(.2,.36,A.y)); if(k==14)b=size*vec2(.47,.46); if(k==16)b=size*vec2(.14+.32*r,.14+.3*r2);
    if(B.y>.7&&k!=2&&k!=14)b*=.72+.45*r2; // окна разного размера в одном доме
    float gone=step(r2,.12*step(.5,B.z)), d=shapeD(k,q,b)+gone*9., aa=max(length(fwidth(q))*.6,.004), coarse=smoothstep(.28,.75,max(fwidth(c).x,fwidth(c).y));
    float occ=mix(.45,.97,A.z), on=step(fract(r*7.3+r2*3.1),occ*mix(.16,1.,uNight)); int anim=int(B.w*14.);
    // цвет: один, тёплые с холодными, две краски, радуга, по высоте
    vec3 L=lamp; float tone=A.w; if(tone>.45&&tone<.62)L=mix(lamp,r>.6?vec3(.55,.8,1.):vec3(1.,.75,.42),.75); if(tone>=.62&&tone<.76)L=r>.5?lamp:mix(lamp.gbr,vec3(1),.15); if(tone>=.76&&tone<.88)L=.25+.8*hue(r); if(tone>=.88)L=.2+.85*hue(uv.y*.03+A.x);
    // сияние: 14 характеров
    float e=1.; if(anim==1)e=step(.45,fract(r*5.+floor(t*.14+r*9.)*.37)); if(anim==2)e=.75+.25*sin(t*7.+r*40.)*sin(t*4.3+r2*30.); if(anim==3)e=r>.75?.55+.45*raNoise(vec2(t*6.,r*90.)):1.;
    if(anim==4)e=.3+.7*pow(.5+.5*sin(t*1.6-n.y*.55),2.); if(anim==5)e=.55+.45*sin(t*.9+A.x*9.); if(anim==6)e=.2+.8*step(fract(n.y*.07),.15+.75*raNoise(vec2(n.x*1.7,t*1.6))); if(anim==7){L=.2+.85*hue(t*.06+n.x*.04+n.y*.03);}
    if(anim==8)e=.3+.7*step(.5,fract((n.x+n.y)*.5+floor(t*.7)*.5)); if(anim==9)e=.35+.65*smoothstep(.8,.0,abs(fract(n.x*.06+n.y*.11-t*.12)-.5)*2.4); if(anim==10)e=.45+.55*pow(abs(sin(t*1.3)),8.)+.2*pow(abs(sin(t*1.3+.35)),8.);
    float area=clamp(4.*b.x*b.y/(size.x*size.y),0.,1.); vec3 mean=mix(col*.55,L*1.05,occ*mix(.16,1.,uNight)*.75);
    if(coarse<1.){
      float frame=mix(.02,.11,B.y), inside=smoothstep(aa,-aa,d), rim=smoothstep(aa,-aa,d-frame)*(1.-inside); col=mix(col,trim*dirt,rim*(1.-gone)); if(B.x>.3)col=mix(col,trim,smoothstep(aa,-aa,boxD(q+vec2(0,b.y+.07),vec2(b.x+.12,.05)))*(1.-gone)*step(float(k),5.)); // подоконник
      // глубина: комната сдвигается, когда камера едет мимо
      vec3 T=normalize(dFdx(world)*dFdy(uv.y)-dFdy(world)*dFdx(uv.y)+1e-6); vec2 vt=vec2(dot(V,T)*sign(dFdx(uv.x)*dFdy(uv.y)-dFdy(uv.x)*dFdx(uv.y)+1e-9),V.y)/max(.3,dot(V,N)); vec2 z=(q-vt*.3)/b;
      float reveal=smoothstep(-.12,-.02,d); vec3 room=L*(.62+.5*smoothstep(1.1,-.6,length(z-vec2(0,.55)))); int deco=int(r2*9.);
      if(deco==1)room*=mix(1.,.45,smoothstep(.45,.6,abs(z.x)+.06*sin(z.y*9.))); if(deco==2)room*=.6+.4*step(.4,fract(z.y*5.))+step(z.y,A.x*2.-1.)*.3; // шторы, жалюзи
      if(deco==3){float w=length(vec2(z.x-.35*sin(t*.25+r*20.),(z.y+.1)*1.2))-.2, u=boxD(z-vec2(.35*sin(t*.25+r*20.),-.75),vec2(.3,.45)); room*=.18+.82*smoothstep(0.,.08,min(w,u));} // кто-то ходит
      if(deco==4)room*=.3+.7*smoothstep(0.,.12,length((z+vec2(.3,.75))*vec2(1.,.7))-.34); if(deco==5)room=mix(room,vec3(.35,.6,1.)*(.6+.5*raNoise(vec2(t*5.,r*60.))),.7); // цветок, телевизор
      vec3 R=reflect(-V,N); vec3 glass=mix(uHaze,uTop,clamp(R.y+.35,0.,1.))*(.35+.4*(1.-uNight))+uSunCol*uDisc*pow(max(dot(R,uSun),0.),40.)*.8; vec3 pane=mix(glass*.75,room*e*1.4,on);
      float bar=0.; int bars=int(B.z*7.); vec2 f=q/b; float w=aa/min(b.x,b.y); if(bars==1||bars==2)bar=max(bar,smoothstep(.07+w,.07,abs(f.x))); if(bars==2||bars==3)bar=max(bar,smoothstep(.06+w,.06,abs(f.y-.15))); if(bars==4)bar=max(line(f.x*1.5,.1,w*3.),line(f.y*1.5,.1,w*3.));
      if(bars==5)bar=max(line((f.x+f.y)*1.5,.1,w*3.),line((f.x-f.y)*1.5,.1,w*3.)); if(bars==6&&k!=2&&k!=14){vec2 s=texture(uCausticAtlas,q*.33+A.xy).rg; pane*=.45+.9*hue(raHash(floor(q*4.+n*3.)))*on+.4*(1.-on); bar=smoothstep(.5,.9,s.x);} // витраж
      pane=mix(pane*(1.-.45*reveal),trim*.45,bar*.85); col=mix(col,pane,inside); lit=inside*on*(1.-bar*.8)*lamps; glow+=L*on*e*(1.-inside)*exp(-max(d,0.)*mix(4.,11.,B.y))*.3*lamps*(1.-gone);
    }
    col=mix(col,mix(col*step(coarse,.999)+wall*dirt*step(.999,coarse),mean,area*(1.-.06*step(.5,B.z))),coarse); lit=mix(lit,area*occ*lamps*.8,coarse);
  }
  if(kind==1)col=trim*dirt; if(kind==7)col=mix(trim,vec3(.3,.33,.38),.6)*dirt+uSunCol*.25*pow(max(dot(reflect(-uSun,N),V),0.),12.);
  if(kind==2){float y=world.y*3.4; float e=1.-smoothstep(.2,.6,fwidth(y)); col=mix(trim,wall,.35)*.8*dirt*(1.-.3*e*step(.8,fract(y))*step(abs(N.y),.9)); if(abs(N.y)>.9)col*=.75;}
  if(kind==3){vec3 R=reflect(-V,N); float gl=line(world.y*.8,.05,.05+fwidth(world.y))+line(dot(world.xz,vec2(.7,.7))*.8,.05,.05+fwidth(world.x+world.z)); col=mix(lamp*.35+.08,mix(uHaze,uTop,clamp(R.y+.3,0.,1.)),.35+.5*pow(1.-max(dot(V,N),0.),3.)); col=mix(col,trim*.5,clamp(gl,0.,1.)*.6*far); glow+=lamp*.4*lamps*(.7+.3*sin(t*.8+world.y*.5)); shade=1.;}
  if(kind==4){int a=int(B.w*5.); float e=a==0?1.:a==1?.6+.4*sin(t*3.+world.y):a==2?.25+.75*step(.3,fract(world.x*.2+world.z*.2+world.y*.15-t*.8)):a==3?.4+.6*step(.12,raNoise(vec2(t*9.,A.x*50.))):.7+.3*sin(t*1.2); col=(a==4?.2+.85*hue(t*.08+world.y*.04):lamp)*(.5+.6*e); lit=mix(.5,1.,uNight);}
  if(kind==5){col=mix(vec3(.2,.42,.16),vec3(.5,.66,.24),raNoise(world.xz*2.3+world.y))*(.7+.5*raNoise(world.xz*7.+world.y*6.)); col=mix(col,lamp,.5*step(.8,raHash(floor(world.xz*5.)+floor(world.y*5.))));}
  if(kind==6)col=mix(trim,lamp*.8,step(.5,fract(uv.y*(1.+floor(A.x*4.))+abs(uv.x-.5)*A.y*2.)))*(.8+.25*sin(world.y*3.+t*2.));
  if(kind==8){ // живые экраны без букв
    vec2 s=uv; if(s.x>1.5||s.y>1.5)s=fract(world.zy*.5); int a=int(B.x*7.); vec2 c=s-.5; float y=0.;
    if(a==0)y=step(s.y,.15+.75*raNoise(vec2(floor(s.x*9.),t*2.2))); if(a==1)y=.5+.5*sin(length(c)*34.-t*4.); if(a==2)y=step(.5,raHash(floor(vec2(s.x*7.,s.y*16.+t*2.)))); if(a==3)y=smoothstep(.06,.0,abs(length(c*vec2(1.,1.6))-.3))+smoothstep(.16,.12,length(c-.1*vec2(sin(t),cos(t*.7))));
    if(a==4)y=.5+.5*sin(s.x*9.+t*2.+4.*sin(s.y*5.-t)); if(a==5)y=smoothstep(.1,.0,abs(c.y-.25*sin(s.x*12.+t*4.)*sin(t*.8))); if(a==6)y=step(.0,sin(atan(c.y,c.x)*6.+t*1.5+length(c)*18.));
    col=mix(lamp.brg*.25,mix(lamp,vec3(1),.2),clamp(y,0.,1.)); if(A.w>.6)col*=.5+hue(s.y*.5+t*.07+A.x); lit=mix(.45,1.,uNight);}
  if(kind==10){vec2 c=(uv-.5)*2.; float l=length(c), a=atan(c.x,c.y), aa=fwidth(l)+.01; float tick=smoothstep(.12,.06,abs(fract(a*1.9099)-.5))*step(.72,l)*step(l,.88); vec2 h1=vec2(sin(t*.02),cos(t*.02)), h2=vec2(sin(t*.24),cos(t*.24)); // часы идут
    float hand=max(smoothstep(.07,.04,abs(dot(c,vec2(h1.y,-h1.x))))*step(0.,dot(c,h1))*step(l,.45),smoothstep(.05,.025,abs(dot(c,vec2(h2.y,-h2.x))))*step(0.,dot(c,h2))*step(l,.7)); if(l>1.)discard; col=mix(mix(lamp,vec3(1),.5),trim*.2,max(max(1.-step(tick,.5),hand),smoothstep(.9-aa,.9,l))); lit=mix(.3,.95,uNight);}
  if(kind==11){float w=fb(vec2(uv.x*1.2-t*1.6,uv.y*3.)); col=mix(vec3(.08,.36,.48),vec3(.6,.9,.95),smoothstep(.4,.75,w)); shade=1.; lit=.25;}
  vec3 lightc=uTint*uLight*mix(1.,.5,uNight); float ao=.62+.38*smoothstep(0.,5.,world.y);
  col=mix(col*shade*ao*lightc+col*uNight*vec3(1.,.72,.45)*exp(-world.y*.22)*.5,col,lit)+glow; // снизу дома освещает улица
  col=mix(uHaze,col,exp(-D*uFog*(1.-.5*lit))); float end=smoothstep(uFar*.8,uFar,D); if(end>0.)col=mix(col,horizon(-V,skyAt(-V,0.)),end); // вдали здания выходят из неба, а не выскакивают
  o=vec4(pow(max(col,0.),vec3(.91)),1.);
}`;
export const TOWN_STRIDE = STRIDE;
export const solidMass = m => !HOLLOW.has(m);
