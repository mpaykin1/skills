// node scripts/check_formy.mjs [ночей=300] — Кузница форм: каждая копия своя?
// Строит предметы для N разных зёрен на условной земле (дорога, пропасти, деревья, островки) и считает:
// повторы паспортов внутри каждой формы, сколько видов встретилось, треугольники за ночь, NaN.
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const A = path.resolve(import.meta.dirname, '../assets/giganty'), NN = +process.argv[2] || 300;
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(A + '/formy.js', 'utf8') + ';this.FORMS=FORMS', ctx); const FORMS = ctx.FORMS;
const hs = s => { let a = 7; s = String(s); for (let i = 0; i < s.length; i++) a = Math.imul(a ^ s.charCodeAt(i), 16777619); return a >>> 0 };
const rnd = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] };
const seen = {}, types = {}, tris = []; let bad = 0, kinds = new Set();
for (let night = 0; night < NN; night++) {
  const seed = 'ночь' + (night % 40 + 1) + '-' + night * 7919, R = rnd(hs(seed) + 17), G = rnd(hs(seed) + 3);
  // условная земля: две пропасти-полосы, овраг, островки
  const cz = [-6 - G() * 14, -24 - G() * 8], cw = 1 + G() * 2.5;
  const N = { o: { seed }, rav: 1, islands: [{ x: -7 + G() * 4, z: cz[1], r: .9 + G() }], steps: [[{ x: -12, z: cz[0], r: .6 + G() * .5 }]],
    edge: (x, z) => Math.min(...cz.map(c => Math.abs(z - c - Math.sin(x * .3) * 2) - cw)), sample: (_, x, z) => Math.hypot(x + 20, z + 5) < 3 ? .8 : 0 };
  const HG = (x, z) => .3 * Math.sin(x * .2) * Math.cos(z * .17);
  const rows = []; for (let r = 0; r < 60; r++) { const z = -36 + r * .8, x = 2 + Math.sin(z * .1) * 3; rows.push({ a: [x - 2, HG(x - 2, z), z], b: [x + 2, HG(x + 2, z), z], c: [x, 0, z] }) }
  const edgeAt = (i, side) => { const r = rows[Math.max(0, Math.min(rows.length - 1, i))], e = side > 0 ? r.b : r.a, o = side > 0 ? r.a : r.b, d = nrm([e[0] - o[0], 0, e[2] - o[2]]); return { e, d } };
  const V = []; const push = (p, n, u, v, k, s, w = 0, ph = 0, mode = 0) => { V.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v, k, s, w, ph, mode); kinds.add(k) };
  const tube = (a, b, r0, r1, sides, k, s, wa = 0, wb = 0, ph = 0, mode = 0) => { const ax = nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), t1 = nrm(crs(ax, Math.abs(ax[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), t2 = crs(ax, t1);
    for (let i = 0; i < sides; i++) { const A = i / sides * 6.2832, B = (i + 1) / sides * 6.2832, da = add3(mul(t1, Math.cos(A)), mul(t2, Math.sin(A))), db = add3(mul(t1, Math.cos(B)), mul(t2, Math.sin(B)));
      const p0 = add3(a, mul(da, r0)), p1 = add3(a, mul(db, r0)), p2 = add3(b, mul(db, r1)), p3 = add3(b, mul(da, r1)); for (const [p, d, uu, vv, w] of [[p0, da, 0, 0, wa], [p1, db, 1, 0, wa], [p2, db, 1, 1, wb], [p0, da, 0, 0, wa], [p2, db, 1, 1, wb], [p3, da, 0, 1, wb]]) push(p, d, uu, vv, k, s, w, ph, mode) } };
  const quad = (c, ra, ua, k, s, w = [0, 0, 0, 0], ph = 0, mode = 0, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) => { const n = nrm(crs(ra, ua)), P = [add3(c, add3(mul(ra, -1), mul(ua, -1))), add3(c, add3(ra, mul(ua, -1))), add3(c, add3(ra, ua)), add3(c, add3(mul(ra, -1), ua))]; for (const i of [0, 1, 2, 0, 2, 3]) push(P[i], n, uv[i][0], uv[i][1], k, s, w[i], ph, mode) };
  const box = (c, ax, ay, az, k, s) => { for (const [f, a, b] of [[ax, az, ay], [mul(ax, -1), mul(az, -1), ay], [az, mul(ax, -1), ay], [mul(az, -1), ax, ay], [ay, ax, mul(az, -1)], [mul(ay, -1), ax, az]]) quad(add3(c, f), a, b, k, s) };
  const pts = []; for (let i = 0; i < 400; i++) pts.push(-20 + G() * 30, 2 + G() * 4, -30 + G() * 30);
  const W = { groups: { 19: { p: pts }, 24: { p: pts.slice(0, 300) } } }, GM = { TREES: [[-10, -10], [-2, -20], [5, -3]] }, log = [], DBG = {}, ISL = new Float32Array(32);
  const wires = FORMS.build({ R, push, tube, quad, box, nrm, add3, mul, crs, HG, N, solid: (x, z, m = .6) => N.edge(x, z) > m, far: (x, z) => Math.hypot(x - 3.15, z + 9.4) > 2.2 && Math.hypot(x, z - 1.2) > 2.4, edgeAt, rows, DBG, ISL, GM, W, log });
  for (let i = 0; i < V.length; i++) if (!Number.isFinite(V[i])) { bad++; break }
  if (!Array.isArray(wires)) bad++;
  tris.push(V.length / 13 / 3);
  for (const e of log) { (seen[e.f] ??= new Map()); const key = e.t + e.p; seen[e.f].set(key, (seen[e.f].get(key) || 0) + 1); (types[e.f] ??= new Set()).add(e.t) }
}
let rep = 0; const out = [];
for (const f of FORMS.kinds) { const m = seen[f] || new Map(); let n = 0, r = 0; for (const v of m.values()) { n += v; if (v > 1) r += v - 1 } rep += r; out.push(`${f.padEnd(8)} копий ${String(n).padStart(6)}  повторов ${r}  видов ${(types[f] || new Set()).size}: ${[...(types[f] || [])].join(', ')}`) }
console.log(out.join('\n'));
const tmin = Math.min(...tris), tmax = Math.max(...tris), tav = tris.reduce((a, b) => a + b, 0) / tris.length;
console.log(`ночей ${NN}; треугольников за ночь: ${tmin}…${tmax}, в среднем ${tav | 0}; виды в шейдере: ${[...kinds].sort((a, b) => a - b).join(',')}; NaN/ошибок: ${bad}`);
const miss = FORMS.kinds.filter(f => !seen[f]);
// палитра игры: краска предметов не ярче и не цветнее материалов игры, ржавчина и заклёпки есть
const palOk = FORMS.PAL && FORMS.PAL_S <= .35 && FORMS.PAL_L <= .32 && /discard/.test(FORMS.PAL) && /hash\(vec2\(s\*13\.\+fi/.test(FORMS.PAL);
console.log(`палитра: насыщенность краски ≤ ${FORMS.PAL_S}, светлота ≤ ${FORMS.PAL_L}, ржавчина, дыры и заклёпки по зерну — ${palOk ? 'да' : 'НЕТ'}`);
const ok = bad === 0 && rep === 0 && miss.length === 0 && tmax < 16000 && palOk;
console.log(miss.length ? 'не построены: ' + miss.join(', ') : ''); console.log('ИТОГ:', ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
