import * as T from 'three'
export const TAU = 2 * Math.PI
export const studies = [
  {
    name: 'First Thaw',
    tag: 'Poppy · Mercury · Ice',
    bg: ['#805d82', '#c398bc', '#ac80ae', '#e4bada'],
    ink: '#281327',
    period: 32,
    span: 7.58,
    rotation: [0.068, 0.008, 0.031],
    sway: [0.167, 0.32, 0.076],
    accent: '#ed5721',
  },
  {
    name: 'Undertow',
    tag: 'Anemone · Sea glass · Pearl',
    bg: ['#001724', '#004257', '#004755', '#32818a'],
    ink: '#d0ffff',
    period: 24,
    span: 7.5,
    rotation: [0.04, -0.16, 0.19],
    sway: [0.3, 0.33, 0.16],
    accent: '#55ffe4',
  },
  {
    name: 'Aureate',
    tag: 'Obsidian · Gold · Quartz',
    bg: ['#100c0b', '#30221b', '#16100c', '#553424'],
    ink: '#f8e5cd',
    period: 26,
    span: 7.87,
    rotation: [0.18, 0.14, 0.12],
    sway: [0.41, 0.3, 0.21],
    accent: '#ffc36a',
  },
  {
    name: 'Wild Spiral',
    tag: 'Porcelain · Ivy · Chamomile',
    bg: ['#8d9f65', '#ced297', '#b1bc87', '#eff3ce'],
    ink: '#203722',
    period: 30,
    span: 7.84,
    rotation: [-0.04, 0.02, 0.12],
    sway: [0.19, 0.32, 0.16],
    accent: '#e1971b',
  },
  {
    name: 'Silk Eclipse',
    tag: 'Silk moth · Opal · Rose gold',
    bg: ['#260b26', '#631a43', '#480f30', '#ab4266'],
    ink: '#ffe4e7',
    period: 28,
    span: 7.68,
    rotation: [0.018, 0.06, -0.39],
    sway: [0.23, 0.46, 0.152],
    accent: '#ff96a3',
  },
]
export function random(seed = 1097) {
  return (lo = 0, hi = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return lo + ((hi - lo) * seed) / 4294967296
  }
}
const { sin, cos } = Math
function point(k, u) {
  const t = u * TAU
  if (k === 0) {
    const lift = (x) => Math.exp(-(((u - x) / 0.077) ** 2))
    return new T.Vector3(
      1.183 * (sin(t) + 2 * sin(2 * t)),
      (-cos(t) + 2 * cos(2 * t) - 0.43) * 0.957,
      -0.94 * sin(3 * t) + 1.67 * (lift(0.694) - lift(0.306)),
    )
  }
  if (k === 1) return new T.Vector3(3.12 * sin(t), 1.52 * sin(2 * t), 1.04 * cos(t) + 0.28 * sin(t * 3))
  if (k === 2) return new T.Vector3(2.61 * cos(t), 2.18 * sin(t), 0.8 * sin(3 * t + 0.37))
  if (k === 3) {
    const r = 1.96 + 0.92 * sin(t)
    return new T.Vector3(1.07 * r * cos(2 * t), r * sin(2 * t) + 0.19, 0.92 * cos(t) + 0.34 * cos(3 * t))
  }
  // Two linked orbits, stored as separate, continuous curves.
  const v = t * 2
  if (u < 0.5) return new T.Vector3(-1.18 + 1.91 * cos(v), 1.98 * sin(v), 0.88 * sin(v))
  return new T.Vector3(1.18 + 1.91 * cos(v), 1.61 * sin(v), -1.34 * sin(v))
}

// Parallel transport prevents jumps in the surface frame near inflections.
// Store the center, tangent and both normal axes in a tiny vertex lookup.
export function makePath(k) {
  const size = 1024,
    data = new Float32Array(size * 4 * 4),
    split = k === 4 ? 2 : 1
  const steps = size / split
  const centers = []
  for (let track = 0; track < split; track++) {
    const pts = Array.from({ length: steps }, (_, i) => point(k, (i / steps + track) / split))
    centers.push(...pts)
    const tangent = pts.map((_, i) =>
      pts[(i + 1) % steps]
        .clone()
        .sub(pts[(i + steps - 1) % steps])
        .normalize(),
    )
    const n = new T.Vector3().crossVectors(tangent[0], new T.Vector3(0, 0, 1)).normalize()
    const frame = [n.clone()]
    for (let i = 1; i <= steps; i++) {
      n.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(tangent[i - 1], tangent[i % steps]),
      ).normalize()
      frame.push(n.clone())
    }
    const correction = Math.atan2(tangent[0].dot(n.clone().cross(frame[0])), n.dot(frame[0]))
    for (let i = 0; i < steps; i++) {
      const N = frame[i].applyAxisAngle(tangent[i], (correction * i) / steps)
      const B = tangent[i].clone().cross(N)
      ;[pts[i], tangent[i], N, B].forEach((v, j) => v.toArray(data, (j * size + i + track * steps) * 4))
    }
  }
  const tex = new T.DataTexture(data, size, 4, T.RGBAFormat, T.FloatType)
  tex.needsUpdate = true
  return { tex, centers }
}
