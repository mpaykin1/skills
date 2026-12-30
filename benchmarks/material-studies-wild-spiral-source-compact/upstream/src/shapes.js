import * as T from 'three'
import { TAU, random } from './paths.js'

const { sin, cos, pow } = Math
// A small parametric mesh builder. Parts share an instance, but keep separate
// normals so the edges of petals, anthers and facets stay crisp.
function patches() {
  const coords = [],
    uvs = [],
    indices = [],
    parts = []
  function add(U, V, id, sample) {
    const start = coords.length / 3
    for (let y = 0; y <= V; y++)
      for (let x = 0; x <= U; x++) {
        const u = x / U,
          v = y / V
        coords.push(...sample(u, v))
        uvs.push(u, v)
        parts.push(id)
        if (x < U && y < V) {
          const a = start + y * (U + 1) + x,
            b = a + U + 1
          indices.push(a, a + 1, b, b, a + 1, b + 1)
        }
      }
  }
  function sphere(id, x, y, z, a, b, c, cols = 10, rows = 6) {
    add(cols, rows, id, (u, v) => [
      x + a * cos(u * TAU) * sin(Math.PI * v),
      y + b * sin(u * TAU) * sin(Math.PI * v),
      z - c * cos(Math.PI * v),
    ])
  }
  function done() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    g.setAttribute('part', new T.Float32BufferAttribute(parts, 1))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  return { add, sphere, done }
}

export function corolla(daisy, low) {
  const { add, sphere, done } = patches()
  const r = random(625)
  const count = daisy ? 16 : 7
  for (let j = 0; j < count; j++) {
    const angle = (TAU * j) / count,
      high = daisy ? 0.1 : r(0.32, 0.75)
    const len = r(0.91, 1.09)
    add(low ? 4 : 8, low ? 4 : 7, 0, (u, v) => {
      const side = (u - 0.5) * 2
      const arc = (daisy ? 0.233 : 0.88) * side * (1 - v * 0.19)
      const theta = angle + arc + 0.11 * v
      const scallop = daisy ? 0 : 0.036 * sin(21 * u + 6 * j) + 0.023 * cos(38 * u + j)
      const dist = 0.135 + v * (len * (1 - pow(Math.abs(side), 4) * 0.149) + v * scallop)
      const h =
        0.18 * v +
        high * (1 - cos(v * 2)) * 0.62 +
        0.24 * v * side * side +
        0.034 * sin(11 * u + j) * v +
        0.062 * scallop
      return [dist * cos(theta), dist * sin(theta), h + (j % 2) * 0.13 * v]
    })
  }
  sphere(1, 0, 0, 0.095, daisy ? 0.388 : 0.257, daisy ? 0.388 : 0.257, 0.21, low ? 7 : 14, low ? 4 : 7)
  if (!low) {
    for (let i = 0; i < (daisy ? 13 : 20); i++) {
      const a = (TAU * i) / (daisy ? 13 : 20),
        rad = r(0.224, 0.348)
      const x = cos(a) * rad,
        y = sin(a) * rad,
        z = r(0.18, 0.34)
      add(1, 1, 2, (u, v) => [x * (0.47 + 0.53 * v) + (u - 0.5) * 0.024, y * (0.52 + 0.48 * v), z * v])
      sphere(3, x, y, z, 0.036, 0.031, 0.048, 4, 3)
    }
  }
  return done()
}

export function leaf() {
  const { add, done } = patches()
  add(6, 14, 4, (u, v) => {
    const a = u * 2 - 1
    const w = 0.325 * pow(Math.max(0.0001, sin(v * Math.PI)), 0.76)
    return [
      a * w + 0.075 * sin(5 * v),
      v * 0.82,
      0.65 * sin(v * 2.5) + 0.12 * Math.abs(a) * w + 0.019 * sin(37 * v) * a,
    ]
  })
  return done()
}

export function antenna() {
  const { add, sphere, done } = patches()
  add(6, 16, 0, (u, v) => {
    const r = (1 - v * 0.9) * 0.046
    return [cos(TAU * u) * r, sin(TAU * u) * r, v]
  })
  sphere(1, 0, 0, 1, 0.034, 0.034, 0.045, 6, 4)
  return done()
}

export function crystal() {
  const { add, done } = patches()
  const nodes = 5
  for (let i = 0; i < nodes; i++) {
    function pt(t, r, z) {
      return [0.19 * cos((TAU * t) / nodes) * r, 0.21 * sin((TAU * t) / nodes) * r, z]
    }
    add(1, 1, 0, (u, v) => pt(i + u, 0.89 + v * 0.11, v * (0.7 + 0.061 * cos(((i + u) * TAU) / nodes))))
    add(1, 1, 1, (u, v) =>
      pt(i + u, 1 - v, 0.7 + 0.3 * v + (1 - v) * 0.061 * cos(((i + u) * TAU) / nodes)),
    )
  }
  return done()
}

export function moth(low) {
  const { add, sphere, done } = patches()
  for (const side of [-1, 1]) {
    // Two distinct lobes share a hinge. The leading edge is slightly bowed.
    add(low ? 7 : 14, low ? 5 : 9, 0, (u, v) => {
      const span = (0.73 + 0.36 * u + 0.1 * sin(u * 3.14)) * (0.88 + 0.12 * sin(u * 3.14))
      return [
        side * v * span,
        0.087 + 0.11 * u + v * (u * 0.99 - 0.35) + 0.12 * sin(3.14 * v),
        0.05 * sin(3.14 * u) * v,
      ]
    })
    add(low ? 6 : 12, low ? 4 : 8, 1, (u, v) => {
      const t = (u - 0.86) * 1.17,
        rad = v * (0.72 + 0.1 * sin(u * Math.PI) + 0.03 * sin(40 * u))
      return [side * rad * cos(t), -0.03 + rad * sin(t) - 0.13 * v, 0.064 * v]
    })
    add(1, 5, 3, (u, v) => [
      side * (v * v * 0.16 + u * 0.015),
      0.32 + 0.41 * v,
      0.065 + 0.096 * sin(v * 3.14),
    ])
  }
  sphere(2, 0, 0, 0.054, 0.062, 0.432, 0.064)
  sphere(2, 0, 0.36, 0.06, 0.069, 0.079, 0.063)
  return done()
}

export function petal() {
  const { add, done } = patches()
  add(6, 6, 0, (u, v) => [
    (u - 0.5) * (0.12 + sin(v * Math.PI * 0.78)),
    v - 0.5,
    0.31 * (u - 0.5) ** 2 + 0.32 * v * v,
  ])
  return done()
}
export function filament() {
  const { add, done } = patches()
  add(4, 4, 0, (u, v) => [0.021 * cos(TAU * u), 0.021 * sin(TAU * u), v])
  return done()
}

// A pair of little curled buds between the large open poppies.
export function sprig() {
  const { add, sphere, done } = patches()
  for (const side of [-1, 1]) {
    const end = side === 1 ? 1 : 0.78
    add(4, 5, 0, (u, v) => [
      side * 0.26 * v * v + 0.023 * cos(TAU * u),
      0.14 * sin(v * 3.4) + 0.023 * sin(TAU * u),
      v * end,
    ])
    sphere(1, 0.26 * side, 0.14 * sin(3.4), end, 0.11, 0.115, 0.137, 6, 4)
  }
  return done()
}
