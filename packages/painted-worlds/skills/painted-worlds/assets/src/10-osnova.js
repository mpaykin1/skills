/* =====================================================================
   PaintedStrokes 2.0 — мир, сложенный из мазков (свой код, MIT).
   Мазок — отдельный предмет в мире: место, направление по форме, один цвет, рельеф щетины.
   Большие плоскости (земля, стены, небо) кладут мазки в шейдере, листва, цветы, люди и края — настоящими мазками.
   Приёмы взяты из разбора эталона владельца Painted Worlds; код эталона не копировался.
   ===================================================================== */
(function (root) {
'use strict';
const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 977); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise2 = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), f), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), f), g); };
const noise3 = (x, y, z, s = 0) => { const k = Math.floor(z); let f = z - k; f = f * f * (3 - 2 * f); return lerp(noise2(x, y, s + k * 57), noise2(x, y, s + (k + 1) * 57), f); };
const fbm2 = (x, y, o = 4, s = 0) => { let a = .5, v = 0, n = 0; for (let i = 0; i < o; i++) { v += a * noise2(x, y, s + i * 19); n += a; a *= .5; x *= 2.03; y *= 2.03; } return v / n; };
function rng(seed) { let t = (typeof seed === 'number' ? seed : [...String(seed)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)) >>> 0; const f = () => { t = (t + 0x6D2B79F5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); f.g = () => (f() + f() + f() - 1.5) / 1.5; f.i = n => Math.floor(f() * n); f.s = () => f() < .5 ? -1 : 1; f.of = a => a[Math.floor(f() * a.length)]; return f; }

/* ---------- векторы ---------- */
const V = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], rotY: (a, r) => { const c = Math.cos(r), s = Math.sin(r); return [a[0] * c + a[2] * s, a[1], -a[0] * s + a[2] * c]; } };

/* ---------- цвет: смешиваем в OKLab, как краску на палитре ---------- */
const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); };
const toLab = ([r, g, b]) => { const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
const toRgb = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; };

/* Роли красок. Предмет просит «крыша, светлота 0.7», а не конкретный цвет: сменилась палитра — перекрасился весь мир. */
const ROLES = ['ground', 'ground2', 'path', 'rock', 'foliage', 'foliage2', 'foliage3', 'trunk', 'wall', 'wall2', 'roof', 'roof2', 'stone', 'wood', 'water', 'flower', 'accent', 'window', 'light', 'figure', 'skin', 'cloud', 'sky', 'dark', 'hero', 'scarf', 'blossom', 'far', 'gold', 'white', 'glow', 'snow'];
const R = Object.fromEntries(ROLES.map((n, i) => [n, i])), MULTI = { flower: 1, figure: 1 }; // «много цветов»: светлота выбирает краску, а не оттенок
const PW = 64, PH = ROLES.length;

/* ---------- формы: простые каркасы, по которым ложатся мазки ---------- */
const F = {
  // { p: точки, n: нормали, i: треугольники }
  grid(nu, nv, fn, { closeU = false, flip = false } = {}) { const p = [], i = []; for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) p.push(...fn(u / nu, v / nv)); const w = nu + 1; for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = v * w + u, b = a + 1, c = a + w, d = c + 1; flip ? i.push(a, b, c, b, d, c) : i.push(a, c, b, b, c, d); } return F.normals({ p, i }, closeU ? w : 0); },
  normals(g, seam = 0) { const n = new Array(g.p.length).fill(0), { p, i } = g; for (let k = 0; k < i.length; k += 3) { const a = i[k] * 3, b = i[k + 1] * 3, c = i[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; } } if (seam) for (let v = 0; v < p.length / 3; v += seam) { const a = v * 3, b = (v + seam - 1) * 3; for (let k = 0; k < 3; k++) { const s = n[a + k] + n[b + k]; n[a + k] = n[b + k] = s; } } for (let k = 0; k < n.length; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; } g.n = n; return g; },
  lathe(prof, seg = 10, o = {}) { return F.grid(seg, prof.length - 1, (u, v) => { const q = prof[Math.round(v * (prof.length - 1))], a = u * TAU, k = o.wave ? 1 + o.wave * Math.sin(a * (o.waves || 5) + q[1] * 3) : 1; return [Math.cos(a) * q[0] * k, q[1], Math.sin(a) * q[0] * k]; }, { closeU: true }); },
  tube(pts, rad, seg = 6) { const P = pts, N = P.length - 1; let up = [0, 0, 1]; const fr = P.map((p, i) => { const d = V.norm(V.sub(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)])); let s = V.cross(d, up); if (V.len(s) < .05) s = V.cross(d, [1, 0, 0]); s = V.norm(s); const t = V.cross(s, d); up = t; return [s, t]; }); return F.grid(seg, N, (u, v) => { const k = Math.round(v * N), a = -u * TAU, r = typeof rad === 'function' ? rad(v) : rad, [s, t] = fr[k]; return V.add(V.add(P[k], s, Math.cos(a) * r), t, Math.sin(a) * r); }, { closeU: true, flip: true }); },
  blob(r, { seg = 9, rows = 6, lumps = .16, freq = 1.7, seed = 0, squash = [1, 1, 1], at = [0, 0, 0] } = {}) { return F.grid(seg, rows, (u, v) => { const a = u * TAU, e = (v - .5) * PI, c = Math.cos(e), x = Math.cos(a) * c, y = Math.sin(e), z = Math.sin(a) * c, k = r * (1 + (noise3(x * freq + seed * 3.7, y * freq + 5, z * freq + 9, 3) - .5) * 2 * lumps); return [at[0] + x * k * squash[0], at[1] + y * k * squash[1], at[2] + z * k * squash[2]]; }, { closeU: true }); },
  // плоские грани без сглаживания: стены, крыши, камни моста
  quads(list) { const p = [], n = [], i = []; for (const q of list) { const m = V.norm(V.cross(V.sub(q[1], q[0]), V.sub(q[q.length - 1], q[0]))), b = p.length / 3; for (const c of q) { p.push(...c); n.push(...m); } for (let k = 1; k < q.length - 1; k++) i.push(b, b + k, b + k + 1); } return { p, n, i }; },
  box(w, h, d, [x, y, z] = [0, 0, 0], ry = 0, o = {}) { const X = w / 2, Z = d / 2, t = o.taper ?? 1, c = [[-X, 0, -Z], [X, 0, -Z], [X, 0, Z], [-X, 0, Z], [-X * t, h, -Z * t], [X * t, h, -Z * t], [X * t, h, Z * t], [-X * t, h, Z * t]].map(q => V.add(V.rotY(q, ry), [x, y, z])), f = [[c[3], c[2], c[6], c[7]], [c[1], c[0], c[4], c[5]], [c[2], c[1], c[5], c[6]], [c[0], c[3], c[7], c[4]]]; if (o.top !== false) f.push([c[7], c[6], c[5], c[4]]); if (o.bottom) f.push([c[0], c[1], c[2], c[3]]); return F.quads(f); },
  move(g, [x, y, z], ry = 0, s = 1) { const c = Math.cos(ry), q = Math.sin(ry), p = g.p.slice(), n = g.n.slice(); for (let k = 0; k < p.length; k += 3) { const a = p[k] * s, b = p[k + 2] * s; p[k] = a * c + b * q + x; p[k + 1] = p[k + 1] * s + y; p[k + 2] = -a * q + b * c + z; const d = n[k], e = n[k + 2]; n[k] = d * c + e * q; n[k + 2] = -d * q + e * c; } return { p, n, i: g.i }; },
  merge(...gs) { const p = [], n = [], i = []; for (const g of gs) { const b = p.length / 3; for (const v of g.p) p.push(v); for (const v of g.n) n.push(v); for (const v of g.i) i.push(v + b); } return { p, n, i }; }
};
const curve = (pts, step = .5) => { // плавная линия через точки
  const out = [], P = pts; for (let k = 0; k < P.length - 1; k++) { const a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)], L = Math.hypot(...b.map((v, q) => c[q] - v)), n = Math.max(1, Math.round(L / step)); for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; out.push(b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } out.push(P[P.length - 1].slice()); return out;
};

const PS = root.__PS = { PI, TAU, clamp, lerp, smooth, hash, noise2, noise3, fbm2, rng, V, hex, toLab, toRgb, ROLES, R, MULTI, PW, PH, F, curve };
})(typeof window !== 'undefined' ? window : globalThis);
