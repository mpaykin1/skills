// Формы: каждая вершина [x, y, z, гибкость 0…1]. 0 — закреплено, 1 — движется сильнее всего.
const TAU = Math.PI * 2;
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const tri = (m, a, b, c) => { for (const p of [a, b, c]) m.push(p[0], p[1], p[2], p[3] || 0); };
export const quad = (m, a, b, c, d) => { tri(m, a, b, c); tri(m, a, c, d); };

export function tube(m, a, b, r0, r1, n = 5, w0 = 0, w1 = 0) {
  const d = norm(b.map((x, i) => x - a[i])), u = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const v = cross(d, u);
  const at = (c, r, k, w) => [...c.map((x, i) => x + r * (u[i] * Math.cos(k * TAU / n) + v[i] * Math.sin(k * TAU / n))), w];
  for (let i = 0; i < n; i++) quad(m, at(a, r0, i, w0), at(a, r0, i + 1, w0), at(b, r1, i + 1, w1), at(b, r1, i, w1));
  return m;
}
export function ball(m, x, y, z, rx, ry, rz, n = 7, rings = 4, w = 0, rough = 0) {
  const at = (i, j) => {
    const p = i * Math.PI / rings, a = j * TAU / n, k = 1 + rough * Math.sin((j % n) * 9 + i * 5);
    return [x + rx * Math.sin(p) * Math.cos(a) * k, y + ry * Math.cos(p) * k, z + rz * Math.sin(p) * Math.sin(a) * k,
      typeof w === 'function' ? w(i / rings) : w];
  };
  for (let i = 0; i < rings; i++) for (let j = 0; j < n; j++) quad(m, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
  return m;
}
export function box(m, x, y, z, w, h, d, flex = 0) {
  const p = [-1, 1].flatMap(a => [-1, 1].flatMap(b => [0, 1].map(c => [x + a * w / 2, y + c * h, z + b * d / 2, flex * (1 - c)])));
  for (const f of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [1, 5, 7, 3], [0, 2, 6, 4]]) quad(m, ...f.map(i => p[i]));
  return m;
}
export const sprite = () => { const m = []; quad(m, [-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]); return m; };

// ---- растения ----
export function blade(width = 0.07, parts = 2, lean = 0.2) { // плоская травинка: 3 треугольника вместо 36
  const m = [], at = (k, s) => [s * width * (1 - k * 0.6), k, lean * k * k, k];
  for (let i = 0; i < parts; i++) {
    const a = i / (parts + 1) * 1.1, b = (i + 1) / (parts + 1) * 1.1;
    quad(m, at(a, -1), at(a, 1), at(b, 1), at(b, -1));
  }
  const top = parts / (parts + 1) * 1.1; tri(m, at(top, -1), at(top, 1), [0, 1, lean, 1]);
  return m;
}
export const tuft = () => [0, 1, 2].flatMap(i => {
  const m = blade(0.06, 1, 0.3), c = Math.cos(i * 2.1), s = Math.sin(i * 2.1), out = [];
  for (let k = 0; k < m.length; k += 4) out.push(m[k] * c - m[k + 2] * s + c * 0.1, m[k + 1], m[k] * s + m[k + 2] * c + s * 0.1, m[k + 3]);
  return out;
});
export function petals(n = 6, size = 0.16) {
  const m = [];
  for (let i = 0; i < n; i++) {
    const a = i * TAU / n, p = (k, r, y) => [Math.cos(a + k) * r, 1 + y, Math.sin(a + k) * r, 1];
    quad(m, [0, 0.98, 0, 1], p(-0.45, size * 0.75, 0.05), p(0, size * 1.25, 0.09), p(0.45, size * 0.75, 0.05));
  }
  return m;
}
export const heart = () => { const m = []; for (let i = 0; i < 5; i++) tri(m, [0, 1.08, 0, 1], ...[i, i + 1].map(k => [Math.cos(k * TAU / 5) * 0.07, 1, Math.sin(k * TAU / 5) * 0.07, 1])); return m; };
export function fern() {
  const m = [];
  for (let k = 0; k < 6; k++) {
    const a = k * TAU / 6, at = (f, s = 0) => [Math.cos(a + s * 0.25 * (1 - f)) * f * 0.7, Math.sin(f * 2.2) * 0.6, Math.sin(a + s * 0.25 * (1 - f)) * f * 0.7, f];
    for (let j = 0; j < 3; j++) quad(m, at(j / 3, -1), at(j / 3, 1), at((j + 1) / 3, 1), at((j + 1) / 3, -1));
  }
  return m;
}
export function palm() { // листья дугой вниз
  const m = [];
  for (let k = 0; k < 9; k++) {
    const a = k * TAU / 9, at = (f, s) => [Math.cos(a) * f - Math.sin(a) * s * 0.13 * Math.sin(f * 3), 0.55 * Math.sin(f * 2.2) - f * f * 0.75, Math.sin(a) * f + Math.cos(a) * s * 0.13 * Math.sin(f * 3), f];
    for (let j = 0; j < 5; j++) quad(m, at(j / 5, -1), at(j / 5, 1), at((j + 1) / 5, 1), at((j + 1) / 5, -1));
  }
  return m;
}
export const trunk = () => {
  const m = tube([], [0, -0.1, 0], [0.06, 1, 0.03], 0.07, 0.025, 6);
  for (let i = 0; i < 4; i++) tube(m, [0.03, 0.5 + i * 0.08, 0], [Math.cos(i * 1.7) * 0.3, 0.85 + i * 0.05, Math.sin(i * 1.7) * 0.3], 0.025, 0.008, 4);
  return m;
};
export function kelp() {
  const m = [];
  for (let s = 0; s < 2; s++) for (let i = 0; i < 9; i++) {
    const at = (k, d) => [d * 0.022 * (1.15 - k) + s * 0.12 + 0.04 * Math.sin(k * 14 + s), k * (1 - s * 0.3), s * 0.1 + d * 0.012, k];
    quad(m, at(i / 9, -1), at(i / 9, 1), at((i + 1) / 9, 1), at((i + 1) / 9, -1));
  }
  return m;
}
export const mushroom = () => ball(tube([], [0, 0, 0], [0, 0.8, 0], 0.07, 0.05, 5, 0, 0.5), 0, 0.8, 0, 0.32, 0.2, 0.32, 8, 4, 0.6);

// ---- живые существа: нос по +z (стаи) или по +x (стада) ----
export const birdWings = () => { const m = []; for (const s of [-1, 1]) { tri(m, [0, 0, 0.16], [s * 0.62, 0.03, -0.1], [0, 0, -0.1]); tri(m, [0, 0, -0.1], [s * 0.3, 0.015, 0.03], [s * 0.34, 0, -0.16]); } return m; };
export const birdBody = () => { const m = ball([], 0, 0, 0, 0.065, 0.06, 0.22, 4, 2); tri(m, [0, 0, -0.16], [-0.09, 0, -0.36], [0.09, 0, -0.36]); return m; };
export const fishBody = () => {
  const m = ball([], 0, 0, 0, 0.06, 0.13, 0.28, 4, 3);
  for (let i = 0; i < m.length; i += 4) m[i + 3] = Math.max(0, 0.35 - m[i + 2]) * 0.8;
  tri(m, [0, 0, -0.22, 0.5], [0, 0.16, -0.46, 1], [0, -0.16, -0.46, 1]); tri(m, [0, 0.1, 0.1], [0, 0.22, -0.06, 0.2], [0, 0.08, -0.14, 0.3]);
  return m;
};
export const ray = () => { // скат
  const m = [];
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) quad(m, [s * i / 5, 0, 0.5 - i * 0.07], [s * (i + 1) / 5, 0, 0.43 - i * 0.07], [s * (i + 1) / 5, 0, -0.45 + i * 0.12], [s * i / 5, 0, -0.5 + i * 0.12]);
  return tube(m, [0, 0, -0.45], [0, 0, -1.4], 0.035, 0.004, 4);
};
export const jelly = () => {
  const m = [], at = (i, j) => [Math.cos(j * TAU / 12) * Math.sin(i * 0.36) * 0.5, Math.cos(i * 0.36) * 0.45, Math.sin(j * TAU / 12) * Math.sin(i * 0.36) * 0.5, i * 0.1];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) quad(m, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
  for (let k = 0; k < 6; k++) for (let i = 0; i < 6; i++) {
    const a = k * TAU / 6, p = (q, s) => [Math.cos(a + s * 0.1) * 0.28, -q * 1.5 + 0.05, Math.sin(a + s * 0.1) * 0.28, 0.3 + q * 0.7];
    quad(m, p(i / 6, -1), p(i / 6, 1), p((i + 1) / 6, 1), p((i + 1) / 6, -1));
  }
  return m;
};
export function beast(horns = true) { // олень, волк, конь: ноги гибкие
  const m = ball([], 0, 0.82, 0, 0.5, 0.21, 0.17, 7, 4);
  tube(m, [0.4, 0.88, 0], [0.64, 1.22, 0], 0.12, 0.08, 5); ball(m, 0.74, 1.25, 0, 0.17, 0.085, 0.075, 5, 4); tube(m, [-0.46, 0.9, 0], [-0.68, 0.78, 0], 0.05, 0.02, 4);
  for (const x of [-0.34, 0.34]) for (const z of [-0.11, 0.11]) tube(m, [x, 0.75, z, 0], [x, 0, z], 0.065, 0.03, 4, 0, 1);
  if (horns) for (const s of [-1, 1]) { tube(m, [0.66, 1.32, s * 0.04], [0.5, 1.72, s * 0.22], 0.025, 0.01, 3); tube(m, [0.58, 1.52, s * 0.13], [0.74, 1.72, s * 0.2], 0.018, 0.006, 3); }
  return m;
}
export const person = () => {
  const m = ball([], 0, 1.02, 0, 0.16, 0.36, 0.21, 5, 3); ball(m, 0, 1.5, 0, 0.12, 0.14, 0.12, 5, 3);
  for (const z of [-0.08, 0.08]) tube(m, [0, 0.75, z], [0, 0, z], 0.09, 0.05, 3, 0, 1);
  return m;
};
export const umbrella = () => { const m = tube([], [0, 1.2, 0], [0, 2, 0], 0.015, 0.015, 3); for (let i = 0; i < 8; i++) { const p = k => [Math.cos(k * TAU / 8) * 0.58, 1.78, Math.sin(k * TAU / 8) * 0.58]; tri(m, [0, 2.04, 0], p(i), p(i + 1)); } return m; };
export const butterfly = () => { // круглые верхние и нижние крылья
  const m = [];
  for (const s of [-1, 1]) {
    const p = (x, z) => [s * x, 0, z]; quad(m, p(0, 0.06), p(0.14, 0.27), p(0.32, 0.26), p(0.33, 0.07)); tri(m, p(0, 0.06), p(0.33, 0.07), p(0, -0.02));
    quad(m, p(0, -0.02), p(0.26, 0.02), p(0.25, -0.17), p(0.1, -0.24)); tri(m, p(0, -0.02), p(0.1, -0.24), p(0, -0.1));
  }
  return m;
};

// ---- предметы ----
export const cloth = (w = 1.75, h = 0.8, hang = false, n = 12) => {
  const m = [], at = (x, y) => [x / n * w, -y / 5 * h + (hang || n > 12 ? 0 : Math.sin(x / n * 2.5) * 0.09), 0.04 * Math.sin(y), hang ? y / 5 : x / n];
  for (let x = 0; x < n; x++) for (let y = 0; y < 5; y++) quad(m, at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1));
  return m;
};
export const pole = (h = 1) => tube([], [0, 0, 0], [0, h, 0], 0.04, 0.025, 5);
export const hull = () => {
  const m = [], at = (j, k) => { const f = j / 14, r = Math.pow(Math.max(0, Math.sin(f * Math.PI)), 0.65), a = k / 6 * Math.PI; return [(f - 0.5) * 3.8, -0.08 - Math.sin(a) * 0.49 * r + 0.3 * Math.pow(Math.abs(f - 0.5) * 2, 3), 0.68 * Math.cos(a) * r]; };
  for (let j = 0; j < 14; j++) { for (let k = 0; k < 6; k++) quad(m, at(j, k), at(j + 1, k), at(j + 1, k + 1), at(j, k + 1)); const d = p => [p[0], p[1] - 0.06, p[2]]; quad(m, d(at(j, 0)), d(at(j + 1, 0)), d(at(j + 1, 6)), d(at(j, 6))); }
  tube(m, [0, -0.2, 0], [0, 3, 0], 0.075, 0.035, 6); tube(m, [-0.95, 2.7, 0], [0.95, 2.7, 0], 0.035, 0.035, 4);
  return m;
};
export const sail = () => { const m = [], at = (j, k) => { const u = j / 10, v = k / 8, s = Math.sin(v * Math.PI) * Math.sin(u * Math.PI); return [(u - 0.5) * 1.8 * (0.8 + 0.2 * Math.sin(v * Math.PI)), 0.53 + v * 2.17, 0.48 * s, s]; }; for (let j = 0; j < 10; j++) for (let k = 0; k < 8; k++) quad(m, at(j, k), at(j + 1, k), at(j + 1, k + 1), at(j, k + 1)); return m; };
export const lantern = () => { const m = tube([], [0, 0, 0], [0, -0.29, 0], 0.02, 0.02, 4); tube(m, [0, -0.22, 0], [0, -0.32, 0], 0.025, 0.19, 6); tube(m, [0, -0.63, 0], [0, -0.7, 0], 0.15, 0.05, 6); return m; };
export const bulb = () => ball([], 0, -0.46, 0, 0.12, 0.16, 0.12, 6, 4);
export const rope = (length = 6) => { const m = [], at = k => [(k - 0.5) * length, -1.1 * Math.sin(k * Math.PI), 0]; for (let i = 0; i < 12; i++) tube(m, at(i / 12), at((i + 1) / 12), 0.025, 0.025, 3, Math.sin(i / 12 * Math.PI), Math.sin((i + 1) / 12 * Math.PI)); return m; };
export const millTower = () => { const m = tube([], [0, -0.5, 0], [0, 3.3, 0], 0.86, 0.55, 9); return tube(m, [0, 3.25, 0], [0, 4.05, 0], 0.72, 0.015, 9); };
export const millArms = () => { const m = []; for (let j = 0; j < 4; j++) { const a = j * TAU / 4, c = Math.cos(a), s = Math.sin(a), p = (f, w) => [c * f - s * w, s * f + c * w, 0]; tube(m, [0, 0, 0], [c * 1.75, s * 1.75, 0], 0.04, 0.025, 4); for (let k = 0; k < 5; k++) quad(m, p(0.35 + k * 0.28, 0.02), p(0.6 + k * 0.28, 0.02), p(0.6 + k * 0.28, 0.4), p(0.35 + k * 0.28, 0.4)); } return m; };
export const flames = () => { const m = []; for (let k = 0; k < 6; k++) { // язык пламени: узкий низ, живот, острый конец
  const a = k * 1.05, c = Math.cos(a), s = Math.sin(a), h = [1.25, 0.6, 0.95, 0.5, 1.1, 0.7][k];
  tube(m, [c * 0.16, 0, s * 0.16], [c * 0.2, h * 0.3, s * 0.2], 0.05, 0.1, 4, 0, 0.2); tube(m, [c * 0.2, h * 0.3, s * 0.2], [c * 0.06, h, s * 0.06], 0.1, 0.003, 4, 0.2, 1);
} return m; };
export const pebble = () => ball([], 0, 0, 0, 0.7, 0.6, 0.55, 5, 3, 0, 0.2);
export const stone = () => ball([], 0, 0.3, 0, 0.7, 0.75, 0.62, 7, 5, 0, 0.16);
export const crystal = () => { const m = tube([], [0, -0.1, 0], [0.06, 0.74, 0.03], 0.17, 0.14, 6); return tube(m, [0.06, 0.74, 0.03], [0.1, 1, 0.05], 0.14, 0.004, 6); };
export const ring = (r = 1.4, w = 0.2) => { const m = []; for (let i = 0; i < 20; i++) tube(m, [Math.cos(i * TAU / 20) * r, Math.sin(i * TAU / 20) * r, 0], [Math.cos((i + 1) * TAU / 20) * r, Math.sin((i + 1) * TAU / 20) * r, 0], w, w, 5); return m; };
export const disc = (r = 1.3) => { const m = []; for (let i = 0; i < 24; i++) tri(m, [0, 0, 0], [Math.cos(i * TAU / 24) * r, Math.sin(i * TAU / 24) * r, 0], [Math.cos((i + 1) * TAU / 24) * r, Math.sin((i + 1) * TAU / 24) * r, 0]); return m; };
export const web = () => { const m = []; for (let k = 0; k < 10; k++) { const p = (f, j) => [Math.cos(j * TAU / 10) * f, Math.sin(j * TAU / 10) * f, 0]; tube(m, [0, 0, 0], p(1, k), 0.008, 0.008, 3, 1, 0); for (let j = 1; j < 6; j++) tube(m, p(j / 6, k), p(j / 6, k + 1), 0.007, 0.007, 3, 1 - j / 6, 1 - j / 6); } return m; };
export const fall = () => { const m = []; for (let i = 0; i < 8; i++) quad(m, [(i - 4) * 0.4, 0, 0], [(i - 3) * 0.4, 0, 0], [(i - 3) * 0.4, -3, 0.5], [(i - 4) * 0.4, -3, 0.5]); return m; };
export const cloudShape = () => { const m = []; for (let j = 0; j < 6; j++) ball(m, (j - 2.5) * 0.7, 0.14 * Math.sin(j * 2), 0.3 * Math.cos(j * 3), 0.9, 0.34 + 0.12 * Math.sin(j * 2), 0.6, 9, 5); return m; };
export const car = () => { const m = box([], 0, 0.15, 0, 2, 0.45, 0.9); return box(m, -0.1, 0.55, 0, 1, 0.38, 0.78); };
export const lamps = (x, r = 0.1) => { const m = []; for (const z of [-0.3, 0.3]) ball(m, x, 0.4, z, r, r, r, 5, 2); return m; };
export const ship = () => { const m = tube([], [0, 0, -0.8], [0, 0, 1], 0.28, 0.02, 6); for (const s of [-1, 1]) tri(m, [0, 0, 0.3], [s * 1.1, 0, -0.7], [0, 0, -0.6]); tri(m, [0, 0, 0], [0, 0.55, -0.8], [0, 0, -0.75]); return m; };
export const grid = () => { // неподвижные узлы: рядом шаг 4, у горизонта шаг 40 (четвёртое число 1)
  const m = [], cells = (n, step, far, skip) => {
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
      if (skip && Math.abs(i + 0.5) < skip && Math.abs(j + 0.5) < skip) continue;
      const at = (a, b) => [(i + a) * step, 0, (j + b) * step, far];
      quad(m, at(0, 0), at(0, 1), at(1, 1), at(1, 0));
    }
  };
  cells(36, 4, 0, 0); cells(14, 40, 1, 3);
  return m;
};

// ---- цветы больших полей. Стебли и лепестки — разные формы с общими местами ----
export function lavender(part) {
  const m = [];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, d = 0.1 + 0.13 * Math.sqrt(i), lean = d * 1.5, h = 1.05 - d * 0.55 + (i % 3) * 0.05, c = Math.cos(a), s = Math.sin(a);
    const at = (k, w, side = 0) => [c * (d + (lean - d) * k) - s * w + c * side, h * k, s * (d + (lean - d) * k) + c * w + s * side, k];
    if (part === 'stem') { tri(m, at(0, -0.02), at(0, 0.02), at(0.72, 0)); continue; }
    for (const turn of [0, 1]) quad(m, at(0.58, 0), turn ? at(0.74, 0, 0.042) : at(0.74, 0.042), at(1, 0), turn ? at(0.74, 0, -0.042) : at(0.74, -0.042));
  }
  return m;
}
export function poppy() { // чаша из пяти лепестков
  const m = [];
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5, p = (k, d, y) => [Math.cos(a + k) * d, 1 + y, Math.sin(a + k) * d, 1];
    quad(m, p(0, 0.01, 0), p(-0.62, 0.13, 0.04), p(0, 0.16, 0.05), p(0.62, 0.13, 0.04)); quad(m, p(-0.62, 0.13, 0.04), p(-0.5, 0.2, 0.15), p(0, 0.22, 0.13), p(0, 0.16, 0.05)); quad(m, p(0, 0.16, 0.05), p(0, 0.22, 0.13), p(0.5, 0.2, 0.15), p(0.62, 0.13, 0.04));
  }
  return m;
}
export function tulip() {
  const m = [];
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6, p = (k, d, y) => [Math.cos(a + k) * d, 0.8 + y, Math.sin(a + k) * d, 0.9];
    quad(m, p(0, 0.02, 0), p(-0.55, 0.1, 0.09), p(0, 0.12, 0.1), p(0.55, 0.1, 0.09)); tri(m, p(-0.55, 0.1, 0.09), p(0, 0.075, 0.27), p(0.55, 0.1, 0.09));
  }
  return m;
}
export const bigLeaves = () => { const m = blade(0.025, 1, 0); for (let i = 0; i < 4; i++) { const c = Math.cos(i * 1.9), s = Math.sin(i * 1.9), y = 0.12 + i * 0.16, p = (d, w, u) => [c * d - s * w, y + u, s * d + c * w, y + d * 0.4]; quad(m, p(0, 0, 0), p(0.16, -0.07, 0.08), p(0.34, 0, 0.02), p(0.16, 0.07, 0.08)); } return m; };
export function sunHead(part) { // голова смотрит по +z
  const m = [], p = (a, d, z) => [Math.cos(a) * d, 1 + Math.sin(a) * d, z, 1];
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; if (part === 'disc') tri(m, p(0, 0, 0.09), p(a, 0.11, 0.06), p(a + TAU / 12, 0.11, 0.06)); else quad(m, p(a - 0.2, 0.1, 0.05), p(a, 0.2, 0.05), p(a, 0.28, 0.02), p(a + 0.2, 0.14, 0.05)); }
  return m;
}
export const farBloom = () => { const m = []; for (const [c, s] of [[1, 0], [0, 1]]) { const p = (x, y) => [x * c, y, x * s, y]; quad(m, p(-0.17, 0.82), p(0, 0.66), p(0.17, 0.82), p(0, 1)); } return m; };
export const farSpike = () => { const m = []; for (let i = 0; i < 4; i++) { const c = Math.cos(i * 1.7), s = Math.sin(i * 1.7), p = (w, y) => [c * (0.16 + y * 0.16) - s * w, y, s * (0.16 + y * 0.16) + c * w, y]; tri(m, p(-0.07, 0.45), p(0.07, 0.45), p(0, 1)); } return m; };
// ---- новые большие существа и вещи ----
export const balloon = part => {
  if (part === 'basket') { const m = box([], 0, -1.75, 0, 0.34, 0.28, 0.34); for (const a of [-1, 1]) for (const b of [-1, 1]) tube(m, [a * 0.15, -1.5, b * 0.15], [a * 0.3, -0.85, b * 0.3], 0.012, 0.012, 3); return m; }
  const m = ball([], 0, 0, 0, 1, 1.15, 1, 12, 8);
  for (let i = 0; i < m.length; i += 4) { const k = Math.max(0, -m[i + 1]); m[i] *= 1 - k * 0.12; m[i + 2] *= 1 - k * 0.12; }
  return m;
};

// ---- алгоритм елей из «Зимнего экспресса» (zima-ekspress-original.html): ярусы веток, снег лежит отдельным слоем на тех же ветках ----
export function fir(snow, tiers = 7, branches = 7) {
  const o = []; let seed = 32487; const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const put = (a, b, c) => tri(o, ...[a, b, c].map(p => [...p, p[1]]));
  for (let k = 0; k < tiers; k++) {
    const y = 0.12 + k * 0.81 / tiers, r = (1 - y) * 0.59;
    for (let j = 0; j < branches; j++) {
      const a = j * 6.283 / branches + k * 1.27 + (rand() - 0.5) * 0.3, rr = r * (0.72 + rand() * 0.35), dx = Math.cos(a), dz = Math.sin(a), tx = -dz, tz = dx;
      const p = [dx * rr, y - 0.03 - rand() * 0.045, dz * rr], root = [0, y + 0.16, 0], l = [dx * rr * 0.54 + tx * rr * 0.42, y + 0.01, dz * rr * 0.54 + tz * rr * 0.42];
      const q = [dx * rr * 0.54 - tx * rr * 0.42, y + 0.01, dz * rr * 0.54 - tz * rr * 0.42], ridge = [dx * rr * 0.43, y + 0.066, dz * rr * 0.43];
      if (!snow) { put(root, l, ridge); put(l, p, ridge); put(root, ridge, q); put(ridge, p, q); put(l, q, p); continue; }
      const up = (v, f, h) => [v[0] * f, v[1] + h, v[2] * f], R = up(root, 1, 0.008), L = up(l, 0.88, 0.015), Q = up(q, 0.88, 0.015), G = up(ridge, 1, 0.012), P = up(p, 0.94, 0.018);
      put(R, L, G); put(G, L, P); put(R, G, Q); put(G, P, Q);
    }
  }
  return tube(o, [0, -0.06, 0], [0, 0.4, 0], 0.035, 0.02, 5);
}
// Тот же приём для лиственных деревьев: крона из сотни согнутых веточек, а не из шаров.
export const crown = () => {
  const m = [];
  for (let i = 0; i < 120; i++) {
    const c = i % 9, cx = c ? Math.cos(c * 2.4) * 0.27 : 0, cy = c ? 0.92 + Math.sin(c * 2) * 0.13 : 1.08, cz = c ? Math.sin(c * 2.4) * 0.27 : 0;
    const a = i * 2.39996, up = 1 - 1.7 * ((i * 0.618) % 1), f = Math.sqrt(Math.max(0.05, 1 - up * up)), d = [Math.cos(a) * f, up, Math.sin(a) * f];
    const s = norm(cross(d, [0.2, 1, 0.1])), at = (k, w, h) => [cx + d[0] * k + s[0] * w, cy + d[1] * k * 0.8 + h, cz + d[2] * k + s[2] * w, 0.55];
    const root = at(0.07, 0, 0.03), tip = at(0.31, 0, -0.04), mid = at(0.2, 0, 0.06); tri(m, root, at(0.19, 0.12, -0.03), mid); tri(m, mid, at(0.19, 0.12, -0.03), tip); tri(m, root, mid, at(0.19, -0.12, -0.03)); tri(m, mid, tip, at(0.19, -0.12, -0.03));
  }
  return m;
};

// ---- породы рыб. Нос по +z, длина около 0.6, дальше размер задаёт экземпляр ----
export function fish({ tall = 0.13, thick = 0.06, long = 0.28, tail = 0.15, fin = 0.1, low = 0.06, n = 5, rings = 4, fork = 0.6 } = {}) {
  const m = ball([], 0, 0, 0, thick, tall, long, n, rings);
  for (let i = 0; i < m.length; i += 4) { const k = Math.max(0, -m[i + 2] / long); m[i + 1] *= 1 - k * 0.45; m[i + 3] = Math.max(0, 0.35 - m[i + 2]) * 0.8; }
  const e = -long * 0.86, t = e - tail * 1.1; // хвост с вырезом, спинной и нижний плавники
  tri(m, [0, 0, e, 0.6], [0, tail, t, 1], [0, 0, e - tail * (1 - fork * 0.6), 0.9]); tri(m, [0, 0, e, 0.6], [0, 0, e - tail * (1 - fork * 0.6), 0.9], [0, -tail, t, 1]);
  if (fin) tri(m, [0, tall * 0.85, long * 0.3, 0.1], [0, tall + fin, -long * 0.35, 0.4], [0, tall * 0.5, -long * 0.6, 0.5]);
  if (low) tri(m, [0, -tall * 0.85, 0, 0.2], [0, -tall - low, -long * 0.5, 0.5], [0, -tall * 0.5, -long * 0.6, 0.5]);
  for (const s of [-1, 1]) tri(m, [s * thick * 0.9, -0.02, long * 0.35], [s * (thick + 0.09), -0.06, 0.0, 0.2], [s * thick * 0.9, -0.05, long * 0.2]);
  return m;
}
export const shark = () => { // рыба-молот
  const m = fish({ tall: 0.07, thick: 0.065, long: 0.36, tail: 0.14, fin: 0.1, low: 0.02, n: 7, rings: 6, fork: 1 }); box(m, 0, -0.012, 0.33, 0.3, 0.03, 0.07);
  for (const s of [-1, 1]) tri(m, [s * 0.05, -0.02, 0.14], [s * 0.26, -0.06, -0.05], [s * 0.05, -0.03, 0]); return m;
};
export const angler = () => { const m = fish({ tall: 0.17, thick: 0.13, long: 0.24, tail: 0.11, n: 7, rings: 5 }); tube(m, [0, 0.14, 0.1], [0, 0.31, 0.24], 0.008, 0.006, 3); tube(m, [0, 0.31, 0.24], [0, 0.26, 0.36], 0.006, 0.005, 3); return ball(m, 0, 0.23, 0.37, 0.045, 0.045, 0.045, 6, 4); };
export const puffer = () => { const m = fish({ tall: 0.19, thick: 0.18, long: 0.22, tail: 0.08, fin: 0.04, low: 0, n: 8, rings: 5 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - 2 * (i + 0.5) / 26, f = Math.sqrt(1 - y * y), d = [Math.cos(a) * f, y, Math.sin(a) * f]; tube(m, d.map(v => v * 0.17), d.map(v => v * 0.27), 0.014, 0.001, 3); } return m; };
export const lionfish = () => { const m = fish({ tall: 0.1, tail: 0.12, fin: 0 }); for (let i = 0; i < 9; i++) tri(m, [0, 0.07, 0.16 - i * 0.035], [0, 0.34 - Math.abs(i - 3) * 0.02, 0.06 - i * 0.045, 0.5], [0, 0.07, 0.14 - i * 0.035]); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) tri(m, [s * 0.05, 0, 0.1], [s * (0.34 - i * 0.02), 0.16 - i * 0.07, -0.05 - i * 0.03, 0.5], [s * 0.05, -0.02, 0.07]); return m; };
export const seahorse = () => { const m = []; let a = [0, 0.2, 0.02]; ball(m, 0, 0.25, 0.04, 0.045, 0.055, 0.06, 5, 3); tube(m, [0, 0.24, 0.08], [0, 0.21, 0.19], 0.025, 0.014, 4); for (let i = 1; i <= 9; i++) { const k = i / 9, b = [0, 0.2 - k * 0.48 + (k > 0.8 ? (k - 0.8) * 0.6 : 0), 0.02 + 0.07 * Math.sin(k * 3) - (k > 0.6 ? 0 : 0) + k * k * 0.1]; tube(m, a, b, 0.07 * (1.1 - k), 0.07 * (1 - k) + 0.006, 5, k * 0.2, k * 0.25); a = b; } tri(m, [0, 0.1, -0.02], [0, 0.06, -0.13, 1], [0, -0.04, -0.02]); return m; };
export const eel = () => { const m = []; for (let i = 0; i < 12; i++) { const k = i / 12, j = (i + 1) / 12; tube(m, [0, 0, 0.35 - k * 1.3], [0, 0, 0.35 - j * 1.3], 0.045 * Math.sqrt(1.05 - k), 0.045 * Math.sqrt(1.05 - j), 5, k * 1.1, j * 1.1); } return ball(m, 0, 0, 0.36, 0.045, 0.045, 0.07, 5, 3); };
export const squid = () => { const m = ball([], 0, 0, 0.05, 0.085, 0.085, 0.26, 7, 5); for (const s of [-1, 1]) tri(m, [0, 0, 0.3], [s * 0.2, 0, 0.16], [0, 0, 0.1]); for (let i = 0; i < 8; i++) { const c = Math.cos(i * 0.785) * 0.05, s = Math.sin(i * 0.785) * 0.05; tube(m, [c, s, -0.17], [c * 2, s * 2, -0.5 - (i % 2) * 0.14], 0.016, 0.003, 3, 0.2, 1); } return m; };
// ---- кит и дельфин: нос по +x ----
export function whale(dolphin = false) {
  const m = [], N = 12, R = 14, at = (i, j) => {
    const k = i / R, x = 1 - k * 2.1, a = j * TAU / N, body = Math.pow(Math.sin(Math.min(1, k * 1.55 + 0.05) * Math.PI / 2), 0.7) * Math.pow(Math.max(0, 1 - k), 0.75) * 0.46 + 0.015;
    const beak = dolphin && k < 0.14 ? 0.45 : 1; return [x, Math.cos(a) * body * 0.9 * beak - (dolphin && k < 0.14 ? 0.04 : 0), Math.sin(a) * body * beak, Math.max(0, k - 0.45) * 1.8];
  };
  for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) quad(m, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
  for (const s of [-1, 1]) {
    quad(m, [-1, 0, 0, 1], [-1.14, 0.02, s * 0.3, 1], [-1.36, 0.04, s * 0.52, 1], [-1.2, 0.02, s * 0.12, 1]); // хвост
    const f = dolphin ? 0.5 : 1; quad(m, [0.42, -0.14, s * 0.24], [0.2, -0.2 * f, s * (0.3 + 0.3 * f)], [-0.1, -0.3 * f, s * (0.3 + 0.55 * f)], [0.22, -0.15, s * 0.26]);
  }
  const x = dolphin ? 0 : -0.35, h = dolphin ? 0.3 : 0.13; tri(m, [x + 0.12, 0.24, 0], [x - 0.22, 0.26 + h, 0], [x - 0.2, 0.2, 0]); return m;
}
export const beam = () => { const m = []; for (const z of [-0.3, 0.3]) for (let i = 0; i < 8; i++) { const p = (k, f) => [1.05 + f * 5.5, 0.42 - f * 0.2 + Math.sin(k * TAU / 8) * (0.05 + f * 0.5), z + Math.cos(k * TAU / 8) * (0.05 + f * 0.85), f]; quad(m, p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1)); } return m; };
export const camel = () => { // горбы, длинная шея, поклажа остаётся цветом каравана
  const m = ball([], 0, 0.98, 0, 0.5, 0.2, 0.18, 8, 5); for (const x of [-0.17, 0.17]) ball(m, x, 1.17, 0, 0.14, 0.17, 0.1, 6, 4);
  tube(m, [0.4, 0.98, 0], [0.62, 0.92, 0], 0.12, 0.085, 6); tube(m, [0.62, 0.92, 0], [0.8, 1.42, 0], 0.085, 0.055, 6); ball(m, 0.9, 1.45, 0, 0.15, 0.07, 0.065, 6, 4);
  for (const s of [-1, 1]) tri(m, [0.8, 1.5, s * 0.03], [0.79, 1.57, s * 0.06], [0.76, 1.49, s * 0.05]); tube(m, [-0.48, 1.0, 0], [-0.58, 0.68, 0], 0.025, 0.015, 4);
  for (const x of [-0.34, 0.34]) for (const z of [-0.1, 0.1]) { tube(m, [x, 0.92, z], [x, 0.48, z], 0.07, 0.042, 5, 0, 0.5); tube(m, [x, 0.48, z], [x, 0, z], 0.042, 0.035, 5, 0.5, 1); }
  return m;
};
