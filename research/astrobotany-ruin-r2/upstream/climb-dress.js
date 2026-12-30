// How each kind of climber climbs (HABITS) and what it wears: stems, leaves, and the lights, flowers and fruit of its family.
// src/climb.js works out where the stems go; dress() writes them, through PlantMesh, so they move, glow and grow like any plant:
// a stem that holds the wall never sways, one that hangs free swings more towards its end, and all that sits on it goes with it.
import { FAMILIES } from './families/registry.js'
import { rootOf } from './families/editions.js'
import { genesOf } from './genome.js'
import { ROLE } from './motion.js'
import { Rng } from './core/rng.js'
import { add, clamp, cross, dist, dot, frame, len, lerp, mad, mix, mul, norm, perp, smooth, sub, TAU } from './core/math.js'
import { PROFILES, tube, turned } from './core/shapes.js'
import { crown, crownOptions } from './parts/crown.js'
import { ORGANS } from './parts/organs.js'

const UP = [0, 1, 0], DOWN = [0, -1, 0]

// size: a leaf's length over the vine's usual one. gap: how far apart stems keep, in leaves. every: leaves apart along a stem, in
// leaves. pair: opposite leaves. rise: pull of the light. wander, shun: wobble, and how hard stems keep apart. hang: how readily they
// let go. strand: longest free strand, share of the height. fuse: chance that two stems that meet grow together. girth: stem width.
// stem: how it is built. wears: { part: how many per metre of stem }, see WEAR.
const BASE = { size: 1, mains: [2, 3], gap: 2.2, every: 0.62, pair: false, rise: 1, wander: 0.45, shun: 1, hang: 0.35, strand: 0.28, fuse: 0.5, girth: 1, depth: 3, stem: 'cord', leaf: ['ivy', 'heart', 'oval', 'split', 'palm'], face: 1, wears: {} }
export const HABITS = {
  /** Cords that join where they meet, a pulse running through all of them; crowns on the young wood. */
  wallvine: { hang: 0.4, fuse: 0.85, leaf: ['ivy', 'oval', 'split'], wears: { crown: 0.22, bud: 1.4 } },
  /** A closed net: finer mesh, small shingled leaves, a lit knot at every join, curtains of thread. */
  ruinvine: { size: 0.85, gap: 1.9, fuse: 1, wander: 0.65, hang: 0.55, strand: 0.4, leaf: ['ivy', 'palm'], wears: { knot: 1, thread: 0.7 } },
  /** A grooved rope with heart leaves, springs that feel for a hold, and paper lanterns. */
  skyvine: { mains: [1, 2], gap: 2.5, wander: 0.7, hang: 0.5, fuse: 0.2, stem: 'rope', leaf: ['heart'], wears: { lantern: 0.7, spring: 0.9 } },
  /** Knuckled canes, broad glossy hearts, beaded catkins. */
  spicepepper: { size: 1.1, mains: [2, 3], gap: 2.1, every: 0.7, wander: 0.25, hang: 0.25, fuse: 0.1, girth: 1.15, stem: 'cane', leaf: ['heart'], wears: { catkin: 1.5 } },
  /** Rough bines that race upwards and pour back down, heavy with lit cones. */
  crophops: { size: 0.95, mains: [3, 4], gap: 2.2, every: 1.3, pair: true, rise: 1.5, wander: 0.3, hang: 0.8, strand: 0.42, fuse: 0.1, stem: 'rope', leaf: ['ivy', 'palm'], wears: { cone: 2.4, spring: 0.4 } },
  /** Fat green cords, thick tongues of leaves, long pods in hands and roots let down through the air. */
  spicevanilla: { size: 1.25, mains: [1, 3], gap: 1.9, every: 0.55, wander: 0.5, hang: 0.5, strand: 0.35, fuse: 0, girth: 2, stem: 'flesh', leaf: ['tongue'], face: 0.4, wears: { pod: 0.8, airroot: 0.7 } },
  /** No leaves: one gut or two, gulping, stuck on with suckers, open mouths at the ends. */
  gutvine: { size: 1.1, mains: [2, 3], gap: 2.3, wander: 1.1, hang: 0.4, strand: 0.2, fuse: 0, girth: 3.4, depth: 2, stem: 'gut', leaf: [], wears: { mouth: 1, sucker: 7, villus: 9 } },
  /** Thorned blue wood, few leaves, and threads of glue hung out under every branch. */
  netvine: { size: 0.8, gap: 2.4, every: 1.5, wander: 0.35, hang: 0.3, fuse: 0.6, girth: 1.3, stem: 'wood', leaf: ['tongue', 'oval'], wears: { thread: 5, thorn: 5 } },
}
/** Families that were made to climb. Any other genome climbs too, in its own colours, with its own heads as flowers. */
export const CLIMBERS = Object.keys(HABITS)

/** The way one species climbs, in metres, for a vine of this height and spread. The species comes from the genome's own seed. */
export function habitOf(genome, height, spread) {
  const family = FAMILIES.get(genome.family), r = new Rng(`habit:${rootOf(genome.family)}:${genome.seed}`), G = genesOf(family), g = genome.genes
  const gene = (k, lo, hi) => { const q = G[k]; return q?.set && q.max > q.min && Number.isFinite(g[k]) ? mix(lo, hi, clamp((g[k] - q.min) / (q.max - q.min), -0.5, 1.5)) : r.fork(k).range(lo, hi) }
  const own = HABITS[genome.family] ?? HABITS[rootOf(genome.family)] ?? { ...BASE, mains: [1, 3], stem: r.fork('stem').pick(['cord', 'rope', 'cane', 'wood']), wander: r.fork('wander').range(0.25, 0.8), hang: r.fork('hang').range(0.15, 0.6), fuse: r.fork('fuse').range(0, 0.9), wears: { head: 0.25, bud: 1.5, ...(r.fork('extra').chance(0.5) ? { spring: 0.5 } : { thread: 0.6 }) } }
  const h = { ...BASE, ...own }, size = 0.105 * clamp(height / 2.5, 0.25, 6) ** 0.45 * h.size * gene('leafSize', 0.82, 1.2), step = size * 0.38
  return { ...h, size, step, gap: size * h.gap * r.fork('gap').range(0.9, 1.15), mains: Math.max(1, Math.round(r.fork('mains').range(...h.mains) * clamp(spread / height * 1.3, 0.5, 1.8))), leaf: h.leaf.length ? r.fork('leaf').pick(h.leaf) : null,
    girth: h.girth * gene('girth', 0.85, 1.2), hang: clamp(h.hang * r.fork('hanging').range(0.7, 1.4)), strand: height * h.strand, reach: size * 3.4, under: size * 8, flat: size * r.fork('flat').range(4, 9), every: h.every / gene('coverDensity', 0.8, 1.25) }
}

/** Write the whole vine. at0: the foot, which becomes the origin. */
export function dress(ctx, m, S, stems, H, rng, at0) {
  const size = H.size, fine = ctx.detail; let long = 0, top = 0.01
  for (const s of stems) for (const q of s.nodes) { q.p = sub(q.p, at0); if (q.s > long) long = q.s; if (q.p[1] > top) top = q.p[1] }
  const V = { ctx, m, S, H, rng, at0, size, fine, top, long, stems, look: ctx.once('climb', r => leafLook(r, H.leaf)), wall: (p, d, far) => S.ray(add(p, at0), d, far) }
  swing(V); m.at().glow().flex(0)
  const from = m.n; for (const s of stems) stem(V, s)
  if (fine > 0.12) feet(V)
  m.markRole(from, ROLE.STEM)
  const total = stems.reduce((n, s) => n + s.nodes[s.nodes.length - 1].s - s.nodes[0].s, 0)
  if (H.leaf) leaves(V, total)
  for (const [k, per] of Object.entries(H.wears)) WEAR[k](V, Math.min(per * total * (0.1 / size) ** 0.5, 900), rng.fork(k), total)
  m.at().glow().flex(0)
  for (const s of stems) m.recordLimb({ nodes: s.nodes.map(q => ({ p: q.p, r: q.r, flex: q.flex, phase: s.ph })), depth: s.depth, kind: 'stem' })
}

/** How far each point swings: nothing where the stem holds on, more and more towards a free end, never as far as the wall. */
function swing({ stems, top, at0, S }) {
  for (const s of stems) {
    const N = s.nodes; for (const q of N) q.flex = 0
    const base = s.from ? s.from.stem.nodes[s.from.at].flex : 0; let i = N.length - 1, tied = !!s.met
    if (!tied) { while (i > 0 && !N[i].held) i--; const L = N[N.length - 1].s - N[i].s; for (let j = i + 1; j < N.length; j++) { const u = (N[j].s - N[i].s) / (L || 1), h = S.nearest(add(N[j].p, at0), 0.5), far = Math.min(0.09 * L * u * u, (h ? h.d : 0.5) * 0.7); N[j].flex = Math.min(1, Math.sqrt(far / (0.022 * top))) } }
    // The least of what the neighbours allow, so the strand bends and never kinks.
    for (let j = i + 1; j < N.length; j++) N[j].flex = Math.min(N[j].flex, N[j - 1].flex + (N[j].s - N[j - 1].s) * 2.4 / Math.sqrt(top)); for (let j = N.length - 2; j > i; j--) N[j].flex = Math.min(N[j].flex, N[j + 1].flex)
    if (base) for (const q of N) q.flex = Math.max(q.flex, base)
  }
}

// ---------------------------------------------------------------- stems

/** Which points become rings: all that are needed to stay within `slack` of the path, and every fork. */
function thin(s, stems, slack, most) {
  const N = s.nodes, keep = new Set([0, N.length - 1]); for (const b of stems) if (b.from?.stem === s) keep.add(b.from.at)
  const out = [0]; for (let i = 1; i < N.length; i++) {
    const a = out[out.length - 1]; let far = i - a >= most
    if (!far && i + 1 < N.length) { const e = N[i + 1].p, d = sub(e, N[a].p), l = dot(d, d) || 1; for (let j = a + 1; j <= i && !far; j++) { const t = dot(sub(N[j].p, N[a].p), d) / l; if (dist(N[j].p, mad(N[a].p, d, t)) > slack) far = true } }
    if (far || keep.has(i)) out.push(i)
  }
  return out
}
// How a stem is built: section(a, s, o) its outline round the angle a (a quarter turn is the side away from the wall), s metres
// along; tone(young, out, a, s) -> [place on the stem ramp, light]; skin [soft, gloss]; flat: how far it is pressed to the wall.
/** A cane's joints: 1 at each, 0 between. */
const knuckle = (s, o) => Math.exp(-((((s / (o.size * 1.15) + o.ph) % 1 - 0.5) / 0.1) ** 2))
const STEMS = {
  cord: { flat: 0.85, skin: [0.42, 0.55], section: (a, s, o) => 1 + 0.1 * Math.sin(s / o.size * 2.6 + o.ph * 9) + 0.07 * Math.sin(a * 3 + s / o.size * 1.4), tone: (y, out) => [0.12 + y * 0.72 + out * 0.08, 0.16 + 0.6 * out ** 3 * (0.4 + y * 0.6)] },
  rope: { flat: 0.95, skin: [0.3, 0.4], section: (a, s, o) => 1 - 0.16 * Math.abs(Math.sin(a * 1.5 + s / o.size * 2.8)), tone: (y, out, a, s, o) => { const g = Math.abs(Math.sin(a * 1.5 + s / o.size * 2.8)); return [0.1 + y * 0.66 + (1 - g) * 0.14, 0.5 * (1 - g) ** 3] } },
  cane: { flat: 0.95, skin: [0.35, 0.65], section: (a, s, o) => 1 + 0.42 * knuckle(s, o), tone: (y, out, a, s, o) => { const k = knuckle(s, o); return [0.16 + y * 0.6 + k * 0.16, k * 0.7 + 0.08] } },
  flesh: { flat: 0.8, skin: [0.6, 0.8], section: (a, s, o) => 1 - 0.18 * smooth(0.6, 1, Math.sin(a)) + 0.05 * Math.sin(s / o.size * 3), tone: (y, out) => [0.3 + y * 0.55, 0.5 * smooth(0.75, 1, out)] },
  gut: { flat: 0.82, skin: [0.75, 0.75], section: (a, s, o) => 1 - 0.2 * Math.abs(Math.cos(s / o.size * 3.6 + o.ph * 6)) ** 6 + 0.1 * Math.sin(s / o.size * 0.9), tone: (y, out, a, s, o) => { const f = Math.abs(Math.cos(s / o.size * 3.6 + o.ph * 6)) ** 6; return [0.35 + y * 0.45 + out * 0.15 - f * 0.25, 0.12 + f * 0.6] } },
  wood: { flat: 0.95, skin: [0.12, 0.3], section: (a, s, o) => 1 + 0.12 * Math.sin(a * 4 + Math.sin(s / o.size * 1.7) * 2) + 0.12 * Math.sin(s / o.size * 1.9 + o.ph * 7), tone: (y, out, a, s, o) => { const g = Math.sin(a * 4 + Math.sin(s / o.size * 1.7) * 2); return [0.1 + y * 0.6 + g * 0.07, smooth(-0.75, -1, g) * 0.8] } },
}
function stem(V, s) {
  const { m, ctx, H, size, fine, long } = V, { pal, lit } = ctx, N = s.nodes, K = STEMS[H.stem], slack = Math.max(N[0].r * 0.2, size * 0.012) * (fine > 0.8 ? 0.8 : fine > 0.4 ? 1.3 : fine > 0.12 ? 2.4 : 5), ringed = H.stem === 'gut' || H.stem === 'cane'
  const at = thin(s, V.stems, slack, fine > 0.8 ? (ringed ? 1 : 2) : fine > 0.4 ? (ringed ? 2 : 4) : 9), fs = [], o = { size, ph: s.ph }, L = N[N.length - 1].s - N[0].s || 1
  let z = N[0].n; at.forEach((i, k) => { const a = N[at[Math.max(0, k - 1)]].p, b = N[at[Math.min(at.length - 1, k + 1)]].p, y = norm(sub(b, a)); if (N[i].held) z = N[i].n; let x = cross(y, z); x = len(x) < 0.05 ? perp(y) : norm(x); z = cross(x, y); fs.push({ o: N[i].p, x, y, z, t: (N[i].s - N[0].s) / L, q: N[i] }) })
  const of = t => fs[Math.max(0, fs.findIndex(f => f.t >= t - 1e-9))], r0 = N[0].r, free = !s.met && !N[N.length - 1].held; m.at()
  tube(m, fs, {
    keepRoot: true, sides: fine > 0.8 ? Math.round(clamp(r0 / size * 60, 5, H.girth > 1.8 ? 12 : 9)) : fine > 0.4 ? (s.depth ? 4 : 6) : 3, cap: s.met ? 'none' : fine > 0.12 && free ? 'round' : 'point', flat: K.flat, square: 0, facets: 0,
    radius: t => { const q = of(t).q; return q.r * (s.from ? 1 : 1 + 0.9 * Math.exp(-q.s / (size * 0.8))) }, // it flares where it leaves the ground
    section: fine > 0.12 ? (a, t) => K.section(a, of(t).q.s, o) : undefined,
    paint: (t, a) => { const { q, y } = of(t), young = clamp(q.s / long * 0.75 + s.depth * 0.14 + (free ? 0.2 * t ** 4 : 0)), out = Math.max(0, Math.sin(a)), [c, g] = K.tone(young, out, a, q.s, o); m.root(q.p, y, false).bind(q.flex, s.ph).flex(0, clamp(q.s / long), s.ph).skin(...K.skin).ink(ctx.mark(pal.stemAt(clamp(c)), q.p, young), (0.5 + 0.5 * smooth(-0.9, 0.5, Math.sin(a))) * ctx.ground(q.p)).glow(pal.glow, clamp(g) * lit) },
  })
}
/** Roots spread from the foot, and small ones grip the wall along the old wood. */
function feet(V) {
  const { m, ctx, H, size, stems, S, at0, fine } = V, { pal } = ctx, rng = V.rng.fork('feet'), put = (pts, r, ph, dull) => { m.at(); tube(m, pts, { keepRoot: true, sides: 3, cap: 'point', square: 0, facets: 0, radius: t => r * (1 - t * 0.75), paint: t => m.root(pts[Math.min(pts.length - 1, Math.round(t * (pts.length - 1)))], UP, false).bind(0, ph).flex(0).skin(0.3, 0.35).ink(pal.stemAt(dull + t * 0.15), 0.6).glow() }) }
  const lie = (p, r) => { const h = S.nearest(add(p, at0), size * 1.5); if (!h) return p; const n = h.d > 1e-7 ? mul(sub(add(p, at0), h.p), 1 / h.d) : UP; return sub(mad(h.p, n, r * 0.4), at0) }
  const s0 = stems[0], base = s0.nodes[0], n = fine > 0.8 ? 7 : 4, x = perp(base.n), z = cross(x, base.n), R = base.r
  for (let i = 0; i < n; i++) { const a = (i + rng.range(-0.3, 0.3)) / n * TAU; let d = add(mul(x, Math.cos(a)), mul(z, Math.sin(a))); if (dot(d, norm(sub(s0.nodes[Math.min(3, s0.nodes.length - 1)].p, base.p))) > 0.6) continue; const L = size * rng.range(0.7, 1.7), w = rng.range(-0.5, 0.5), pts = [base.p]; let p = base.p; for (let j = 1; j <= 4; j++) { d = norm(add(d, mul(cross(d, base.n), w * 0.5))); p = lie(mad(p, d, L / 4), R * 0.5); if (p[1] < 0) p[1] = 0; pts.push(p) } put(pts, R * 0.62, s0.ph, 0.05) }
  if (fine < 0.4 || H.stem === 'gut') return
  for (const s of stems) if (s.depth < 2) for (let i = 2; i < s.nodes.length - 6; i += rng.int(2, 5)) {
    const q = s.nodes[i]; if (!q.held || q.r < size * 0.03) continue; const d = norm(sub(s.nodes[i + 1].p, q.p)), side = norm(cross(q.n, d))
    for (const k of [-1, 1]) { if (rng.chance(0.3)) continue; const L = q.r * rng.range(1.8, 3.4), a = mad(mad(q.p, side, k * L * 0.6), d, L * rng.range(-0.2, 0.5)), b = mad(mad(q.p, side, k * L), d, L * rng.range(0, 0.9)); put([q.p, lie(a, q.r * 0.2), lie(b, q.r * 0.08)], q.r * 0.3, s.ph, 0.18) }
  }
}

// ---------------------------------------------------------------- leaves

/** One leaf shape per species. */
const leafLook = (r, kind) => ({ kind, lobes: kind === 'palm' ? r.pick([5, 7]) : r.pick([3, 5, 5]), deep: kind === 'palm' ? r.range(0.6, 0.78) : r.range(0.4, 0.62), wide: r.range(0.88, 1.12), cup: r.range(-0.15, 0.35), fold: r.range(0.05, 0.4), droop: r.range(0.15, 0.5), veins: r.range(0.35, 1), light: r.pick(['heart', 'rim', 'heart', 'vein']), stalk: r.range(0.4, 0.75), turn: r.range(0.5, 1), slits: r.int(3, 5) })
/** A lobed blade stops short of closing: this far round either side of the tip. */
const SINUS = Math.PI * 0.88
/** Where the edge is at angle a from the tip, and how much of a vein runs there. */
function edge(o, a) {
  const b = Math.abs(a), notch = 1 - 0.75 * Math.exp(-(((b - Math.PI) / 0.32) ** 2))
  if (o.kind === 'tongue') { const e = 0.9; return [(1 - e) / (1 - e * Math.cos(a)), Math.exp(-((b / 0.1) ** 2))] }
  if (o.kind === 'oval') { const e = 0.66; return [(1 - e) / (1 - e * Math.cos(a)) * (1 + 0.12 * Math.exp(-((b / 0.3) ** 2))) / 1.12, Math.max(Math.exp(-((b / 0.16) ** 2)), 0.5 * Math.abs(Math.cos(a * 4)) ** 8)] }
  const heart = (0.44 * (1 + 0.32 * Math.cos(a)) + 0.42 * Math.exp(-((b / 0.42) ** 2))) * notch
  if (o.kind === 'heart') return [heart, Math.abs(Math.cos(a * 3)) ** 10 * (1 - b * 0.2)]
  if (o.kind === 'split') { const k = Math.abs(Math.cos(a * o.slits)); return [heart * 1.08 * (0.52 + 0.48 * Math.min(1, k * 1.8)), k ** 6] }
  const l = Math.abs(Math.cos(a / SINUS * Math.PI * o.lobes / 2)); return [(0.4 + 0.6 * Math.cos(a / 2) ** 1.2) * (1 - o.deep + o.deep * l) * notch, l ** 6]
}
const COLS = { ivy: o => o.lobes * 4, palm: o => o.lobes * 4, split: o => o.slits * 8, heart: () => 14, oval: () => 12, tongue: () => 12 }

/** Leaves along every stem: bare old wood at the foot, thick and thin patches, small and pale towards the young ends. */
function leaves(V, total) {
  const { ctx, m, S, H, size, fine, stems, look, long, at0, top } = V, rng = V.rng.fork('leaves'), sites = [], every = size * H.every * Math.max(1, total / (size * H.every) / 1500)
  const patch = p => 0.5 + 0.5 * Math.sin(p[0] / size * 0.55 + look.cup * 40) * Math.sin(p[1] / size * 0.47 + look.fold * 50 + p[2] / size * 0.5)
  for (const s of stems) { let next = every * rng.range(0.3, 1), hand = rng.sign(), N = s.nodes; for (let i = 1; i < N.length; i++) {
    const q = N[i]; next -= q.s - N[i - 1].s; if (next > 0) continue
    next += every * rng.range(0.75, 1.3) * (1.35 - 0.7 * patch(q.p)) * (s.depth ? 1 : 1.25); hand = -hand
    if (q.s < size * 2.2 || (s.depth === 0 && q.p[1] < top * 0.12 && rng.chance(0.8))) continue
    const end = N[N.length - 1].s - q.s, big = rng.range(0.7, 1.22) * (0.42 + 0.58 * smooth(0, size * 5, end)) * (1.08 - 0.09 * s.depth), d = norm(sub(N[Math.min(N.length - 1, i + 1)].p, N[i - 1].p))
    for (const k of H.pair ? [hand, -hand] : [hand]) sites.push({ s, q, d, k, big, end, u: rng.next(), v: rng.next(), w: rng.next(), key: (sites.length * 0.618034) % 1 })
  } }
  // Fewer, larger leaves in the simpler copies, always out of the same set, so a vine does not change shape with distance.
  const share = fine >= 0.8 ? 1 : fine >= 0.4 ? 0.7 : fine > 0.12 ? 0.36 : 0.15, grown = share ** -0.42, cols = Math.max(4, fine >= 0.8 ? COLS[look.kind](look) : fine >= 0.4 ? Math.round(COLS[look.kind](look) * (/ivy|palm|split/.test(look.kind) ? 0.5 : 0.75)) : fine > 0.12 ? 6 : 4), rings = fine >= 0.4 ? 2 : 1, from = m.n
  for (const e of sites) {
    if (e.key >= share) continue
    const { s, q, d, k } = e, L = size * e.big * grown, n = q.held ? q.n : norm(add(mul(perp(d), k), [0, 0.4, 0])), side = norm(cross(d, n)), stalk = L * look.stalk * (0.7 + 0.6 * e.w)
    // The stalk leaves sideways and out; the blade faces out and up to the light, its tip hanging and turned along the stem.
    let out = norm(add(add(mul(side, k * (0.75 + 0.5 * e.u)), mul(n, 0.55 + 0.75 * e.v)), add(mul(d, 0.3), [0, 0.15, 0]))), J = mad(q.p, out, stalk + q.r)
    const face = norm(add(add(mul(n, H.face), [0, 0.62, 0]), add(mul(side, k * 0.28 + (e.u - 0.5) * 0.8), mul(d, (e.w - 0.5) * 0.5)))), lie = add(add(mul(side, k * look.turn), [0, -0.75 + e.v * 0.35, 0]), mul(d, H.leaf === 'tongue' ? 1.1 : 0.35)); let T = sub(lie, mul(face, dot(lie, face))); T = len(T) > 0.05 ? norm(T) : norm(cross(face, side))
    const seat = S.ray(add(q.p, at0), out, stalk + q.r + L * 0.1); if (seat) J = mad(q.p, out, seat.d * 0.6)
    const bump = S.ray(add(J, at0), T, L * 1.02); if (bump) { T = norm(add(T, mul(bump.n, Math.max(0.35, -dot(T, bump.n)) * (1.5 - bump.d / L)))) } // turn it off the wall
    const N = norm(sub(face, mul(T, dot(face, T)))); blade(V, { o: q.p, J, T, N, L, amp: L * 0.16, ph: s.ph + e.u * 0.3, bind: q.flex, stem: s.ph, r: Math.min(q.r * 0.6, L * 0.035), cols, rings, tone: (e.v - 0.5) * 0.2 + 0.22 * (1 - smooth(0, size * 7, e.end)) - 0.16 * smooth(size * 4, size * 14, e.end) + (e.w > 0.94 ? 0.3 : 0), sun: 0.72 + 0.28 * smooth(-0.2, 0.7, N[1]) , along: clamp(q.s / long) })
  }
  m.markRole(from, ROLE.LEAF); m.at()
}
/** A leaf: a stalk and a fan of a blade, one part turning about the place it grows from. */
function blade({ m, ctx, look: o, fine }, { o: at, J, T, N, L, amp, ph, bind, stem, r, cols, rings, tone, sun }) {
  const { pal, lit } = ctx, X = cross(T, N), y = norm(sub(J, at)); m.at().root(at, y).bind(bind, stem); m.held = true
  if (fine > 0.12) tube(m, fine > 0.4 ? [at, add(lerp(at, J, 0.55), [0, L * 0.05, 0]), J] : [at, J], { keepRoot: true, sides: 3, cap: 'none', square: 0, facets: 0, radius: t => mix(r, L * 0.014, t), paint: t => m.flex(amp, t * 0.35, ph).skin(0.5, 0.5).ink(pal.leafAt(0.08 + t * 0.2), 0.75).glow(pal.glow, 0.25 * t * lit) })
  m.thin(true); const ink = pal.leafAt, put = (a, v, R, vein) => {
    const x = Math.sin(a) * R * v * o.wide, h = Math.cos(a) * R * v, b = Math.abs(x), z = o.cup * x * x * 1.6 + o.fold * b * 0.5 - o.droop * h * Math.abs(h) * 0.5 + (o.kind === 'heart' || o.kind === 'oval' ? 0.03 * Math.sin(a * 5) * v : 0), nx = -(3.2 * o.cup * x + 0.5 * o.fold * Math.sign(x)), ny = o.droop * Math.abs(h), l = Math.hypot(nx, ny, 1)
    const g = o.light === 'heart' ? (1 - v) ** 1.5 + vein * 0.35 * (1 - v * 0.6) : o.light === 'rim' ? v ** 3 * 0.55 : vein * (1 - v * 0.7) * 0.8
    m.flex(amp, 0.35 + 0.65 * Math.max(v * R, 0), ph).skin(0.72, 0.55).ink(ctx.mark(ink(clamp(0.24 + tone + v * 0.5 - vein * 0.12)), mad(J, T, h * L), 0.5), sun * (0.62 + 0.38 * v)).glow(pal.glow, clamp(g * o.veins) * 0.5 * lit)
    const p = [0, 1, 2].map(i => J[i] + (X[i] * x + T[i] * h + N[i] * z) * L); return m.v(...p, ...[0, 1, 2].map(i => (X[i] * nx + T[i] * ny + N[i]) / l))
  }
  const mid = put(0, 0, 1, 1), ring = []
  for (let i = 0; i <= cols; i++) { let u = i / cols * 2 - 1; if (o.kind === 'tongue' || o.kind === 'oval') u = Math.sign(u) * Math.abs(u) ** (o.kind === 'tongue' ? 2.2 : 1.4); const a = u * (o.kind === 'ivy' || o.kind === 'palm' ? SINUS : Math.PI), [R, vein] = edge(o, a); ring.push(rings > 1 ? [put(a, 0.55, R, vein), put(a, 1, R, vein)] : [put(a, 1, R, vein)]) }
  for (let i = 0; i < cols; i++) { const a = ring[i], b = ring[i + 1]; m.tri(mid, b[0], a[0]); if (rings > 1) m.quad(a[0], b[0], b[1], a[1]) }
  m.thin(false); m.held = false
}

// ---------------------------------------------------------------- what else it wears

/** n points along the stems picked by chance: { s, q, d (along the stem) }. ok(q, s) says where; `apart` keeps them apart. */
function places({ stems }, n, rng, ok, apart = 0) {
  const all = []; for (const s of stems) for (let i = 2; i < s.nodes.length - 1; i++) if (ok(s.nodes[i], s)) all.push({ s, q: s.nodes[i], d: norm(sub(s.nodes[i + 1].p, s.nodes[i - 1].p)) })
  const out = []; for (let k = 0; k < n * 3 && out.length < n && all.length; k++) { const e = all[Math.floor(rng.next() * all.length)]; if (!apart || out.every(p => dist(p.q.p, e.q.p) > apart)) out.push(e) }
  return out
}
const few = (V, n) => n * (V.fine >= 0.8 ? 1 : V.fine >= 0.4 ? 0.7 : V.fine > 0.12 ? 0.4 : 0.2)
/** A strand hanging from q by one pivot: down and a little out from the wall, clear of what is below. Returns points and the brush for along t. */
function drop(V, { q, s }, L, r, rng, out = 0.35) {
  const { m, top } = V, low = Math.max(0.02 * top, 0), n = q.held ? q.n : [0, 0, 0]; L = Math.min(L, (q.p[1] - low) * 0.8); if (L < V.size * 0.3) return null
  const a = add(q.p, mul(add(n, [rng.range(-0.3, 0.3), 0.1, rng.range(-0.3, 0.3)]), L * out * 0.5)), b = add(mad(a, DOWN, L), mul(n, L * 0.06)); if (V.wall(a, DOWN, L * 1.05) || V.wall(q.p, norm(sub(a, q.p)), dist(a, q.p) * 1.1)) return null
  m.at().root(q.p, DOWN).bind(q.flex, s.ph); m.held = true; const ph = s.ph + rng.next() * 0.4, sway = t => m.flex(L * 0.16, t, ph); tube(m, [q.p, lerp(q.p, a, 0.7), a, lerp(a, b, 0.5), b], { keepRoot: true, sides: V.fine > 0.4 ? 4 : 3, cap: 'point', square: 0, facets: 0, radius: t => r * (1 - 0.5 * t), paint: t => sway(t).skin(0.5, 0.6).ink(V.ctx.pal.stemAt(0.5 + 0.45 * t)).glow(V.ctx.pal.glow, 0.3 * t * V.ctx.lit) })
  const l0 = dist(q.p, a), all = l0 + dist(a, b); return { a, b, L, sway, at: t => lerp(a, b, t), t: t => (l0 + (all - l0) * t) / all }
}
const done = (m, from, role) => { m.held = false; m.at().glow().flex(0); m.markRole(from, role) }
const flower = (V, n, rng, draw, R0) => {
  const { m, ctx, size, top } = V, from = m.n
  for (const e of places(V, Math.max(1, Math.round(few(V, n))), rng, q => q.p[1] > top * 0.3, size * 3)) {
    const { q, s } = e, n = q.held ? q.n : norm(add(perp(e.d), UP)), R = size * R0 * rng.range(0.75, 1.25), dir = norm(add(add(n, [0, 0.35, 0]), mul(rng.dir(), 0.35))), neck = mad(q.p, dir, q.r + R * 0.7), hit = V.wall(q.p, dir, R * 2.4); if (hit) continue
    m.at(); tube(m, [q.p, neck], { keepRoot: true, sides: 4, cap: 'none', square: 0, facets: 0, radius: t => mix(q.r * 0.7, R * 0.1, t), paint: t => m.root(t < 0.5 ? q.p : neck, dir, false).bind(q.flex, s.ph).flex(0, clamp(q.s / V.long), s.ph).skin(0.5, 0.5).ink(ctx.pal.stemAt(0.8)).glow(ctx.pal.glow, 0.3 * ctx.lit) })
    m.markRole(from, ROLE.STEM, m.n); const head = m.n; m.bind(q.flex, s.ph).flex(0).glow(); draw({ ...ctx, rng: rng.fork('f' + s.ph + q.s) }, frame(neck, dir), R, { flex: q.flex, phase: s.ph }); for (let i = head; i < m.n; i++) m.roleA[i] = ROLE.FLOWER; m.at()
  }
}
const small = V => (V.fine > 0.4 ? PROFILES.ball : [[0, 0], [1, 0.9], [0, 2]])
/** A crown seen from far away: an open cup with a lit throat. */
const cup = ({ m, ctx }, f, R) => { m.at(f, R); turned(m, [0, 0, 0], UP, 1, [[0.15, 0], [1, 0.75], [0.55, 0.6], [0, 0.35]], { sides: 7, paint: v => m.skin(0.7, 0.5).ink(ctx.pal.discAt(1 - v * 0.8)).glow(ctx.pal.glow, v * 0.8 * ctx.lit) }); m.at() }
const WEAR = {
  /** Few-armed crowns, wide open, on the younger stems. */
  crown(V, n, rng) { if (V.fine <= 0.12) return flower(V, Math.min(n, 9), rng, (c, f, R) => cup(V, f, R), 0.62); const o = V.ctx.once('climbcrown', r => crownOptions(r, V.ctx.g, { tendrils: 9, tendrilLength: 1.5, rimSize: 0.07, ribs: 16, clear: false })); flower(V, Math.min(n, 9), rng, (c, f, R) => crown(c, V.m, f, R, o), 0.62) },
  /** The heads the genome would carry as a plant of its own. */
  head(V, n, rng) { const tip = ORGANS[V.ctx.genome.tip] && V.ctx.genome.tip !== 'none' ? V.ctx.genome.tip : 'crown'; if (tip === 'crown' || V.fine <= 0.12) return WEAR.crown(V, n, rng); flower(V, Math.min(n, 9), rng, (c, f, R, t) => ORGANS[tip](c, V.m, f, R, t), 0.62) },
  /** Open mouths at the ends of the gut. */
  mouth(V, n, rng) {
    const { m, ctx, size } = V, o = ctx.once('climbmouth', r => crownOptions(r, ctx.g, { tendrils: 12, tendrilLength: 1.1, rimSize: 0.06, ribs: 18, clear: false, stalk: 0.34 })), from = m.n; let k = 0
    for (const s of V.stems) { const N = s.nodes, q = N[N.length - 1]; if (s.met || N.length < 8 || k++ > 7) continue; const d = norm(add(norm(sub(q.p, N[N.length - 3].p)), q.held ? mul(q.n, 0.8) : [0, 0, 0])), R = Math.max(q.r * 2.4, size * 0.5); m.bind(q.flex, s.ph).flex(0).glow(); if (V.wall(q.p, d, R * 1.5)) continue; if (V.fine <= 0.12) cup(V, frame(q.p, d), R); else crown({ ...ctx, rng: rng.fork('m' + k) }, m, frame(mad(q.p, d, -q.r * 0.3), d), R, o) }
    done(m, from, ROLE.FLOWER)
  },
  /** Buds of light. */
  bud(V, n, rng) { const { m, ctx, size } = V, from = m.n; for (const { q, s } of places(V, few(V, n), rng, q => q.s > size * 4)) { const d = norm(add(q.n, mul(rng.dir(), 0.7))), r = size * rng.range(0.035, 0.07); m.at().bind(q.flex, s.ph); turned(m, mad(q.p, d, q.r * 0.7), d, r, V.fine > 0.4 ? PROFILES.drop : small(V), { sides: V.fine > 0.4 ? 5 : 3, paint: v => m.flex(r, v, s.ph).skin(0.7, 0.8).ink(ctx.pal.nubAt(0.4 + v * 0.6)).glow(ctx.pal.glow2, (0.15 + 0.8 * v) * ctx.lit) }) } done(m, from, ROLE.SPORE) },
  /** A lit knot wherever two stems have grown together. */
  knot(V) { const { m, ctx, size } = V, from = m.n; for (const s of V.stems) if (s.met) { const q = s.met, r = Math.max(q.r * 0.95, size * 0.06); m.at().bind(q.flex, s.ph); turned(m, mad(q.p, q.n, -r * 0.5), q.n, r, PROFILES.bead, { sides: V.fine > 0.4 ? 7 : 4, paint: v => m.flex(0).skin(0.7, 0.85).ink(ctx.pal.nubAt(0.5 + v * 0.5)).glow(ctx.pal.glow2, (0.25 + 0.7 * v) * ctx.lit) }) } done(m, from, ROLE.STEM) },
  /** Threads of beads, hung from the undersides. */
  thread(V, n, rng) { const { m, ctx, size } = V, from = m.n; for (const e of places(V, few(V, Math.min(n, 130)), rng, q => q.p[1] > V.top * 0.18, size * 0.5)) { const D = drop(V, e, size * rng.range(1.2, 4), size * 0.012, rng, 0.2); if (!D) continue; const k = Math.max(1, Math.round(D.L / size * (V.fine > 0.4 ? 2.2 : 1))); for (let i = 1; i <= k; i++) turned(m, D.at(i / k), DOWN, size * mix(0.028, 0.05, rng.next()) * (i === k ? 1.5 : 1), small(V), { sides: V.fine > 0.4 ? 5 : 3, paint: v => D.sway(D.t(i / k)).skin(0.85, 0.95).ink(ctx.pal.threadAt(0.4 + v * 0.6)).glow(ctx.pal.glow2, (i === k ? 0.9 : 0.4) * ctx.lit) }); m.held = false } done(m, from, ROLE.SPORE) },
  /** Beaded catkins, dark and lit grains by turns. */
  catkin(V, n, rng) { const { m, ctx, size } = V, from = m.n; for (const e of places(V, few(V, Math.min(n, 60)), rng, q => q.p[1] > V.top * 0.2, size * 0.8)) { const D = drop(V, e, size * rng.range(1, 1.9), size * 0.02, rng); if (!D) continue; const k = V.fine > 0.4 ? 9 : 4, tw = rng.range(0, 6); for (let i = 0; i < k; i++) for (let j = 0; j < (V.fine > 0.8 ? 3 : 1); j++) { const t = (i + 0.6) / k, a = tw + i * 1.1 + j * TAU / 3, r = size * 0.055 * (1.15 - 0.6 * t), d = V.fine > 0.8 ? [Math.cos(a), -0.3, Math.sin(a)] : DOWN; turned(m, mad(D.at(t), d, r * 0.1), d, V.fine > 0.8 ? r : r * 1.7, small(V), { sides: V.fine > 0.8 ? 6 : 4, paint: v => D.sway(D.t(t)).skin(0.5, 0.95).ink((i + j) % 2 ? ctx.pal.discAt(0.65 + v * 0.2) : ctx.pal.stemAt(0.25 + v * 0.2)).glow(ctx.pal.glow2, ((i + j) % 2 ? 0.7 : 0.12) * ctx.lit) }) } m.held = false } done(m, from, ROLE.FRUIT) },
  /** Papery cones of overlapping scales, light between them, in bunches. */
  cone(V, n, rng) { const { m, ctx, size } = V, from = m.n; for (const e of places(V, few(V, Math.min(n, 110)), rng, q => q.p[1] > V.top * 0.25, size * 0.45)) { const D = drop(V, e, size * rng.range(0.35, 0.8), size * 0.016, rng, 0.7); if (!D) continue; const R = size * rng.range(0.15, 0.24), rows = V.fine > 0.8 ? 6 : V.fine > 0.4 ? 4 : 2, prof = [[0.1, 0]]; for (let i = 0; i < rows; i++) { const t = i / rows, w = Math.sin(Math.PI * (0.18 + t * 0.8)) ** 0.7; prof.push([w, 0.15 + t * 2.7], [w * 0.72, 0.15 + (t + 0.55 / rows) * 2.7]) } prof.push([0, 3]); turned(m, D.b, DOWN, R, prof, { sides: V.fine > 0.8 ? 10 : V.fine > 0.4 ? 7 : 4, section: (a, v) => 1 + 0.13 * Math.cos(a * 5 + Math.round(v * rows) * Math.PI), paint: v => { const k = Math.round(v * (prof.length - 1)) % 2; D.sway(1).skin(0.85, 0.5).ink(ctx.pal.leafAt(0.5 + v * 0.3 + k * 0.12), 0.65 + 0.35 * k).glow(ctx.pal.glow, (k ? 0.15 : 0.7) * (0.5 + 0.5 * v) * ctx.lit) } }); m.held = false } done(m, from, ROLE.FRUIT) },
  /** Long pods in hands of two to five. */
  pod(V, n, rng) { const { m, ctx, size, top } = V, from = m.n; for (const { q, s } of places(V, few(V, Math.min(n, 30)), rng, q => q.p[1] > top * 0.3, size * 2)) { const L = size * rng.range(1.5, 2.6), k = rng.int(2, 5), out = q.held ? q.n : perp(q.n), side = cross(UP, out); if (q.p[1] < L * 1.3 || V.wall(mad(q.p, out, size * 0.35), DOWN, L)) continue; m.at().root(q.p, DOWN).bind(q.flex, s.ph); m.held = true; for (let i = 0; i < k; i++) { const f = (i - (k - 1) / 2) * 0.35 + rng.range(-0.1, 0.1), l = L * rng.range(0.75, 1), ph = s.ph + i * 0.07, a = add(q.p, add(mul(out, size * 0.3), mul(side, f * size * 0.4))), b = add(a, add(mul(DOWN, l * 0.55), mul(side, f * l * 0.28))), c = add(a, add(mul(DOWN, l), add(mul(side, f * l * 0.42), mul(out, l * 0.1)))); tube(m, [q.p, a, b, lerp(b, c, 0.6), c], { keepRoot: true, sides: V.fine > 0.4 ? 5 : 3, cap: 'round', square: 0, facets: 0, radius: t => size * 0.05 * (0.4 + 0.75 * Math.sin(Math.PI * clamp(t * 0.9 + 0.08)) ** 0.6), paint: (t, a) => m.flex(l * 0.12, t, ph).skin(0.35, 0.95).ink(lerp(ctx.pal.stemAt(0.3 + 0.3 * t), ctx.pal.discAt(0.6), t * 0.55)).glow(ctx.pal.glow2, (0.1 + 0.75 * t ** 2) * ctx.lit) }) } m.held = false } done(m, from, ROLE.FRUIT) },
  /** Roots let down through the air, with a soft lit tip. */
  airroot(V, n, rng) { const { m, ctx, size } = V, from = m.n; for (const e of places(V, few(V, Math.min(n, 30)), rng, q => q.p[1] > V.top * 0.3, size)) { const D = drop(V, e, size * rng.range(2, 6), size * 0.03, rng, 0.15); if (!D) continue; turned(m, mad(D.b, DOWN, -size * 0.09), DOWN, size * 0.035, small(V), { sides: 5, paint: v => D.sway(1).skin(0.7, 0.7).ink(ctx.pal.tip).glow(ctx.pal.glow2, 0.7 * ctx.lit) }); m.held = false } done(m, from, ROLE.STEM) },
  /** Lanterns of the skyvine, hung on a thread. */
  lantern(V, n, rng) { const { m, ctx, size } = V, from = m.n; for (const e of places(V, few(V, Math.min(n, 18)), rng, q => q.p[1] > V.top * 0.3, size * 2)) { const L = size * rng.range(0.6, 1.3), D = drop(V, e, L, size * 0.018, rng, 0.8); if (!D) continue; m.held = false; const R = size * rng.range(0.24, 0.36); if (e.q.p[1] - L - R * 3 < 0.02 || V.wall(D.b, DOWN, R * 3)) continue; if (V.fine <= 0.12) { m.at().bind(e.q.flex, e.s.ph); turned(m, D.b, DOWN, R, [[0.1, 0], [1, 1], [0, 2.4]], { sides: 5, paint: v => m.flex(D.L * 0.16, 1, e.s.ph).skin(0.9, 0.3).ink(ctx.pal.backAt(0.5 + v * 0.4)).glow(ctx.pal.glow2, 0.6 * ctx.lit) }) } else ORGANS.lantern({ ...ctx, rng: rng.fork('l' + e.q.s) }, m, frame(D.b, DOWN), R, { amp: D.L * 0.16, ph: e.s.ph }) } done(m, from, ROLE.FRUIT) },
  /** Tendrils that coil out and back while they feel for a hold. */
  spring(V, n, rng) { const { m, ctx, size, fine } = V; if (fine < 0.4) return; const from = m.n; for (const e of places(V, few(V, Math.min(n, 60)), rng, q => q.s > size * 4, size)) { const { q, s, d } = e, n = q.held ? q.n : perp(d), out = norm(add(add(n, mul(d, 0.5)), mul(rng.dir(), 0.7))), L = size * rng.range(0.7, 1.4); if (V.wall(q.p, out, L * 1.2)) continue; const f = frame(q.p, out), turns = rng.range(3, 5), K = fine > 0.8 ? 26 : 13, pts = Array.from({ length: K + 1 }, (_, i) => { const t = i / K, a = TAU * turns * (t < 0.55 ? t : 1.1 - t), w = L * 0.085 * smooth(0.1, 0.35, t) * (1.2 - t * 0.5); return add(add(mad(q.p, f.y, L * t), [0, -L * 0.18 * t * t, 0]), add(mul(f.x, Math.cos(a) * w), mul(f.z, Math.sin(a) * w))) }); m.at().root(q.p, out).bind(q.flex, s.ph); m.held = true; tube(m, pts, { keepRoot: true, sides: 3, cap: 'point', square: 0, facets: 0, radius: t => size * 0.016 * (1 - 0.6 * t), paint: t => m.flex(L * 0.25, t, s.ph + q.s).skin(0.6, 0.6).ink(ctx.pal.threadAt(t)).glow(ctx.pal.glow2, t ** 3 * 0.8 * ctx.lit) }); m.held = false } done(m, from, ROLE.LEAF) },
  /** Thorns set square on the wood. */
  thorn(V, n, rng) { const { m, ctx, size } = V, from = m.n; for (const { q, s, d } of places(V, few(V, Math.min(n, 260)), rng, q => q.r > size * 0.03)) { const o = norm(add(add(q.n, mul(cross(d, q.n), rng.range(-1, 1))), mul(d, -0.3))), r = size * rng.range(0.035, 0.06); m.at().bind(q.flex, s.ph); turned(m, mad(q.p, o, q.r * 0.75), o, r, PROFILES.spine, { sides: V.fine > 0.4 ? 5 : 3, paint: v => m.flex(0).skin(0.3, 0.7).ink(ctx.pal.stemAt(0.3 + v * 0.7)).glow(ctx.pal.glow, v ** 2 * 0.6 * ctx.lit) }) } done(m, from, ROLE.STEM) },
  /** Suckers: a row of discs either side, pressed to the wall. */
  sucker(V, n, rng) { const { m, ctx, size } = V, from = m.n; for (const { q, s, d } of places(V, few(V, n), rng, q => q.held && q.s > size, size * 0.3)) { const side = mul(norm(cross(q.n, d)), rng.sign()), p = add(q.p, add(mul(side, q.r * 0.95), mul(q.n, -q.r * 0.45))), o = norm(add(mul(side, 0.75), mul(q.n, -0.6))); m.at().bind(0, s.ph); turned(m, p, o, q.r * 0.42, [[0.5, 0], [0.45, 0.5], [1, 1], [1.05, 1.2], [0.6, 1.15]], { sides: V.fine > 0.4 ? 8 : 4, paint: v => m.flex(0).skin(0.7, 0.8).ink(ctx.pal.discAt(0.2 + v * 0.7)).glow(ctx.pal.glow, v * 0.3 * ctx.lit) }) } done(m, from, ROLE.STEM) },
  /** Soft fingers along the back, each on its own slow time. */
  villus(V, n, rng) { const { m, ctx, size } = V, from = m.n; for (const { q, s, d } of places(V, few(V, n), rng, q => q.s > size * 1.5)) { const o = norm(add(add(q.n, mul(cross(d, q.n), rng.range(-1.1, 1.1))), mul(d, 0.3))), r = size * rng.range(0.05, 0.085); m.at().bind(q.flex, s.ph); turned(m, mad(q.p, o, q.r * 0.75), o, r, V.fine > 0.4 ? PROFILES.club : small(V), { sides: V.fine > 0.4 ? 5 : 3, paint: v => m.flex(r * 2.2, v, q.s / size * 0.1).skin(0.8, 0.7).ink(ctx.pal.nubAt(v)).glow(ctx.pal.glow2, v ** 3 * 0.9 * ctx.lit) }) } done(m, from, ROLE.FLOWER) },
}
