// Leaf outlines. An outline is a closed margin plus the ribs inside it, in leaf space: the stalk joins at [0, 0], the tip is near
// [0, 1], x to the right. pattern() pairs every spot of the margin with a spot on a rib (once, cached), so a leaf of any shape can
// be laid out as columns from rib to margin: side veins, lobes, holes and colour bands then lie on real mesh lines, never across them.
//   stations: s 0..1 runs up the right side of the leaf, round the tip and down the left; t 0..1 runs from the rib to the margin.
// Margin points carry a mark: 1 a corner that must be kept, 2 the tip of a lobe (a vein runs to it).
// The idea of layered outline forms, edge styles and a mitten, fiddle, spoon and oak among them comes from ProcThreeTree's leaf
// designer (MIT, see THIRD_PARTY.md); the shapes and the mesh here are our own.
import { clamp, mix, smooth, TAU } from '../core/math.js'

const { PI, sin, cos, hypot, abs, max, min, sqrt, exp, atan2, floor, round } = Math
const mirror = half => [...half, ...half.slice(0, -1).reverse().slice(0, half[0][0] === 0 ? -1 : undefined).map(p => [-p[0], p[1], p[2] ?? 0])]
/** A curve through points; marked points (third number) are corners. */
export function curve2(pts, step = 0.02) {
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    const b = pts[i], c = pts[i + 1], a = i && !b[2] ? pts[i - 1] : [2 * b[0] - c[0], 2 * b[1] - c[1]], d = i + 2 < pts.length && !c[2] ? pts[i + 2] : [2 * c[0] - b[0], 2 * c[1] - b[1]]
    const n = max(1, Math.ceil(hypot(c[0] - b[0], c[1] - b[1]) / step))
    for (let k = 0; k < n; k++) { const t = k / n, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push([f(0), f(1), k ? 0 : b[2] ?? 0]) }
  }
  out.push([...pts[pts.length - 1]]); return out
}
const MID = [[0, 0], [0, 0.97]]
/** Symmetric leaf from its half-width along the midrib. */
const wide = (w, o = {}) => () => { const half = []; for (let i = 0; i <= 60; i++) { const v = i / 60; half.push([i === 0 || i === 60 ? 0 : max(0.002, w(v)), v, i === 60 ? 2 : 0]) } return { rim: mirror(half), ribs: [MID], ...o } }
/** Symmetric leaf from points of its right half, stalk to tip. */
const half = (pts, ribs = [MID], o = {}) => () => ({ rim: mirror(curve2(pts)), ribs, ...o })
/** Profile of a lobe: u 0 at its root to 1 at its tip -> share of the root's width. */
const PROF = { round: u => sqrt(max(0, 1 - u * u)), point: u => 1 - u, leaf: u => (1 - u) ** 0.75 * (1 + 1.1 * u), oval: u => sqrt(max(0, 1 - u ** 3)) * (1 + 0.35 * sin(PI * u)), blunt: u => (1 - u ** 5) ** 0.5, claw: u => (1 - u) ** 1.7, knob: u => sqrt(max(0, 1 - u ** 6)) * (0.55 + 0.75 * u * u) }
const lobe = (A, T, B, prof = 'leaf', n = 12) => {
  const C = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], f = typeof prof === 'string' ? PROF[prof] : prof, out = [], put = (S, u, k) => out.push([C[0] + (T[0] - C[0]) * u + (S[0] - C[0]) * f(u), C[1] + (T[1] - C[1]) * u + (S[1] - C[1]) * f(u), k])
  for (let i = 0; i < n; i++) put(A, sin(i / n * PI / 2), i ? 0 : 1)
  out.push([T[0], T[1], 2]); for (let i = n - 1; i > 0; i--) put(B, sin(i / n * PI / 2), 0)
  return out
}
/** Lobes round a point: [angle from straight up, length] for the right half, the middle lobe last. sinus: how deep the cuts go. */
const palm = (lobes, sinus, prof, { at = [0, 0], base = 0.02, all = false } = {}) => () => {
  const P = (a, r) => [at[0] + sin(a) * r, at[1] + cos(a) * r], full = all ? lobes : [...lobes, ...lobes.slice(0, -1).reverse().map(([a, l]) => [-a, l])], n = full.length, S = i => { // the cut between lobe i - 1 and lobe i
    if (!all && (i === 0 || i === n)) return [i ? -base : base, at[1] - (at[1] ? 0.02 : 0)]
    const [a, l] = full[(i + n - 1) % n]; let [b, k] = full[i % n]; if (b > a) b -= TAU; return P((a + b) / 2, min(l, k) * (typeof sinus === 'function' ? sinus(i) : sinus))
  }
  const rim = all ? [] : [[0, 0, 0]]; for (let i = 0; i < n; i++) rim.push(...lobe(S(i), P(full[i][0], full[i][1]), S(i + 1), prof))
  if (all) return { rim, ribs: full.map(([a, l]) => [at, P(a, l * 0.93)]), wrap: true, centre: at }
  return { rim, ribs: [...(at[1] ? [[[0, 0], at]] : []), ...full.map(([a, l]) => [at, P(a, l * 0.95)])] }
}
/** Lobes along a midrib: n pairs, tip(v) -> [x, y] where lobe v ends, sinus(v) -> how far from the midrib the cuts stop. */
const pinn = (n, tip, sinus, prof, { from = 0.06, to = 0.9, end = 0.1, ribs = true } = {}) => () => {
  const r = [[0, 0, 0]], R = [], ys = i => mix(from, to, i / n), S = i => [sinus(i / n), ys(i), 1]
  for (let i = 0; i < n; i++) { const v = (i + 0.5) / n, T = tip(v); r.push(...lobe(S(i), T, S(i + 1), prof, 10)); if (ribs) for (const s of [1, -1]) R.push([[0, mix(ys(i), ys(i + 1), 0.4)], [T[0] * 0.95 * s, mix(mix(ys(i), ys(i + 1), 0.5), T[1], 0.95)]]) }
  const E = S(n), T = [0, to + end]; r.push(...lobe(E, T, [-E[0], E[1]], prof === 'blunt' || prof === 'oval' ? 'oval' : 'leaf', 12).slice(0, 13)); return { rim: mirror(r), ribs: [[[0, 0], [0, to + end * 0.95]], ...R] }
}
/** A strap of half-width w(v) along a line. */
const strap = (line, w, o = {}) => () => {
  const L = curve2(line, 0.025), n = L.length - 1, side = k => L.map((p, i) => { const a = L[max(0, i - 1)], b = L[min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, h = w(i / n) * k; return [p[0] + dy / l * h, p[1] - dx / l * h, 0] })
  const r = side(1), l = side(-1).reverse(); r[0] = [L[0][0], L[0][1], 0]; r[n] = [L[n][0], L[n][1], 2]; return { rim: [...r, ...l.slice(1, -1)], ribs: [L.slice(0, -1).map(p => [p[0], p[1]])], ...o }
}
const S1 = v => sin(PI * clamp(v))
const starry = (n, sinus, prof, o) => palm(Array.from({ length: n }, (_, i) => [PI - (i + 0.5) / n * TAU, 0.5]), sinus, prof, { at: [0, 0.5], all: true, ...o })
const disc = (r = 0.5, wob = () => 1) => () => { const rim = []; for (let i = 0; i < 72; i++) { const a = PI - i / 72 * TAU, k = r * wob(a); rim.push([sin(a) * k, 0.5 + cos(a) * k, 0]) } return { rim, ribs: [[[0, 0.5]]], wrap: true, centre: [0, 0.5] } }

export const OUTLINES = {
  // Earth's own, by width
  linear: wide(v => 0.045 * (1 - v ** 6) * min(1, 0.4 + v * 8)), grass: wide(v => 0.07 * (1 - v ** 1.7) * min(1, 0.35 + v * 6)), lance: wide(v => 0.3 * S1(v ** 0.72) ** 0.95 * (1.05 - 0.2 * v)), willow: wide(v => 0.12 * S1(v ** 0.8) ** 0.8),
  egg: wide(v => 0.36 * S1(v ** 0.7) ** 0.75), oval: wide(v => 0.31 * S1(v) ** 0.55), pear: wide(v => 0.36 * S1(v ** 1.6) ** 0.68), tongue: wide(v => 0.19 * (1 - v ** 9) ** 0.5 * min(1, 0.45 + v * 3)),
  round: wide(v => 0.5 * sqrt(max(0, 1 - (2 * v - 1) ** 2))), drop: wide(v => 0.4 * (v < 0.72 ? smooth(-0.05, 0.75, v) ** 1.4 : sqrt(max(0, 1 - ((v - 0.72) / 0.28) ** 2)))), spoon: wide(v => 0.045 + 0.3 * smooth(0.42, 0.72, v) * sqrt(max(0, 1 - max(0, (v - 0.72) / 0.28) ** 2)) - 0.045 * smooth(0.95, 1, v)),
  fiddle: half([[0, 0], [0.24, 0.05], [0.29, 0.2], [0.13, 0.42], [0.15, 0.52], [0.36, 0.72], [0.27, 0.92], [0, 1, 2]]), hourglass: half([[0, 0], [0.24, 0.02], [0.32, 0.17], [0.13, 0.48], [0.3, 0.8], [0.24, 0.98], [0, 0.96, 2]]),
  diamond: half([[0, 0], [0.4, 0.42, 1], [0, 1, 2]]), delta: half([[0, 0], [0.42, 0.02, 1], [0.24, 0.45], [0, 1, 2]]), hexagon: half([[0, 0], [0.24, 0.02, 1], [0.46, 0.5, 1], [0.23, 0.97, 1], [0, 1, 2]]), bell: half([[0, 0], [0.13, 0.04], [0.2, 0.3], [0.27, 0.66], [0.46, 0.94, 1], [0.2, 0.92], [0, 1, 2]]),
  heart: half([[0, 0], [0.1, -0.13], [0.3, -0.15], [0.45, 0.08], [0.38, 0.4], [0.17, 0.75], [0, 1, 2]], [MID, [[0, 0], [0.27, -0.06]], [[0, 0], [-0.27, -0.06]]]),
  kidney: half([[0, 0], [0.09, -0.17], [0.32, -0.27], [0.58, -0.08], [0.62, 0.26], [0.4, 0.56], [0, 0.64, 2]], [[[0, 0], [0, 0.58]], [[0, 0], [0.45, 0]], [[0, 0], [-0.45, 0]], [[0, 0], [0.38, 0.36]], [[0, 0], [-0.38, 0.36]]]),
  arrow: half([[0, 0], [0.12, -0.12], [0.3, -0.36, 2], [0.27, -0.05], [0.22, 0.25], [0.12, 0.65], [0, 1, 2]], [MID, [[0, 0], [0.25, -0.26]], [[0, 0], [-0.25, -0.26]]]),
  spear: half([[0, 0], [0.12, -0.02], [0.42, -0.07, 2], [0.2, 0.17], [0.16, 0.4], [0.12, 0.7], [0, 1, 2]], [MID, [[0, 0.04], [0.32, -0.02]], [[0, 0.04], [-0.32, -0.02]]]),
  sickle: strap([[0, 0], [0.13, 0.28], [0.13, 0.62], [-0.1, 0.96]], v => 0.13 * S1(v ** 0.7) ** 0.8), scythe: strap([[0, 0], [0.02, 0.4], [-0.08, 0.72], [-0.4, 0.95], [-0.72, 0.84]], v => 0.115 * (1 - v ** 2.2) * min(1, 0.3 + 3 * v)),
  sail: () => ({ rim: curve2([[0, 0], [0.07, 0.3], [0.09, 0.7], [0, 1, 2], [-0.3, 0.72], [-0.5, 0.3], [-0.52, 0.06, 1], [-0.24, -0.02], [0, 0]]).slice(0, -1), ribs: [MID] }),
  // lobed
  maple: palm([[2.05, 0.46], [1.0, 0.86], [0, 1]], 0.55, u => (u < 0.42 ? 1 + 0.15 * u : u < 0.56 ? mix(1.06, 1.18, (u - 0.42) / 0.14) : u < 0.62 ? mix(1.18, 0.6, (u - 0.56) / 0.06) : 0.6 * (1 - u) / 0.38) * 0.96), acer: palm([[2.3, 0.4], [1.6, 0.68], [0.85, 0.9], [0, 1]], 0.27, 'leaf'), vine: palm([[2.35, 0.5], [1.15, 0.76], [0, 0.95]], 0.72, 'leaf'), hand: palm([[1.9, 0.55], [1.15, 0.82], [0.55, 0.96], [0, 1]], 0.34, 'oval', { base: 0.05 }),
  trefoil: palm([[1.75, 0.62], [0, 0.95]], 0.52, 'oval', { base: 0.03 }), tulip: half([[0, 0], [0.22, 0], [0.42, 0.16, 2], [0.27, 0.42, 1], [0.34, 0.6], [0.36, 0.9, 2], [0.14, 0.82], [0, 0.78, 1]], [[[0, 0], [0, 0.72]], [[0, 0.08], [0.34, 0.16]], [[0, 0.08], [-0.34, 0.16]], [[0, 0.4], [0.31, 0.82]], [[0, 0.4], [-0.31, 0.82]]]),
  oak: pinn(4, v => [0.2 + 0.2 * S1(v * 0.8 + 0.12), 0.17 + v * 0.8], v => 0.09 + 0.11 * S1(v), 'blunt', { from: 0.08, to: 0.86, end: 0.14 }), redoak: pinn(4, v => [0.26 + 0.2 * S1(v), 0.24 + v * 0.84], v => 0.08 + 0.09 * S1(v), 'claw', { from: 0.1, to: 0.8, end: 0.2 }), holly: pinn(5, v => [0.33 * S1(v * 0.7 + 0.2) + 0.03, 0.1 + v * 0.9], v => 0.2 * S1(v * 0.8 + 0.12), 'claw', { from: 0.04, to: 0.88, end: 0.12, ribs: false }),
  dandelion: pinn(6, v => [0.09 + 0.25 * v ** 0.8, 0.05 + v * 0.8], v => 0.035 + 0.06 * v, 'claw', { from: 0.12, to: 0.78, end: 0.22 }), fern: pinn(11, v => [0.36 * (1 - v) ** 0.6 * (0.55 + 0.45 * smooth(0, 0.25, v)) + 0.02, 0.1 + v * 0.92], () => 0.028, 'leaf', { from: 0.04, to: 0.94, end: 0.06 }), feather: pinn(20, v => [0.2 * S1(v ** 0.75) ** 0.6 + 0.02, 0.2 + v * 0.86], v => 0.02, 'blunt', { from: 0.1, to: 0.93, end: 0.07 }),
  monstera: () => { const L = pinn(6, v => [0.18 + 0.32 * S1(v ** 0.8 * 0.85 + 0.12) ** 0.8, -0.02 + v * 0.94 + 0.05], v => 0.2 + 0.09 * S1(v), 'blunt', { from: -0.1, to: 0.84, end: 0.16 })(); L.rim[0] = [0, 0, 0]; L.ribs = L.ribs.map(r => [[r[0][0], max(0.01, r[0][1])], r[1]]); return L },
  comb: () => { const rim = [[0, 0, 0], [0.05, 0.1, 0], [0.05, 0.5, 0], [0.04, 0.9, 0], [0, 1, 2]], ribs = [MID], n = 9; for (let i = 0; i < n; i++) { const y = mix(0.92, 0.1, i / n), l = 0.12 + 0.36 * S1((i + 0.7) / n) ** 0.7, d = 0.8 / n; rim.push(...lobe([-0.05, y, 1], [-l, y + 0.03], [-0.05, y - d, 1], 'blunt', 5)); ribs.push([[0, y - d * 0.5], [-l * 0.93, y + 0.025]]) } return { rim, ribs } },
  fishtail: half([[0, 0], [0.1, 0.25], [0.34, 0.72], [0.46, 0.84, 2], [0.36, 0.82, 1], [0.33, 0.93, 2], [0.22, 0.86, 1], [0.17, 0.99, 2], [0.07, 0.89, 1], [0, 1, 2]], [[[0, 0], [0, 0.93]], [[0, 0], [0.2, 0.42], [0.42, 0.79]], [[0, 0], [-0.2, 0.42], [-0.42, 0.79]], [[0, 0.1], [0.12, 0.5], [0.29, 0.88]], [[0, 0.1], [-0.12, 0.5], [-0.29, 0.88]], [[0, 0.2], [0.06, 0.6], [0.15, 0.94]], [[0, 0.2], [-0.06, 0.6], [-0.15, 0.94]]]), ginkgo: () => { const half2 = [[0, 0, 0], [0.12, 0.1, 0], [0.33, 0.31, 0], [0.56, 0.56, 1]]; for (let i = 1; i <= 14; i++) { const a = 0.78 * (1 - i / 14), r = 0.85 + 0.1 * sin(i * 1.9) * 0.2 - 0.24 * smooth(11, 14, i); half2.push([sin(a) * r, cos(a) * r, i === 14 ? 1 : 0]) } half2[half2.length - 1][0] = 0; return { rim: mirror([...curve2(half2.slice(0, 4)).slice(0, -1), ...half2.slice(3)]), ribs: [[[0, 0]]], radial: true } },
  camel: half([[0, 0], [0.16, -0.05], [0.44, 0.1], [0.48, 0.5], [0.34, 0.9], [0.16, 0.97], [0.05, 0.8], [0, 0.66, 1]], [[[0, 0], [0, 0.6]], [[0, 0], [0.2, 0.45], [0.25, 0.88]], [[0, 0], [-0.2, 0.45], [-0.25, 0.88]]]), split: half([[0, 0], [0.13, 0.12], [0.26, 0.45], [0.34, 0.8], [0.36, 1, 2], [0.2, 0.75], [0.05, 0.45], [0, 0.36, 1]], [[[0, 0], [0, 0.3]], [[0, 0], [0.16, 0.45], [0.33, 0.94]], [[0, 0], [-0.16, 0.45], [-0.33, 0.94]]]),
  mitten: () => ({ rim: curve2([[0, 0], [0.2, 0.05], [0.3, 0.28], [0.44, 0.44], [0.47, 0.58, 2], [0.36, 0.58], [0.27, 0.52, 1], [0.27, 0.72], [0.17, 0.93], [0, 1, 2], [-0.18, 0.88], [-0.31, 0.6], [-0.27, 0.22], [-0.13, 0.03], [0, 0]]).slice(0, -1), ribs: [MID, [[0, 0.16], [0.28, 0.4], [0.42, 0.53]]] }),
  // stars and rings: they hang from the middle
  shield: disc(0.5, a => 1 + 0.03 * cos(a * 9)), star: starry(5, 0.44, 'point'), sunburst: starry(13, 0.55, 'claw'), quatrefoil: starry(4, 0.6, 'knob'), propeller: starry(3, 0.26, 'oval'), cog: starry(10, 0.76, 'blunt'), wheel: starry(8, 0.2, 'leaf'),
  ring: () => { const c = r => Array.from({ length: 64 }, (_, i) => { const a = PI - i / 64 * TAU; return [sin(a) * r, 0.5 + cos(a) * r * 1.04, 0] }); return { rim: c(0.48), ribs: [c(0.25).map(p => [p[0], p[1]])], wrap: true, hole: true, centre: [0, 0.5] } },
  eyelet: () => { const n = 72, O = [], I = []; for (let i = 0; i < n; i++) { const a = PI - i / n * TAU, c = cos(a), s = sin(a); O.push([Math.sign(s) * abs(s) ** 1.35 * 0.36, 0.5 + Math.sign(c) * abs(c) ** 0.86 * 0.5, i === 0 || i === n / 2 ? 2 : 0]); I.push([Math.sign(s) * abs(s) ** 1.3 * 0.16, 0.5 + Math.sign(c) * abs(c) ** 0.9 * 0.24]) } return { rim: O, ribs: [I], wrap: true, hole: true, centre: [0, 0.5] } },
  snowflake: () => { const rim = [], ribs = [], c = [0, 0.5]; for (let i = 0; i < 6; i++) { const a = PI - (i + 0.5) / 6 * TAU, P = (r, d) => [c[0] + sin(a) * r - cos(a) * d, c[1] + cos(a) * r + sin(a) * d], w = 0.022; const arm = [[0.075, 0.05, 1], [0.17, w, 1], [0.27, 0.13, 2], [0.23, w, 1], [0.33, w, 1], [0.41, 0.085, 2], [0.385, w * 0.8, 1], [0.5, 0, 2]]; for (const [r, d, k] of arm) rim.push([...P(r, -d), k]); for (const [r, d, k] of arm.slice(1, -1).reverse()) rim.push([...P(r, d), k]); const J = r => P(r, 0); ribs.push([c, J(0.19), J(0.35), J(0.48)], [J(0.19), P(0.255, -0.11)], [J(0.19), P(0.255, 0.11)], [J(0.35), P(0.4, -0.07)], [J(0.35), P(0.4, 0.07)]) } return { rim, ribs, wrap: true, centre: c } },
  // invented
  crescent: half([[0, 0.02], [0.27, 0.04], [0.5, 0.3], [0.49, 0.68], [0.3, 0.98, 2], [0.34, 0.66], [0.25, 0.42], [0, 0.32]], [[[0, 0.02], [0, 0.16]], [[0, 0.16], [0.26, 0.24], [0.41, 0.5], [0.33, 0.9]], [[0, 0.16], [-0.26, 0.24], [-0.41, 0.5], [-0.33, 0.9]]]),
  fork: half([[0, 0], [0.05, 0.02], [0.06, 0.28], [0.26, 0.5], [0.38, 0.62], [0.47, 0.8, 2], [0.32, 0.7], [0.25, 0.66, 1], [0.27, 0.86], [0.23, 1, 2], [0.15, 0.78], [0.06, 0.52], [0, 0.44, 1]], [[[0, 0], [0, 0.34]], [[0, 0.34], [0.19, 0.57], [0.23, 0.93]], [[0, 0.34], [-0.19, 0.57], [-0.23, 0.93]], [[0.19, 0.57], [0.42, 0.75]], [[-0.19, 0.57], [-0.42, 0.75]]]),
  antler: () => ({ rim: curve2([[0, 0], [0.06, 0.02], [0.07, 0.22], [0.3, 0.3], [0.46, 0.46, 2], [0.3, 0.41], [0.13, 0.38, 1], [0.17, 0.54], [0.38, 0.72], [0.44, 0.9, 2], [0.28, 0.77], [0.15, 0.68, 1], [0.12, 0.86], [0.03, 1, 2], [0.01, 0.75], [-0.02, 0.6, 1], [-0.17, 0.7], [-0.36, 0.76, 2], [-0.22, 0.6], [-0.08, 0.44, 1], [-0.25, 0.44], [-0.42, 0.36, 2], [-0.22, 0.32], [-0.06, 0.2], [-0.05, 0.02], [0, 0]]).slice(0, -1), ribs: [[[0, 0], [0.02, 0.28], [0.05, 0.56], [0.06, 0.93]], [[0.02, 0.28], [0.24, 0.34], [0.42, 0.44]], [[0.05, 0.56], [0.26, 0.71], [0.41, 0.85]], [[0.05, 0.56], [-0.14, 0.62], [-0.31, 0.73]], [[0.02, 0.28], [-0.2, 0.37], [-0.36, 0.37]]] }),
  keyhole: half([[0, 0], [0.13, 0.02], [0.16, 0.2], [0.14, 0.42, 1], [0.34, 0.5], [0.4, 0.72], [0.26, 0.94], [0, 1, 2]]), trident: half([[0, 0], [0.05, 0.03], [0.06, 0.22], [0.2, 0.3], [0.33, 0.42], [0.4, 0.82, 2], [0.24, 0.56], [0.11, 0.42, 1], [0.1, 0.72], [0, 1, 2]], [[[0, 0], [0, 0.3], [0, 0.96]], [[0, 0.3], [0.24, 0.44], [0.37, 0.75]], [[0, 0.3], [-0.24, 0.44], [-0.37, 0.75]]]),
  lyre: half([[0, 0], [0.16, 0.05], [0.33, 0.25], [0.33, 0.5], [0.24, 0.72], [0.4, 0.98, 2], [0.18, 0.86], [0.1, 0.66], [0.17, 0.42], [0.11, 0.26], [0, 0.22, 1]], [[[0, 0], [0, 0.14]], [[0, 0.06], [0.2, 0.16], [0.25, 0.42], [0.17, 0.7], [0.33, 0.92]], [[0, 0.06], [-0.2, 0.16], [-0.25, 0.42], [-0.17, 0.7], [-0.33, 0.92]]]),
  flame: () => ({ rim: curve2([[0, 0], [0.2, 0.05], [0.33, 0.25], [0.3, 0.45], [0.38, 0.66, 2], [0.23, 0.58], [0.17, 0.52, 1], [0.17, 0.75], [0.04, 1, 2], [0.01, 0.82], [-0.07, 0.68, 1], [-0.16, 0.76], [-0.3, 0.84, 2], [-0.25, 0.62], [-0.33, 0.38], [-0.26, 0.12], [-0.1, 0.01], [0, 0]]).slice(0, -1), ribs: [[[0, 0], [0.01, 0.4], [0.08, 0.7], [0.05, 0.93]], [[0.01, 0.4], [0.22, 0.48], [0.33, 0.61]], [[0.01, 0.4], [-0.17, 0.58], [-0.26, 0.78]]] }),
  serpent: strap([[0, 0], [0.14, 0.16], [-0.13, 0.38], [0.13, 0.6], [-0.08, 0.82], [0.03, 1]], v => 0.075 * (1 - v ** 3) * min(1, 0.45 + 4 * v)), lightning: () => ({ rim: [[0, 0, 0], [0.12, 0.1, 0], [0.26, 0.36, 2], [0.12, 0.35, 1], [0.27, 0.66, 2], [0.13, 0.65, 1], [0.1, 1, 2], [-0.06, 0.72, 1], [-0.2, 0.74, 2], [-0.1, 0.46, 1], [-0.24, 0.46, 2], [-0.12, 0.12, 0]], ribs: [[[0, 0], [0.03, 0.22], [0, 0.42], [0.05, 0.7], [0.09, 0.95]], [[0.03, 0.22], [0.21, 0.34]], [[0, 0.42], [0.22, 0.62]], [[0, 0.42], [-0.19, 0.45]], [[0.05, 0.7], [-0.15, 0.72]]] }),
  coil: () => { const pts = [[0, 0], [0.02, 0.3]]; for (let i = 0; i <= 22; i++) { const a = -0.2 + i / 22 * TAU * 1.42, r = 0.33 * (1 - i / 22 * 0.8); pts.push([0.33 - cos(a) * r - 0.02, 0.5 + sin(a) * r]) } return strap(pts, v => 0.066 * (1 - v * 0.62) * min(1, 0.5 + 5 * v))() },
  wing: () => { const rim = [[0, 0, 0], [0.14, 0.08, 0], [0.24, 0.3, 0], [0.24, 0.6, 0], [0.12, 0.88, 0]], ribs = [[[0, 0], [0.1, 0.2], [0.14, 0.5], [0.05, 0.9]]], P = [[-0.02, 1], [-0.2, 0.93], [-0.36, 0.8], [-0.47, 0.62], [-0.48, 0.43], [-0.4, 0.26], [-0.26, 0.12]], Q = [[0.05, 0.94], [0, 0.8], [-0.12, 0.7], [-0.2, 0.56], [-0.22, 0.42], [-0.2, 0.29], [-0.12, 0.17], [-0.04, 0.05]], r = [[0.08, 0.86], [0.1, 0.72], [0.13, 0.58], [0.14, 0.46], [0.13, 0.34], [0.09, 0.18], [0.04, 0.08]]; P.forEach((T, i) => { rim.push(...lobe(Q[i], T, Q[i + 1], 'oval', 6)); ribs.push([r[i], [T[0] * 0.92, T[1] * 0.96]]) }); ribs[0] = [[0, 0], ...r.slice().reverse(), [0.05, 0.92]]; ribs[1][1] = [-0.01, 0.96]; return { rim: rim.map(p => [p[0], p[1], p[2] ?? 0]), ribs } },
  moth: half([[0, 0], [0.12, -0.04], [0.28, -0.3], [0.38, -0.36, 2], [0.46, -0.1], [0.33, 0.12, 1], [0.58, 0.26], [0.7, 0.52, 2], [0.46, 0.6], [0.16, 0.42], [0.05, 0.32], [0, 0.36, 1]], [[[0, 0], [0, 0.3]], [[0, 0.06], [0.24, -0.08], [0.36, -0.28]], [[0, 0.06], [-0.24, -0.08], [-0.36, -0.28]], [[0, 0.16], [0.3, 0.28], [0.63, 0.49]], [[0, 0.16], [-0.3, 0.28], [-0.63, 0.49]]]),
  bat: half([[0, 0], [0.1, -0.02, 1], [0.2, -0.24, 2], [0.28, -0.02], [0.33, 0.06, 1], [0.44, -0.12, 2], [0.5, 0.14, 1], [0.7, 0.1, 2], [0.62, 0.4], [0.4, 0.58, 2], [0.2, 0.42], [0.07, 0.36, 1], [0, 0.46, 2]], [[[0, 0], [0, 0.2], [0, 0.42]], [[0, 0.2], [0.36, 0.42], [0.41, 0.54]], [[0, 0.2], [-0.36, 0.42], [-0.41, 0.54]], [[0.36, 0.42], [0.66, 0.13]], [[-0.36, 0.42], [-0.66, 0.13]], [[0.36, 0.42], [0.42, -0.06]], [[-0.36, 0.42], [-0.42, -0.06]], [[0.36, 0.42], [0.2, -0.17]], [[-0.36, 0.42], [-0.2, -0.17]]]),
  anchor: half([[0, 0], [0.18, 0.02], [0.4, 0.18], [0.5, 0.42, 2], [0.36, 0.34], [0.12, 0.26, 1], [0.08, 0.55], [0.13, 0.82], [0, 1, 2]], [[[0, 0], [0, 0.12], [0, 0.96]], [[0, 0.12], [0.25, 0.18], [0.45, 0.36]], [[0, 0.12], [-0.25, 0.18], [-0.45, 0.36]]]),
  axe: half([[0, 0], [0.05, 0.02], [0.06, 0.24], [0.3, 0.3], [0.48, 0.16, 2], [0.52, 0.5], [0.46, 0.86, 2], [0.3, 0.7], [0.07, 0.72], [0.06, 0.9], [0, 1, 2]], [[[0, 0], [0, 0.48], [0, 0.95]], [[0, 0.48], [0.25, 0.42], [0.43, 0.24]], [[0, 0.48], [-0.25, 0.42], [-0.43, 0.24]], [[0, 0.48], [0.25, 0.58], [0.42, 0.78]], [[0, 0.48], [-0.25, 0.58], [-0.42, 0.78]]]),
  crown: palm([[0.95, 0.72], [0.62, 0.95], [0.3, 0.84], [0, 1]], 0.62, 'claw', { base: 0.12 }), manta: half([[0, 0], [0.05, -0.1], [0.16, 0.02], [0.5, 0.2], [0.68, 0.32, 2], [0.42, 0.42], [0.16, 0.56], [0.04, 0.7], [0.02, 0.9], [0, 1, 2]], [[[0, 0], [0, 0.24], [0, 0.95]], [[0, 0.24], [0.35, 0.28], [0.6, 0.32]], [[0, 0.24], [-0.35, 0.28], [-0.6, 0.32]]]),
  squid: half([[0, 0], [0.18, 0.02], [0.3, 0.2], [0.3, 0.42, 1], [0.42, 0.66], [0.36, 0.86, 2], [0.31, 0.64], [0.2, 0.47, 1], [0.22, 0.75], [0.15, 1, 2], [0.12, 0.72], [0.09, 0.47, 1], [0.06, 0.7], [0, 0.9, 2]], [[[0, 0], [0, 0.32], [0, 0.85]], [[0, 0.32], [0.15, 0.46], [0.17, 0.75], [0.15, 0.94]], [[0, 0.32], [-0.15, 0.46], [-0.17, 0.75], [-0.15, 0.94]], [[0.15, 0.46], [0.3, 0.5], [0.365, 0.7], [0.36, 0.82]], [[-0.15, 0.46], [-0.3, 0.5], [-0.365, 0.7], [-0.36, 0.82]]]),
  pagoda: half([[0, 0], [0.1, 0.02], [0.3, 0.08], [0.46, 0.05, 2], [0.24, 0.3, 1], [0.37, 0.31, 2], [0.18, 0.54, 1], [0.28, 0.56, 2], [0.12, 0.76, 1], [0.18, 0.79, 2], [0, 1, 2]], [MID, [[0, 0.12], [0.4, 0.08]], [[0, 0.12], [-0.4, 0.08]], [[0, 0.32], [0.32, 0.32]], [[0, 0.32], [-0.32, 0.32]], [[0, 0.54], [0.24, 0.56]], [[0, 0.54], [-0.24, 0.56]]]),
  leafcutter: () => { const h = wide(v => 0.38 * S1(v ** 0.8) ** 0.7)(), bite = [[0.38, 0.3, 0.15], [-0.36, 0.55, 0.17], [0.27, 0.72, 0.1], [-0.33, 0.22, 0.1]]; for (const p of h.rim) for (const [x, y, r] of bite) { const d = hypot(p[0] - x, p[1] - y); if (d < r) { const k = r / (d || 1e-3); p[0] -= Math.sign(x) * (r - d) * 1.5; p[1] = mix(p[1], y + (p[1] - y) * min(k, 1.25), 0.3); p[2] = p[2] || (d > r * 0.75 ? 1 : 0) } } return h },
}
export const OUTLINE_NAMES = Object.keys(OUTLINES)

/** Bends of the flat plane, so any outline takes them: tip, base, skew, taper. They never fold the plane over. */
export function warp(o = {}) {
  const { tip = 0, notch = 0, heart = 0, uneven = 0, skew = 0, taper = 0, slim = 1, sweep = 0 } = o
  return ([x, y, k]) => {
    let X = x * slim * (x > 0 ? 1 + skew : 1 - skew), Y = y
    if (taper) X *= 1 + taper * (y - 0.5)
    if (tip) { const a = smooth(0.72, 1, y); Y += tip * a * a * (y - 0.72) / 0.28; X *= 1 - 0.75 * min(1, tip * 3) * a }
    if (notch) Y -= notch * exp(-((X / 0.09) ** 2)) * smooth(0.5, 1, y)
    if (heart) Y -= heart * abs(X) / 0.35 * exp(-max(0, y) * 5)
    if (uneven) Y -= uneven * X * exp(-max(0, y) * 4)
    if (sweep) X += sweep * y * y
    return [X, Y, k]
  }
}

// The ribs as one walk round the tree they make: up the right side of every branch, back down its left. Same id: same spot.
function walkOf(ribs, hole) {
  const P = [], find = p => { for (let i = 0; i < P.length; i++) if (hypot(P[i][0] - p[0], P[i][1] - p[1]) < 1e-3) return i; P.push([p[0], p[1]]); return P.length - 1 }, next = []
  if (hole) return { P: ribs[0], walk: ribs[0].map((_, i) => i) }
  // A branch may start anywhere on the ribs before it: split the piece it starts on.
  const join = p => {
    for (let i = 0; i < P.length; i++) if (hypot(P[i][0] - p[0], P[i][1] - p[1]) < 0.012) return i
    let best = Infinity, at = null; next.forEach((kids, a) => { for (const b of kids ?? []) { const [x0, y0] = P[a], dx = P[b][0] - x0, dy = P[b][1] - y0, t = clamp(((p[0] - x0) * dx + (p[1] - y0) * dy) / (dx * dx + dy * dy || 1), 0.05, 0.95), d = hypot(x0 + dx * t - p[0], y0 + dy * t - p[1]); if (d < best) { best = d; at = [a, b, t] } } })
    if (!at) return find(p); const [a, b, t] = at, c = P.push([mix(P[a][0], P[b][0], t), mix(P[a][1], P[b][1], t)]) - 1; next[a].delete(b); next[a].add(c); next[c] = new Set([b]); return c
  }
  for (const r of ribs) { let a = join(r[0]); for (let i = 1; i < r.length; i++) { const p = P[a], q = r[i], n = max(1, Math.round(hypot(q[0] - p[0], q[1] - p[1]) / 0.05)); for (let k = 1; k <= n; k++) { const b = find([mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]); (next[a] ??= new Set()).add(b); a = b } } }
  const walk = [], seen = new Set(), go = (a, dir) => { walk.push(a); seen.add(a); const kids = [...next[a] ?? []].filter(b => !seen.has(b)).map(b => { const d = [P[b][0] - P[a][0], P[b][1] - P[a][1]]; return { b, d, a: atan2(dir[0] * d[1] - dir[1] * d[0], dir[0] * d[0] + dir[1] * d[1]) } }).sort((x, y) => x.a - y.a); for (const k of kids) if (!seen.has(k.b)) { go(k.b, k.d); walk.push(a) } }
  go(0, [0, 1]); return { P, walk }
}
/** The rib spots that lie on one rib, in order: the thick round veins under a blade follow them. */
const along = (P, line) => { const out = []; let len = 0; for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = hypot(dx, dy); if (L > 1e-6) P.forEach((p, id) => { const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L / L; if (t > -0.02 && t < 1.02 && abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / L < 0.004) out.push([len + t * L, id]) }); len += L } return out.sort((a, b) => a[0] - b[0]).map(e => e[1]).filter((id, i, A) => A.indexOf(id) === i) }
const area = r => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1] } return a / 2 }

const cache = new Map()
/** The laid-out outline: { K stations: rx, ry the rib, bx, by the margin, nx, ny its outward side, id the rib spot, s, mark }. */
export function pattern(name, bend = {}) {
  const key = name + JSON.stringify(bend); let p = cache.get(key); if (p) return p
  const base = (OUTLINES[name] ?? OUTLINES.egg)(), w = warp(bend); let rim = base.rim.map(w), ribs = base.ribs.map(r => r.map(w))
  if (area(rim) < 0) throw new Error(`leaf outline ${name} runs the wrong way`)
  // Even steps along the margin, marks kept.
  const fine = []; for (let i = 0; i < rim.length; i++) { const a = rim[i], b = rim[(i + 1) % rim.length], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 0.013)); if (hypot(b[0] - a[0], b[1] - a[1]) < 1e-5) { b[2] = max(a[2], b[2]); continue } for (let k = 0; k < n; k++) fine.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), k ? 0 : a[2]]) }
  fine.push([fine[0][0], fine[0][1], fine[0][2]]); rim = fine
  const { P, walk } = walkOf(ribs, base.hole), W = base.hole ? [...walk, walk[0]] : walk, N = rim.length, M = W.length
  const dir = W.map((a, j) => { const p = P[W[max(0, j - 1)]], q = P[W[min(M - 1, j + 1)]], up = j && P[a] ? [q[0] - p[0], q[1] - p[1]] : [0, 1]; return up })
  // Cheapest way to walk both lines together (dynamic time warping). A vein should leave its rib forwards, so spots behind are cheaper.
  const cost = new Float64Array(N * M), from = new Uint8Array(N * M)
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const b = rim[i], r = P[W[j]], dx = b[0] - r[0], dy = b[1] - r[1], l = hypot(dx, dy), d = l * (base.hole ? 1 : 1 - 0.35 * (l ? dy / l : 0)) + (b[2] === 2 ? l * 2 : 0), k = i * M + j
    const A = i && j ? cost[k - M - 1] : Infinity, B = i ? cost[k - M] : Infinity, C = j ? cost[k - 1] : Infinity, m = min(A, B, C); cost[k] = d + (i + j ? m : 0); from[k] = A <= m ? 0 : B <= m ? 1 : 2
  }
  const pairs = []; for (let i = N - 1, j = M - 1; ;) { pairs.push([i, j]); if (!i && !j) break; const f = from[i * M + j]; if (f !== 2) i--; if (f !== 1) j-- } pairs.reverse()
  const K = pairs.length, o = { name, K, P, wrap: !!base.wrap, hole: !!base.hole, lines: base.hole ? [] : ribs.map(r => along(P, r)), radial: !!base.radial || (base.wrap && M === 1), centre: base.centre ? w([...base.centre, 0]) : null, rx: new Float64Array(K), ry: new Float64Array(K), w: new Float64Array(K), walk: W, bx: new Float64Array(K), by: new Float64Array(K), nx: new Float64Array(K), ny: new Float64Array(K), s: new Float64Array(K), id: new Int32Array(K), mark: new Uint8Array(K), bend: new Float64Array(K) }
  // Time warping moves in jerks; averaged over a short stretch the feet of the veins glide along the rib. Averages of a rising row still rise.
  const foot = pairs.map(p => p[1]), R0 = 7; for (let pass = 0; pass < 3; pass++) { const sum = [0]; for (let k = 0; k < K; k++) sum.push(sum[k] + foot[k]); for (let k = 0; k < K; k++) { const h = min(R0, k, K - 1 - k); foot[k] = (sum[k + h + 1] - sum[k - h]) / (2 * h + 1) } }
  const onRib = v => { const a = min(M - 1, floor(v)), b = min(M - 1, a + 1), f = v - a, p = P[W[a]], q = P[W[b]]; return [mix(p[0], q[0], f), mix(p[1], q[1], f)] }
  let len = 0
  for (let k = 0; k < K; k++) {
    const [i] = pairs[k], j = round(foot[k]), b = rim[i], r = onRib(foot[k]), p = rim[i ? i - 1 : base.wrap ? N - 2 : 0], q = rim[i < N - 1 ? i + 1 : base.wrap ? 1 : N - 1], d1 = [b[0] - p[0], b[1] - p[1]], d2 = [q[0] - b[0], q[1] - b[1]], u1 = hypot(...d1) || 1, u2 = hypot(...d2) || 1, tx = d1[0] / u1 + d2[0] / u2, ty = d1[1] / u1 + d2[1] / u2, tl = hypot(tx, ty) || 1
    o.bx[k] = b[0]; o.by[k] = b[1]; o.rx[k] = r[0]; o.ry[k] = r[1]; o.nx[k] = ty / tl; o.ny[k] = -tx / tl; o.id[k] = W[j]; o.w[k] = foot[k]; o.mark[k] = k && pairs[k - 1][0] === i ? 0 : b[2]
    o.bend[k] = (d1[0] * d2[1] - d1[1] * d2[0]) / u1 / u2 // below 0 the margin turns inwards
    if (k) len += hypot(o.bx[k] - o.bx[k - 1], o.by[k] - o.by[k - 1]) + 0.35 * hypot(o.rx[k] - o.rx[k - 1], o.ry[k] - o.ry[k - 1]) + 1e-4; o.s[k] = len
  }
  for (let k = 0; k < K; k++) o.s[k] /= len; o.length = len
  let x = 0, lo = 9, hi = -9; for (const r of rim) { x = max(x, abs(r[0])); lo = min(lo, r[1]); hi = max(hi, r[1]) } o.width = x; o.low = lo; o.top = hi
  if (cache.size > 400) cache.clear(); cache.set(key, o); return o
}
/** Everything at a spot s: rib, margin, outward side, and the station it lies after. */
export function station(o, s) {
  let a = 0, b = o.K - 1; while (b - a > 1) { const m = (a + b) >> 1; o.s[m] <= s ? a = m : b = m }
  const f = clamp((s - o.s[a]) / (o.s[b] - o.s[a] || 1)), g = A => A[a] + (A[b] - A[a]) * f
  return { rx: g(o.rx), ry: g(o.ry), bx: g(o.bx), by: g(o.by), nx: g(o.nx), ny: g(o.ny), w: g(o.w), bend: min(o.bend[a], o.bend[b]) }
}
/** The spots of the rib walk a mesh keeps: every fork and end, and every `step`th between. -> walk places */
export function feet(o, step) {
  const M = o.walk.length, times = new Map(); o.walk.forEach(id => times.set(id, (times.get(id) ?? 0) + 1)); const next = (j, d) => o.walk[j + d]
  return o.walk.map((id, j) => j).filter(j => { if (j === 0 || j === M - 1) return true; const id = o.walk[j], ends = next(j, -1) === next(j, 1), fork = times.get(id) > 2; return ends || fork || id % step === 0 })
}
/** Where along s the feet of the veins pass a place on the rib walk. */
export function whereFoot(o, j) { let a = 0, b = o.K - 1; while (b - a > 1) { const m = (a + b) >> 1; o.w[m] <= j ? a = m : b = m } return o.s[a] + (o.s[b] - o.s[a]) * clamp((j - o.w[a]) / (o.w[b] - o.w[a] || 1)) }
/** The stations a leaf needs to keep its shape, to within `tol` of its length (Douglas and Peucker). */
export function simple(o, tol) {
  const keep = new Uint8Array(o.K); keep[0] = keep[o.K - 1] = 1
  const go = (a, b) => { let far = 0, at = -1; for (let i = a + 1; i < b; i++) { const dx = o.bx[b] - o.bx[a], dy = o.by[b] - o.by[a], l = hypot(dx, dy), d = l > 1e-6 ? abs((o.bx[i] - o.bx[a]) * dy - (o.by[i] - o.by[a]) * dx) / l : hypot(o.bx[i] - o.bx[a], o.by[i] - o.by[a]); if (d > far) { far = d; at = i } } if (far > tol) { keep[at] = 1; go(a, at); go(at, b) } }
  go(0, o.K - 1); return keep
}
