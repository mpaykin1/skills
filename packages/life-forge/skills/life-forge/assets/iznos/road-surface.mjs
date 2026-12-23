// Reusable, deterministic contours in world coordinates. No Three.js dependency.
export function fieldHash(seed, a, b, c = 0) {
  let v = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^
    Math.imul(c | 0, 83492791) ^ seed) | 0;
  v = Math.imul(v ^ (v >>> 16), 2246822507);
  return ((v ^ (v >>> 13)) >>> 0) / 4294967296;
}

export function sharedSeamPoint(seed, edgeX, edgeZ, t, axis, length, strength = .055) {
  // Adjacent slabs call this with the SAME absolute edge cell, axis and t.
  const q = Math.round(t * 16), a = Math.round(edgeX * 13), b = Math.round(edgeZ * 13);
  const f = (fieldHash(seed, a + q, b, axis === 'x' ? 1 : 2) - .5) * 2 * strength;
  return axis === 'x' ? [edgeX + f, edgeZ + length * t] :
    [edgeX + length * t, edgeZ + f];
}

export function brokenPatch({ x = 0, z = 0, rx = 1, rz = 1, seed = 1, count = 19,
  wear = .27, angle = 0 } = {}) {
  const points = [], co = Math.cos(angle), si = Math.sin(angle);
  for (let i = 0; i < count; i++) {
    const a = (i + (fieldHash(seed, i, 19) - .5) * .28) * Math.PI * 2 / count;
    const r = 1 - wear * (.2 + .8 * fieldHash(seed, i, 31));
    const u = Math.cos(a) * rx * r, v = Math.sin(a) * rz * r;
    points.push([x + u * co - v * si, z + u * si + v * co]);
  }
  return points;
}

export function potholeLayers({ x = 0, z = 0, rx = 1, rz = .72, seed = 1 } = {}) {
  const outer = brokenPatch({ x, z, rx: rx * 1.28, rz: rz * 1.23, seed, count: 23, wear: .23 });
  const lip = brokenPatch({ x, z, rx, rz, seed: seed ^ 0x5839, count: 23, wear: .29 });
  const bed = lip.map(([a, b]) => [x + (a - x) * .57, z + (b - z) * .57]);
  const cracks = [];
  for (let n = 0; n < 6; n++) {
    const i = (n * 4 + (fieldHash(seed, n, 8) * 2 | 0)) % lip.length;
    const [a, b] = lip[i], vx = a - x, vz = b - z;
    cracks.push([[a, b], [a + vx * .31 - vz * .09, b + vz * .31 + vx * .09],
      [a + vx * (.56 + fieldHash(seed, n, 9) * .3), b + vz * .67]]);
  }
  return { outer, lip, bed, cracks, bottomDepth: .08 + fieldHash(seed, 13, 29) * .08 };
}

export function swampLayers({ x = 0, z = 0, rx = 4.2, rz = 3.5, seed = 1 } = {}) {
  const shore = brokenPatch({ x, z, rx, rz, seed, count: 36, wear: .22 });
  const mud = shore.map(([a, b], i) => [x + (a - x) * (.78 + fieldHash(seed, i, 4) * .07),
    z + (b - z) * (.78 + fieldHash(seed, i, 5) * .07)]);
  const water = shore.map(([a, b], i) => [x + (a - x) * (.56 + fieldHash(seed, i, 6) * .11),
    z + (b - z) * (.56 + fieldHash(seed, i, 7) * .11)]);
  return { shore, mud, water };
}

export function roadShoulderOffset(station, lateral, seed = 1) {
  const near = Math.max(0, Math.min(1, (Math.abs(lateral) - 2.05) / 1.95));
  return Math.sign(lateral) * near * near *
    (.10 * Math.sin(station * .47 + seed * .013) +
      .055 * Math.sin(station * 1.73 + seed * .031));
}
