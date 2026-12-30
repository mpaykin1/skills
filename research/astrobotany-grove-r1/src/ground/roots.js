// Roots between plants. Every plant sends roots out from its own foot, in its own colours and girth (the sprawl of src/parts/roots.js), and the
// tips grow in turns: they wander, dip under and come back up, lie over a rock or go round it, join roots of their own kind and shun or strangle
// the others. What comes out is a graph, so light can run from a touched plant to its neighbours, and light meshes at three levels of detail.
// The way a root leaves the foot (knuckled, half sunk, one long and one short) follows surface-roots.js of ProcThreeTree (SamG-Coder, MIT; see THIRD_PARTY.md).
import { Rng } from '../core/rng.js'
import { add, clamp, cross, mix, mul, norm, smooth, sub, TAU } from '../core/math.js'
import { noise } from '../core/noise.js'
import { PALETTES, paint } from '../core/palette.js'

const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a))
/** A plant's foot, from its grown mesh: where it stands, how thick it is there. Without one, a fair guess from its height. */
export function footOf(plant) {
  const d = plant.data?.position ? plant.data : null, g = plant.genome ?? d?.genome, H = d?.height ?? g?.height ?? 2, at = [0, 0]; let r = H * 0.035
  if (d) {
    const P = d.position, near = [], band = Math.max(H * 0.05, 0.03); for (let i = 0; i < P.length; i += 3) if (P[i + 1] > band * 0.3 && P[i + 1] < band) near.push(i)
    if (near.length > 8) { const mid = a => a.sort((p, q) => p - q)[a.length >> 1], x = mid(near.map(i => P[i])), z = mid(near.map(i => P[i + 2])); if (Math.hypot(x, z) < H * 0.4) { at[0] = x; at[1] = z } const out = near.map(i => Math.hypot(P[i] - at[0], P[i + 2] - at[1])).sort((p, q) => p - q); r = clamp(out[out.length >> 2], H * 0.008, H * 0.09) }
  }
  return { r, at, height: H, girth: clamp((r / H) * 0.42, 0.012, 0.05) * H }
}
const rockTop = (k, x, z) => { const q = ((x - k.x) ** 2 + (z - k.z) ** 2) / (k.r * k.r); return q < 1 ? k.y + k.h * Math.sqrt(1 - q) : -Infinity }

/**
 * rootNetwork(plants, terrain, options) -> network.
 * plants: [{ x, z, scale = 1, yaw = 0, data (from grow) or genome, kind }]; kind says who is whose neighbour (the family, unless given).
 * terrain: (x, z) => height, or { height(x, z), rocks: [{ x, z, r, h, y }] }.
 * options: seed (1), reach (1: how far roots go, times 1.1 plant heights), most (9 roots a plant), step (metres), speed (4 m/s, of the light), nodes (24000 at most).
 */
export function rootNetwork(plants, terrain = () => 0, { seed = 1, reach = 1, most = 9, step = 0, speed = 4, nodes: limit = 24000 } = {}) {
  const ground = typeof terrain === 'function' ? terrain : terrain.height, rocks = (terrain.rocks ?? []).map(k => ({ h: k.r * 0.7, ...k, y: k.y ?? ground(k.x, k.z) })), root = new Rng('roots:' + seed)
  const kinds = new Map(), feet = plants.map((p, i) => {
    const f = footOf(p), s = p.scale ?? 1, g = p.genome ?? p.data?.genome, yaw = p.yaw ?? 0, c = Math.cos(yaw), q = Math.sin(yaw), kind = p.kind ?? g?.family ?? 'plant', gene = g?.genes ?? {}
    if (!kinds.has(kind)) { const r = new Rng('temper:' + kind); kinds.set(kind, { strangles: r.chance(0.3), wander: r.range(0.35, 0.8), dips: r.range(0.35, 0.9), forks: r.range(0.7, 1.3) }) }
    return { i, kind, temper: kinds.get(kind), x: p.x + (f.at[0] * c + f.at[1] * q) * s, z: p.z + (f.at[1] * c - f.at[0] * q) * s, r: f.r * s, girth: f.girth * s, height: f.height * s, reach: clamp(f.height * s * 1.1, 1.5, 11) * reach * (gene.rootReach ?? 1), count: clamp(Math.round((gene.rootCount ?? 6) * 0.95), 5, most), genome: g, rng: root.fork(i) }
  })
  // One entry per point along a root. from: the point before it (-1 at a foot).
  const X = [], Y = [], Z = [], R = [], P = [], S = [], from = [], B = [], links = [], runs = [], cell = 0.6, grid = new Map(), key = (i, j) => i * 73856093 ^ j * 19349663
  const put = (x, y, z, r, plant, s, before, buried) => { const n = X.length; X.push(x); Y.push(y); Z.push(z); R.push(r); P.push(plant); S.push(s); from.push(before); B.push(buried); const k = key(Math.floor(x / cell), Math.floor(z / cell)); (grid.get(k) ?? grid.set(k, []).get(k)).push(n); return n }
  const near = (x, z, reach, f) => { const a = Math.ceil(reach / cell), i = Math.floor(x / cell), j = Math.floor(z / cell); for (let q = -a; q <= a; q++) for (let p = -a; p <= a; p++) for (const n of grid.get(key(i + p, j + q)) ?? []) { const d = Math.hypot(X[n] - x, Z[n] - z); if (d < reach) f(n, d) } }
  const heart = feet.map(f => put(f.x, ground(f.x, f.z), f.z, f.r, f.i, 0, -1, 0))

  // The tips. Each plant aims a root or two at the nearest of its own kind; the rest go out evenly.
  let tips = []
  for (const f of feet) {
    const { rng } = f, kin = feet.filter(q => q !== f && q.kind === f.kind).map(q => ({ q, d: Math.hypot(q.x - f.x, q.z - f.z) })).filter(o => o.d < (f.reach + o.q.reach) * 1.25).sort((a, b) => a.d - b.d).slice(0, 3), a0 = rng.next() * TAU
    for (let k = 0; k < f.count; k++) { const kinTo = kin[k], a = kinTo ? Math.atan2(kinTo.q.z - f.z, kinTo.q.x - f.x) + rng.range(-0.25, 0.25) : a0 + (k + rng.range(-0.25, 0.25)) / f.count * TAU, long = kinTo ? Math.max(f.reach, kinTo.d * 1.15) : f.reach * (k % 2 ? rng.range(0.4, 0.7) : rng.range(0.75, 1.1)); tips.push({ f, a, r0: f.girth * rng.range(0.8, 1.2) * (kinTo ? 1.1 : 1), L: long, s: 0, along: f.r, level: 0, last: heart[f.i], aim: kinTo?.q, run: [], rng: rng.fork('root' + k), ph: rng.range(0, 99), hold: null, wind: null }) }
  }
  const launch = tip => { const { f, a } = tip; tip.x = f.x + Math.cos(a) * f.r * 0.5; tip.z = f.z + Math.sin(a) * f.r * 0.5; tip.run.push(tip.last = put(tip.x, ground(tip.x, tip.z) + f.girth * 1.6, tip.z, tip.r0 * 1.5, f.i, 0, tip.last, 0)) }
  tips.forEach(launch)
  const finish = t => { if (t.run.length > 2) runs.push({ nodes: t.run, plant: t.f.i, level: t.level, joined: t.joined ?? -1, seed: t.ph }); t.done = true }
  for (let round = 0; tips.length && round < 4000 && X.length < limit; round++) {
    const born = []
    for (const t of tips) {
      const { f, rng } = t, ds = step || clamp(t.r0 * 1.7, 0.045, 0.3), u = t.s / t.L, r = t.r0 * mix(1, 0.14, u ** 0.8) * (1 + 0.1 * Math.sin(t.s / t.r0 * 0.9 + t.ph))
      let turn = noise(t.x * 0.9 / Math.max(0.6, f.reach * 0.3) + t.ph, t.z * 0.9 / Math.max(0.6, f.reach * 0.3), t.ph) * f.temper.wander * 0.42 + rng.range(-0.09, 0.09), y, buried = 0
      if (t.wind) {
        // Strangling: round and round the root it caught, along it for a while.
        const w = t.wind, n = w.path[Math.min(w.path.length - 1, Math.floor(w.k))], m = w.path[Math.min(w.path.length - 1, Math.floor(w.k) + 1)], q = w.k % 1, d = norm([X[m] - X[n], Y[m] - Y[n], Z[m] - Z[n]]), side = norm(cross(d, [0, 1, 0])), up = cross(side, d), a = w.a, o = (R[n] + r * 0.8) * Math.min(1, w.n / 3 + 0.4)
        const p = [0, 1, 2].map(i => mix([X, Y, Z][i][n], [X, Y, Z][i][m], q) + (side[i] * Math.cos(a) + up[i] * Math.sin(a)) * o); w.a += w.hand * Math.min(1.1, ds / o); w.k += w.rate; w.n++; t.s += ds * 1.4; t.along += ds * 1.4
        t.run.push(t.last = put(...p, r, f.i, t.along, t.last, 0)); t.x = p[0]; t.z = p[2]; if (w.k >= w.path.length - 1.01 || t.s >= t.L || w.n > 70) finish(t); continue
      }
      const out = Math.atan2(t.z - f.z, t.x - f.x); if (t.s > f.r) turn += wrapAngle(out - t.a) * 0.035; t.a0 ??= t.a; turn += clamp(wrapAngle(t.a0 - t.a), -1.4, 1.4) * 0.09
      if (t.aim) { const a = Math.atan2(t.aim.z - t.z, t.aim.x - t.x); turn += wrapAngle(a - t.a) * (0.05 + 0.12 * u) }
      // Who is near? Its own kind draws it in, its own roots and strangers push it away.
      const sense = Math.min(cell * 2, Math.max(0.35, f.girth * 9)); let kin = -1, kd = 9, other = -1, od = 9, own = -1, wd = 9
      if (t.s > f.r * 1.5) near(t.x, t.z, sense, (n, d) => { const q = P[n]; if (q === f.i) { if (t.last - n > 0 && !t.run.includes(n) && d < wd && n !== heart[f.i]) { wd = d; own = n } } else if (from[n] < 0) return; else if (feet[q].kind === f.kind) { if (d < kd) { kd = d; kin = n } } else if (d < od) { od = d; other = n } })
      const toward = n => wrapAngle(Math.atan2(Z[n] - t.z, X[n] - t.x) - t.a)
      if (kin >= 0) { turn += clamp(toward(kin), -1.2, 1.2) * 0.4 * (1 - kd / sense + 0.2); if (kd < Math.max(ds * 1.15, (r + R[kin]) * 1.1)) { t.along += kd; const end = put(X[kin], Y[kin], Z[kin], Math.min(r, R[kin]) * 0.9, f.i, t.along, t.last, B[kin]); t.run.push(end); links.push([end, kin, 0]); t.joined = kin; finish(t); continue } }
      else if (other >= 0) {
        if (f.temper.strangles && u > 0.2 && t.level < 2) { turn += clamp(toward(other), -1.2, 1.2) * 0.35; if (od < Math.max(ds * 1.2, (r + R[other]) * 1.2) && !t.hold) { const path = [other]; for (let n = other; from[n] > 0 && from[from[n]] >= 0 && path.length < 60; n = from[n]) path.push(from[n]); if (path.length > 6) { t.wind = { path, k: 0, a: rng.range(0, TAU), n: 0, hand: rng.sign(), rate: ds * 0.45 / Math.max(0.03, Math.hypot(X[path[1]] - X[other], Z[path[1]] - Z[other])) }; links.push([t.last, other, 1]) } } }
        else turn -= Math.sign(toward(other) || 1) * 0.3 * (1 - od / sense)
      } else if (own >= 0 && wd < sense * 0.6) turn -= Math.sign(toward(own) || 1) * 0.1 * (1 - wd / sense)
      // Rocks: some roots lie over them, some feel their way round.
      let over = -Infinity; for (const k of rocks) {
        const dx = t.x - k.x, dz = t.z - k.z, d = Math.hypot(dx, dz), gap = d - k.r; if (gap > 0.5 + r * 3) continue
        const climbs = (t.rocks ??= new Map()).get(k) ?? t.rocks.set(k, k.h < f.girth * 14 + 0.5 && rng.chance(0.55)).get(k)
        if (climbs) over = Math.max(over, rockTop(k, t.x + Math.cos(t.a) * ds, t.z + Math.sin(t.a) * ds)); else if (gap < r * 2.5 + ds) { const tangent = Math.atan2(dz, dx) + Math.PI / 2 * Math.sign(Math.cos(t.a) * -dz + Math.sin(t.a) * dx || 1), hug = gap < r * 1.05 ? 0.45 : gap > r * 1.6 ? -0.18 : 0; const want = tangent - Math.sign(wrapAngle(tangent - Math.atan2(dz, dx))) * hug; turn += wrapAngle(want - t.a) * 0.75 }
      }
      t.a += clamp(turn, -0.55, 0.55); t.x += Math.cos(t.a) * ds; t.z += Math.sin(t.a) * ds; t.s += ds; t.along += ds
      for (const k of rocks) if (!t.rocks?.get(k)) { const dx = t.x - k.x, dz = t.z - k.z, d = Math.hypot(dx, dz) || 1, lim = k.r + r * 0.7; if (d < lim) { t.x = k.x + dx / d * lim; t.z = k.z + dz / d * lim } }
      const g = ground(t.x, t.z), e = t.s / Math.max(f.r * 2.2, f.girth * 6), hump = t.level ? 0 : Math.max(0, 1 - e) ** 2 * f.girth * 1.6, wave = noise(t.s / (f.girth * 26) + t.ph, 3.3, t.ph) * 0.5 + 0.5, under = over > -1e9 ? 0 : smooth(1 - f.temper.dips * 0.62, 1 - f.temper.dips * 0.62 + 0.16, wave) * smooth(1.2, 2.6, e) + smooth(0.86, 1, t.s / t.L) * 0.9
      buried = clamp(under); y = Math.max(g, over) + hump + r * mix(0.55, -1.75, buried) + (1 - buried) * 0.008
      t.run.push(t.last = put(t.x, y, t.z, r, f.i, t.along, t.last, buried))
      // Forks: thinner, off to one side, never two together.
      if (t.level < (f.height > 1.5 ? 3 : 2) && t.s > f.girth * 7 && u < 0.8 && t.s - (t.fork ?? 0) > t.L * 0.1 && rng.chance(ds / t.L * 7 * f.temper.forks)) { t.fork = t.s; const s = t.flip = -(t.flip ?? rng.sign()); born.push({ f, a: t.a + s * rng.range(0.5, 1), r0: r * rng.range(0.55, 0.75), L: (t.L - t.s) * rng.range(0.45, 0.8), s: 0, along: t.along, level: t.level + 1, last: t.last, run: [t.last], x: t.x, z: t.z, rng: rng.fork('fork' + t.s.toFixed(3)), ph: rng.range(0, 99) }); R[t.last] *= 1.22 }
      if (t.s >= t.L) finish(t)
    }
    tips = tips.filter(t => !t.done).concat(born)
  }
  tips.forEach(finish)

  // The graph: along every root, across every join, all of a plant's roots meeting in its heart.
  const n = X.length, edges = Array.from({ length: n }, () => []), tie = (a, b, w) => { edges[a].push(b, w); edges[b].push(a, w) }
  for (let i = 0; i < n; i++) if (from[i] >= 0) tie(i, from[i], Math.hypot(X[i] - X[from[i]], Y[i] - Y[from[i]], Z[i] - Z[from[i]]))
  for (const [a, b, held] of links) tie(a, b, held ? 0.4 : 0.05)
  /** Metres along the roots from one plant to every point; Infinity where no root leads. */
  function distances(plant) {
    const d = new Float32Array(n).fill(Infinity), heap = [[0, heart[plant]]]; d[heart[plant]] = 0
    const up = i => { while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p } }, down = i => { for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c } }
    while (heap.length) { const [q, i] = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; down(0) } if (q > d[i] + 1e-6) continue; const e = edges[i]; for (let k = 0; k < e.length; k += 2) { const w = Math.fround(q + e[k + 1]); if (w < d[e[k]]) { d[e[k]] = w; heap.push([w, e[k]]); up(heap.length - 1) } } }
    return d
  }
  const heard = new Set(), net = {
    plants, feet, count: n, runs, links, rocks, speed, position: { x: Float32Array.from(X), y: Float32Array.from(Y), z: Float32Array.from(Z) }, radius: Float32Array.from(R), plant: Int32Array.from(P), from: Int32Array.from(from), along: Float32Array.from(S), buried: Float32Array.from(B), heart, distances,
    /** Plants whose roots are joined to this one's, near ones first: [{ plant, distance }]. */
    neighbours(plant) { const d = distances(plant); return feet.filter(f => f.i !== plant && Number.isFinite(d[heart[f.i]])).map(f => ({ plant: f.i, distance: d[heart[f.i]] })).sort((a, b) => a.distance - b.distance) },
    /** Light sets out from a plant. -> { arrive: seconds to each point, events: one per plant it reaches, in order }. on() hears the events at once; each says its own delay. */
    pulse(plant, { reach: far = Infinity, by = null } = {}) {
      const d = distances(plant), arrive = d.map(x => x > far ? Infinity : x / speed), events = net.feet.filter(f => f.i !== plant && Number.isFinite(arrive[heart[f.i]])).map(f => ({ type: 'pulse', plant: f.i, at: [f.x, Y[heart[f.i]], f.z], by: by ?? plant, delay: arrive[heart[f.i]] })).sort((a, b) => a.delay - b.delay)
      for (const e of events) for (const h of heard) h(e); return { plant, arrive, events }
    },
    on(h) { heard.add(h); return () => heard.delete(h) },
    /** The plant whose foot is nearest, or -1 beyond `within` metres. */
    nearest(x, z, within = Infinity) { let b = -1, bd = within; for (const f of feet) { const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; b = f.i } } return b },
    /** Raise every point with ground that rises after the roots were laid, as groundMask's lift does: network.settle(mask.lift). Once, before meshes(). */
    settle(lift) { const { x, y, z } = net.position; for (let i = 0; i < n; i++) y[i] += lift(x[i], z[i]) * mix(1, 0.4, B[i]); return net },
    meshes: options => rootMeshes(net, options),
  }
  return net
}

/** How the roots are drawn at each level: sides round, how many points are skipped, the thinnest root kept (metres), and from how far off (metres). */
export const ROOT_LEVELS = [{ sides: 9, skip: 1, thin: 0, far: 0 }, { sides: 6, skip: 2, thin: 0.004, far: 9 }, { sides: 4, skip: 4, thin: 0.012, far: 24 }]
/**
 * network.meshes({ level = 0, chunk = 12 }) -> [{ centre, radius, position, normal, colour, glow, uv, node, index, triangles }], one per square of `chunk` metres.
 * colour and glow are bytes, square roots of linear light as in plant meshes (alpha: shade, and how much it shines). node: which point of the network a vertex sits on. uv: once round, and how many times its own girth along.
 */
export function rootMeshes(net, { level = 0, chunk = 12 } = {}) {
  const { sides, skip, thin } = ROOT_LEVELS[level] ?? ROOT_LEVELS[2], { x, y, z } = net.position, bins = new Map(), pals = net.feet.map(f => { const g = f.genome, p = g?.palette; return paint(typeof p === 'string' ? PALETTES[p] : p ?? PALETTES['Verdigris'], g?.hue ?? 0) }), sq = c => Math.round(255 * Math.sqrt(clamp(c)))
  const bin = (px, pz) => { const k = `${Math.floor(px / chunk)},${Math.floor(pz / chunk)}`; return bins.get(k) ?? bins.set(k, { P: [], N: [], C: [], G: [], U: [], I: [], K: [], n: 0 }).get(k) }
  for (const run of net.runs) {
    const all = run.nodes; let nodes = all.filter((_, i) => i % skip === 0 || i === all.length - 1); if (net.radius[all[1]] < thin || nodes.length < 2) continue
    const pal = pals[run.plant], f = net.feet[run.plant], lit = f.genome?.world?.lit ?? 1, pts = nodes.map(i => [x[i], y[i], z[i]]), m = nodes.length, s0 = f.reach
    for (let k = 1; k < m - 1; k++) if (skip === 1) pts[k] = pts[k].map((v, a) => v * 0.6 + ([x, y, z][a][nodes[k - 1]] + [x, y, z][a][nodes[k + 1]]) * 0.2)
    let side = null, was = null, prev = -1, prevBin = null, v = 0; const twist = Math.sin(run.seed) * 0.5
    for (let k = 0; k < m; k++) {
      const i = nodes[k], d = norm(sub(pts[Math.min(m - 1, k + 1)], pts[Math.max(0, k - 1)])); if (k) v += Math.hypot(...sub(pts[k], pts[k - 1])) / (TAU * Math.max(0.004, net.radius[i]))
      side = side ? norm(sub(side, mul(d, side[0] * d[0] + side[1] * d[1] + side[2] * d[2]))) : norm(cross(d, [0, 1, 0])); const up = cross(side, d), tip = k === m - 1 && run.joined < 0
      // Deep stretches cost nothing: a ring is written only where it or a neighbour shows.
      const deep = j => net.buried[nodes[clamp(j, 0, m - 1)]] > 0.93; if (deep(k) && deep(k - 1) && deep(k + 1)) { prev = -1; continue }
      const r = tip ? net.radius[i] * 0.15 : k === 0 && run.level ? net.radius[i] * 0.62 : net.radius[i], along = clamp(net.along[i] / s0), mid = pts[Math.min(m - 1, k)], home = bin(...(k ? [pts[k - 1][0], pts[k - 1][2]] : [mid[0], mid[2]])), into = [bin(mid[0], mid[2])]; if (home !== into[0]) into.unshift(home)
      const ink = pal.stemAt(0.3 + along * 0.7), glow = smooth(0.45, 1, along) * 0.35 * lit + 0.1, starts = new Map()
      for (const b of into) {
        starts.set(b, b.n); for (let a = 0; a <= sides; a++) {
          const t = a / sides * TAU, w = 1 + (skip < 4 ? 0.085 * Math.sin(3 * t + v * 2.6 * twist + run.seed) + 0.045 * Math.sin(5 * t - run.seed) : 0), c = Math.cos(t), s = Math.sin(t), nrm = norm(add(mul(side, c), mul(up, s))), q = add(pts[k], mul(nrm, r * w)), shade = 0.42 + 0.58 * smooth(-0.6, 0.7, nrm[1]), ridge = 0.82 + 0.3 * (w - 0.9)
          b.P.push(...q); b.N.push(...nrm); b.C.push(sq(ink[0] * ridge), sq(ink[1] * ridge), sq(ink[2] * ridge), Math.round(255 * shade)); b.G.push(sq(pal.glow[0]), sq(pal.glow[1]), sq(pal.glow[2]), Math.round(255 * clamp(glow))); b.U.push(a / sides, v); b.K.push(i); b.n++
        }
      }
      if (prev >= 0 && was) { const b = home, p = was.get(b), q = starts.get(b); if (p !== undefined && q !== undefined) for (let a = 0; a < sides; a++) b.I.push(p + a, p + a + 1, q + a, p + a + 1, q + a + 1, q + a) }
      was = starts; prev = k
    }
  }
  return [...bins].filter(([, b]) => b.I.length).map(([, b]) => { let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < b.P.length; i++) { const a = i % 3; lo[a] = Math.min(lo[a], b.P[i]); hi[a] = Math.max(hi[a], b.P[i]) } return { centre: lo.map((q, a) => (q + hi[a]) / 2), radius: Math.hypot(...lo.map((q, a) => hi[a] - q)) / 2, position: Float32Array.from(b.P), normal: Float32Array.from(b.N), colour: Uint8Array.from(b.C), glow: Uint8Array.from(b.G), uv: Float32Array.from(b.U), node: Float32Array.from(b.K), index: Uint32Array.from(b.I), triangles: b.I.length / 3 } })
}
