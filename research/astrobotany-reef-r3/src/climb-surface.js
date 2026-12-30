// What a vine feels of your scene: a bag of triangles you can ask for the nearest point, for what a ray meets, and whether a point
// is inside. No three.js and no state shared between calls, so it works in node and in workers.
// The boxes are a plain bounding-volume tree in flat arrays: building it for 200,000 triangles takes about a quarter of a second.
const LEAF = 4

/**
 * climbSurface({ position, index, matrix }, { near, reach }) -> surface. Also takes a list of such pieces.
 * position: x, y, z per point; index: optional, three per triangle; matrix: optional, 16 numbers, column by column, as three.js
 * keeps them. near and reach leave out triangles farther than reach metres from the point near.
 * Closed bodies should face outwards (inside() counts on it); open sheets may face either way.
 */
export function climbSurface(parts, { near = null, reach = Infinity } = {}) {
  if (parts?.nearest) return parts
  const T = gather(Array.isArray(parts) ? parts : [parts], near, reach), n = T.length / 9, order = new Uint32Array(n), mid = new Float64Array(n * 3)
  for (let i = 0; i < n; i++) { order[i] = i; for (let k = 0; k < 3; k++) mid[i * 3 + k] = (T[i * 9 + k] + T[i * 9 + 3 + k] + T[i * 9 + 6 + k]) / 3 }
  // Node i: its box, then either its first triangle and how many (count > 0) or its second child (count 0; the first child is i + 1).
  const most = Math.max(1, n * 2), box = new Float64Array(most * 6), first = new Int32Array(most), count = new Int32Array(most); let nodes = 0
  const build = (a, b) => {
    const at = nodes++, o = at * 6, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], L = [Infinity, Infinity, Infinity], H = [-Infinity, -Infinity, -Infinity]
    for (let i = a; i < b; i++) { const t = order[i]; for (let k = 0; k < 3; k++) { for (let c = 0; c < 9; c += 3) { const v = T[t * 9 + c + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v } const v = mid[t * 3 + k]; if (v < L[k]) L[k] = v; if (v > H[k]) H[k] = v } }
    for (let k = 0; k < 3; k++) { box[o + k] = lo[k]; box[o + 3 + k] = hi[k] }
    if (b - a <= LEAF) { first[at] = a; count[at] = b - a; return at }
    const e = [0, 1, 2].map(k => H[k] - L[k]), k = e[0] >= e[1] && e[0] >= e[2] ? 0 : e[1] >= e[2] ? 1 : 2, cut = (L[k] + H[k]) / 2; let i = a, j = b - 1
    while (i <= j) { if (mid[order[i] * 3 + k] < cut) i++; else { const x = order[i]; order[i] = order[j]; order[j--] = x } }
    if (i === a || i === b) i = (a + b) >> 1 // all in one place: any half will do
    build(a, i); first[at] = build(i, b); return at
  }
  if (n) build(0, n)
  const stack = new Int32Array(128)

  /** The nearest point of the surface within `far` metres of p: { d, p, t (triangle) }, or null. */
  const nearest = (p, far = Infinity) => {
    if (!n) return null
    const [x, y, z] = p, gap = i => { const o = i * 6, a = Math.max(box[o] - x, 0, x - box[o + 3]), b = Math.max(box[o + 1] - y, 0, y - box[o + 4]), c = Math.max(box[o + 2] - z, 0, z - box[o + 5]); return a * a + b * b + c * c }
    let best = far * far, t = -1, top = 0, hit = null; stack[top++] = 0
    while (top) {
      const i = stack[--top]; if (gap(i) > best) continue
      if (count[i]) { for (let j = first[i], e = j + count[i]; j < e; j++) { const q = onTriangle(T, order[j] * 9, x, y, z), d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < best || (t < 0 && d <= best)) { best = d; t = order[j]; hit = q } } continue }
      const a = i + 1, b = first[i], swap = gap(a) > gap(b); stack[top++] = swap ? a : b; stack[top++] = swap ? b : a // the nearer half is opened first
    }
    return t < 0 ? null : { d: Math.sqrt(best), p: hit, t }
  }
  // Every triangle a ray from o along the unit direction d meets within far: visit(distance, triangle, side), side 1 where it leaves by the face's back.
  const along = (o, d, far, visit) => {
    if (!n) return; let top = 0; stack[top++] = 0
    while (top) {
      const i = stack[--top], b = i * 6; let lo = 0, hi = far
      for (let k = 0; k < 3 && lo <= hi; k++) {
        if (Math.abs(d[k]) < 1e-12) { if (o[k] < box[b + k] - 1e-9 || o[k] > box[b + 3 + k] + 1e-9) hi = -1; continue }
        const u = (box[b + k] - o[k]) / d[k], v = (box[b + 3 + k] - o[k]) / d[k]; lo = Math.max(lo, Math.min(u, v) - 1e-9); hi = Math.min(hi, Math.max(u, v) + 1e-9)
      }
      if (lo > hi) continue
      if (!count[i]) { stack[top++] = first[i]; stack[top++] = i + 1; continue }
      for (let j = first[i], e = j + count[i]; j < e; j++) {
        const q = order[j] * 9, ux = T[q + 3] - T[q], uy = T[q + 4] - T[q + 1], uz = T[q + 5] - T[q + 2], vx = T[q + 6] - T[q], vy = T[q + 7] - T[q + 1], vz = T[q + 8] - T[q + 2]
        const px = d[1] * vz - d[2] * vy, py = d[2] * vx - d[0] * vz, pz = d[0] * vy - d[1] * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-16) continue
        const sx = o[0] - T[q], sy = o[1] - T[q + 1], sz = o[2] - T[q + 2], a = (sx * px + sy * py + sz * pz) / det; if (a < -1e-7 || a > 1 + 1e-7) continue
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, c = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (c < -1e-7 || a + c > 1 + 1e-7) continue
        const s = (vx * qx + vy * qy + vz * qz) / det; if (s > 1e-9 && s <= far) { const f = visit(s, order[j], det < 0 ? 1 : -1); if (f !== undefined) far = f }
      }
    }
  }
  /** The way a triangle faces. */
  const facing = t => { const q = t * 9, ux = T[q + 3] - T[q], uy = T[q + 4] - T[q + 1], uz = T[q + 5] - T[q + 2], vx = T[q + 6] - T[q], vy = T[q + 7] - T[q + 1], vz = T[q + 8] - T[q + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l] }
  /** The first thing a ray from o along the unit direction d meets: { d, p, n (facing the ray), t }, or null. */
  const ray = (o, d, far = Infinity) => {
    let best = far, t = -1; along(o, d, far, (s, i) => { if (s <= best) { best = s; t = i; return s } })
    if (t < 0) return null
    const f = facing(t), k = f[0] * d[0] + f[1] * d[1] + f[2] * d[2] > 0 ? -1 : 1; return { d: best, p: [o[0] + d[0] * best, o[1] + d[1] * best, o[2] + d[2] * best], n: [f[0] * k, f[1] * k, f[2] * k], t }
  }
  /** Whether nothing stands between a and b. */
  const clear = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); if (l < 1e-9) return true; let free = true; along(a, d.map(v => v / l), l, () => { free = false; return 0 }); return free }
  /** Whether p is inside a closed body. Bodies may overlap: a ray out of p leaves more of them than it enters. Three rays vote. */
  const inside = p => { let votes = 0; for (const d of [[0.267, 0.802, 0.535], [-0.485, 0.728, -0.485], [0.827, 0.207, -0.522]]) { const l = Math.hypot(...d); let sum = 0; along(p, d.map(v => v / l), Infinity, (s, t, side) => { sum += side }); if (sum > 0) votes++ } return votes > 1 }
  return { triangles: n, nearest, ray, clear, facing, inside, min: n ? [...box.subarray(0, 3)] : [0, 0, 0], max: n ? [...box.subarray(3, 6)] : [0, 0, 0] }
}

/** All pieces as one list of corners in world space, without slivers, broken points and what is out of reach. */
function gather(parts, near, reach) {
  const out = []
  for (const { position: P, index: I, matrix: M } of parts) {
    const count = I ? I.length : P.length / 3, q = new Float64Array(9)
    // A mirrored matrix turns every triangle inside out: turn it back.
    const flip = M && M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5]) < 0
    for (let i = 0; i + 2 < count; i += 3) {
      for (let c = 0; c < 3; c++) {
        const e = flip && c ? 3 - c : c, v = (I ? I[i + e] : i + e) * 3, x = P[v], y = P[v + 1], z = P[v + 2], o = c * 3
        if (M) { q[o] = M[0] * x + M[4] * y + M[8] * z + M[12]; q[o + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; q[o + 2] = M[2] * x + M[6] * y + M[10] * z + M[14] } else { q[o] = x; q[o + 1] = y; q[o + 2] = z }
      }
      if (near) { let far = 0; for (let k = 0; k < 3; k++) { const lo = Math.min(q[k], q[k + 3], q[k + 6]), hi = Math.max(q[k], q[k + 3], q[k + 6]); far += Math.max(lo - near[k], 0, near[k] - hi) ** 2 } if (far > reach * reach) continue }
      const ux = q[3] - q[0], uy = q[4] - q[1], uz = q[5] - q[2], vx = q[6] - q[0], vy = q[7] - q[1], vz = q[8] - q[2]
      if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 1e-12) for (let k = 0; k < 9; k++) out.push(q[k]) // false for NaN too
    }
  }
  return Float64Array.from(out)
}

/** The point of a triangle (nine numbers at T[o]) nearest to x, y, z: by which corner, edge or face it lies over (Ericson, Real-Time Collision Detection, 5.1.5). */
function onTriangle(T, o, x, y, z) {
  const ax = T[o], ay = T[o + 1], az = T[o + 2], ux = T[o + 3] - ax, uy = T[o + 4] - ay, uz = T[o + 5] - az, vx = T[o + 6] - ax, vy = T[o + 7] - ay, vz = T[o + 8] - az, px = x - ax, py = y - ay, pz = z - az
  const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, up = ux * px + uy * py + uz * pz, vp = vx * px + vy * py + vz * pz
  const at = (s, t) => [ax + ux * s + vx * t, ay + uy * s + vy * t, az + uz * s + vz * t]
  if (up <= 0 && vp <= 0) return at(0, 0)
  const bu = up - uu, bv = vp - uv; if (bu >= 0 && bv <= bu) return at(1, 0)
  const cu = up - uv, cv = vp - vv; if (cv >= 0 && cu <= cv) return at(0, 1)
  const c = up * bv - bu * vp; if (c <= 0 && up >= 0 && bu <= 0) return at(up / (up - bu), 0)
  const b = cu * vp - up * cv; if (b <= 0 && vp >= 0 && cv <= 0) return at(0, vp / (vp - cv))
  const a = bu * cv - cu * bv, e = bv - bu, f = cu - cv; if (a <= 0 && e >= 0 && f >= 0) { const t = e / (e + f); return at(1 - t, t) }
  const s = 1 / (a + b + c); return at(b * s, c * s)
}
