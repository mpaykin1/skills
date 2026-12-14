// CPU mirror of the baked damp wall and the wet floor shader, seen from the game camera (portrait phone),
// with the machine preview pasted in at z=0 → a whole-scene still for side-by-side checks without a browser.
import { h1, vn, fb } from '../../kit/tools/weather-cpu.mjs';
import { Canvas, toPNG } from '../../kit/tools/canvas-lite.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const W = +(process.argv[2] || 260), Hh = Math.round(W * 844 / 390), T = +(process.argv[3] || 1.3);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, fract = x => x - Math.floor(x), mix = (a, b, t) => a + (b - a) * t;
const cam = [0, 6.9, 26], fovV = 2 * Math.atan((5.3 / 26) / (390 / 844)), th = Math.tan(fovV / 2), asp = 390 / 844;
const fk = (.6 + .35 * .55), fireC = [fk, fk * .48, fk * .18], fogC = [.043, .09, .082];
const DROPS = [[-4.18, 1.0, 1.3, 2.7, 0], [4.72, 1.0, 1.15, 3.3, 1.1], [-1.6, 1.15, .6, 2.1, .4], [2.8, 1.25, 4.35, 3.9, 2.2], [.9, 1.3, 2.3, 2.9, .7]];
// machine still (from prev-machine.mjs, x -5.4..5.4, y 0..14.2) — raw PNG decode is not available, so read the rgb dump
const M = JSON.parse(readFileSync('preview.json', 'utf8'));
function wall(x, y) {
  const qx = x / 2.3, ix = Math.floor(qx), qy = y / 6.5 + ((((ix % 2) + 2) % 2) >= 1 ? .5 : 0), iy = Math.floor(qy), fx = qx - ix, fy = qy - iy;
  const sm = ss(0, .025, fx) * ss(1, .975, fx) * ss(0, .012, fy) * ss(1, .988, fy), hb = h1(ix, iy);
  let c = [mix(.014, .032, hb), mix(.034, .062, hb), mix(.03, .054, hb)].map(v => v * mix(.55, 1.2, fb(x * 1.5 + ix * 7, y * .35 + iy * 7)) * mix(.25, 1, sm) * mix(.45, 1.15, fb(x * .22 + 9, y * .22 + 9)));
  const rvx = Math.abs(fx - .5) * 2.3, rvy = ((y % .55) + .55) % .55 - .27; if (rvx >= 1.02 && Math.hypot(rvx - 1.08, rvy) <= .05) c = [.05, .03, .018];
  const st = vn(x * 4, y * .15 + vn(x * 1.3, 1) * 2), run = ss(.42, .8, st) * ss(-3, 7, y); c = c.map(v => v * (1 - run * .7));
  const ru = ss(.85, .95, vn(x * 2.5, y * .12)) * ss(.3, .6, vn(x * 6, y * .6)); c = c.map((v, k) => mix(v, [.07, .024, .008][k], ru * .85));
  const al = ss(2.5, -1.5, y + fb(x * 1.5, y * 1.5) * 2) * .75, af = mix(.6, 1.4, fb(x * 5, y * 5)); c = c.map((v, k) => mix(v, [.01, .035, .012][k] * af, al));
  return c.map(v => v * mix(.3, 1, ss(22, 13, y)) * mix(.45, 1, ss(-4, 1.5, y)));
}
function floor(px, pz, V) {
  const qx0 = px / 2.2, qy = pz / 1.6, qx = qx0 + Math.floor(qy) * .37, ix = Math.floor(qx), iy = Math.floor(qy), fx = qx - ix, fy = qy - iy, jn = Math.min(Math.min(fx, 1 - fx) * 2.2, Math.min(fy, 1 - fy) * 1.6);
  const hb = h1(ix, iy); let c = [mix(.018, .034, hb), mix(.02, .034, hb), mix(.018, .03, hb)].map(v => v * mix(.6, 1.25, fb(px * 2.5, pz * 2.5)) * mix(.55, 1, ss(0, .04, jn)));
  const oil = ss(3.2, .6, Math.abs(pz - 1.2) * 1.3 + Math.abs(px + .3) * .33) * ss(.3, .5, fb(px * .7 + 8, pz * .7 + 8));
  const pud = Math.max(ss(.46, .6, fb(px * .35 + 3, pz * .35 + 3) + (1 - ss(0, .1, jn)) * .25), oil);
  c = c.map((v, k) => mix(v, [.005, .007, .007][k], pud * .7)).map((v, k) => mix(v, [.003, .002, .001][k], oil * .8)); const rs = ss(.64, .8, vn(px * 1.7, pz * 1.7)) * (1 - pud); c = c.map((v, k) => v + [.05, .022, .01][k] * rs);
  let gx = (vn(px * 9, pz * 9) - .5) * .1 * (1 - pud * .85), gz = (vn(px * 9 + 7, pz * 9 + 7) - .5) * .1 * (1 - pud * .85);
  for (const d of DROPS) { const a = ((T + d[4]) % d[3] + d[3]) % d[3], rx = px - d[0], rz = pz - d[1], L = Math.hypot(rx, rz) + 1e-4, x = L - a * .45, e = Math.cos(x * 55) * Math.exp(-x * x * 120) * Math.exp(-a * 1.4) * ss(0, .05, a) * .6; gx += rx / L * e; gz += rz / L * e; }
  let n = [gx, 1, gz]; const nl = Math.hypot(...n); n = n.map(v => v / nl);
  const dv = V[0] * n[0] + V[1] * n[1] + V[2] * n[2], Rf = V.map((v, k) => v - 2 * dv * n[k]);
  const fr = .03 + .97 * Math.pow(1 - Math.max(-dv, 0), 5), refl = mix(.2, 1, pud) * mix(fr, 1, .3);
  const s = (.4 - pz) / Math.min(Rf[2], -1e-3), H = [px + Rf[0] * Math.max(s, 0), Rf[1] * Math.max(s, 0)], m = Math.abs(H[0]) <= 5.1 && H[1] <= 13.6 && s >= 0 ? 1 : 0;
  const sky = ss(26, 3, H[1]); let rc = [0, 1, 2].map(k => mix([.025, .09, .08][k] * sky, [.025, .016, .01][k], m));
  const G = (cx, cy, col, kk) => { const dx = H[0] - cx, dy = (H[1] - cy) * .45, e = Math.exp(-(dx * dx + dy * dy) * kk); return col.map(v => v * e); };
  const add = (a, b, f = 1) => a.map((v, k) => v + b[k] * f);
  rc = add(rc, G(-.15, 1.9, fireC, 2.2), 4); rc = add(rc, G(-.15, 1.9, fireC, .12), .7); rc = add(rc, G(-3.42, 8.4, [1, .5, .12], 1.5), .9); rc = add(rc, G(-3.42, 5.55, [.35, .75, .15], 1.8), .5); rc = add(rc, G(-1.3, 10.65, [1, .55, .1], 4), .6);
  const sp = Math.exp(-((px + .15) ** 2 + (pz - 1.4) ** 2) * .1) * (1 - pud * .5);
  return c.map((v, k) => v + rc[k] * refl + fireC[k] * .3 * sp);
}
const cv = new Canvas(W, Hh);
for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
  const sx = ((i + .5) / W * 2 - 1) * th * asp, sy = (1 - (j + .5) / Hh * 2) * th; let V = [sx, sy, -1]; const vl = Math.hypot(...V); V = V.map(v => v / vl);
  let col, dist;
  const tm = (0 - cam[2]) / V[2], mx = cam[0] + V[0] * tm, my = cam[1] + V[1] * tm; // machine plane z = 0
  const tf = V[1] < 0 ? -cam[1] / V[1] : 1e9, fz = cam[2] + V[2] * tf;
  if (mx > -5.4 && mx < 5.4 && my > 0 && my < 14.2) { const u = Math.min(M.w - 1, (mx + 5.4) / 10.8 * M.w | 0), v = Math.min(M.h - 1, (14.2 - my) / 14.2 * M.h | 0), q = (v * M.w + u) * 3, b = M.d[q] + M.d[q + 1] + M.d[q + 2]; if (b > 0) { col = [M.d[q], M.d[q + 1], M.d[q + 2]]; dist = tm; } }
  if (!col && tf < 1e8 && fz > -4.5) { col = floor(cam[0] + V[0] * tf, fz, V); dist = tf; }
  if (!col) { const tw = (-4.5 - cam[2]) / V[2]; col = wall(cam[0] + V[0] * tw, cam[1] + V[1] * tw - 0); dist = tw; }
  const fg = ss(22, 44, dist); col = col.map((v, k) => mix(v, fogC[k], fg));
  let g = col.map(v => Math.pow(Math.max(v, 0), .4545)); const l = .3 * g[0] + .59 * g[1] + .11 * g[2], t = ss(.12, .65, l);
  g = g.map((v, k) => { let q = Math.min(1, Math.max(0, v * mix([.8, 1.03, 1.1][k], [1.14, .97, .8][k], t))); return mix(q, q * q * (3 - 2 * q), .4); });
  const r2 = ((i / W - .5) ** 2 + (j / Hh - .5) ** 2); g = g.map(v => v * (1 - 1.15 * r2 * 1.6));
  cv.data.set([...g, 1], (j * W + i) * 4);
}
writeFileSync('preview-world.png', toPNG(cv)); console.log('world', W, Hh);
