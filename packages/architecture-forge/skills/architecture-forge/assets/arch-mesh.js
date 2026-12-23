/* Кузница архитектуры · сетка (без движка). Части уровня → треугольники по материалам.
   Нужен arch-core.js; archsys.js (META ARCHITECTURE SYSTEM, MIT) — для Z-GUARD и отпечатка.
   const G = ArchMesh.build(L, { decor: true, voxel: false });  // G.kit — треугольники, G.groups — по материалам */
var ArchMesh = (() => {
'use strict';
const { M, C, hash, rng, clamp, lerp, DIR, TAU, HEAD } = ArchForge;
function Emit() { const C3 = [], K = [], S = [], Wt = [], Mo = [], P = [], LEAF = []; let cur = { mat: 0, shade: 1, wet: 0, moss: 0, part: -1, leaf: 0 };
  const e = { C: C3, K, S, W: Wt, G: Mo, P, LEAF, parent: [-1], get count() { return K.length; },
    with(o, fn) { const prev = cur; cur = { ...cur, ...o }; if (o.part !== undefined && o.part !== prev.part) { cur.leaf = e.parent.length; e.parent.push(prev.leaf); } try { fn(); } finally { cur = prev; } },
    tri(a, b, c) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * nx + ny * ny + nz * nz < 1e-12) return;
      C3.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); K.push(cur.mat); S.push(cur.shade); Wt.push(cur.wet); Mo.push(cur.moss); P.push(cur.part); LEAF.push(cur.leaf); },
    quad(a, b, c, d) { e.tri(a, b, c); e.tri(a, c, d); } };
  return e; }
/* локальные координаты части: x вдоль, z поперёк, поворот yaw вокруг Y */
const frame = (p, yaw = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (x, y, z) => [p[0] + x * c - z * s, p[1] + y, p[2] + x * s + z * c]; };
function box(e, p, s, yaw = 0, o = {}) { const f = frame(p, yaw), w = s[0] / 2, h = s[1], d = s[2] / 2, y0 = o.y0 ?? 0;
  const v = [f(-w, y0, -d), f(w, y0, -d), f(w, y0, d), f(-w, y0, d), f(-w, h, -d), f(w, h, -d), f(w, h, d), f(-w, h, d)];
  e.quad(v[4], v[7], v[6], v[5]); e.quad(v[0], v[1], v[5], v[4]); e.quad(v[1], v[2], v[6], v[5]); e.quad(v[2], v[3], v[7], v[6]); e.quad(v[3], v[0], v[4], v[7]); if (o.bottom) e.quad(v[0], v[3], v[2], v[1]); }
function jagwall(e, p, s, yaw, seed) { const f = frame(p, yaw), w = s[0] / 2, d = s[2] / 2, n = Math.max(2, Math.round(s[0] / .7)), r = rng(seed), H = [];
  for (let k = 0; k <= n; k++) H.push(s[1] * (k === 0 || k === n ? r.r(.25, .7) : r.r(.35, 1))); for (let k = 0; k < n; k++) { const x0 = -w + s[0] * k / n, x1 = -w + s[0] * (k + 1) / n, h0 = H[k], h1 = H[k + 1];
    e.quad(f(x0, 0, d), f(x1, 0, d), f(x1, h1, d), f(x0, h0, d)); e.quad(f(x1, 0, -d), f(x0, 0, -d), f(x0, h0, -d), f(x1, h1, -d)); e.quad(f(x0, h0, d), f(x1, h1, d), f(x1, h1, -d), f(x0, h0, -d)); }
  e.quad(f(-w, 0, -d), f(-w, 0, d), f(-w, H[0], d), f(-w, H[0], -d)); e.quad(f(w, 0, d), f(w, 0, -d), f(w, H[n], -d), f(w, H[n], d)); }
function cyl(e, p, r0, r1, h, n = 8, o = {}) { const at = (r, y, k) => [p[0] + Math.cos(k / n * TAU + (o.rot || 0)) * r, p[1] + y, p[2] + Math.sin(k / n * TAU + (o.rot || 0)) * r], y0 = o.y0 ?? 0;
  for (let k = 0; k < n; k++) { if (r1 > 1e-3) e.quad(at(r0, y0, k), at(r0, y0, k + 1), at(r1, h, k + 1), at(r1, h, k)); else e.tri(at(r0, y0, k), at(r0, y0, k + 1), [p[0], p[1] + h, p[2]]); if (r1 > 1e-3 && o.cap !== false) e.tri([p[0], p[1] + h, p[2]], at(r1, h, k + 1), at(r1, h, k)); if (o.bottom) e.tri([p[0], p[1] + y0, p[2]], at(r0, y0, k), at(r0, y0, k + 1)); } }
function dome(e, p, r, n = 10, ry = r) { const rings = 4; for (let j = 0; j < rings; j++) { const a0 = j / rings * Math.PI / 2, a1 = (j + 1) / rings * Math.PI / 2; for (let k = 0; k < n; k++) { const at = (a, q) => [p[0] + Math.cos(q / n * TAU) * Math.cos(a) * r, p[1] + Math.sin(a) * ry, p[2] + Math.sin(q / n * TAU) * Math.cos(a) * r];
      if (j === rings - 1) e.tri(at(a0, k), at(a0, k + 1), [p[0], p[1] + ry, p[2]]); else e.quad(at(a0, k), at(a0, k + 1), at(a1, k + 1), at(a1, k)); } } }
function rock(e, p, r, h, seed, n = 9, flat = false) { const q = rng(seed), R = Array.from({ length: n }, () => q.r(.72, 1.18)), lv = [0, .45, .8, 1], tw = q.r(-.4, .4);
  const at = (j, k) => { const a = k / n * TAU + tw * lv[j], s = R[k % n] * (1 - lv[j] * q.r(0, .0) - (j === 3 ? .32 : j === 2 ? .12 : 0)) * r * (1 + .12 * Math.sin(k * 2.3 + j * 1.7 + seed % 7)); return [p[0] + Math.cos(a) * s, p[1] + h * lv[j] + (j === 3 && !flat ? (hash(seed, k) % 100) / 100 * .25 * r : 0), p[2] + Math.sin(a) * s]; };
  for (let j = 0; j < 3; j++) for (let k = 0; k < n; k++) e.quad(at(j, k), at(j, k + 1), at(j + 1, k + 1), at(j + 1, k)); const top = [p[0], p[1] + h * (flat ? 1 : 1.02), p[2]]; for (let k = 0; k < n; k++) e.tri(top, at(3, k + 1), at(3, k)); }
/* стена с аркой: пролёт ow, пяты на высоте hs, всё по образу «арочного обрамления» */
function archwall(e, p, s, yaw, ow, hs, k = 8) { const f = frame(p, yaw), W = s[0] / 2, H = s[1], d = s[2] / 2, r = Math.min(ow / 2, W - .2, H - hs - .15), F = (u, v, z) => f(u, v, z);
  for (const z of [d, -d]) { const fl = z > 0; const q = (a, b, c, dd) => fl ? e.quad(a, b, c, dd) : e.quad(b, a, dd, c);
    q(F(-W, 0, z), F(-r, 0, z), F(-r, hs, z), F(-W, hs, z)); q(F(r, 0, z), F(W, 0, z), F(W, hs, z), F(r, hs, z));
    const path = [[-W, hs], [-W, H], [W, H], [W, hs]], seg = [0, H - hs, W * 2, H - hs], tot = seg.reduce((a, b) => a + b), on = t => { let s0 = t * tot; for (let i = 0; i < 3; i++) { if (s0 <= seg[i + 1] || i === 2) { const u = clamp(s0 / seg[i + 1]); return [lerp(path[i][0], path[i + 1][0], u), lerp(path[i][1], path[i + 1][1], u)]; } s0 -= seg[i + 1]; } };
    for (let i = 0; i < k; i++) { const a0 = Math.PI - i / k * Math.PI, a1 = Math.PI - (i + 1) / k * Math.PI, P0 = [Math.cos(a0) * r, hs + Math.sin(a0) * r], P1 = [Math.cos(a1) * r, hs + Math.sin(a1) * r], Q0 = on(i / k), Q1 = on((i + 1) / k);
      q(F(P0[0], P0[1], z), F(P1[0], P1[1], z), F(Q1[0], Q1[1], z), F(Q0[0], Q0[1], z)); } }
  for (let i = 0; i < k; i++) { const a0 = Math.PI - i / k * Math.PI, a1 = Math.PI - (i + 1) / k * Math.PI; e.quad(F(Math.cos(a1) * r, hs + Math.sin(a1) * r, d), F(Math.cos(a0) * r, hs + Math.sin(a0) * r, d), F(Math.cos(a0) * r, hs + Math.sin(a0) * r, -d), F(Math.cos(a1) * r, hs + Math.sin(a1) * r, -d)); }
  e.quad(F(-r, 0, d), F(-r, hs, d), F(-r, hs, -d), F(-r, 0, -d)); e.quad(F(r, hs, d), F(r, 0, d), F(r, 0, -d), F(r, hs, -d));
  e.quad(F(-W, H, d), F(W, H, d), F(W, H, -d), F(-W, H, -d)); e.quad(F(-W, 0, -d), F(-W, 0, d), F(-W, H, d), F(-W, H, -d)); e.quad(F(W, 0, d), F(W, 0, -d), F(W, H, -d), F(W, H, d)); }
function rod(e, a, b, r, n = 4) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = d.map(v => v / l), up = Math.abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; let s = cr(u, up); const sl = Math.hypot(...s); s = s.map(v => v / sl); const t = cr(u, s);
  const at = (c, i) => c.map((v, k) => v + r * (s[k] * Math.cos(i * TAU / n) + t[k] * Math.sin(i * TAU / n))); for (let i = 0; i < n; i++) e.quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i)); }
function disc(e, p, r, n = 10, seed = 1) { const q = rng(seed); const R = Array.from({ length: n }, () => r * q.r(.7, 1.15)); for (let k = 0; k < n; k++) e.tri(p, [p[0] + Math.cos((k + 1) / n * TAU) * R[(k + 1) % n], p[1], p[2] + Math.sin((k + 1) / n * TAU) * R[(k + 1) % n]], [p[0] + Math.cos(k / n * TAU) * R[k], p[1], p[2] + Math.sin(k / n * TAU) * R[k]]); }
/* ---------- готика «Синего тумана» как генератор: ланцетное окно, роза, контрфорс. Все размеры — параметры, у каждого seed свои ----------
   lancet: w ширина, h высота, k острота свода 0..1, d вынос резьбы, rings число обводов резьбы, trac — средник и круглое окошко в своде (широкие окна), sill — подоконник */
function archOutline(w, h, k, n = 7) { const R = w * (.5 + k * .55), hs = Math.max(.1, h - Math.sqrt(Math.max(0, R * R - (R - w / 2) ** 2))), cx = R - w / 2, a1 = Math.acos(Math.min(1, cx / R)), pts = [[w / 2, 0], [w / 2, hs]];
  for (let i = 1; i <= n; i++) { const a = a1 * i / n; pts.push([-cx + R * Math.cos(a), hs + R * Math.sin(a)]); } for (let i = n - 1; i >= 1; i--) { const a = a1 * i / n; pts.push([cx - R * Math.cos(a), hs + R * Math.sin(a)]); }
  pts.push([-w / 2, hs], [-w / 2, 0]); return { pts, hs, top: hs + R * Math.sin(a1) }; }
function lancet(e, p) { const f = frame(p.p, p.yaw || 0), w = p.w, h = p.h, k = p.k ?? .6, d = p.d ?? .16, rings = p.rings ?? 1, bw = p.bw ?? Math.max(.1, w * .09);
  const { pts, hs } = archOutline(w, h, k), cen = [0, h * .45];
  /* ниша: тёмное стекло чуть впереди стены */ e.with({ mat: p.glass ?? M.dark, part: p.id }, () => { for (let i = 0; i + 1 < pts.length; i++) e.tri(f(cen[0], cen[1], .015), f(pts[i][0], pts[i][1], .015), f(pts[i + 1][0], pts[i + 1][1], .015)); });
  /* обводы резьбы: каждый следующий уже и глубже — тень ступенями */ for (let r = 0; r < rings; r++) { const sc = 1 + r * .18, z0 = .02 + r * .01, z1 = d * (1 - r * .3), wb = bw * (1 - r * .25);
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], nx = b[1] - a[1], ny = -(b[0] - a[0]), l = Math.hypot(nx, ny) || 1, ox = nx / l * wb, oy = ny / l * wb;
      const A = [a[0] * sc, a[1] * (r ? 1 + r * .06 : 1)], B = [b[0] * sc, b[1] * (r ? 1 + r * .06 : 1)];
      e.quad(f(A[0], A[1], z1), f(B[0], B[1], z1), f(B[0] + ox, B[1] + oy, z1), f(A[0] + ox, A[1] + oy, z1)); e.quad(f(A[0], A[1], z0), f(B[0], B[1], z0), f(B[0], B[1], z1), f(A[0], A[1], z1)); e.quad(f(A[0] + ox, A[1] + oy, z1), f(B[0] + ox, B[1] + oy, z1), f(B[0] + ox, B[1] + oy, z0), f(A[0] + ox, A[1] + oy, z0)); } }
  if (p.sill !== false) box(e, f(0, -.07, d * .5 + .02), [w + bw * 2.4, .14, d + .04], p.yaw || 0);
  if (p.trac && w > 1.1) { box(e, f(0, 0, .06), [Math.max(.07, w * .06), hs + .05, .08], p.yaw || 0); const rr = w * .22, cy = hs + (h - hs) * .45; for (let i = 0; i < 10; i++) { const a0 = i / 10 * TAU, a1 = (i + 1) / 10 * TAU; e.quad(f(Math.cos(a0) * rr, cy + Math.sin(a0) * rr, .07), f(Math.cos(a1) * rr, cy + Math.sin(a1) * rr, .07), f(Math.cos(a1) * rr * .78, cy + Math.sin(a1) * rr * .78, .07), f(Math.cos(a0) * rr * .78, cy + Math.sin(a0) * rr * .78, .07)); } } }
/* роза: круглое окно со спицами и лепестками; n спиц, r радиус */
function rose(e, p) { const f = frame(p.p, p.yaw || 0), R = p.r, n = p.n ?? 12, d = p.d ?? .14;
  e.with({ mat: p.glass ?? M.dark, part: p.id }, () => { for (let i = 0; i < 24; i++) e.tri(f(0, 0, .015), f(Math.cos(i / 24 * TAU) * R, Math.sin(i / 24 * TAU) * R, .015), f(Math.cos((i + 1) / 24 * TAU) * R, Math.sin((i + 1) / 24 * TAU) * R, .015)); });
  for (const [r0, r1] of [[R, R * 1.14], [R * .3, R * .38]]) for (let i = 0; i < 24; i++) { const a0 = i / 24 * TAU, a1 = (i + 1) / 24 * TAU; e.quad(f(Math.cos(a0) * r0, Math.sin(a0) * r0, d), f(Math.cos(a1) * r0, Math.sin(a1) * r0, d), f(Math.cos(a1) * r1, Math.sin(a1) * r1, d), f(Math.cos(a0) * r1, Math.sin(a0) * r1, d)); }
  for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s2 = Math.sin(a), w = R * .035; e.quad(f(c * R * .36 - s2 * w, s2 * R * .36 + c * w, d * .8), f(c * R - s2 * w, s2 * R + c * w, d * .8), f(c * R + s2 * w, s2 * R - c * w, d * .8), f(c * R * .36 + s2 * w, s2 * R * .36 - c * w, d * .8)); } }
/* контрфорс: ступенчатый столб с наклонными «плечами»; fly — летящая аркбутана к стене на высоте top */
function buttress(e, p) { const f = frame(p.p, p.yaw || 0), w = p.w ?? .7, h = p.h, steps = p.steps ?? 3, dep = p.dep ?? 1.4; let y = 0;
  for (let k = 0; k < steps; k++) { const dd = dep * (1 - k / steps * .6), hh = h / steps; box(e, f(0, y, dd / 2), [w, hh, dd], p.yaw || 0); const d2 = dep * (1 - (k + 1) / steps * .6);
    e.quad(f(-w / 2, y + hh, dd), f(w / 2, y + hh, dd), f(w / 2, y + hh + .35, d2), f(-w / 2, y + hh + .35, d2)); y += hh; }
  cyl(e, f(0, h, dep * .2), w * .3, 0, h * .12 + .6, 4, { rot: Math.PI / 4 + (p.yaw || 0) });
  if (p.fly) { const n = 6, out = p.fly; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, z0 = dep * .3 + (out - dep * .3) * t0, z1 = dep * .3 + (out - dep * .3) * t1, y0 = h * .82 + Math.sin(t0 * Math.PI / 2) * h * .25, y1 = h * .82 + Math.sin(t1 * Math.PI / 2) * h * .25;
      box(e, f(0, (y0 + y1) / 2 - .2, -(z0 + z1) / 2 + dep * .6), [w * .55, .4, Math.abs(z1 - z0) + .05], p.yaw || 0); } } }
/* корни ломают камень: от трещины в стене вниз по кладке и веером по полу — плоско, не выше 0.12 над плитой (проход свободен); у стены раскрытый шов */
function roots(e, p) { const q = rng(p.seed || p.id), a = p.p, b = p.to, n = p.n ?? q.int(3, 5), nrm = p.normal || [0, 0, 1];
  e.with({ mat: M.dark }, () => { const f = frame(a, Math.atan2(nrm[0], nrm[2])); box(e, f(0, -(a[1] - b[1]) - .02, .012), [.07, Math.max(.3, a[1] - b[1]) + .25, .03], Math.atan2(nrm[0], nrm[2])); });
  for (let k = 0; k < n; k++) { const pts = [], ang = Math.atan2(b[2] - a[2], b[0] - a[0]) + (k - (n - 1) / 2) * .55 + q.r(-.2, .2), len = q.r(1.2, 2.6);
    pts.push([a[0] + nrm[0] * .05, a[1], a[2] + nrm[2] * .05]); for (let m = 1; m <= 3; m++) { const t = m / 3; pts.push([lerp(a[0], b[0], t) + nrm[0] * .06 + q.r(-.08, .08), lerp(a[1], b[1] + .05, t), lerp(a[2], b[2], t) + nrm[2] * .06 + q.r(-.08, .08)]); }
    for (let m = 1; m <= 4; m++) { const t = m / 4; pts.push([b[0] + Math.cos(ang) * len * t + q.r(-.12, .12), b[1] + .05 + Math.sin(t * 9 + k) * .015, b[2] + Math.sin(ang) * len * t + q.r(-.12, .12)]); }
    for (let m = 0; m + 1 < pts.length; m++) rod(e, pts[m], pts[m + 1], (p.r ?? .07) * (1 - m / pts.length * .7), 4); } }
/* ---------- одна часть уровня ---------- */
function part(e, p) { const sh = 1 + ((hash(p.id, p.p?.[0] || 0) % 100) / 100 - .5) * .16;
  e.with({ mat: p.mat, part: p.id, shade: sh * (p.shade || 1), wet: p.wet || 0, moss: p.moss || 0 }, () => { switch (p.shape) {
    case 'box': box(e, p.p, p.s, p.yaw || 0, { bottom: p.bottom }); break;
    case 'jagwall': jagwall(e, p.p, p.s, p.yaw || 0, p.jag); break;
    case 'cyl': cyl(e, p.p, p.r, p.r1 ?? p.r, p.h, p.n || 10, { cap: p.cap }); break;
    case 'cone': cyl(e, p.p, p.r, 0, p.h, p.n || 10); break;
    case 'pyr': cyl(e, p.p, p.r, 0, p.h, 4, { rot: Math.PI / 4 + (p.yaw || 0) }); break;
    case 'gable': { const f = frame(p.p, p.yaw || 0), w = p.s[0] / 2, h = p.s[1], d = p.s[2] / 2, o = p.over ?? .25; e.quad(f(-w - o, 0, -d - o), f(w + o, 0, -d - o), f(w + o, h, 0), f(-w - o, h, 0)); e.quad(f(w + o, 0, d + o), f(-w - o, 0, d + o), f(-w - o, h, 0), f(w + o, h, 0)); e.tri(f(-w, 0, d), f(-w, 0, -d), f(-w, h, 0)); e.tri(f(w, 0, -d), f(w, 0, d), f(w, h, 0)); break; }
    case 'dome': dome(e, p.p, p.r, p.n || 12, p.ry ?? p.r); break;
    case 'rock': rock(e, p.p, p.r, p.h, p.seed || p.id * 7 + 3, p.n || 9, p.flat); break;
    case 'archwall': archwall(e, p.p, p.s, p.yaw || 0, p.ow, p.hs, p.k || 8); break;
    case 'rail': { const a = p.a, b = p.b, l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / 1)), h = p.h ?? 1; for (let k = 0; k <= n; k++) { const t = k / n; box(e, [lerp(a[0], b[0], t), a[1], lerp(a[2], b[2], t)], [.07, h, .07]); } box(e, [(a[0] + b[0]) / 2, a[1] + h - .06, (a[2] + b[2]) / 2], [l + .07, .06, .08], Math.atan2(b[2] - a[2], b[0] - a[0])); break; }
    case 'pane': { const f = frame(p.p, p.yaw), w = p.s[0] / 2, h = p.s[1]; e.quad(f(-w, 0, 0), f(-w, h, 0), f(w, h, 0), f(w, 0, 0)); break; }
    case 'lamp': { const [x, y, z] = p.p, r = p.r; e.with({ mat: M.metal }, () => rod(e, [x, y + r, z], [x, y + r + (p.hang || .35), z], .025, 3)); const v = [[x, y + r, z], [x + r, y, z], [x, y, z + r], [x - r, y, z], [x, y, z - r], [x, y - r * 1.4, z]]; for (let k = 1; k <= 4; k++) { e.tri(v[0], v[k % 4 + 1], v[k]); e.tri(v[5], v[k], v[k % 4 + 1]); } break; }
    case 'rope': { const a = p.a, b = p.b, n = 6, at = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * (p.sag ?? .35), lerp(a[2], b[2], t)]; for (let k = 0; k < n; k++) rod(e, at(k / n), at((k + 1) / n), p.r ?? .025, 3); break; }
    case 'root': rod(e, p.p, p.to, p.r ?? .06, p.sides ?? 4); break;
    case 'puddle': disc(e, p.p, p.r, 10, p.id); break;
    case 'plank': { const f = frame(p.p, p.yaw || 0); box(e, p.p, p.s, p.yaw || 0); break; }
    case 'roots': roots(e, p); break;
    case 'lancet': lancet(e, p); break;
    case 'rose': rose(e, p); break;
    case 'buttress': buttress(e, p); break;
    case 'zm': if (ArchMesh.zm) zmBuilding(e, p); else box(e, p.p, [p.R * 2, p.H, p.R * 2]); break;
    default: if (p.s) box(e, p.p, p.s, p.yaw || 0); } }); }
/* здание из «Бесконечной архитектуры» (arhitektura.mjs): план × объём × крыша, байт в байт их сборщиком */
/* дом не выходит за свой участок там, где ходит герой: крыльцо и навес ниже 2.4 м за границей участка убираются, выше — балконы и карнизы над улицей можно */
function zmClamp(f, from, to, p) { const q = p.lot; if (!q) return; const lo = (p.p[1] || 0) + 2.4, out = k => f[k] < q[0] || f[k] > q[2] || f[k + 2] < q[1] || f[k + 2] > q[3];
  for (let v = from; v + 2 < to; v += 3) { const k = v * 10; if (Math.min(f[k + 1], f[k + 11], f[k + 21]) >= lo || !(out(k) || out(k + 10) || out(k + 20))) continue; for (const u of [10, 20]) { f[k + u] = f[k]; f[k + u + 1] = f[k + 1]; f[k + u + 2] = f[k + 2]; } } }
function zmBuilding(e, p) { const Z = ArchMesh.zm, d = Z.dice(p.seed >>> 0), b = new Z.Builder(true); b.at(p.p[0], p.p[1], p.p[2], p.turn || 0); b.paint(p.style, d); Z.building(b, p.style, d, p.R, p.H, p.mass ?? null); if (p.dress !== false) Z.dress(b, d, p.R, p.H);
  const f = b.f, B = b.b, KW = Z.KIND; zmClamp(f, 0, b.n, p); for (let i = 0; i + 2 < b.n; i += 3) { const k = B[(i) * 40 + 23], mat = k === KW.roof ? M.roof : k === KW.glass || k === KW.screen || k === KW.shop ? M.glass : k === KW.metal ? M.metal : k === KW.green ? M.soil : k === KW.neon ? M.lamp : k === KW.trim ? M.concrete : (p.mat ?? M.plaster);
    e.with({ mat }, () => e.tri([f[i * 10], f[i * 10 + 1], f[i * 10 + 2]], [f[(i + 1) * 10], f[(i + 1) * 10 + 1], f[(i + 1) * 10 + 2]], [f[(i + 2) * 10], f[(i + 2) * 10 + 1], f[(i + 2) * 10 + 2]])); } }
/* ---------- полы: плита, ступени, настил, наклон после корня ---------- */
function floors(e, L, skip) { for (const s of L.all()) { if (s.kind === 'ground' || s.kind === 'debris' || skip?.(s)) continue; /* обломки рисуют свои глыбы */ const x0 = L.x0 + s.i * C, z0 = L.z0 + s.j * C, th = s.thick ?? (s.kind === 'bridge' || s.kind === 'plank' ? .22 : .45), base = s.y - th;
    e.with({ mat: s.mat, part: -2 - L.id(s), shade: 1 + (s.wear || 0) * .18 - (s.trail ? .1 : 0), moss: s.overgrow || 0, wet: s.wet || 0 }, () => {
      if (s.ramp >= 0 && s.kind === 'stair') { /* ступени одной оболочкой: верх, подступёнок, бока полосами — без внутренних совпадающих граней */ const n = 4, d = s.ramp, tops = [];
        const at = (t, w, y) => d === 0 ? [x0 + C * t, y, z0 + C * w] : d === 2 ? [x0 + C * (1 - t), y, z0 + C * w] : d === 1 ? [x0 + C * w, y, z0 + C * t] : [x0 + C * w, y, z0 + C * (1 - t)];
        const oq = (a, b, c, q, nn) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (cr[0] * nn[0] + cr[1] * nn[1] + cr[2] * nn[2] < 0) e.quad(q, c, b, a); else e.quad(a, b, c, q); };
        const fw = d === 0 ? [1, 0, 0] : d === 2 ? [-1, 0, 0] : d === 1 ? [0, 0, 1] : [0, 0, -1], sd = d === 0 || d === 2 ? [0, 0, 1] : [1, 0, 0];
        for (let k = 0; k < n; k++) tops.push(s.y + s.rise * (k + 1) / n);
        for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, y = tops[k], yl = k ? tops[k - 1] : base;
          oq(at(t0, 0, y), at(t1, 0, y), at(t1, 1, y), at(t0, 1, y), [0, 1, 0]);
          oq(at(t0, 0, yl), at(t0, 1, yl), at(t0, 1, y), at(t0, 0, y), fw.map(v => -v));
          oq(at(t0, 0, base), at(t1, 0, base), at(t1, 0, y), at(t0, 0, y), sd.map(v => -v)); oq(at(t0, 1, base), at(t1, 1, base), at(t1, 1, y), at(t0, 1, y), sd); }
        oq(at(1, 0, base), at(1, 1, base), at(1, 1, tops[n - 1]), at(1, 0, tops[n - 1]), fw); return; }
      const h = (u, v) => L.heightAt(s, u, v) + (s.heave ? s.heave * ([u, v, 1 - u, 1 - v][s.tilt || 0]) : 0), P = (u, v, y) => [x0 + u * C, y ?? h(u, v), z0 + v * C];
      e.quad(P(0, 0), P(0, 1), P(1, 1), P(1, 0));
      /* бока плиты: только та часть, что не закрыта соседом — без совпадающих граней */
      for (let d = 0; d < 4; d++) { const [a, b] = [[[1, 0], [1, 1]], [[1, 1], [0, 1]], [[0, 1], [0, 0]], [[0, 0], [1, 0]]][d], ha = h(a[0], a[1]), hb = h(b[0], b[1]); let nb = null, best = -1;
        for (const t of L.slabs(s.i + DIR[d][0], s.j + DIR[d][1])) { const tt = L.top(t), tb = t.y - (t.thick ?? .45), ov = Math.min(tt, L.top(s)) - Math.max(tb, base); if (ov > best) { best = ov; nb = t; } }
        if (!nb || best <= 0) { e.quad(P(a[0], a[1], base), P(b[0], b[1], base), P(b[0], b[1]), P(a[0], a[1])); continue; }
        const nt = L.edgeH(nb, (d + 2) % 4), nbase = nb.y - (nb.thick ?? .45);
        if (Math.max(ha, hb) > nt + .02) e.quad(P(a[0], a[1], Math.min(ha, Math.max(base, nt))), P(b[0], b[1], Math.min(hb, Math.max(base, nt))), P(b[0], b[1]), P(a[0], a[1]));
        if (nbase > base + .02) e.quad(P(a[0], a[1], base), P(b[0], b[1], base), P(b[0], b[1], Math.min(hb, nbase)), P(a[0], a[1], Math.min(ha, nbase))); }
      if (s.kind === 'bridge' || s.kind === 'plank' || s.under) e.quad(P(0, 0, base), P(1, 0, base), P(1, 1, base), P(0, 1, base)); }); } }
/* ---------- земля до горизонта: без ровных краёв, дальний ряд гор/руин ---------- */
function terrain(e, L) { if (!L.terrainH) return; const R0 = 0, R1 = 190, rings = 46, n = 120, at = (j, k) => { const t = j / rings, r = R0 + (R1 - R0) * t * t, a = k / n * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, L.terrainH(x, z), z]; };
  e.with({ mat: L.terrainMat ?? M.ground, part: -1, shade: 1 }, () => { for (let j = 0; j < rings; j++) for (let k = 0; k < n; k++) { const a = at(j, k), b = at(j, k + 1), c = at(j + 1, k + 1), d = at(j + 1, k); if (j === 0) e.tri([0, L.terrainH(0, 0), 0], c, d); else e.quad(a, d, c, b); } });
  if (L.waterY != null) e.with({ mat: M.water, part: -1, wet: 1 }, () => { const r = L.waterR || 120; for (let k = 0; k < 48; k++) e.tri([L.waterC?.[0] || 0, L.waterY, L.waterC?.[1] || 0], [Math.cos((k + 1) / 48 * TAU) * r + (L.waterC?.[0] || 0), L.waterY, Math.sin((k + 1) / 48 * TAU) * r + (L.waterC?.[1] || 0)], [Math.cos(k / 48 * TAU) * r + (L.waterC?.[0] || 0), L.waterY, Math.sin(k / 48 * TAU) * r + (L.waterC?.[1] || 0)]); }); }
/* ---------- ДЕКОР (стадия из «Улучшателя моделей», construction.py → JS) ----------
   Каждая простая форма получает колонны, резьбу, карнизы и швы. Правила источника:
   новое только в разрешённом зазоре (allowance), бюджет max_added_fraction, полостей не заполнять,
   исходную часть и столкновения не менять; цвет от исходной части ×(0.94…1.2). */
const RECIPES = { wall: 'arch_trim', jag: 'arch_trim', pier: 'capital_buttresses', pillar: 'capital_buttresses', tower: 'courses_corbels', house: 'cornice_quoins', arch: 'archivolt' };
function clearance(L, x, z, y, nx, nz) { /* сколько можно выступить наружу: у дороги героя тонко, над головой и вдали шире */ const [i, j] = L.cellOf(x + nx * .9, z + nz * .9); const walk = L.slabs(i, j).some(s => s.y > y - 1 && s.y < y + 6); return walk ? .07 : .26; }
function decorate(e, L, opt = {}) { const stats = { parts: 0, recipes: {}, addedVol: 0, hostVol: 0, rejected: 0 }, out = [];
  for (const p of L.parts) { const role = p.role || (p.part === 'wall' ? (p.shape === 'jagwall' ? 'jag' : 'wall') : p.part === 'pier' ? 'pier' : p.part === 'pillar' ? 'pillar' : p.part === 'tower' && p.shape === 'cyl' ? 'tower' : p.part === 'house' ? 'house' : p.shape === 'archwall' ? 'arch' : null), rec = RECIPES[role]; if (!rec || p.nodecor) continue;
    const vol = p.s ? p.s[0] * p.s[1] * p.s[2] : p.r ? Math.PI * p.r * p.r * (p.h || 1) : 0; if (vol < .3) continue; const budget = vol * (opt.maxAdded ?? .35); let used = 0; const add = (fn, v, shade = 1.08) => { if (used + v > budget) { stats.rejected++; return; } used += v; e.with({ mat: p.mat, part: p.id, shade: shade * (1 + ((hash(p.id, used) % 10) - 5) * .006), moss: p.moss || 0 }, fn); };
    const sr = rng(hash('decor', p.id, L.seed));
    e.with({ part: 100000 + p.id }, () => {
      if (rec === 'arch_trim' && p.s && p.s[1] >= 1.4 && p.s[0] >= 1.2) { const [L0, H, T] = p.s, f = frame(p.p, p.yaw || 0), nx = -Math.sin(p.yaw || 0), nz = Math.cos(p.yaw || 0), jag = p.shape === 'jagwall';
        for (const side of [1, -1]) { const al = clearance(L, p.p[0] + nx * side * T / 2, p.p[2] + nz * side * T / 2, p.p[1], nx * side, nz * side), z = side * (T / 2), pr = Math.min(al, .06);
          /* цоколь */ add(() => box(e, f(0, 0, z + side * (pr - .03) / 2), [L0 + .05, .42, pr + .03], p.yaw || 0), L0 * .42 * pr, .94);
          /* швы: ряды кладки чуть выступают, между ними тень-шов */ const top = jag ? H * .3 : H - .3; for (let y = .62; y < top; y += .58) add(() => box(e, f(0, y, z + side * .0), [L0 - .06, .46, .05], p.yaw || 0), L0 * .46 * .024, sr.r(.96, 1.06));
          /* колонны-пилястры с капителью через ~3 м, у дороги тоньше */ const n = Math.floor(L0 / 2.9); for (let k = 1; k <= n && !jag; k++) { const x = -L0 / 2 + L0 * k / (n + 1), w = .34, dp = Math.min(al, .14);
            add(() => { box(e, f(x, 0, z + side * (dp - .03) / 2), [w, H - .35, dp + .03], p.yaw || 0); box(e, f(x, H - .55, z + side * (dp + .03) / 2), [w * 1.5, .22, dp + .09], p.yaw || 0); }, w * H * dp, 1.12); }
          if (!jag) { /* карниз сверху, выносить можно — над головой */ const co = Math.min(.26, H > HEAD + .2 ? .26 : al); add(() => box(e, f(0, H - .22 + (p.id % 5) * .007, z + side * (co - .03) / 2), [L0 + .08, .26, co + .03], p.yaw || 0), L0 * .22 * co, 1.15);
            /* резьба: ряд зубчиков под карнизом */ const m = Math.floor(L0 / .5); add(() => { for (let k = 0; k < m; k++) box(e, f(-L0 / 2 + (k + .5) * L0 / m, H - .4, z + side * .04), [.18, .16, .14], p.yaw || 0); }, m * .003, 1.2);
            if (sr.yes(.7)) L.spot('ledge', f(sr.r(-L0 / 3, L0 / 3), H, z + side * co * .6), [0, 1, 0], { part: p.id, size: [1.2, .2, co], light: .8, why: 'карниз' }); } } stats.recipes.arch_trim = (stats.recipes.arch_trim || 0) + 1; }
      else if (rec === 'capital_buttresses') { const [x, y, z] = p.p, h = p.s ? p.s[1] : p.h, w = p.s ? p.s[0] / 2 : p.r; if (h < 1.2) return; const round = p.shape === 'cyl';
        for (const cy of [.11, .89]) add(() => round ? cyl(e, [x, y + h * cy - .14, z], w * 1.28, w * 1.28, .28, p.n || 10) : box(e, [x, y + h * cy - .14, z], [w * 2.5, .28, w * 2.5]), w * w * 1.1, 1.12);
        if (round) { /* каннелюры: тонкие рёбра по стволу */ add(() => { for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; box(e, [x + Math.cos(a) * w * .98, y + h * .14, z + Math.sin(a) * w * .98], [.06, h * .72, .06], a); } }, w * h * .05, .95); }
        else add(() => { for (const s of [-1, 1]) box(e, [x + s * w * 1.04, y + h * .14, z], [.12, h * .72, w * .66]); }, w * h * .1, .94);
        stats.recipes.capital_buttresses = (stats.recipes.capital_buttresses || 0) + 1; }
      else if (rec === 'courses_corbels') { const [x, y, z] = p.p, h = p.h, r = p.r; for (let yy = 2.6; yy < h - 1; yy += 2.6) add(() => cyl(e, [x, y + yy, z], r * 1.04, r * 1.04, .22, p.n || 12), r * r * .1, .92);
        add(() => { for (let k = 0; k < (p.n || 12); k++) { const a = (k + .5) / (p.n || 12) * TAU; box(e, [x + Math.cos(a) * r * 1.05, y + h - .7, z + Math.sin(a) * r * 1.05], [.24, .4, .3], a + Math.PI / 2); } }, r * .3, 1.15);
        L.spot('ledge', [x + r * 1.1, y + h - .3, z], [0, 1, 0], { part: p.id, size: [1, .2, .3], why: 'кронштейны под зубцами' }); stats.recipes.courses_corbels = (stats.recipes.courses_corbels || 0) + 1; }
      else if (rec === 'cornice_quoins' && p.s) { const [W, H, D] = p.s, f = frame(p.p, p.yaw || 0); add(() => box(e, f(0, H - .2, 0), [W + .3, .2, D + .3], p.yaw || 0), W * D * .06, 1.15);
        add(() => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = .2, k = 0; y < H - .5; y += .5, k++) box(e, f(sx * (W / 2 - .12 + (k % 2) * .03), y, sz * (D / 2 - .12 + (k % 2 ? 0 : .03))), [.3 + (k % 2) * .1, .4, .3 + (k % 2 ? 0 : .1)], p.yaw || 0); }, H * .08, 1.18);
        stats.recipes.cornice_quoins = (stats.recipes.cornice_quoins || 0) + 1; }
      else if (rec === 'archivolt' && p.s) { const f = frame(p.p, p.yaw || 0), r = Math.min(p.ow / 2, p.s[0] / 2 - .2, p.s[1] - p.hs - .15), k = 10, d = p.s[2] / 2;
        for (const side of [1, -1]) add(() => { for (let i = 0; i < k; i++) { const a = Math.PI * (i + .5) / k, px = Math.cos(a) * (r + .14), py = p.hs + Math.sin(a) * (r + .14); box(e, f(px, py - .14, side * (d + .03)), [.3, .28, .07], (p.yaw || 0) + (Math.PI / 2 - a) * 0); }
          box(e, f(0, p.hs + r + .05, side * (d + .05)), [.36, .5, .12], p.yaw || 0); /* замковый камень */ box(e, f(0, p.s[1] * .7 + .3, side * (d + .03)), [p.s[0], .16, .07], p.yaw || 0); }, r * .2, 1.13);
        stats.recipes.archivolt = (stats.recipes.archivolt || 0) + 1; } });
    stats.parts++; stats.addedVol += used; stats.hostVol += vol; }
  stats.addedFraction = +(stats.addedVol / Math.max(1, stats.hostVol)).toFixed(3); return stats; }
/* ---------- собрать уровень ---------- */
/* живое место садится на поверхность своей детали: ближайшая точка её треугольников + нормаль */
function closest(p, a, b, c) { const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return a;
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return b; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [a[0] + ab[0] * v, a[1] + ab[1] * v, a[2] + ab[2] * v]; }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return c; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [a[0] + ac[0] * w, a[1] + ac[1] * w, a[2] + ac[2] * w]; }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return [b[0] + (c[0] - b[0]) * w, b[1] + (c[1] - b[1]) * w, b[2] + (c[2] - b[2]) * w]; }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; return [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]; }
function seat(L, e) { const by = new Map(); for (let t = 0; t < e.K.length; t++) { let q = e.P[t]; if (q >= 100000) q -= 100000; if (q < 0) continue; (by.get(q) || by.set(q, []).get(q)).push(t); }
  for (const sp of L.spots) { const ts = by.get(sp.part); if (!ts || sp.kind === 'path' || sp.kind === 'yard') continue; let best = null, bd = 1e9, bn = null;
    for (const t of ts) { const o = t * 9, A = [e.C[o], e.C[o + 1], e.C[o + 2]], B = [e.C[o + 3], e.C[o + 4], e.C[o + 5]], Cc = [e.C[o + 6], e.C[o + 7], e.C[o + 8]], q = closest(sp.pos, A, B, Cc), d = Math.hypot(q[0] - sp.pos[0], q[1] - sp.pos[1], q[2] - sp.pos[2]); if (d < bd) { bd = d; best = q;
        const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; bn = n.map(x => x / l); } }
    if (!best) continue; if (bn[0] * sp.normal[0] + bn[1] * sp.normal[1] + bn[2] * sp.normal[2] < 0) bn = bn.map(x => -x); sp.moved = +bd.toFixed(2); sp.pos = best.map((v, k) => +(v + bn[k] * .02).toFixed(3)); sp.normal = bn.map(v => +v.toFixed(3)); } }
function build(L, o = {}) { const e = Emit(); floors(e, L, o.skipFloor); for (const p of L.parts) if (!o.skip?.(p)) part(e, p); const n0 = e.count; let decor = null; if (o.decor !== false) decor = decorate(e, L, o); seat(L, e);
  let z = null; const AS = typeof ArchSys !== 'undefined' ? ArchSys : null; if (AS && o.zguard !== false) z = AS.zguard(e, { eps: .012, snap: 512 }); if (o.terrain !== false) terrain(e, L); return { kit: e, decor, hostTris: n0, zguard: z }; }
/* по материалам — одна отрисовка на материал */
function groups(e) { const out = new Map(); for (let t = 0; t < e.K.length; t++) { const k = e.K[t]; let g = out.get(k); if (!g) out.set(k, g = []); g.push(t); } return out; }
return { zmClamp, build, groups, decorate, Emit, box, cyl, rod, RECIPES, closest };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ArchMesh;
