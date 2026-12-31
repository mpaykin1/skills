// One leaf blade as a small ready-made mesh (a print), cached and stamped onto plants many times.
// The blade is laid out on the outline's own columns (rib to margin) and rows (along the leaf), see outline.js. Every layer of a leaf
// only moves or paints those lines: side veins are columns, colour bands end on a doubled row, teeth are columns of their own, holes,
// spots and eyes replace a patch of cells by rings. So a change of colour always sits on an edge of the mesh and stays sharp.
//   blade(spec, level, variant, look) -> Print   level 0 book page, 1 near, 2 middle, 3 four corners (two triangles)
import { clamp, cross, mix, norm, smooth, TAU } from '../core/math.js'
import { noise } from '../core/noise.js'
import { feet, pattern, simple, station, whereFoot } from './outline.js'

const { PI, sin, cos, hypot, abs, max, min, sqrt, floor, round } = Math
export const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
export const scale3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const h1 = x => { const f = sin(x * 127.1 + 11.7) * 43758.5453; return f - floor(f) }

/** A growing list of finished vertices in leaf space, three draw lists as in PlantMesh. */
export class Print {
  constructor() { this.n = 0; this.pos = []; this.nor = []; this.ink = []; this.glow = []; this.skin = []; this.along = []; this.solid = []; this.thin = []; this.glass = [] }
  v(p, n, c, ao = 1, g = null, ga = 0, sk = [0.6, 0.4, 0], al = 0) { this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.ink.push(c[0], c[1], c[2], ao); this.glow.push(g ? g[0] : 0, g ? g[1] : 0, g ? g[2] : 0, g ? ga : 0); this.skin.push(sk[0], sk[1], sk[2] ?? 0); this.along.push(al); return this.n++ }
  get triangles() { return (this.solid.length + this.thin.length + this.glass.length) / 3 }
  /** Add another print, moved by a frame { o, x, y, z }, a size, and along running a0..a1 on what it hangs from. */
  add(q, f, k = 1, a0 = 0, a1 = 1, tint = 1) {
    const b = this.n, F = (p, i, o) => [0, 1, 2].map(c => (o ? f.o[c] : 0) + f.x[c] * p[i] + f.y[c] * p[i + 1] + f.z[c] * p[i + 2]), flip = f.x[0] * (f.y[1] * f.z[2] - f.y[2] * f.z[1]) + f.x[1] * (f.y[2] * f.z[0] - f.y[0] * f.z[2]) + f.x[2] * (f.y[0] * f.z[1] - f.y[1] * f.z[0]) < 0
    for (let i = 0; i < q.n; i++) { const s = [q.pos[i * 3] * k, q.pos[i * 3 + 1] * k, q.pos[i * 3 + 2] * k]; this.pos.push(...F(s, 0, true)); this.nor.push(...F(q.nor, i * 3, false)); for (let c = 0; c < 4; c++) { this.ink.push(q.ink[i * 4 + c] * (c < 3 ? tint : 1)); this.glow.push(q.glow[i * 4 + c]) } for (let c = 0; c < 3; c++) this.skin.push(q.skin[i * 3 + c]); this.along.push(mix(a0, a1, q.along[i])) }
    this.n += q.n; for (const l of ['solid', 'thin', 'glass']) for (let i = 0; i < q[l].length; i += 3) flip ? this[l].push(q[l][i] + b, q[l][i + 2] + b, q[l][i + 1] + b) : this[l].push(q[l][i] + b, q[l][i + 1] + b, q[l][i + 2] + b)
    return this
  }
}

/** What the surface is: soft, gloss, pearl of the three materials, how it changes the colour, and what stands on it. */
export const SURFACES = {
  matte: { skin: [0.5, 0.18, 0] }, waxy: { skin: [0.5, 0.42, 0] }, velvet: { skin: [0.35, 0.05, 0.12], bloom: 0.22, hairs: 1, hair: 0.018 }, hairy: { skin: [0.45, 0.12, 0], hairs: 1, hair: 0.05 }, prickly: { skin: [0.35, 0.45, 0], thorns: 1 },
  scaly: { skin: [0.25, 0.5, 0.18], scales: 1 }, glassy: { skin: [0.72, 1, 0.12], glass: 1 }, metallic: { skin: [0.05, 0.8, 0.42], dark: 0.8 }, wet: { skin: [0.6, 0.6, 0], dark: 0.82, dew: 1 }, powdery: { skin: [0.4, 0.06, 0], dust: 0.4 },
  crystalline: { skin: [0.75, 1, 0.5], facet: 1, frost: 1 }, leathery: { skin: [0.12, 0.34, 0], dark: 0.88, pit: 1 }, jelly: { skin: [0.66, 0.7, 0.08], glass: 1, fat: 1 }, silk: { skin: [0.55, 0.55, 0.38] }, gauze: { skin: [0.98, 0.35, 0.16] },
}
/** Named three-dimensional forms; a spec may give one of these names, numbers of its own, or [name, numbers]. */
export const FORMS3 = {
  flat: { fold: 0.05, arch: 0.12 }, folded: { fold: 0.7, arch: 0.35 }, keel: { fold: 1.3, arch: 0.5 }, cupped: { cup: 0.9, arch: -0.25 }, dome: { cup: -0.9, arch: 0.45 }, arched: { fold: 0.2, arch: 1.25 }, drooping: { fold: 0.3, arch: 0.5, curl: 1.5 }, rolled: { roll: 0.72, arch: 0.2 }, quill: { roll: 0.95, arch: 0.35 }, pitcher: { roll: 0.96, arch: -0.4, hook: 0.6 },
  corkscrew: { twist: 9, fold: 0.15 }, ribbon: { twist: 3.3, fold: 0.1, arch: 0.4 }, helix: { helix: 1.6, coil: 0.16, fold: 0.2 }, helmet: { cup: -1.4, hook: 1.8, arch: 0.6 }, hood: { roll: 0.55, hook: 2.4 }, fiddlehead: { fold: 0.2, curl: 1.2, hook: 6 }, pleated: { pleat: 1, arch: 0.35 }, blistered: { puff: 1.1, arch: 0.3 }, quilted: { puff: 0.6, fold: 0.12, arch: 0.35 }, wavy: { wave: 0.09, waves: 2.5, arch: 0.4 }, ruffled: { frill: 0.6, arch: 0.35, fold: 0.1 },
  saddle: { saddle: 0.9 }, terraced: { terrace: 0.24, steps: 4, arch: 0.1 }, cone: { cone: 0.55 }, funnel: { cone: 0.95, cup: 0.5 }, origami: { pleat: 1.6, fold: 0.35, facet: 1 }, sail: { cup: 0.5, twist: 0.7, arch: -0.4 }, propeller: { twist: 1.5, saddle: 0.3 }, boat: { roll: 0.45, arch: -0.55 }, snake: { snake: 0.1, wave: 0.07, waves: 1.6 }, claw: { fold: 0.8, curl: 2.6 }, scroll: { roll: 0.5, curl: 1.6, hook: 3 }, umbrella: { cone: -0.6, pleat: 0.6 },
}
export const formOf = f => !f ? FORMS3.flat : typeof f === 'string' ? FORMS3[f] ?? FORMS3.flat : Array.isArray(f) ? { ...FORMS3[f[0]], ...f[1] } : f

/** Teeth: how far the margin stands out of the outline over one tooth, as [place 0..1, reach 0..1] corners; place runs to the tip. */
export const MARGINS = {
  smooth: null, saw: [[0, 0], [0.72, 1], [0.86, 0.1]], double: [[0, 0], [0.22, 0.42], [0.3, 0.26], [0.62, 1], [0.72, 0.55], [0.84, 0.7], [0.95, 0.05]], scallop: [[0, 0], [0.14, 0.62], [0.35, 0.95], [0.6, 0.98], [0.84, 0.66]], spiny: [[0, 0], [0.3, 0.12], [0.5, 1], [0.6, 0.14]],
  barb: [[0, 0], [0.5, 0.12], [0.18, 1], [0.62, 0.02]], torn: [[0, 0.75], [0.3, 1], [0.44, 0.2], [0.55, 0.8], [0.72, 0.95], [0.86, 0]], step: [[0, 0], [0.04, 1], [0.48, 1], [0.52, 0]], flame: [[0, 0], [0.35, 0.3], [0.8, 1], [0.76, 0.35]], frill: null, fringe: null, bead: null, wave: [[0, 0], [0.25, 0.5], [0.5, 1], [0.75, 0.5]],
}

// ---- how a flat leaf bends into space: everything is a bend of the whole room round the leaf, so thickness and relief go along
function bender(F, P, L0) {
  const { fold = 0, cup = 0, arch = 0, curl = 0, hook = 0, twist = 0, roll = 0, wave = 0, waves = 2, saddle = 0, cone = 0, snake = 0, helix = 0, coil = 0.14 } = F, N = 64, lo = min(-0.45, P.low - 0.05), hi = max(1.5, P.top + 0.1), ya = [], za = [], th = []
  const c = P.centre ?? [0, 0.45], up = y => arch + curl * 2 * max(0, y) + hook * 3.3 * smooth(0.62, 0.95, y)
  let y = 0, z = 0, a = 0; const at0 = round(-lo / (hi - lo) * N), step = (hi - lo) / N; ya[at0] = za[at0] = th[at0] = 0
  for (let i = at0; i < N; i++) { a += up((i - at0 + 0.5) * step) * step; y += cos(a) * step; z += sin(a) * step; ya[i + 1] = y; za[i + 1] = z; th[i + 1] = a }
  y = z = a = 0; for (let i = at0; i > 0; i--) { a -= up(0) * step; y -= cos(a) * step; z -= sin(a) * step; ya[i - 1] = y; za[i - 1] = z; th[i - 1] = a }
  const T = (A, v) => { const f = clamp((v - (at0 ? -at0 * step : 0)) / step, 0, N - 1e-6), i = floor(f); return A[i] + (A[i + 1] - A[i]) * (f - i) }
  return (x, y, z, t, side, rx) => {
    if (fold) z += abs(x - rx * 0.6) * fold * (1 - 0.25 * fold * abs(x)) * 0.8
    if (cup) z += cup * (x * x + (y - c[1]) ** 2 * 0.6) * 0.9 - cup * c[1] ** 2 * 0.54 * (P.centre ? 0 : 1)
    if (saddle) z += saddle * (x * x - (y - 0.5) ** 2 * 0.7)
    if (cone) z += cone * hypot(x - c[0], y - (P.centre ? c[1] : 0)) * 0.8
    if (wave) z += wave * sin(y * waves * TAU + (side > 0 ? 0 : 0.7)) * smooth(0.02, 0.2, abs(x)) * 1.6
    if (roll) { const w = abs(x - rx), phi = side * PI * roll * t, r = w > 1e-5 ? w / (PI * roll * max(t, 1e-3)) : 0, R = r - z; x = rx + R * sin(phi); z = r - R * cos(phi) }
    if (snake) x += snake * sin(y * 1.5 * TAU)
    if (twist) { const A = twist * (y - 0.05), C = cos(A), S = sin(A), X = x * C - z * S; z = x * S + z * C; x = X }
    if (helix) { const A = helix * TAU * y, r = coil * smooth(0, 0.18, y), C = cos(A), S = sin(A), X = x * C - z * S; z = x * S + z * C + r * S; x = X + r * (C - 1) * 1 }
    const th0 = T(th, y); return [x, T(ya, y) - sin(th0) * z, T(za, y) + cos(th0) * z]
  }
}

/** Colour of a spot by what lies there. look: linear colours { a, b, vein, edge, under, glow, young }. */
const MIDDLE = { mids: 1, rows: 3, sides: true, tol: 0.006, node: 2 } // leaflets of a compound leaf on a book page
const LEVELS = [{ mids: 3, rows: 5, sides: true, tol: 0.0014, node: 1 }, { mids: 0, rows: 1, sides: false, tol: 0.016, node: 4 }, { mids: 0, rows: 0, sides: false, tol: 0.055, node: 99 }]

export function blade(spec, level = 0, variant = 0, look, { age = 0, dry = 0, curlUp = 0 } = {}) {
  const P = pattern(spec.outline ?? 'egg', spec.bend), F0 = formOf(spec.form), F = { ...F0 }, out = new Print(), rnd = k => h1(variant * 17.3 + k * 3.71 + (spec.id?.length ?? 0))
  if (variant) { F.arch = (F.arch ?? 0) * (0.8 + 0.4 * rnd(1)) + (rnd(2) - 0.5) * 0.2; F.twist = (F.twist ?? 0) + (rnd(3) - 0.5) * 0.35; if (F.fold) F.fold *= 0.8 + 0.4 * rnd(4) }
  if (dry) { F.curl = (F.curl ?? 0) + dry * (rnd(5) - 0.25) * 1.8; F.wave = (F.wave ?? 0) + dry * 0.05; F.waves = F.waves ?? 2.3; F.twist = (F.twist ?? 0) + dry * (rnd(6) - 0.5) * 1.6; F.cup = (F.cup ?? 0) + dry * (rnd(7) - 0.3) * 0.9 }
  const S = SURFACES[spec.surface] ?? SURFACES.matte, V = { kind: 'feather', n: 7, raise: 1, ...(typeof spec.veins === 'string' ? { kind: spec.veins } : spec.veins) }, M = { kind: 'smooth', n: 12, depth: 0.05, ...(typeof spec.margin === 'string' ? { kind: spec.margin } : spec.margin) }, pat = { kind: 'plain', ...(typeof spec.pattern === 'string' ? { kind: spec.pattern } : spec.pattern) }, ins = spec.insets ?? null, fx = spec.effect ?? {}
  const bend = bender(F, P), Q = !level && spec.small ? MIDDLE : LEVELS[min(level, 2)], thick = clamp((spec.thick ?? 0.05) + (S.fat ? 0.35 : 0)) * 0.16
  if (level >= 3) return kite(P, out, bend, spec, look, S, fx)
  const facet = !!(F.facet || S.facet), shell = level === 0 ? thick > 0.004 : level === 1 && thick > 0.075, parallel = V.kind === 'parallel', veined = !parallel && V.kind !== 'none', wrap = P.wrap
  // ---- columns
  const pitch = 1 / (2 * max(1, level === 2 ? 1 : level ? min(V.n * 0.65, 8) : V.n)), marks = []; for (let k = 0; k < P.K; k++) if (P.mark[k] === 2) marks.push(P.s[k])
  const stops = [0, ...marks.filter(s => s > 0.004 && s < 0.996), 1], veins = []
  for (let i = 0; i < stops.length - 1; i++) { const a = stops[i], b = stops[i + 1], n = max(1, round((b - a) / pitch)); for (let k = 0; k < n; k++) veins.push(a + (b - a) * k / n) } veins.push(1)
  const cols = [], put = (s, cell, q, v, side = 0, off = 0) => cols.push({ s, cell, q, v, side, off }), nCells = veins.length - 1, dv = 0.007 * (V.wide ?? 1) / P.length, keep = simple(P, Q.tol), teeth = MARGINS[M.kind], crisp = Q.sides || pat.kind === 'stripe' || pat.kind === 'splash' || pat.kind === 'half'
  const toothN = level > 1 || !teeth ? 0 : max(1, round((level ? min(M.n, 9) : M.n) * 2 / nCells))
  const fwd = s => { const a = station(P, max(0, s - 0.004)), b = station(P, min(1, s + 0.004)); return P.wrap ? true : (b.by - a.by) * 1 + 0.4 * ((b.bx - a.bx) * (a.bx > 0 ? -1 : 1)) >= 0 === true ? s < 0.5 || P.name === 'comb' ? true : true : false }
  const supple = (F.helix || F.snake || F.wave || (F.twist ?? 0) > 2 || F.hook || abs(F.curl ?? 0) > 1 ? 0.011 : abs(F.arch ?? 0) > 0.6 || F.twist || F.cup ? 0.03 : 0.08) * (level === 0 ? 1 : level === 1 ? 3.4 : 12) // a blade that bends needs more columns along it
  for (let j = 0; j < nCells; j++) {
    const a = veins[j], b = veins[j + 1], w = b - a, d = min(dv, w * 0.14), vis = j === 0 && !wrap ? 0 : 1
    put(a, j, 0, vis); if (crisp) put(a + d, j, d / w, 0, 1)
    const inner = []; const need = ins && level < 2 ? max(level ? 2 : 3, Q.mids) : (F.puff || F.pleat) && level < 2 ? max(Q.mids, 1) : Q.mids, band = ['edge', 'heart', 'zone'].includes(pat.kind), mids = max(need, V.kind === 'forked' && level < 2 ? 3 : 0, band ? (level ? level === 1 ? 1 : 0 : 5) : 0, ins && !level ? 5 : 0, Math.ceil(w / supple) - 1), count = M.kind === 'frill' && level < 2 ? max(mids, level ? 2 : 7) : mids
    for (let k = 1; k <= count; k++) inner.push([a + w * k / (count + 1), 0, k / (count + 1)])
    if (toothN) { const right = fwd((a + b) / 2) && (a + b) / 2 < 0.5 || P.wrap; for (let k = 0; k < toothN; k++) for (const [x, r] of teeth) { const q = (k + (right ? x : 1 - x)) / toothN, z = clamp(q, 0.012, 0.988); inner.push([a + w * z, r * (M.kind === 'torn' ? 0.5 + 0.8 * h1(j * 7 + k + x * 13 + variant) : 1), q, 1]) } }
    for (let k = 0; k < P.K; k++) if (keep[k] && P.s[k] > a + w * 0.06 && P.s[k] < b - w * 0.06) inner.push([P.s[k], null, (P.s[k] - a) / w, 2])
    inner.sort((x, y) => x[0] - y[0])
    let last = a + (crisp ? d : 0); const gap = level ? 0.004 : 0.0009
    for (const e of inner) { if (e[0] - last < gap && e[3] !== 1) continue; if (e[0] < last) continue; put(e[0], j, clamp((e[0] - a) / w), 0, 0, e[1]); last = e[0] }
    if (crisp) put(b - d, j, 1 - d / w, 0, -1)
  }
  if (!wrap) put(1, nCells - 1, 1, 0)
  // Both halves of the leaf must touch every kept spot of the rib, or a hair crack opens between them: add the columns that are missing.
  const keptFeet = P.hole || P.P.length < 2 ? [0] : feet(P, Q.node), footOf = s => { const w = station(P, s).w; let a = 0; for (let i = 1; i < keptFeet.length; i++) if (abs(keptFeet[i] - w) < abs(keptFeet[a] - w)) a = i; return a }
  if (keptFeet.length > 1) { for (let i = 0; i < cols.length; i++) cols[i].foot = footOf(cols[i].s); for (let i = 0; i < cols.length - 1; i++) { const a = cols[i], b = cols[i + 1]; if (b.foot - a.foot > 1) { const s = clamp(whereFoot(P, keptFeet[a.foot + 1]), a.s + 1e-6, b.s - 1e-6), C = a.cell, w = (veins[C + 1] ?? 1) - veins[C]; cols.splice(i + 1, 0, { s, cell: C, q: clamp((s - veins[C]) / (w || 1), 0.001, 0.999), v: 0, side: 0, off: a.off === null || b.off === null ? null : (a.off + b.off) / 2, foot: a.foot + 1 }) } } }
  // A tooth column knows its reach; a column between teeth takes what its neighbours give.
  for (let i = 0; i < cols.length; i++) if (cols[i].off === null) { let a = i, b = i; while (a > 0 && cols[a].off === null) a--; while (b < cols.length - 1 && cols[b].off === null) b++; const f = (cols[i].s - cols[a].s) / (cols[b].s - cols[a].s || 1); cols[i].off = mix(cols[a].off ?? 0, cols[b].off ?? 0, f) }
  // ---- rows. te(col): where the colour band ends in this column; bands grow uneven from cell to cell, as real variegation does
  // The band's edge is one flowing line: long slow waves along the margin, and a point drawn out along each side vein.
  const seed = variant * 7.3 + (spec.outline?.length ?? 0), ragged = pat.ragged ?? 0.35, jag = c => noise(c.s * 7 + seed, 1.7, 0.3) * 0.75 + noise(c.s * 19 + seed, 4.1, 2.2) * 0.35 + (veined ? 0.42 * (cos(TAU * c.q) * 0.5 + 0.5) ** 2 - 0.12 : 0)
  const te = c => clamp((pat.at ?? 0.62) + jag(c) * ragged * 0.55 * (pat.kind === 'heart' ? 1 : -1), 0.12, 0.93), te2 = c => clamp((pat.at ?? 0.5) + (pat.wide ?? 0.2) + jag({ ...c, s: c.s + 0.37 }) * ragged * 0.55, te(c) + 0.05, 0.95), e = level ? 0.012 : 0.006
  const ribW = (V.rib ?? 1) * 0.013, rows = [{ f: () => 0, rib: 1 }]
  if (level < 2) rows.push({ f: (c, l) => min(0.3, ribW / max(l, 0.02)), sh: 1 })
  const n = level > 1 ? 0 : max(Q.rows, F.cup || F.roll || F.cone || F.saddle || thick > 0.05 ? (level ? 2 : 6) : 0, ins ? (level ? 3 : 4 * max(2, ins.n ?? 2)) : 0, M.kind === 'frill' && level < 2 ? (level ? 2 : 5) : 0, F.terrace ? F.steps * 1 : 0, V.kind === 'river' || V.kind === 'arc' || V.kind === 'spiral' ? (level ? 2 : 7) : 0), rungs = V.kind === 'net' && level === 0 ? V.rungs ?? 5 : 0, lines = parallel && level < 2 ? V.n * (level ? 0.5 : 1) | 0 : 0
  if (F.terrace && level < 2) for (let i = 1; i <= F.steps; i++) { const t = i / F.steps; rows.push({ f: () => t - 0.03, step: i - 1 }); if (i < F.steps) rows.push({ f: () => t + 0.012, step: i }) }
  else if (rungs) for (let i = 1; i <= rungs; i++) { const t = i / (rungs + 1) * 0.94; const lean = c => (h1(c.cell * 2.7 + i * 5.1 + seed) - 0.5) * 1.1 / (rungs + 1); for (const k of [-1, 0, 1]) rows.push({ f: c => t + k * 0.006 + lean(c) * sin(c.q * PI) + 0.028 * sin(c.q * TAU + i), rung: k ? 0 : 1, no: i }) }
  else if (lines) for (let i = 1; i <= lines; i++) { const t = i / (lines + 1); if (level) rows.push({ f: () => t, line: 1 }); else for (const k of [-1, 0, 1]) rows.push({ f: () => t + k * 0.022, line: k ? 0 : 1 }) }
  else if (V.kind === 'circuit' && level < 2) for (const t of [0.2, 0.32, 0.345, 0.55, 0.66, 0.685, 0.84]) rows.push({ f: () => t })
  else for (let i = 1; i <= n; i++) rows.push({ f: () => 0.06 + 0.88 * i / (n + 1) })
  if (['edge', 'heart', 'zone'].includes(pat.kind) && level < 3) { rows.push({ f: c => te(c) - e, band: 0, hard: 1 }, { f: c => te(c) + e, band: 1, hard: 1 }); if (pat.kind === 'zone') rows.push({ f: c => te2(c) - e, band: 1, hard: 1 }, { f: c => te2(c) + e, band: 2, hard: 1 }) }
  const line = level > 1 || (level && !(spec.line > 1 || fx.edge > 0.25)) ? 0 : spec.line ?? (M.kind === 'smooth' ? 0.6 : 1); if (line) rows.push({ f: (c, l) => 1 - min(0.12, 0.016 * line / max(l, 0.04)) - e, edge: 0 }, { f: (c, l) => 1 - min(0.12, 0.016 * line / max(l, 0.04)), edge: 1 })
  if (thick > 0.05) rows.push({ f: () => 0.975 }); if (M.kind === 'frill' && !level) rows.push({ f: () => 0.9 })
  rows.push({ f: () => 1, rim: 1, edge: line ? 1 : 0 }); rows.sort((a, b) => a.f({ q: 0.5, cell: 0, s: 0.3, v: 0 }, 0.3) - b.f({ q: 0.5, cell: 0, s: 0.3, v: 0 }, 0.3))
  if (P.hole) { rows.shift(); if (rows[0]?.sh) rows.shift(); rows.unshift({ f: () => 0, hole: 1, edge: line ? 1 : 0 }) }
  // ---- veins bend between rib and margin; at both ends the columns stay where the outline put them
  const amp = V.curve ?? 0.5, warpS = (c, t) => {
    const half = P.wrap ? 1 : c.s < 0.5 ? 1 : -1, b = 4 * t * (1 - t); let s = c.s
    if (c.side) s -= c.side * dv * 0.75 * t
    if (V.kind === 'forked' && level < 2) { const a = veins[c.cell], w = (veins[c.cell + 1] ?? 1) - a, k = clamp((t - (V.fork ?? 0.42)) / (1 - (V.fork ?? 0.42)), 0.04, 1) ** 0.8, q = (s - a) / w, H = P.wrap || c.s < 0.5; const f = H ? (q < 0.5 ? q * k : mix(0.5 * k, 1, (q - 0.5) * 2)) : (q > 0.5 ? 1 - (1 - q) * k : mix(0, 1 - 0.5 * k, q * 2)); s = a + w * f }
    if (P.radial ? V.kind === 'spiral' : 0) return ((s + (V.turn ?? 0.14) * (t - 1)) % 1 + 1) % 1
    // Each vein has a course of its own; what lies between two veins follows both, so a vein never smears over its neighbours.
    const course = j => V.kind === 'arc' ? -pitch * amp * 1.4 * b : V.kind === 'spiral' ? -pitch * 1.5 * b * amp : V.kind === 'river' ? pitch * 0.55 * (sin(t * 11 + j * 2.1) + 0.4 * sin(t * 23 + j * 5.3)) * b * amp : V.kind === 'circuit' && t > 0.333 && t < 0.67 ? -pitch * 0.55 * ((j & 1) ? 1 : 0.55) : 0
    s += half * mix(course(c.cell), course(c.cell + 1), c.q)
    return clamp(s, 0, 1)
  }
  // ---- colour
  const w2 = look, sk0 = S.skin, dust = [0.78, 0.86, 0.9], cellOdd = j => pat.kind === 'stripe' ? (j % 2) : pat.kind === 'splash' ? (h1(j * 5.3 + variant * 9.1) < (pat.share ?? 0.35) ? 1 : 0) : pat.kind === 'half' ? (((veins[j] + veins[j + 1]) / 2 < 0.5) ? 1 : 0) : pat.kind === 'tipped' ? (abs((veins[j] + veins[j + 1]) / 2 - 0.5) < (pat.at ?? 0.22) + (h1(j + variant) - 0.5) * 0.06 ? 1 : 0) : 0
  // Lighter levels have no thin lines beside a vein, so its colour would run across the blade: there a vein is only a tint.
  const veinShow = [1, 0.62, 0.22][min(level, 2)], paint = o => { if (o.vein && level) o = { ...o, vein: o.vein * (o.rib ? min(1, veinShow * 1.4) : veinShow) }; // o: { t, y, q, cell, vein 0..1, band 0..1, edge, under }
    const tone = 0.8 + 0.3 * smooth(0, 1, o.y) + (h1(o.cell * 3.3 + variant) - 0.5) * 0.07, near = o.vein ? 0 : (1 - smooth(0, 0.3, min(o.q, 1 - o.q))) * 0.12 + (1 - smooth(0, 0.16, o.t)) * 0.16
    let c = mix3(w2.a, w2.b, o.band); if (pat.kind === 'fade') c = mix3(w2.a, w2.b, smooth(pat.from ?? 0.2, pat.to ?? 0.95, pat.across ? o.t : o.y)); if (w2.young && age < 0) c = mix3(c, w2.young, -age)
    c = scale3(c, tone * (1 - near)); if (o.under) c = mix3(c, w2.under, spec.colorsUnder ?? 0.85)
    if (S.bloom) c = mix3(c, [0.9, 0.85, 0.95], S.bloom * smooth(0.6, 1, o.t)); if (S.dust) c = mix3(c, dust, S.dust * (0.6 + 0.4 * o.y)); if (S.dark) c = scale3(c, S.dark)
    let g = fx.body ?? 0, gc = w2.glow; if (o.vein) { c = mix3(c, w2.vein, o.vein * (V.show ?? 0.85)); g += (fx.veins ?? 0.06) * o.vein * (1 - 0.35 * o.t) * veinShow } if (o.edge) { c = mix3(c, w2.edge, 0.9); g += (fx.edge ?? 0) * (thick > 0.03 ? 0.35 : 1) }
    if (o.band && fx.band) g += fx.band; if (fx.tip) g += fx.tip * smooth(0.55, 1, o.y) * (o.vein ? 1 : 0.35)
    if (dry) { const dead = age > 1 ? [0.07, 0.045, 0.03] : [0.34, 0.19, 0.08], k = clamp(dry * (0.75 + 0.4 * (noise(o.cell * 0.9, o.t * 3, variant * 5) + 0.4))); c = mix3(c, scale3(dead, 0.7 + 0.6 * h1(o.cell + variant * 3)), k); g *= 1 - dry }
    return { c, g: clamp(g), gc, sk: dry ? [sk0[0] * (1 - 0.6 * dry), sk0[1] * (1 - 0.8 * dry), sk0[2] * (1 - dry)] : sk0 }
  }
  const relief = (o, w) => { // height above the plain blade at a spot, in leaf lengths
    const between = sin(PI * clamp(o.q)), r = V.raise * (veined || lines ? 1 : 0); let z = 0
    z += r * 0.012 * between * smooth(0, 0.2, o.t) * (1 - 0.6 * o.t) - (o.rib ? 0.008 : 0) - (o.vein && !o.rib ? 0.003 * r : 0)
    if (F.puff) z += F.puff * w * 0.42 * between ** 0.7 * sin(PI * clamp(o.t * 1.02)) ** 0.6 * (rungs ? 0.65 + 0.35 * abs(sin(o.t * PI * (rungs + 1))) : 1)
    if (F.pleat) z += F.pleat * w * 0.55 * (abs(o.q - 0.5) * 2 - 0.5) * smooth(0, 0.35, o.t)
    if (F.terrace) z -= F.terrace * (o.step ?? floor(o.t * F.steps)) / F.steps
    if (M.kind === 'frill' || F.frill) { const k = F.frill ?? 0.5, d = M.kind === 'frill' ? M.depth * 1.3 : 0.05; z += k * d * 2.2 * o.t ** 3 * sin(o.s * TAU * (M.kind === 'frill' ? M.n * 1.0 : 9) + sin(o.s * 31 + variant)) }
    return z
  }
  // ---- vertices
  const VX = [], grid = new Int32Array(cols.length * rows.length).fill(-1), byId = new Map(), T = [], nC = cols.length, nR = rows.length
  const rimAt = s => station(P, s), local = []
  const spot = (c, r, t, extra = {}) => {
    const sw = r.rib || r.hole ? c.s : warpS(c, t), A = rimAt(sw); let bx = A.bx, by = A.by
    if (c.off && !r.rib) { const l = hypot(bx - A.rx, by - A.ry), d = M.depth * c.off * smooth(0.02, 0.14, l) * (A.bend < -0.12 ? 0.25 : 1) * (0.55 + 0.45 * min(1, l * 5)), k = smooth(line ? 0.93 : 0.7, 1, t); bx += A.nx * d * k; by += A.ny * d * k }
    if (M.kind === 'frill') { const k = M.depth * 0.6 * t ** 4 * (0.6 + 0.4 * sin(c.s * TAU * M.n * 1.0 + 1.2)); bx += A.nx * k; by += A.ny * k }
    const p = [A.rx + (bx - A.rx) * t, A.ry + (by - A.ry) * t], side = P.radial || P.hole ? Math.sign(p[0]) || 1 : c.s < 0.5 ? 1 : -1
    return { x: p[0], y: p[1], rx: A.rx, t, s: c.s, q: c.q, cell: c.cell, side, ...extra }
  }
  for (let i = 0; i < nC; i++) { const c = cols[i], A = rimAt(c.s), l = hypot(A.bx - A.rx, A.by - A.ry), b = rimAt(min(1, c.s + 0.01)); local.push({ l }); let t = 0; T.push(rows.map((r, j) => { const v = r.rib || r.hole ? 0 : r.rim ? 1 : clamp(r.f(c, l), t + 1e-3, 0.996); return t = max(v, r.rim ? 1 : t) })) }
  const wide = c => { const a = rimAt(veins[c.cell]), b = rimAt(min(1, veins[c.cell + 1])); return min(0.4, hypot(a.bx - b.bx, a.by - b.by)) }, cellW = Array.from({ length: nCells }, (_, j) => wide({ cell: j }))
  const push = o => { VX.push(o); return VX.length - 1 }
  for (let i = 0; i < nC; i++) for (let j = 0; j < nR; j++) {
    const c = cols[i], r = rows[j], t = T[i][j]
    if (r.rib) { const id = keptFeet.length > 1 ? P.walk[keptFeet[c.foot]] : P.walk[0], k = byId.get(id); if (k !== undefined) { grid[i * nR] = k; continue } const p = P.P[id], y = p[1]; const o = { x: p[0], y, rx: p[0], t: 0, s: c.s, q: 0.5, cell: c.cell, side: 1, rib: 1, vein: V.kind === 'none' ? 0.35 : 1, band: pat.kind === 'edge' || pat.kind === 'zone' ? 0 : pat.kind === 'heart' ? 0 : 0 }; o.w = cellW[c.cell]; const v = push(o); byId.set(id, v); grid[i * nR] = v; continue }
    const V1 = spot(c, r, t), odd = cellOdd(c.cell), forkV = V.kind === 'forked' && level < 2 && abs(c.q - 0.5) < 0.02 && t > (V.fork ?? 0.42) ? 0.8 : 0
    V1.vein = r.hole ? 0 : max(veined && c.v ? (r.edge ? 0 : t > 0.93 ? 0 : 1 - 0.45 * t) : 0, forkV, (r.rung && (V.full || h1(c.cell * 7.7 + r.no * 3.3 + variant) < 0.72) && !r.edge ? (V.full ? 0.7 : 0.26) : 0), r.line ? 0.85 : 0, r.sh ? (V.show === 0 ? 0 : 0.0) : 0)
    V1.band = pat.kind === 'edge' ? (t > te(c) ? 1 : 0) : pat.kind === 'heart' ? (t > te(c) ? 0 : 1) : pat.kind === 'zone' ? (t > te(c) && t < te2(c) ? 1 : 0) : odd; if (r.band !== undefined && r.hard) V1.band = pat.kind === 'heart' ? 1 - r.band : r.band === 1 ? 1 : 0
    V1.edge = r.edge ? 1 : 0; V1.step = r.step; V1.w = cellW[c.cell]; V1.rim = r.rim || r.hole ? 1 : 0; if (r.hole) V1.x = V1.rx; grid[i * nR + j] = push(V1)
  }
  const tris = [], tri = (a, b, c) => { if (a !== b && b !== c && a !== c) tris.push(a, b, c) }, G = (i, j) => grid[(i % nC) * nR + j], span = wrap ? nC : nC - 1, gone = new Uint8Array(nC * nR), rimsIn = []
  // ---- patches: holes, windows, eyes, spots, blisters. A patch lies between two side veins and two rows
  if (ins && level < 2) {
    const found = [], start = cols.map((c, i) => i).filter(i => cols[i].q === 0), many = ins.n ?? 2, r0 = rows.findIndex(r => !r.rib && !r.sh && !r.hole), r1 = rows.findIndex((r, j) => j > r0 && (r.edge !== undefined || r.rim)) - 1
    for (let j = 0; j < start.length; j++) {
      if ((j === 0 || j === start.length - 1) && !wrap) continue
      const ca = start[j] + (crisp ? 1 : 0), cb = (start[j + 1] ?? nC) - (crisp ? 1 : 0), L = local[start[j]].l; if (cb - ca < (level ? 2 : 3) || L < (ins.least ?? 0.09)) continue
      const m = min(many, max(1, floor((r1 - r0) / 2)))
      for (let k = 0; k < m; k++) {
        if (h1(j * 9.7 + k * 3.1 + variant * 5) > (ins.share ?? 1)) continue
        const ra = r0 + floor((r1 - r0) * k / m) + (ins.shift && j & 1 ? 1 : 0), rb = min(r1, r0 + floor((r1 - r0) * (k + 1) / m) + (ins.shift && j & 1 ? 1 : 0)); if (rb - ra < 1) continue
        const loop = []; for (let i = ca; i < cb; i++) loop.push(G(i, ra)); for (let q = ra; q < rb; q++) loop.push(G(cb, q)); for (let i = cb; i > ca; i--) loop.push(G(i, rb)); for (let q = rb; q > ra; q--) loop.push(G(ca, q))
        if (new Set(loop).size < loop.length) continue
        let X = 0, Y = 0, RX = 0, TT = 0, SS = 0; for (const v of loop) { const o = VX[v]; X += o.x; Y += o.y; RX += o.rx; TT += o.t; SS += o.s } const n = loop.length; X /= n; Y /= n; RX /= n; TT /= n; SS /= n
        const near = min(...loop.map((v, i) => { const a = VX[v], b = VX[loop[(i + 1) % n]], l = hypot(b.x - a.x, b.y - a.y) || 1e-6; return abs((b.x - a.x) * (a.y - Y) - (b.y - a.y) * (a.x - X)) / l })), roundness = ins.round ?? (ins.kind === 'eye' || ins.kind === 'lamp' ? 1 : 0.6), C0 = VX[loop[0]], girth = loop.reduce((s, v, i) => { const a = VX[v], b = VX[loop[(i + 1) % n]]; return s + hypot(a.x - b.x, a.y - b.y) }, 0)
        if (near > girth * 0.035) found.push({ near, make() {
        for (let i = ca; i < cb; i++) for (let q = ra; q < rb; q++) gone[i % nC * nR + q] = 1
        // Rings are drawn towards an even circle, whatever shape the cells have; height and place in the blade stay those of the surface there.
        const ang = loop.map(v => Math.atan2(VX[v].y - Y, VX[v].x - X)); for (let i = 1; i < n; i++) ang[i] += TAU * round((ang[i - 1] - ang[i]) / TAU); const turn = ang[n - 1] > ang[0] ? 1 : -1, mean = ang.reduce((s, a, i) => s + a - turn * TAU * i / n, 0) / n
        const ray = A => { let i = 0; const u = ((A - ang[0]) * turn % TAU + TAU) % TAU; while (i < n - 1 && (ang[i + 1] - ang[0]) * turn <= u) i++; const a = VX[loop[i]], b = VX[loop[(i + 1) % n]], u0 = (ang[i] - ang[0]) * turn, u1 = i < n - 1 ? (ang[i + 1] - ang[0]) * turn : TAU, g = clamp((u - u0) / (u1 - u0 || 1)); return { x: mix(a.x, b.x, g), y: mix(a.y, b.y, g), rx: mix(a.rx, b.rx, g), t: mix(a.t, b.t, g), s: mix(a.s, b.s, g), q: mix(a.q, b.q, g) } }
        const ring = (k, add) => loop.map((v, i) => { const A = mix(ang[i], mean + turn * TAU * i / n, roundness * 0.8), o = ray(A), d = hypot(o.x - X, o.y - Y) || 1e-6, rr = k * mix(0.86 * d, near * 0.98, roundness), f = rr / d; return push({ ...VX[v], x: X + cos(A) * rr, y: Y + sin(A) * rr, rx: RX + (o.rx - RX) * f, t: TT + (o.t - TT) * f, s: SS + (o.s - SS) * f, q: mix(0.5, o.q, f), vein: 0, edge: 0, rim: 0, step: C0.step, ...add }) })
        const sew = (A, B) => { for (let i = 0; i < n; i++) { const j2 = (i + 1) % n; tri(A[i], B[j2], A[j2]); tri(A[i], B[i], B[j2]) } }, cap = (A, add) => { const o = VX[A[0]], c = push({ ...o, x: X, y: Y, rx: RX, t: TT, s: SS, q: 0.5, ...add }); for (let i = 0; i < n; i++) tri(A[(i + 1) % n], A[i], c) }
        const z = ins.size ?? 0.8, steps = PATCH[ins.kind]?.(z, look, ins) ?? PATCH.spot(z, look, ins); let prev = loop; for (const st of steps.rings) { const R = ring(st[0], st[1]); sew(prev, R); prev = R } if (steps.cap) cap(prev, steps.cap); else rimsIn.push(prev)
        } })
      }
    }
    // The roomiest cells come first, so a pair of eyes sits in the two widest places of a wing.
    if (ins.most) found.sort((a, b) => b.near - a.near).length = min(found.length, ins.most); for (const p of found) p.make()
  }
  for (let i = 0; i < span; i++) for (let j = 0; j < nR - 1; j++) { if (gone[i % nC * nR + j]) continue; const a = G(i, j), b = G(i, j + 1), c = G(i + 1, j + 1), d = G(i + 1, j); tri(a, b, c); tri(a, c, d) }
  // ---- into space. A shell gets a second skin below, thinning to nothing at the margin and round holes
  const deep = o => o.rim ? 0 : thick * sqrt(max(0, 1 - o.t ** (S.fat || thick > 0.05 ? 3.2 : 9))) * (P.hole ? sqrt(max(0, 1 - (1 - o.t) ** 4)) : 1) * (spec.balloon ? 1 : 1)
  const place = (o, dz) => bend(o.x, o.y, relief(o, o.w ?? 0.1) + (o.z ?? 0) + dz, o.t, o.side, o.rx)
  const layer = (sign, under) => {
    const pos = VX.map(o => place(o, sign * deep(o) - (under && o.vein ? 0.008 * o.vein * (V.raise || 0.4) * (o.rib ? 1.5 : 1) : 0))), nor = VX.map(() => [0, 0, 0]), I = under ? tris.map((_, i) => tris[i - i % 3 + [0, 2, 1][i % 3]]) : tris, list = S.glass && !facet ? out.glass : shell ? out.solid : out.thin
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [pos[I[i]], pos[I[i + 1]], pos[I[i + 2]]], n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]); for (const k of [I[i], I[i + 1], I[i + 2]]) for (let q = 0; q < 3; q++) nor[k][q] += n[q] }
    const col = VX.map(o => { const p = o.c ? null : paint({ ...o, under }), g = o.c ? o.g ?? 0 : p.g, d = under && o.c && !o.see ? mix3(o.c, look.under, 0.6) : o.c; return { c: d ?? p.c, g: under && !o.see ? g * 0.6 : g, gc: o.gc ?? look.glow, sk: o.sk ?? sk0, ao: (under ? 0.75 : 1) * (0.72 + 0.28 * smooth(0, 0.35, o.t + o.y * 0.3)) } })
    const at = o => clamp(o.y * 0.92 + 0.04)
    if (facet) { for (let i = 0; i < I.length; i += 3) { const k = [I[i], I[i + 1], I[i + 2]], [a, b, c] = k.map(q => pos[q]), n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])); if (hypot(...cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])) < 1e-11) continue; const v = k.map(q => out.v(pos[q], n, col[q].c, col[q].ao, col[q].gc, col[q].g, col[q].sk, at(VX[q]))); list.push(...v) } return pos.map((p, i) => ({ p, n: norm(nor[i]) })) }
    const base = out.n; VX.forEach((o, i) => out.v(pos[i], hypot(...nor[i]) > 1e-14 ? norm(nor[i]) : [0, 0, under ? -1 : 1], col[i].c, col[i].ao, col[i].gc, col[i].g, col[i].sk, at(o)))
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [pos[I[i]], pos[I[i + 1]], pos[I[i + 2]]]; if (hypot(...cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])) < 1e-12) continue; list.push(I[i] + base, I[i + 1] + base, I[i + 2] + base) }
    return pos.map((p, i) => ({ p, n: norm(nor[i]) }))
  }
  const top = layer(shell ? 1 : 0, false); if (shell) layer(-1, true)
  // Places for what sits on a blade: margin spots with their outward side, and spots on the face.
  out.rims = []; for (let i = 0; i < nC; i++) { const c = cols[i], a = VX[G(i, nR - 1)], b = top[G(i, nR - 1)], d = top[G(i, max(0, nR - 3))]; out.rims.push({ p: b.p, n: b.n, d: norm([b.p[0] - d.p[0], b.p[1] - d.p[1], b.p[2] - d.p[2]]), s: c.s, vein: c.v, off: c.off ?? 0, mark: marks.some(m => abs(m - c.s) < 1e-6), y: a.y, l: local[i].l }) }
  out.faces = VX.map((o, i) => ({ p: top[i].p, n: top[i].n, o })).filter(f => f.o.t > 0 && !f.o.rim && hypot(...f.n) > 0.5); out.ribs = [...byId.values()].map(i => ({ p: top[i].p, n: top[i].n, o: VX[i] })); out.lines = P.lines.map(l => l.map(id => byId.get(id)).filter(i => i !== undefined).map(i => ({ p: top[i].p, n: top[i].n }))); out.P = P; out.bend = bend; return out
}
const PATCH = { // rings from outside in: [size, what the ring is]; cap: what fills the middle, none for a hole
  hole: (z, w) => ({ rings: [[z * 1.06, {}], [z, { rim: 1, c: mix3(w.a, w.edge, 0.75) }]] }),
  window: (z, w) => ({ rings: [[z * 1.08, {}], [z * 1.02, { c: w.edge }], [z * 0.97, { c: mix3(w.glow, [1, 1, 1], 0.35), g: 0.22, sk: [1, 1, 0.2], see: 1 }]], cap: { c: mix3(w.glow, [1, 1, 1], 0.55), g: 0.4, sk: [1, 1, 0.2], see: 1 } }),
  eye: (z, w) => ({ rings: [[z * 1.0, {}], [z * 0.96, { c: w.edge }], [z * 0.72, { c: w.edge }], [z * 0.69, { c: scale3(w.a, 0.2) }], [z * 0.42, { c: scale3(w.a, 0.12) }], [z * 0.39, { c: w.glow, g: 0.75, z: 0.004, see: 1 }]], cap: { c: mix3(w.glow, [1, 1, 1], 0.5), g: 1, z: 0.008, see: 1 } }),
  spot: (z, w) => ({ rings: [[z * 1.03, {}], [z * 0.97, { c: w.b }]], cap: { c: mix3(w.b, w.edge, 0.3) } }),
  lamp: (z, w) => ({ rings: [[z * 1.0, {}], [z * 0.95, { c: w.b, z: 0.006 }], [z * 0.62, { c: w.glow, g: 0.6, z: 0.022, sk: [0.9, 1, 0], see: 1 }]], cap: { c: mix3(w.glow, [1, 1, 1], 0.4), g: 0.95, z: 0.03, sk: [0.9, 1, 0], see: 1 } }),
  blister: (z, w) => ({ rings: [[z * 1.02, {}], [z * 0.96, { c: mix3(w.a, w.b, 0.6), z: 0.012 }], [z * 0.6, { c: w.b, z: 0.04, sk: [0.6, 0.9, 0.1] }]], cap: { c: mix3(w.b, [1, 1, 1], 0.25), z: 0.05, sk: [0.6, 0.95, 0.1] } }),
  bubble: (z, w) => ({ rings: [[z * 1.03, {}], [z, { c: w.edge, z: 0.01 }], [z * 0.92, { c: mix3(w.b, w.glow, 0.4), g: 0.12, z: 0.05, sk: [0.95, 0.7, 0.3], see: 1 }], [z * 0.6, { c: mix3(w.b, w.glow, 0.6), g: 0.25, z: 0.085, sk: [0.95, 0.7, 0.3], see: 1 }]], cap: { c: mix3(w.glow, [1, 1, 1], 0.3), g: 0.4, z: 0.1, sk: [0.95, 0.7, 0.3], see: 1 } }),
  pit: (z, w) => ({ rings: [[z * 1.05, {}], [z, { c: mix3(w.a, w.edge, 0.6), z: 0.004 }], [z * 0.8, { c: scale3(w.a, 0.4), z: -0.02 }]], cap: { c: scale3(w.a, 0.18), z: -0.035 } }),
}
export const PATCHES = Object.keys(PATCH)

// Two triangles: base, both widest spots, tip. For leaves a few pixels across, or as the board a baked picture goes on.
function kite(P, out, bend, spec, look, S, fx) {
  let iy = 0, wx = 0; for (let k = 0; k < P.K; k++) if (abs(P.bx[k]) > wx) { wx = abs(P.bx[k]); iy = P.by[k] }
  const pts = [[0, min(0, P.low)], [wx, clamp(iy, P.low + 0.2, P.top - 0.2)], [0, P.top], [-wx, clamp(iy, P.low + 0.2, P.top - 0.2)]], pos = pts.map(([x, y], i) => bend(x, y, 0, i & 1 ? 0.7 : 0, x < 0 ? -1 : 1, 0)), n = norm(cross([pos[1][0] - pos[0][0], pos[1][1] - pos[0][1], pos[1][2] - pos[0][2]], [pos[2][0] - pos[0][0], pos[2][1] - pos[0][1], pos[2][2] - pos[0][2]]))
  const two = ['edge', 'stripe', 'splash', 'zone', 'half'].includes(spec.pattern?.kind ?? spec.pattern) ? 0.4 : spec.pattern?.kind === 'fade' ? 0.5 : 0; pos.forEach((p, i) => out.v(p, n, scale3(mix3(look.a, look.b, i === 2 ? min(1, two * 1.6) : two), 0.8 + 0.12 * i), 0.85, look.glow, clamp((fx.veins ?? 0.05) * 0.18 + (fx.edge ?? 0) * 0.12 + (fx.body ?? 0)), S.skin, i === 2 ? 1 : i ? 0.5 : 0))
  out.thin.push(0, 1, 2, 0, 2, 3); out.rims = []; out.faces = []; out.ribs = []; out.P = P; out.bend = bend; return out
}
