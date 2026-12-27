/* Violet donor profiles are in source coordinates (Z up). Geometry uses metres, Y up. */
const VioletForest = (() => {
  const {Vector3, CatmullRomCurve3, BufferGeometry, Float32BufferAttribute} = THREE;
  const tau = 2 * Math.PI;
  const v = (x, y, z) => new Vector3(x, y, z);
  const polar = (angle, length, y = 0) => v(Math.cos(angle) * length, y, Math.sin(angle) * length);
  const mix = THREE.MathUtils.lerp;

  function seeded(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function terrainVertex(x, z) {
    return .29 * Math.sin(.31 * z + .22 * x) + .23 * Math.sin(x * .39 - z * .29)
      + .16 * Math.cos(x * .67 + z * .91) * (1 - Math.exp(-x * x / 14));
  }

  // Uses the exact triangulation drawn by the scene, so roots and terrain share a height field.
  function height(x, z) {
    const i = Math.floor(x), j = Math.floor(z), u = x - i, w = z - j;
    const a = terrainVertex(i, j), b = terrainVertex(i + 1, j);
    const c = terrainVertex(i, j + 1), d = terrainVertex(i + 1, j + 1);
    return u + w <= 1 ? a + u * (b - a) + w * (c - a)
      : d + (1 - u) * (c - d) + (1 - w) * (b - d);
  }

  function batch() {
    return {position: [], grain: [], motion: [], index: [], spans: []};
  }

  function vertex(batch, point, grain, motion) {
    batch.position.push(point.x, point.y, point.z);
    batch.grain.push(...grain);
    batch.motion.push(...motion);
  }

  function tube(out, {curve, radius, phase, kind, order = 0, parent = null}, steps, sides) {
    const first = out.position.length / 3;
    const start = out.index.length;
    const rings = [];
    let previousNormal = null, previousPoint = null, length = 0;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, center = curve(t);
      const tangent = curve(Math.min(t + .001, 1)).sub(curve(Math.max(t - .001, 0))).normalize();
      let axis = previousNormal ? previousNormal.clone() : v(0, 0, 1);
      axis.addScaledVector(tangent, -axis.dot(tangent));
      if (axis.lengthSq() < 1e-6) axis = v(1, 0, 0).addScaledVector(tangent, -tangent.x);
      axis.normalize();
      const binormal = tangent.clone().cross(axis);
      if (previousPoint) length += previousPoint.distanceTo(center);
      previousPoint = center;
      previousNormal = axis;
      rings.push(center);
      const ring = [];
      for (let k = 0; k < sides; k++) {
        const theta = tau * k / sides;
        const bark = Math.sin(theta * 3 + phase + t * 7.9) * .102
          + Math.cos(theta * 5 - t * 11.7 + phase) * .06
          + Math.sin(theta * 9 + t * 17.3) * .029;
        const r = radius(t) * (1 + bark);
        const point = center.clone().addScaledVector(axis, r * Math.cos(theta))
          .addScaledVector(binormal, r * Math.sin(theta));
        ring.push({point, r, theta});
      }
      const low = Math.min(...ring.map(({point}) => point.y));
      const high = Math.max(...ring.map(({point}) => point.y));
      for (const {point, r, theta} of ring) {
        if (kind === 'root') {
          const down = 1 - (point.y - low) / Math.max(.001, high - low);
          const floor = Math.min(height(point.x, point.z), height(center.x, center.z)) - .087;
          point.y -= Math.max(0, low - floor) * down ** 3;
        }
        const weight = kind === 'drape' ? t * t : kind === 'sling' ? Math.sin(Math.PI * t) ** 2 : 0;
        vertex(out, point, [Math.cos(theta) * r + phase, Math.sin(theta) * r, length],
          [weight, phase, kind === 'scar' && j === steps ? 2 : 0]);
      }
    }
    for (let j = 0; j < steps; j++) {
      for (let k = 0; k < sides; k++) {
        const a = first + j * sides + k;
        const b = first + j * sides + (k + 1) % sides;
        out.index.push(a, b, b + sides, a, b + sides, a + sides);
      }
    }
    for (let k = 1; k < sides - 1; k++) {
      const tip = first + steps * sides;
      out.index.push(first, first + k + 1, first + k, tip, tip + k, tip + k + 1);
    }
    const span = {kind, order, parent, first, steps, sides, start, end: out.index.length, rings, phase};
    out.spans.push(span);
    return span;
  }

  function spline(points) {
    const curve = new CatmullRomCurve3(points);
    return t => curve.getPoint(t);
  }

  function leaf(out, base, direction, length, width, phase, roll) {
    const axis = direction.clone().normalize();
    const flank = axis.clone().cross(v(.18, 1, .23)).normalize().applyAxisAngle(axis, roll);
    const normal = axis.clone().cross(flank);
    const first = out.position.length / 3;
    const outline = [[0,0],[.18,-.23],[.36,-.43],[.54,-.37],[.75,-.28],[1,0],
      [.79,.2],[.59,.42],[.39,.36],[.2,.21],[.48,0]];
    for (let j = 0; j < outline.length; j++) {
      const [u, w] = outline[j];
      const p = base.clone().addScaledVector(axis, u * length).addScaledVector(flank, w * width)
        .addScaledVector(normal, length * (j === 10 ? .12 : -.12 * u * u));
      vertex(out, p, [u, w, roll], [u * u, phase, 1]);
    }
    for (let j = 0; j < 10; j++) out.index.push(first + j, first + (j + 1) % 10, first + 10);
  }

  function generate(seed, donors) {
    const rng = seeded(seed);
    const grove = [];
    const leaves = batch(), vines = batch(), arch = batch();
    const positions = [[-5.7,1.2],[5.6,.1],[-8.5,9],[8.2,9.8],[-4.3,-7.3],
      [4.9,-7.8],[-7.7,-13],[8.7,-13.3],[-3.4,-18],[3.6,-20],[-11.8,-25],[10.3,-28]];

    function drape(parentBatch, parent, ring, side, phase, reach, thick, second) {
      const surface = (span, j, k) => v().fromArray(parentBatch.position, (span.first + j * span.sides + k) * 3);
      const socket = surface(parent, ring, side);
      const embed = socket.clone().addScaledVector(parent.rings[ring].clone().sub(socket).normalize(), .008);
      const finish = second ? surface(parent, second[0], second[1]) : null;
      const ground = height(socket.x, socket.z);
      const fall = Math.min(reach, socket.y - ground - .32);
      if (fall < .25) return;
      const curve = t => {
        if (finish) {
          const p = socket.clone().lerp(finish, t);
          p.y -= 4 * t * (1 - t) * fall;
          p.z += Math.sin(Math.PI * t) * .24;
          return p;
        }
        return embed.clone().add(v(
          (.21 * Math.sin(t * 7 + phase) + .38 * Math.cos(phase)) * t,
          -fall * t,
          (.16 * Math.cos(t * 8 + phase) + .27 * Math.sin(phase)) * t));
      };
      const span = tube(vines, {curve, radius: t => thick * (finish ? .85 + .15 * Math.cos(t * tau) : 1 - .8 * t),
        phase, kind: finish ? 'sling' : 'drape', parent}, finish ? 17 : 13, 6);
      span.socket = socket;
      span.endSocket = finish;
      span.parentBatch = parentBatch;
    }

    for (const [id, [x, z]] of positions.entries()) {
      const treeSeed = (seed + Math.imul(id + 1, 2654435761)) >>> 0;
      const random = seeded(treeSeed), angle = random() * tau;
      const donorId = Math.floor(random() * donors.length);
      const [, points, radii] = donors[donorId];
      const size = (id < 2 ? 1.4 : 1.09) * (.87 + .24 * random());
      const origin = v(x, height(x, z), z);
      const donorBase = points[0];
      const wood = batch();
      const donorPoints = points.map(([dx, dz, dy], j) => {
        const bend = polar(angle + .55 * j / 14, .52 * (j / 14) ** 2, 0);
        return v(dx - donorBase[0], dy, donorBase[1] - dz).multiplyScalar(size)
          .applyAxisAngle(v(0, 1, 0), angle).add(origin).add(bend);
      });
      donorPoints[0].y -= .38;
      const centerline = spline(donorPoints);
      const trunk = tube(wood, {curve: centerline, radius: t => {
        const n = t * (radii.length - 1), k = Math.floor(n);
        return size * mix(radii[k], radii[Math.min(k + 1, radii.length - 1)], n - k);
      }, phase: angle, kind: 'trunk'}, 42, 25);
      grove.push({id, seed: treeSeed, donorId, angle, wood, trunk});

      if (id < 2) {
        const start = trunk.rings[9], aim = id === 0 ? .68 : 2.51;
        const curve = spline([start, start.clone().add(polar(aim,.63,.25)),
          start.clone().add(polar(aim,1.22,.42))]);
        tube(wood,{curve,radius:t=>.29-.125*t,phase:angle,kind:'scar',parent:trunk},16,22);
      }

      for (let root = 0; root < 6; root++) {
        const theta = angle + root * tau / 6 + (random() - .5) * .49;
        const reach = size * (2 + random() * 2.2);
        const attachment = centerline(.11 + random() * .055);
        const direction = polar(theta, reach);
        const curl = polar(theta + Math.PI / 2, (.45 + random() * .3) * (root % 2 ? 1 : -1));
        const radius = t => size * (.56 * (1 - t) ** 1.45 + .017);
        const curve = t => {
          const p = attachment.clone().addScaledVector(direction, t).addScaledVector(curl, Math.sin(Math.PI * t));
          const surface = height(p.x, p.z);
          p.y = mix(surface + radius(t) * .16 - .06 * t ** 4, attachment.y, (1 - t) ** 9);
          return p;
        };
        tube(wood, {curve, radius, phase: theta, kind: 'root', parent: trunk}, 27, 13);
      }

      function branch(parent, ring, heading, length, rise, radius, order) {
        const p = parent.rings[ring].clone();
        const turn = (random() - .5) * 1.5;
        const tip = p.clone().add(polar(heading + turn * .4, length, rise));
        const curve = spline([p, p.clone().add(polar(heading, length * .34, rise * .52 + .24)),
          p.clone().add(polar(heading + turn, length * .69, rise * .78 - .17)), tip]);
        const phase = random() * tau;
        const limb = tube(wood, {curve, radius: t => radius * (.978 * (1 - t) ** 1.38 + .022),
          phase, kind: 'branch', order, parent}, [0,22,13,8][order], [0,13,9,6][order]);
        if (order === 1 && tip.y > 3) {
          for (let j = 4; j < limb.steps; j += 2 + Math.floor(random() * 2)) {
            drape(wood, limb, j, Math.floor(limb.sides * random()), random() * tau,
              .55 + random() * (id < 2 ? 4.9 : 3.1), .012 + .018 * random());
          }
          if (random() > .3) drape(wood, limb, 6, 4, phase, .9 + random() * .7, .025, [17, 3]);
        }
        if (order < 3) {
          for (let j = 0; j < (order === 1 ? 4 : 3); j++) {
            const segment = Math.round(limb.steps * (.35 + .16 * j));
            branch(limb, segment, heading + (j % 2 ? 1 : -1) * (.51 + random() * .84),
              length * (.37 + random() * .20), .26 + random() * .82, radius * (.31 + .05 * random()), order + 1);
          }
        } else {
          for (let i = 1; i <= 8; i++) {
            const t = i / 8;
            const a = heading + (i % 2 ? 1 : -1) * (1.15 + .53 * random());
            const direction = polar(a, 1, .11 + random() * .47);
            leaf(leaves, curve(t), direction, .18 + random() * .33, .11 + random() * .13,
              phase + i * .42, random() * 2.7);
          }
        }
        return limb;
      }

      for (let j = 0; j < 7; j++) {
        branch(trunk, 18 + j * 3, angle + j * 2.39996 + random() * .73,
          size * (2.5 + 2.2 * random() - .13 * j), size * (.65 + 2.5 * random()),
          size * (.43 - j * .036 + .10 * random()), 1);
      }
    }

    const left = grove[0].trunk.rings[19], right = grove[1].trunk.rings[20];
    const crest = 3.4 + rng() * .72;
    // Two offset, twisting boughs follow the same load-bearing span. The ends embed in the trunks.
    for (let strand = 0; strand < 2; strand++) {
      const phase = strand * Math.PI + rng() * .3;
      const curve = t => {
        const rise = Math.sin(Math.PI * t), theta = phase + t * tau * 1.28;
        return left.clone().lerp(right, t).add(v(0, rise * (crest + .34 * Math.sin(theta)),
          rise * (.92 * Math.cos(theta) - .44 * t)));
      };
      const beam = tube(arch, {curve, radius: t => .44 + (strand ? .08 : .19) * Math.cos(t * Math.PI / 2)
        + .12 * Math.sin(t * 8 + phase), phase, kind: 'arch', order: 1}, 57, 22);
      for (let j = 4; j < beam.steps - 3; j += 2) {
        const t = j / beam.steps;
        drape(arch, beam, j, Math.floor(rng() * beam.sides), rng() * tau,
          .7 + rng() * 3 + .9 * Math.abs(t - .5), .016 + .035 * rng());
      }
      drape(arch, beam, 19, 4, phase, 1.05, .032, [31, 7]);
      drape(arch, beam, 29, 2, phase + .8, 1.25, .03, [45, 8]);
    }
    return {grove, leaves, vines, arch};
  }

  function geometry(batch, compact) {
    const result = new BufferGeometry();
    result.setAttribute('position', new Float32BufferAttribute(batch.position, 3));
    if (compact) {
      // Half precision for path-local bark coordinates. Keep position, normals and animation exact.
      const grain = Uint16Array.from(batch.grain, THREE.DataUtils.toHalfFloat);
      result.setAttribute('grain', new THREE.Float16BufferAttribute(grain, 3));
    } else result.setAttribute('grain', new Float32BufferAttribute(batch.grain, 3));
    result.setAttribute('flow', new Float32BufferAttribute(batch.motion, 3));
    result.setIndex(batch.index);
    result.computeVertexNormals();
    return result;
  }

  function vineLod(batch, full) {
    const groups = new Map();
    for (const span of batch.spans) {
      const group = groups.get(span.parentBatch) ?? {near:[], far:[], bounds:new THREE.Box3()};
      groups.set(span.parentBatch, group);
      for (const center of span.rings) group.bounds.expandByPoint(center);
      for (let i = span.start; i < span.end; i++) group.near.push(batch.index[i]);
      for (let j = 0; j < span.steps; j += 2) {
        const next = Math.min(j + 2, span.steps);
        for (let k = 0; k < span.sides; k++) {
          const a = span.first + j * span.sides + k;
          const b = span.first + j * span.sides + (k + 1) % span.sides;
          const stride = (next - j) * span.sides;
          group.far.push(a, b, b + stride, a, b + stride, a + stride);
        }
      }
      const caps = span.end - 6 * (span.sides - 2);
      for (let i = caps; i < span.end; i++) group.far.push(batch.index[i]);
    }
    return [...groups.values()].map(group => {
      const buffer = new BufferGeometry();
      for (const [name, attribute] of Object.entries(full.attributes)) buffer.setAttribute(name, attribute);
      buffer.setIndex(group.near);
      const near = buffer.index;
      buffer.setIndex(group.far);
      const far = buffer.index;
      buffer.setIndex(near);
      buffer.boundingBox = group.bounds.expandByScalar(.25);
      buffer.boundingSphere = buffer.boundingBox.getBoundingSphere(new THREE.Sphere());
      return {buffer, near, far, bounds:buffer.boundingBox};
    });
  }

  return {generate, geometry, height, terrainVertex, vineLod};
})();
