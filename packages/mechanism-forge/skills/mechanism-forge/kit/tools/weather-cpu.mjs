// CPU mirror of WEATHER_FS (kit section 11) for the offline preview only — the game bakes on the GPU.
const fr = x => x - Math.floor(x), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, cl = x => Math.min(1, Math.max(0, x));
export function h1(x, y) { let a = fr(x * .1031), b = fr(y * .1031), c = fr(x * .1031); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); }
export function vn(x, y) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mix(mix(h1(i, j), h1(i + 1, j), f), mix(h1(i, j + 1), h1(i + 1, j + 1), f), g); }
export function fb(x, y) { let s = 0, a = .5; for (let i = 0; i < 5; i++) { s += a * vn(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 17.1; a *= .5; } return s; }
// c: [r,g,b] linear, hh(dx,dy) height at world offset, p world pos → returns [r,g,b,wet] linear
export function weatherPx(c, hh, px, py, k = 1, ks = 1) {
  const h = hh(0, 0), lum = c[0] * .3 + c[1] * .59 + c[2] * .11, gr = c[1] / (c[0] + .002);
  const metal = (1 - sm(.2, .42, lum) * (1 - sm(.08, .2, c[0] - c[2]))) * (h >= .004 ? 1 : 0), cu = sm(.13, .19, gr) * (1 - sm(.36, .48, gr)) * (c[0] >= .02 ? 1 : 0);
  let ao = 0, cv = 0, led = 0; for (let i = 0; i < 8; i++) { const a = i * .785, dx = Math.cos(a), dy = Math.sin(a); ao += Math.max(hh(dx * .2, dy * .2) - h, 0); cv += hh(dx * .05, dy * .05) - h; }
  ao /= 8; cv /= 8; for (let i = 1; i < 7; i++) led = Math.max(led, (hh(0, i * .07) - h) * (1 - i / 7));
  const n1 = fb(px * 1.5, py * 1.5), n2 = fb(px * 4.7 + 3, py * 4.7 + 3), n3 = vn(px * 21, py * 21), st = vn(px * 15, py * .6);
  let r = c.slice(); const M = (col, t) => { for (let q = 0; q < 3; q++) r[q] = mix(r[q], col[q], t); };
  const ru = sm(.5, .8, n1 * .6 + n2 * .45 + ao * 3 + led * 1.6 + st * .3 - .15) * metal * k, rm = mix(.55, 1.25, n3) * Math.min(1, Math.max(.2, lum * 14 + .2)); M([0, 1, 2].map(q => mix([.07, .02, .006][q], [.34, .095, .022][q], n2) * rm), ru * .85);
  const vg = cu * sm(.55, .9, n2 * .6 + ao * 4 + st * .4 + cv * 2) * k; M([.035, .17, .12].map(v => v * mix(.6, 1.3, n3) * Math.min(1, Math.max(.2, lum * 14 + .2))), vg * .85);
  const dt = cl(ao * 6 + led * 3 + cv * 3 + (.5 - n1) * .7) * k; r = r.map(v => v * (1 - dt * .6)); M([.025, .02, .014], dt * .25);
  const so = sm(.48, .82, fb(px * .6 + 9, py * .6 + 9)) * k * ks; r = r.map(v => v * (1 - so * .65));
  let oil = sm(.7, .88, st) * sm(.35, .65, vn(px * 3, py * 1.3 + st * 2)) * metal; oil = Math.max(oil, sm(.12, .35, led) * (n2 >= .55 ? 1 : 0) * .7 * metal); M([.02, .014, .008], oil * .75 * k);
  const sc = (1 - sm(0, .04, Math.abs(vn(px * 6 + py * 2, py * 1.6 - px * .4) - .5))) * (vn(px * 2.3 + 5, py * 2.3 + 5) >= .6 ? 1 : 0) * metal; M(r.map((v, q) => v * 1.7 + [.07, .05, .035][q]), sc * .55 * k);
  const ed = cl(-cv * 9) * metal; r = r.map((v, q) => v + ed * [.1, .07, .045][q] * k);
  const chp = sm(.78, .84, vn(px * 7 + 11, py * 7 + 11)) * metal; M([.1, .045, .02], chp * .7 * k);
  const bl = sm(.8, .93, vn(px * 11 + 4, py * .45)) * sm(.5, .72, vn(px * 1.1 + 21, py * 1.1 + 21)); M([.12, .006, .004], bl * .8 * k);
  const wet = cl(oil * .95 + bl * .7 + sm(.55, .8, fb(px * 2.2 + 40, py * 2.2 + 40)) * .5 + dt * .15 + (1 - metal) * .25);
  return [...r.map(v => Math.max(v, 0)), wet];
}
