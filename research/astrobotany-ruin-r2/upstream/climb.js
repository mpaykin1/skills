// Climbing plants for your own scene: a vine that starts at a foot you choose and creeps up whatever is there, a wall, a rock, a
// trunk. Any genome works; the climbers among the families (HABITS in climb-dress.js) bring their own way of climbing and dressing.
// Pure data: no three.js, so it runs in node and in workers. src/three/climb.js wraps it for a scene.
//
//   climb(genome, surface, { foot, height, spread, seed, detail }) -> mesh data, like grow()'s, with its foot at the origin
//
// How it creeps: a stem's tip is a small ball that rolls over the surface. It is pushed forward, put back to the same distance
// from the nearest point, and turned by light (up), its own lean, some wander and the stems already there. A ray looks ahead, so
// an inside corner turns it up the next wall; the nearest point of an edge turns it round an outside corner. Where the surface
// ends it reaches across a small gap, rolls over the edge, or lets go and hangs.
// A click on the ground looking for the wall beside it, and stems that lean out in a fan, are ideas from ProcThreeTree's hanging
// plants (SamG-Coder, MIT); the code here is our own.
// All tips step together, so older stems really are older, and the walk is the same at every detail.
import './families/index.js' // the families, so any genome can climb
import { grow } from './grow.js'
import { resolve } from './genome.js'
import { ROLE, riseFlags } from './motion.js'
import { Rng } from './core/rng.js'
import { add, clamp, cross, dist, dot, len, lerp, mad, mix, mul, norm, perp, rotate, sub } from './core/math.js'
import { climbSurface } from './climb-surface.js'
import { dress, habitOf } from './climb-dress.js'
export { climbSurface } from './climb-surface.js'
export { CLIMBERS } from './climb-dress.js'

const UP = [0, 1, 0], tangent = (v, n) => sub(v, mul(n, dot(v, n)))
/** Genes that move the whole body about: a vine that holds a wall cannot use them. */
const PINNED = { whole: 0, sink: 0, hover: 0, roam: 0, roll: 0, spin: 0, hyper: 0, fallen: 0, fall: 0, deep: 0, nestDepth: 0, epibiont: 0, holeCount: 0, angles: 0, steps: 0 }

/**
 * climb(genome, surface, options) -> mesh data, or null when there is nothing to hold within reach of the foot.
 * genome: as for grow(). Its seed is the species; the vine's own shape comes from options.seed.
 * surface: { position, index, matrix } or a list of them, in world space, or a climbSurface() made once and used for many vines.
 * foot: where it stands, on the surface or on the ground beside it. normal: the way the surface faces there, if you know it.
 * height, spread: how far up and how far across it grows, metres. seed: another vine of the same species. detail: 1, 0.5, 0.2, 0.05.
 * The result stands with its foot at the origin: put the mesh at result.climb.foot. result.climb.stems lists the stems' paths.
 */
export function climb(genome, surface, { foot = [0, 0, 0], normal = null, height = 3, spread = height * 0.7, seed = genome.seed ?? 1, detail = 1 } = {}) {
  const S = climbSurface(surface, { near: foot, reach: Math.hypot(height, spread) * 1.3 + 1 }), own = resolve(genome), genes = { ...own.genes, ...PINNED, shy: Math.min(1, genome.genes?.shy ?? Math.max(0.35, own.genes.shy ?? 0)) } // at 1 it would pull into the ground; a vine you walk past should at least shrink back a little
  const habit = habitOf(own, height, spread), rng = new Rng(`climb:${own.family}:${own.seed}:${seed}`), at = { foot, normal, height, spread }
  // A tight spot, a crack or a corner, may stop every stem at once: try again a little further out.
  const stems = creep(S, habit, rng.fork('creep'), at) ?? creep(S, habit, rng.fork('again'), { ...at, off: 3 }) ?? creep(S, habit, rng.fork('last'), { ...at, off: 7 }); if (!stems) return null
  const d = grow({ ...own, height, genes }, { detail, build: (ctx, m) => { ctx.fruited = !(genome.genes?.fruit > 0); dress(ctx, m, S, stems, habit, rng.fork('dress'), foot) } }) // fruit only when asked for: it does not know the wall
  d.climb = { foot: [...foot], stems: stems.map(s => ({ depth: s.depth, points: s.nodes.map(q => q.p), radius: s.nodes.map(q => q.r), held: s.nodes.map(q => q.held) })) }
  return d
}

/** The stems of one of our own plants as a surface to climb: mesh data from grow() -> { position, index }. Leaves, flowers and clear skins are left out. */
export function barkOf(d) {
  const bark = i => { const role = riseFlags(d.rise?.[i * 4 + 3] ?? 0).role; return role === ROLE.STEM || role === ROLE.ROOT || role === ROLE.TUBER }, index = []
  for (let t = 0; t < d.solidCount; t += 3) if (bark(d.index[t]) && bark(d.index[t + 1]) && bark(d.index[t + 2])) index.push(d.index[t], d.index[t + 1], d.index[t + 2])
  return { position: d.position, index: Uint32Array.from(index) }
}

/** Twenty-six ways to look, 13 being none. */
const compass = i => norm([i % 3 - 1, Math.floor(i / 3) % 3 - 1, Math.floor(i / 9) - 1])
/** Where a vine planted at foot starts: { p, n, to (the wall it makes for, if it stands on the ground), air (the foot is off the surface) }. */
function plant(S, foot, normal, reach) {
  let h = S.nearest(foot, reach), n = null; if (!h) return null
  if (h.d > 1e-4) { if (!S.inside(foot)) n = norm(sub(foot, h.p)) } else if (normal) n = norm(normal)
  else { // on the surface: the most open way out, not into a body and not downwards, so a foot on a bottom edge finds the wall
    const f = S.facing(h.t), e = reach * 0.02; let best = -9; for (let i = 0; i < 27; i++) { if (i === 13) continue; const d = compass(i); if (d[1] < -0.8) continue; const q = mad(h.p, d, e), near = S.nearest(q, e * 2); if (!near || near.d < e * 0.3 || S.inside(q)) continue; const w = near.d / e + 0.6 * Math.min(0, d[1]) + 0.3 * dot(d, f); if (w > best) { best = w; n = norm(sub(q, near.p)) } }
  }
  if (!n || S.inside(mad(h.p, n, reach * 0.008))) { // inside a body, or on the ground under one: come out the shortest way
    const out = wayOut(S, mad(foot, UP, reach * 0.01), reach); if (!out) return null
    h = S.nearest(out, reach); n = h.d > 1e-7 ? norm(sub(out, h.p)) : UP; foot = out
  }
  if (n[1] < 0.75 || h.d > reach * 0.12) return { p: h.p, n, to: null, air: h.d > reach * 0.05 }
  return { p: h.p, n, to: steep(S, h.p, reach), air: false }
}

/** The nearest open point, with room beyond it and not a crack, to one inside a body, as when a foot is set by numbers on rough or overlapping stones. */
function wayOut(S, p, reach) {
  let best = reach, out = null; const eps = reach * 0.004
  for (let i = 0; i < 27; i++) { if (i === 13) continue; const d = compass(i); if (d[1] < -0.1) continue; let q = p, far = 0; for (let k = 0; k < 6; k++) { const h = S.ray(q, d, best - far); if (!h) break; far += h.d + eps; q = mad(p, d, far); const open = mad(q, d, reach * 0.05); if (!S.inside(q) && !S.inside(open) && S.clear(q, open)) { if (far < best) { best = far; out = q } break } } }
  return out
}

/** The nearest steep thing round about a point on level ground, worth climbing: seen at ankle and at knee height. */
function steep(S, p, reach) {
  let to = null, best = reach
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, d = [Math.cos(a), 0, Math.sin(a)], low = S.ray(mad(p, UP, reach * 0.05), d, best); if (low && low.n[1] < 0.7 && low.n[1] > -0.8 && S.ray(mad(p, UP, reach * 0.2), d, low.d + reach * 0.3)) { best = low.d; to = low.p } }
  return to
}

/** Every stem's path: [{ depth, ph, from: { stem, at } | null, met, nodes: [{ p, n, held, s, r }] }], or null. */
function creep(S, H, rng, { foot, normal, height, spread, off = 1 }) {
  const { step, gap: D } = H, c = step * 0.22, start = plant(S, foot, normal, clamp(height * 0.5, 0.4, 1.5)); if (!start) return null
  const stems = [], cells = new Map(), key = (x, y, z) => `${x},${y},${z}`, cellOf = p => p.map(v => Math.floor(v / D)), y0 = foot[1]
  const lay = (stem, p, n, held) => { const last = stem.nodes[stem.nodes.length - 1], q = { p, n, held, s: last ? last.s + dist(p, last.p) : stem.from ? stem.from.stem.nodes[stem.from.at].s : 0, r: 0 }; q.stem = stem; q.i = stem.nodes.length; stem.nodes.push(q); if (held) { const k = key(...cellOf(p)); cells.get(k)?.push(q) ?? cells.set(k, [q]) } return q }
  /** The laid points of other stems within r of p, on this side of the surface. */
  const about = (p, r, n, stem) => { const [x, y, z] = cellOf(p), out = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const q of cells.get(key(x + i, y + j, z + k)) ?? []) if (q.stem !== stem && dot(q.n, n) > 0.1 && dist(q.p, p) < r) out.push(q); return out }
  const live = []
  const sprout = (from, p, n, d, o) => { const stem = { depth: o.depth, ph: (from ? from.stem.ph + rng.range(0.05, 0.2) : rng.next()) % 1, from: from && { stem: from.stem, at: from.i }, met: null, nodes: [] }; stems.push(stem); lay(stem, p, n, from ? from.held : start.air ? 0 : 1); const tip = { stem, p, n, d: norm(d), side: 0, lean: 0, left: 1, top: height, over: false, flat: 0, stuck: 0, hand: rng.sign(), next: D * rng.range(0.8, 1.8), a: rng.range(0, 9), b: rng.range(0, 9), w: rng.range(0.7, 1.3), air: null, ...o }; live.push(tip); return tip }

  // The first stems leave one foot, fanned out.
  const across0 = start.n[1] > 0.75 ? (start.to ? norm(cross(UP, sub(start.to, start.p))) : perp(UP)) : norm(cross(UP, start.n)), root = start.air ? foot : mad(start.p, start.n, c * off)
  const tall = rng.int(0, H.mains - 1) // one of them goes all the way
  for (let i = 0; i < H.mains; i++) {
    const f = H.mains > 1 ? i / (H.mains - 1) * 2 - 1 : rng.range(-0.3, 0.3), side = mad(root, across0, f * D * 0.12), p = start.air || !S.clear(root, side) ? root : side, tip = sprout(null, p, start.n, start.to ? sub(start.to, start.p) : add(tangent(UP, start.n), mul(across0, f * 0.4)), { depth: 0, lean: f * 0.75 + rng.range(-0.2, 0.2), left: height * 1.9, top: height * (i !== tall && Math.abs(f) > 0.5 ? rng.range(0.6, 0.95) : rng.range(0.9, 1)), to: start.to, next: D * rng.range(1, 2) })
    if (start.air) { const e = mad(start.p, start.n, c), k = Math.max(2, Math.ceil(dist(foot, e) / step)); for (let j = 1; j <= k; j++) lay(tip.stem, lerp(foot, e, j / k), start.n, j === k ? 1 : 0); tip.p = e; tip.d = norm(add(tangent(UP, start.n), mul(across0, f * 0.4))) }
  }
  let laid = 0; const most = 9000
  while (live.length && laid < most) for (let k = 0; k < live.length; k++) { laid++; if (!(live[k].air ? drift(live[k]) : roll(live[k]))) live.splice(k--, 1) }

  /** One step over the surface. False when this tip has stopped. */
  function roll(tip) {
    const { p, n } = tip, stem = tip.stem, i = stem.nodes.length, y = p[1] - y0, level = n[1] > 0.72
    if (tip.left <= 0) return letGo(tip, 'tip')
    // Which way next: on as before, up to the light, along its lean, and out of the crowd.
    const across = level ? norm(cross(n, tip.d)) : norm(cross(UP, n)), out = tip.side / (spread / 2)
    if (tip.to && !level) tip.to = null
    if (level && !tip.to && !tip.over && y > step * 4 && !(stem.depth < 2 && y < tip.top * 0.6 && (tip.looks = (tip.looks ?? 0) + 1) < 4 && (tip.to = steep(S, p, Math.min(1.5, height * 0.5))))) { tip.over = true; tip.left = Math.min(tip.left, Math.max(height * 0.3, D * 3)) } // up on top: it will not go on for ever down the far side
    if (!tip.high && y > tip.top) { tip.high = true; tip.left = Math.min(tip.left, D * rng.range(1.5, 6)); tip.lean = (tip.side > 0 ? -1 : 1) * rng.range(0.4, 1.4) }
    let turn = tip.lean * (Math.sign(out) === Math.sign(tip.lean) ? Math.max(0, 1 - Math.abs(out)) : 1) - Math.sign(out) * Math.max(0, Math.abs(out) - 0.75) * 2.5
    turn += H.wander * (Math.sin(i * 0.19 * tip.w + tip.a) + 0.6 * Math.sin(i * 0.43 * tip.w + tip.b))
    if (i > 5) { const ahead = mad(p, tip.d, D * 0.45), beside = level ? across : norm(cross(tip.d, n)), s = dot(beside, across) < 0 ? -1 : 1; turn += s * H.shun * (stem.depth ? 1 : 0.4) * (about(mad(ahead, beside, -D * 0.5), D * 0.6, n, stem).length - about(mad(ahead, beside, D * 0.5), D * 0.6, n, stem).length) * 0.12 }
    const rise = tip.high ? (y > tip.top + step ? -0.6 : 0.05) : tip.over ? -0.25 : H.rise, goal = tip.to ? norm(sub(tip.to, p)) : add(mul(UP, rise), mul(across, turn * (level ? 0.35 : 1)))
    let d = tangent(add(mul(tip.d, 2.4), goal), n); d = len(d) > 1e-4 ? norm(d) : across
    // Forward: into a wall, over the surface, or out over an edge.
    let to, m, corner = null
    const hit = S.ray(p, d, step + c)
    if (hit) { to = mad(hit.p, hit.n, c); if (!S.clear(p, to)) to = mad(p, d, Math.max(0, hit.d - c)); m = hit.n; corner = norm(add(tangent(add(d, mul(n, 1.2)), m), mul(tangent(UP, m), 0.4))) }
    else {
      const e = mad(p, d, step), h = S.nearest(e, step * 2.4), away = h && (h.d > 1e-7 ? mul(sub(e, h.p), 1 / h.d) : n)
      if (!h || dot(away, n) < 0.55) { // the surface turns away or ends
        const far = bridge(p, d, n); if (far) { const k = Math.max(2, Math.round(dist(p, far.p) / step)); for (let j = 1; j < k; j++) lay(stem, add(lerp(p, far.p, j / k), mul(UP, -Math.sin(Math.PI * j / k) * dist(p, far.p) * 0.07)), n, 0); lay(stem, far.p, far.n, 1); tip.left -= dist(p, far.p); Object.assign(tip, { p: far.p, n: far.n, d: norm(tangent(d, far.n)) }); return true }
        if (!h || (!tip.edge && y > height * 0.15 && rng.chance(H.hang * (stem.depth ? 0.8 : 0.35)))) return letGo(tip, 'hang')
        tip.edge = 14 // it has made up its mind about this edge
      }
      m = away; to = mad(h.p, m, c)
      for (let j = 0; j < 2; j++) { const q = S.nearest(to, c * 0.98); if (!q || q.d < 1e-7) break; to = mad(q.p, mul(sub(to, q.p), 1 / q.d), c) } // two walls at once: keep off both
      if (!S.clear(p, to)) return letGo(tip, 'tip')
    }
    if (tip.edge) tip.edge--
    if (m[1] < -0.5 && (stem.depth || (tip.under = (tip.under ?? 0) + step) > H.under)) return letGo(tip, 'hang') // the underside of a ledge: only a leader feels its way out from beneath
    const went = dist(p, to); if (went < step * 0.25) { if (++tip.stuck > 4) return letGo(tip, 'tip'); tip.d = norm(add(d, mul(across, rng.range(-1, 1)))); return true }
    if (to[1] < y0 + c * 0.5 && !tip.to && y > step) return letGo(tip, 'tip')
    if (level && !tip.to && (tip.flat += went) > H.flat) return letGo(tip, rng.chance(0.5) ? 'hang' : 'tip')
    tip.side += dot(sub(to, p), across) * (level ? 0 : 1); tip.left -= went; tip.next -= went
    const nd = corner ?? tangent(d, m); Object.assign(tip, { p: to, n: m, d: len(nd) > 1e-4 ? norm(nd) : norm(tangent(add(UP, across), m)), stuck: 0 })
    const here = lay(stem, to, m, 1), base = stem.nodes[0].s
    // Met another stem: grow into it, or stop short of it. A stem still leaving its own parent, or the common foot, does not count.
    if (here.s - base > D * 0.9 && !tip.to) {
      let hit = null, near = D * 0.3; for (const q of about(to, near, m, stem)) { const kin = (stem.from?.stem === q.stem && here.s - base < D * 2.2) || (stem.depth === 0 && q.stem.depth === 0 && here.s < D * 3) || q.stem.from?.stem === stem; const l = dist(q.p, to); if (!stem.depth && (q.stem.depth || !tip.high)) continue // a leader grows on over whatever crosses it
        if (!kin && l < near && S.clear(to, q.p)) { near = l; hit = q } }
      if (hit) { if (rng.chance(H.fuse)) { lay(stem, lerp(to, hit.p, 0.5), m, 1); lay(stem, hit.p, hit.n, 1); stem.met = hit } return false }
    }
    if (tip.next < 0 && !tip.to && stem.depth < H.depth) {
      const depth = stem.depth + 1, high = clamp(y / height)
      tip.next = D * rng.range(0.9, 1.9) * (1 + stem.depth * 0.6); tip.hand *= rng.chance(0.8) ? -1 : 1
      if (rng.chance(H.hang * smoothly(0.25, 0.8, high) * 0.45)) { letGo(sprout(here, to, m, add(mul(m, 0.9), add(mul(cross(tip.d, m), tip.hand * 0.6), [0, 0.25, 0])), { depth, left: 0 }), 'hang'); return true }
      const bd = rotate(tip.d, m, rng.range(0.6, 1.15) * tip.hand), room = Math.max(D * 1.2, tip.top - y)
      sprout(here, to, m, bd, { depth, lean: clamp(tip.lean * 0.4 + dot(bd, across) * rng.range(0.6, 1.2), -1.3, 1.3), side: tip.side, top: Math.min(height, y + (tip.top - y) * rng.range(0.6, 1.1)), left: room * (depth === 1 ? rng.range(0.6, 1.2) : rng.range(0.25, 0.6)), over: tip.over, high: tip.high })
    }
    return true
  }
  /** The far side of a small gap straight ahead, facing much the same way: { p, n }, or null. */
  function bridge(p, d, n) {
    for (let g = step * 2.5; g <= H.reach; g += step * 0.8) { const q = mad(p, d, g), h = S.nearest(q, step * 1.6); if (!h || h.d < 1e-6) continue; const m = mul(sub(q, h.p), 1 / h.d); if (dot(m, n) > 0.8) { const e = mad(h.p, m, c); if (S.clear(p, e)) return { p: e, n: m } } }
    return null
  }
  /** The tip leaves the surface: 'tip' for a short, searching end that lifts and curls, 'hang' for a strand that falls. */
  function letGo(tip, how) {
    const { stem } = tip, hang = how === 'hang'; if (!hang && !stem.depth && stem.nodes.length < 6) return false
    tip.air = { how, left: hang ? Math.min(H.strand * rng.range(0.35, 1), Math.max(step * 5, (tip.p[1] - y0) * 0.75)) : H.size * rng.range(0.9, 2.4), all: 0, turn: rng.sign() * rng.range(0.5, 1.4), at: stem.nodes.length }
    tip.air.all = tip.air.left; if (!hang) tip.d = norm(add(tip.d, mul(tip.n, 0.35))); return true
  }
  /** One step through the air. */
  function drift(tip) {
    const { air, stem, p, n } = tip, t = 1 - air.left / air.all, i = stem.nodes.length; if (air.left <= 0) return false
    const bend = air.how === 'hang' ? [Math.sin(i * 0.37 + tip.a) * 0.07, -0.13 - 0.2 * t, Math.cos(i * 0.31 + tip.b) * 0.07] : add(mul(n, 0.16), add(mul(UP, 0.05), mul(norm(cross(tip.d, n)), air.turn * 0.3 * t)))
    let d = norm(add(tip.d, bend)), l = step * (air.how === 'hang' ? 1 : 0.7), to = mad(p, d, l); const room = H.size * (air.how === 'hang' ? 0.16 : 0.1)
    const hit = S.ray(p, d, l + c); if (hit) { d = tangent(d, hit.n); if (len(d) < 0.2) return false; d = norm(d); to = mad(add(hit.p, mul(hit.n, c)), d, l * 0.5) }
    const h = S.nearest(to, room); if (h && h.d > 1e-7) to = mad(h.p, mul(sub(to, h.p), 1 / h.d), Math.min(room, Math.max(h.d, c) + l * 0.3)) // it brushes the wall but does not lie in it
    if (!S.clear(p, to) || to[1] < y0 + step) return false
    lay(stem, to, n, 0); air.left -= dist(p, to) || l; tip.d = norm(sub(to, p)); tip.p = to; return true
  }

  const kept = stems.filter(s => s.nodes.length > 3 || (s.nodes.length > 1 && stems.some(b => b.from?.stem === s)))
  if (!kept.length) return null
  thicken(kept, H); settle(S, kept); return kept
}
const smoothly = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

/** Girth: a stem carries all that grows beyond it, so it thickens towards the foot and at every fork. */
function thicken(stems, H) {
  const load = new Map(stems.map(s => [s, new Float64Array(s.nodes.length)])); for (let k = stems.length - 1; k >= 0; k--) {
    const s = stems[k], L = load.get(s); let sum = s.met ? H.size * 4 : 0
    for (let i = s.nodes.length - 1; i >= 0; i--) { sum += L[i] + (i ? s.nodes[i].s - s.nodes[i - 1].s : 0); const end = s.met ? 1 : clamp((s.nodes.length - 1 - i) / 5 + 0.35); s.nodes[i].r = H.size * H.girth * (0.022 + 0.0125 * Math.sqrt(sum / H.size)) * end }
    if (s.from) load.get(s.from.stem)[s.from.at] += sum
  }
}
/** Smooth the paths, then lay each held point on the surface with its underside pressed in. */
function settle(S, stems) {
  for (const s of stems) {
    const N = s.nodes, old = N.map(q => q.p)
    for (let pass = 0; pass < 2; pass++) { const at = N.map(q => q.p); for (let i = 1; i < N.length - 1; i++) { const q = N[i], mid = lerp(lerp(at[i - 1], at[i + 1], 0.5), at[i], 0.5); if (!q.held) { if (S.clear(at[i], mid)) q.p = mid; continue } const lift = mad(mid, q.n, dist(mid, at[i]) + q.r * 0.3); if (S.clear(old[i], lift)) q.p = lift } }
    // A branch starts at its parent's middle and a stem that met another ends in the other's.
    for (let i = 0; i < N.length; i++) { const q = N[i]; if (!q.held) continue; q.p = rest(S, q, old[i]) }
    if (s.from) N[0].p = s.from.stem.nodes[s.from.at].p; if (s.met) N[N.length - 1].p = s.met.p
    // A sharp edge between two points would cut into the stem: bend it round with a point or two more.
    const full = [N[0]], moved = [0]; for (let i = 1; i < N.length; i++) { for (let k = 0, a = full[full.length - 1]; k < 3 && !S.clear(a.p, N[i].p); k++) { const b = N[i], mid = lerp(a.p, b.p, 0.5), out = add(a.n, b.n), e = mad(mid, len(out) > 0.1 ? norm(out) : a.n, dist(a.p, b.p) * 0.6 + b.r), h = S.nearest(e, 1), n = h && h.d > 1e-7 ? mul(sub(e, h.p), 1 / h.d) : b.n, p = h ? mad(h.p, n, b.r * 0.7) : e; if (!S.clear(a.p, p)) break; a = { ...b, p, n, held: h ? 1 : 0 }; full.push(a) } moved.push(full.length); full.push(N[i]) }
    if (full.length > N.length) { for (const b of stems) if (b.from?.stem === s) b.from.at = moved[b.from.at]; s.nodes.splice(0, N.length, ...full) }
    let at = 0; N.forEach((q, i) => { if (i) at += dist(q.p, N[i - 1].p); else at = s.from ? s.from.stem.nodes[s.from.at].s : 0; q.s = at })
  }
}
function rest(S, q, old) {
  const want = q.r * 0.7; let p = q.p
  for (let k = 0; k < 4; k++) { const h = S.nearest(p, want * 6 + 0.05); if (!h || h.d < 1e-8) break; const n = mul(sub(p, h.p), 1 / h.d); if (k && h.d >= want * 0.97) break; if (!k) q.n = n; const above = S.ray(mad(h.p, n, 1e-4), n, want * 2), lift = above ? Math.min(want, above.d * 0.5) : want; p = mad(h.p, n, lift) }
  return S.clear(old, p) ? p : old // never through a wall
}
