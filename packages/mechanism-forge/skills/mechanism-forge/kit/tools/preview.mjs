// CPU preview of relief stacks (no browser here): paint each part with canvas-lite, light it like RELIEF_FS at the
// top slice (+ darkened sides where height drops), composite back to front into one PNG. Dev tool only.
import { Canvas, toPNG } from './canvas-lite.mjs';
import { reliefPainter } from '../mechanism-kit.mjs';
let s = 11; export const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
export function render(layers, { x0, y0, x1, y1, ppu, bg = [.04, .09, .08], fire = [-.15, 1.9, 1.3], fireC = [1, .5, .2] }) {
  const W = Math.round((x1 - x0) * ppu), Hh = Math.round((y1 - y0) * ppu), out = new Float32Array(W * Hh * 3), zb = new Float32Array(W * Hh).fill(-1e9);
  for (let i = 0; i < W * Hh; i++) { const yy = 1 - (i / W | 0) / Hh; out.set([bg[0] * (1 + yy), bg[1] * (1 + yy * .5), bg[2] * (1 + yy * .5)], i * 3); }
  for (const L of layers) {
    const lp = L.ppu || ppu, cw = Math.ceil(L.w * lp), ch = Math.ceil(L.h * lp), C = new Canvas(cw, ch), H = new Canvas(cw, ch), c = C.getContext('2d'), h = H.getContext('2d');
    for (const k of [c, h]) k.setTransform(lp, 0, 0, -lp, cw / 2, ch / 2);
    if (L.flat) L.flat(c, cw, ch); else L.paint(reliefPainter(c, h, L.depth, rnd));
    const cd = C.data, hd = H.data, rot = L.rot || 0, cr = Math.cos(rot), sr = Math.sin(rot);
    const hv = (i, j) => (i < 0 || j < 0 || i >= cw || j >= ch) ? 0 : hd[(j * cw + i) * 4] * hd[(j * cw + i) * 4 + 3];
    for (let py = 0; py < Hh; py++) for (let px = 0; px < W; px++) {
      const wx = x0 + (px + .5) / ppu - L.x, wy = y1 - (py + .5) / ppu - L.y, lx = wx * cr + wy * sr, ly = -wx * sr + wy * cr;
      const fi = lx * lp + cw / 2, fj = ch / 2 - ly * lp, i = fi | 0, j = fj | 0; if (fi < 0 || fj < 0 || i >= cw || j >= ch) continue;
      const q = (j * cw + i) * 4, a = cd[q + 3]; let hh = L.flat ? 1 : hv(i, j); if (a < .5 || hh < .004) continue;
      const z = L.z + hh * L.depth, o = py * W + px; if (z < zb[o]) continue; zb[o] = z;
      let col = [cd[q], cd[q + 1], cd[q + 2]].map(v => Math.pow(v, 2.2));
      if (!L.flat) {
        const nk = L.depth * lp / 2, gx = (hv(i + 1, j) - hv(i - 1, j)) * nk, gy = (hv(i, j - 1) - hv(i, j + 1)) * nk;
        let n = [-gx, -gy, 1]; const nl = Math.hypot(...n); n = n.map(v => v / nl); n = [n[0] * cr - n[1] * sr, n[0] * sr + n[1] * cr, n[2]];
        const key = Math.max(0, -.45 * n[0] + .55 * n[1] + .7 * n[2]) / 1.0, fd = [fire[0] - (wx + L.x), fire[1] - (wy + L.y), fire[2] - z], fl = Math.hypot(...fd);
        const fk = Math.max(0, (n[0] * fd[0] + n[1] * fd[1] + n[2] * fd[2]) / fl) / (1 + fl * fl * .05);
        const spec = Math.pow(key, 14) * .4 * (col[0] + col[1]);
        col = col.map((v, k) => v * (.3 + .85 * key) + v * fireC[k] * fk * 2.2 + [1, .8, .55][k] * spec + v * [.06, .2, .16][k] * Math.max(n[0], 0));
      }
      if (L.add) for (let k = 0; k < 3; k++) out[o * 3 + k] += col[k] * a; else out.set(col, o * 3);
    }
  }
  const cv = new Canvas(W, Hh); for (let i = 0; i < W * Hh; i++) cv.data.set([...[0, 1, 2].map(k => Math.pow(Math.min(1, out[i * 3 + k]), 1 / 2.2)), 1], i * 4);
  return cv;
}
export { toPNG };
