import { rng } from './surface-forge.mjs';
import { makeSolContactFit } from './sol-contact-fit.mjs';
import { auditSolCollisions } from './sol-collision-audit.mjs';

export function installSolVegetation(T, root, { water, kiosk, timber, stones, paving, mergeGeometries }) {
  const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const random = rng(831792);
  const ray = new T.Raycaster();
  const vegetation = new T.Group();
  vegetation.name = 'SOL-A02 rooted organics';
  const legacy = root.children.filter(o => o.name.startsWith('rooted hanging ivy cluster'));
  const piers = root.children.filter(o => /^(arcade pier |near floodgate right eroded stone pier)/.test(o.name));
  const arches = root.children.filter(o => o.name.startsWith('open stone arcade bay'));
  const trusses = root.children.filter(o => o.name.startsWith('riveted steel roof truss'));
  const level = water.position.y;
  const enableRust = { value: 1 };
  const windTime = { value: 0 };
  const zones = [];
  const motionSamples = [];
  const parts = { stems: [], leaves: [], moss: [] };
  const prepareContactFit = makeSolContactFit(T, root, new Set([...legacy,water]));
  const windPhases = [0, 1.15, 1.6, 2.05, 2.5, 2.95];
  const fitReceipt = {movedVines:0, adjustedMossBlades:0, adjustedRoots:0};
  const fittedPoint = v();
  const vineMounts = [];
  const growthMounts = [];

  function moveGeometry(geometry, transform) {
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      fittedPoint.fromBufferAttribute(positions, i);
      transform(fittedPoint);
      positions.setXYZ(i, fittedPoint.x, fittedPoint.y, fittedPoint.z);
    }
    geometry.computeVertexNormals();
  }
  const materials = {
    stems: new T.MeshStandardMaterial({color: 0x493d2a, roughness: .89}),
    leaves: new T.MeshStandardMaterial({vertexColors: true, roughness: .76, side: T.DoubleSide}),
    moss: new T.MeshStandardMaterial({vertexColors: true, roughness: .94, side: T.DoubleSide})
  };
  for (const [role, material] of Object.entries(materials)) material.name = 'SOL ' + role;
  function cast(origin, direction, candidates, far) {
    ray.set(origin, direction);
    ray.far = far;
    return ray.intersectObjects(candidates, false)[0];
  }
  function meshes(owner, match = () => true) {
    const list = [];
    owner.traverse(o => {
      if (o.isMesh && o.visible && !o.material?.transparent && match(o)) list.push(o);
    });
    return list;
  }
  function normal(hit) {
    return hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(hit.object.matrixWorld));
  }
  function attributes(geometry, role, weight, phase, colour) {
    const count = geometry.attributes.position.count;
    const wind = new Float32Array(count * 2);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      wind.set([weight(i), phase], i * 2);
      if (colour) colors.set(colour(i).toArray(), i * 3);
    }
    geometry.setAttribute('solWind', new T.BufferAttribute(wind, 2));
    if (colour) geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts[role].push(geometry);
  }
  function stem(points, startRadius, endRadius, weight, phase, shoulder = 0) {
    const curve = new T.CatmullRomCurve3(points);
    const rings = (points.length - 1) * 3;
    const sides = 6;
    const positions = [];
    const indices = [];
    const frames = curve.computeFrenetFrames(rings, false);
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      const center = curve.getPointAt(t);
      const radius = T.MathUtils.lerp(startRadius, endRadius, t) + shoulder * Math.sin(Math.PI * t);
      for (let j = 0; j < sides; j++) {
        const angle = Math.PI * 2 * j / sides;
        positions.push(...center.clone().addScaledVector(frames.normals[i], radius * Math.cos(angle))
          .addScaledVector(frames.binormals[i], radius * Math.sin(angle)).toArray());
        if (i === 0) continue;
        const a = (i - 1) * sides + j;
        const b = (i - 1) * sides + (j + 1) % sides;
        indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
    for (let j = 1; j < sides - 1; j++) indices.push(0, j + 1, j, rings * sides, rings * sides + j, rings * sides + j + 1);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    attributes(geometry, 'stems', i => weight(Math.floor(i / sides) / rings), phase);
    return curve;
  }
  function leaf(base, direction, length, narrow, weight, phase, age, role = 'leaves') {
    const axis = direction.clone().normalize();
    const across = v(axis.z, .25, -axis.x).cross(axis).normalize();
    const crown = axis.clone().cross(across).normalize();
    const verts = [];
    const indices = [];
    for (let row = 0; row <= 6; row++) {
      const t = row / 6;
      const width = (.012 + Math.pow(Math.sin(t * Math.PI), narrow ? 1.7 : .85)) * length * (narrow ? .14 : .31);
      const center = base.clone().addScaledVector(axis, length * t).addScaledVector(crown, length * .18 * t * t);
      for (let lane = -1; lane <= 1; lane++) {
        verts.push(...center.clone().addScaledVector(across, lane * width)
          .addScaledVector(crown, (1 - Math.abs(lane)) * width * .26).toArray());
      }
      if (row) for (let lane = 0; lane < 2; lane++) {
        const a = (row - 1) * 3 + lane;
        indices.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const color = new T.Color().setHSL(.16 + age * .12, .28 + age * .25, .16 + age * .13);
    attributes(geometry, role, i => weight * (1 + i * .006), phase, i =>
      color.clone().multiplyScalar(i % 3 === 1 ? 1.16 : .76 + .23 * random()));
    return geometry;
  }

  function hanging(hit, span, spread, side, label) {
    const start = hit.point;
    const beforeStems = parts.stems.length;
    const beforeLeaves = parts.leaves.length;
    const n = normal(hit);
    const phase = random() * Math.PI * 2;
    const weight = t => Math.max(0, t - .1) ** 2 * span;
    const points = [start.clone().addScaledVector(n, -.008), start.clone().addScaledVector(n, .04)];
    for (let i = 1; i <= 9; i++) {
      const t = i / 9;
      points.push(start.clone().addScaledVector(n, .055 + .13 * t).add(v(
        side * (.10 * t + .045 * Math.sin(t * 12) * t),
        -span * t,
        spread * t + .12 * Math.sin(t * 6 + phase) * t
      )));
    }
    const main = stem(points, .010 + random() * .008, .003, weight, phase);
    const branches = 3 + Math.floor(random() * 5);
    for (let i = 0; i < branches; i++) {
      const t = .17 + (i + random() * .5) * .71 / branches;
      const node = main.getPointAt(t);
      const sign = i % 2 ? -1 : 1;
      const len = span * (.09 + random() * .11);
      const tip = node.clone().add(v(side * len * .22, -.66 * len, len * sign));
      const fork = stem([node, node.clone().lerp(tip, .42).add(v(side * .035, .05, 0)), tip],
        .005, .0017, a => weight(t) + a * len * .5, phase);
      for (let j = 1; j <= 4; j++) {
        const a = j / 4.5;
        leaf(fork.getPointAt(a), v(side * (.3 + random()), -.35 + random() * .5, sign * (.4 + random())),
          .048 + random() * .11, i % 3 === 0, weight(t) + a * len * .5, phase, random());
      }
    }
    const plant = [...parts.stems.slice(beforeStems), ...parts.leaves.slice(beforeLeaves)];
    const box = new T.Box3();
    for (const geometry of plant) {
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox);
    }
    const count = prepareContactFit(box.expandByScalar(.49));
    let anchor = hit;
    let delta = v();
    let best = Infinity;
    const supports = meshes(hit.object.parent, o => /arch lip|voussoir|lower curved chord/.test(o.name));
    for (const [dx,dz] of [[0,0],[0,.10],[0,-.10],[.10,0],[-.10,0],[.18,.10],[-.18,-.10],[0,.23],[0,-.23],[.21,.19],[-.21,-.19],[.23,-.08],[-.23,.08]]) {
      const candidate = dx || dz ? cast(start.clone().add(v(dx,-.42,dz)), v(0,1,0), supports, .84) : hit;
      if (!candidate || normal(candidate).dot(n) < .85) continue;
      const sharedSeat = vineMounts.some(point => point.distanceToSquared(candidate.point) < .105 ** 2);
      const shift = candidate.point.clone().sub(start);
      const transform = p => p.add(shift);
      let conflicts = sharedSeat ? 500 : 0;
      for (const geometry of plant) {
        conflicts += count(geometry, transform, candidate.object, candidate.point, .028, windPhases, best - conflicts);
        if (conflicts >= best) break;
      }
      if (conflicts < best) {
        best = conflicts;
        anchor = candidate;
        delta = shift;
      }
      if (best === 0) break;
    }
    if (delta.lengthSq() > 0) {
      for (const geometry of plant) moveGeometry(geometry, p => p.add(delta));
      fitReceipt.movedVines++;
    }
    vineMounts.push(anchor.point.clone());
    motionSamples.push({ point: main.getPointAt(1).add(delta).toArray(), weight: weight(1), phase });
    return {label, owner: anchor.object.parent.name, face: anchor.faceIndex, point: anchor.point.toArray(),
      span, branches, fitCrossings:best};
  }

  root.updateMatrixWorld(true);
  for (let i = 0; i < legacy.length; i++) {
    const old = legacy[i];
    const nearest = list => list.slice().sort((a, b) => Math.abs(a.position.z - old.position.z) - Math.abs(b.position.z - old.position.z))[0];
    let hits = [];
    if (old.position.x < 0) {
      const arch = nearest(arches);
      const candidates = meshes(arch, o => /arch lip|voussoir/.test(o.name));
      for (const offset of [-.37, -.04, .32]) {
        const z = T.MathUtils.lerp(old.position.z, arch.position.z, .65) + offset;
        const hit = cast(v(arch.position.x + .29, 4.3, z), v(0, 1, 0), candidates, 5);
        if (hit) hits.push(hit);
      }
    } else {
      const candidates = trusses.flatMap(truss => meshes(truss, o => o.name === 'lower curved chord'));
      const chords = candidates.filter(o => o.position.x > 5.4 && o.position.x < 6.5)
        .sort((a, b) => Math.abs(a.position.z - old.position.z) - Math.abs(b.position.z - old.position.z));
      // The outer chord crosses the solid canopy column. Root on the adjacent inboard span.
      for (const chord of chords.slice(0, 2)) {
        const hit = cast(v(chord.position.x, 6.7, chord.position.z), v(0, 1, 0), [chord], 4);
        if (hit) hits.push(hit);
      }
    }
    const mounts = hits.map((hit, j) => hanging(hit, (.8 + random() * 1.35) * (i === 1 ? 1.36 : 1),
      (j - 1) * .20, old.position.x < 0 ? 1 : -1, old.name));
    zones.push({name: old.name, mounts});
  }

  function fitContact(geometry, count, support, minimumScale, lift, counter, neighboringSurface) {
    const anchor = support.point;
    const n = normal(support);
    const identity = p => p;
    let best = count(geometry, identity, support.object, anchor, .007);
    let transform = identity;
    let selected = support;
    if (best) for (const [dx,dy] of [[0,0],[0,.014],[0,-.014],[.015,0],[-.015,0],[.028,.016],[-.028,.016],[.037,-.025],[-.037,-.025],[.049,.032],[-.049,.032],[.068,.048],[-.068,.048],[0,-.066],[0,.066]]) {
      const seat = dx || dy ? neighboringSurface(anchor, dx,dy) : support;
      if (!seat || normal(seat).dot(n) < .82) continue;
      const outwardNormal = normal(seat);
      const align = new T.Quaternion().setFromUnitVectors(n, outwardNormal);
      for (const [scale, outward, angle = 0] of [[1,.35],[1,.7],[1,1],[minimumScale,1],
          [1,.5,.9],[1,.5,-.9],[1,.6,Math.PI]]) {
        const candidate = p => {
          const distance = p.distanceTo(anchor);
          return p.sub(anchor).multiplyScalar(scale).applyQuaternion(align).applyAxisAngle(outwardNormal,angle).add(seat.point)
            .addScaledVector(outwardNormal, Math.min(1, distance / .018) * lift * outward);
        };
        const crossings = count(geometry, candidate, seat.object, seat.point, .007, [0], best);
        if (crossings < best) {
          best = crossings;
          transform = candidate;
          selected = seat;
        }
        if (!best) break;
      }
      if (!best) break;
    }
    if (transform !== identity) {
      moveGeometry(geometry, transform);
      fitReceipt[counter]++;
    }
    growthMounts.push({point:selected.point.toArray(),radius:.007});
  }

  const sampled = [];
  function growth(owner, origin, outward, width, height, count, stone) {
    const targets = meshes(owner);
    const sideways = v(outward.z, 0, -outward.x);
    const zone = {name: owner.name, moss: 0, roots: 0, candidates: 0};
    for (let i = 0; i < count; i++) {
      const x = (random() - .5) * width;
      const y = random() ** 1.65 * height;
      const from = origin.clone().addScaledVector(sideways, x).add(v(0, y, 0));
      const inward = outward.clone().negate();
      const hit = cast(from, inward, targets, 2);
      if (!hit || hit.point.y < level - .02) continue;
      const n = normal(hit);
      if (n.dot(outward) < .35) continue;
      const edge = cast(from.clone().add(v(0, .038, 0)), inward, targets, 2);
      const recess = edge ? T.MathUtils.clamp((hit.distance - edge.distance) / .036, 0, 1) : 0;
      const canopy = cast(hit.point.clone().addScaledVector(n, .01), v(0, 1, 0), targets, .7);
      const shade = canopy ? 1 : .48 + .18 * (1 - n.y);
      const moisture = Math.exp(-Math.max(0, hit.point.y - level) / (stone ? .57 : .24));
      const age = stone && /chipped|ashlar|pier|stone|near submerged/.test(hit.object.name || owner.name) ? .91 : .64;
      const p = hit.point;
      const patch = .55 + .45 * Math.sin(p.x * 9 + p.z * 5) * Math.cos(p.y * 17 - p.z * 7);
      const score = moisture * shade * age * patch * (.18 + .82 * recess);
      zone.candidates++;
      const accepted = score > .035 && random() < Math.min(.9, score * 3.2);
      sampled.push({zone: owner.name, point: p.toArray(), recess, moisture, shade, age, score, accepted});
      if (!accepted) continue;
      zone.moss++;
      const countContacts = prepareContactFit(new T.Box3().setFromCenterAndSize(p, v(.50,.50,.50)));
      const neighboringSurface = (anchor, dx,dy) =>
        cast(anchor.clone().addScaledVector(sideways,dx).add(v(0,dy,0))
          .addScaledVector(outward,.075), inward, targets, .125);
      for (let j = 0; j < 7; j++) {
        const angle = (j + random() * .48) * Math.PI * 2 / 7;
        const tangent = sideways.clone().multiplyScalar(Math.cos(angle)).add(v(0, Math.sin(angle), 0));
        const base = p.clone().addScaledVector(tangent, .0035);
        const foothold = cast(base.addScaledVector(n, .036), n.clone().negate(), targets, .056);
        const support = foothold ?? hit;
        const hostNormal = normal(support);
        const tipDirection = hostNormal.clone().addScaledVector(tangent,.3 + random());
        const basePoint = support.point.clone().addScaledVector(hostNormal,.0015);
        const size = .009 + random() * .026;
        const geometry = leaf(basePoint, tipDirection, size, true, 0, 0, age * (.5 + random() * .42), 'moss');
        fitContact(geometry, countContacts, support, .75, size * .55, 'adjustedMossBlades', neighboringSurface);
      }
      if (zone.roots < 5 && recess > .28 && random() < .35) {
        const anchor = p.clone().addScaledVector(n, -.0008);
        const tip = p.clone().addScaledVector(sideways, .018 + random() * .075).add(v(0, -.04 - random() * .085, 0))
          .addScaledVector(n, .011);
        stem([anchor, p.clone().addScaledVector(n, .022), tip], .00125, .0009, () => 0, 0, .00145);
        const geometry = parts.stems.at(-1);
        fitContact(geometry, countContacts, hit, .74, .07, 'adjustedRoots', neighboringSurface);
        zone.roots++;
      }
    }
    zones.push(zone);
  }
  for (const pier of piers) {
    const right = pier.position.x > 0;
    growth(pier, pier.position.clone().add(v(right ? -1.15 : 1.14, level - .018, 0)),
      v(right ? -1 : 1, 0, 0), 1.34, 1.24, 215, true);
  }
  for (const axis of [v(1, 0, 0), v(0, 0, 1)]) {
    growth(kiosk, kiosk.position.clone().addScaledVector(axis, 1.62).add(v(0, level, 0)),
      axis, 1.04, .39, 150, false);
  }
  growth(stones, v(-2.6, level - .01, 5.53), v(1, 0, 0), 1.8, .55, 150, true);

  for (const [role, geometries] of Object.entries(parts)) {
    if (!geometries.length) continue;
    const material = materials[role];
    material.onBeforeCompile = shader => {
      shader.uniforms.solTime = windTime;
      shader.vertexShader = 'attribute vec2 solWind; uniform float solTime;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', `#include <begin_vertex>
        transformed.x += solWind.x * (.019*sin(solTime*1.17+solWind.y) + .009*sin(solTime*2.03+solWind.y*1.7));
        transformed.z += solWind.x * .014*sin(solTime*.93+solWind.y+1.1);`);
    };
    material.customProgramCacheKey = () => 'sol-organic-wind-v1';
    const geometry = mergeGeometries(geometries);
    const mesh = new T.Mesh(geometry, material);
    mesh.name = material.name;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    vegetation.add(mesh);
    geometries.forEach(g => g.dispose());
  }
  vegetation.visible = false;
  root.add(vegetation);

  const sources = [];
  const rails = root.getObjectByName('curved embedded twin tram rails');
  const shoes = meshes(rails, o => /corroded (rail shoe|fastening chair)/.test(o.name));
  const sampledShoes = shoes.filter(o => o.position.z > -6 && o.position.z < 8)
    .filter((_, i) => i % 3 === 0).slice(0, 14);
  for (const shoe of sampledShoes) {
    const box = new T.Box3().setFromObject(shoe, true);
    const center = box.getCenter(v());
    const edge = v(box.max.x - .025, box.max.y + .04, center.z);
    const metal = cast(edge, v(0, -1, 0), [shoe], .12);
    if (!metal) continue;
    const receiver = cast(v(box.max.x + .014, metal.point.y + .01, metal.point.z), v(0, -1, 0), paving, .32);
    if (receiver) sources.push({metal: shoe.name, receiver: receiver.object.name, face: receiver.faceIndex,
      source: metal.point.toArray(), point: receiver.point.toArray()});
  }
  const woodMaterials = new Set([
    ...meshes(timber),
    ...meshes(rails, o => o.name === 'actual partly buried irregular timber sleeper'),
    ...meshes(kiosk, o => o.material?.name === 'kiosk-oak')
  ].map(mesh => mesh.material));
  const stoneOwners = new Set([...piers, stones]);
  const pavingMeshes = new Set(paving);
  const receivers = new Map();
  const variants = new Map();

  function coat(object, mode) {
    const original = object.material;
    if (!original?.isMeshStandardMaterial || original.transparent) return;
    if (!variants.has(original)) variants.set(original, new Map());
    const options = variants.get(original);
    if (!options.has(mode)) {
      const material = original.clone();
      const masked = mode === 'masked-stone';
      const wood = mode === 'wood';
      const rust = mode === 'stone-runoff';
      const streaks = rust ? sources.map(s => {
        const [x, y, z] = s.point.map(n => n.toFixed(5));
        return `d = solWorld - vec3(${x},${y},${z});
          stain = max(stain, exp(-abs(d.x)*6.2-abs(d.z+sin(d.x*18.)*.018)*17.-abs(d.y)*9.) * (0.6+0.4*grain));`;
      }).join('\n') : '';
      material.customProgramCacheKey = () => original.customProgramCacheKey() + '/sol-contact-' + mode;
      material.onBeforeCompile = function(shader, renderer) {
        original.onBeforeCompile.call(this, shader, renderer);
        shader.uniforms.solRust = enableRust;
        shader.uniforms.solLevel = {value: level};
        if (masked) {
          shader.vertexShader = 'attribute float solContact; varying float vSolContact;\n' +
            shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSolContact=solContact;');
          shader.fragmentShader = 'varying float vSolContact;\n' + shader.fragmentShader;
        }
        shader.fragmentShader = 'uniform float solRust, solLevel;\n' +
          shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          if (${masked ? 'vSolContact > .5' : 'true'}) {
            vec3 solWorld = vMetaFogWorld;
            float grain = .5 + .5*sin(solWorld.x*59.0+sin(solWorld.z*71.0)+solWorld.y*113.);
            float h = solWorld.y-solLevel + (grain-.5)*.052;
            float soaked = 1.0-smoothstep(-.012,${wood ? '.34' : '.21'},h);
            vec3 d;
            float stain = 0.0;
            ${streaks}
            diffuseColor.rgb *= (1.0-soaked*${wood ? '.47' : '.32'});
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19,.061,.023), stain*solRust*.64);
            roughnessFactor *= (1.0-soaked*.28);
          }`);
      };
      options.set(mode, material);
    }
    receivers.set(object, {original, coating: options.get(mode)});
  }

  function bindReceivers(cityBatchMeta) {
    // Original material identities, geometry, and draw order are retained throughout R16 batching.
    root.traverseVisible(object => {
      if (!object.isMesh) return;
      if (pavingMeshes.has(object)) return coat(object, 'stone-runoff');
      if (woodMaterials.has(object.material)) return coat(object, 'wood');
      const spans = cityBatchMeta.get(object);
      if (spans) {
        const selected = spans.filter(span => stoneOwners.has(span.owner));
        if (!selected.length) return;
        if (selected.length === spans.length) return coat(object, 'stone');
        const geometry = object.geometry;
        const mask = new Uint8Array(geometry.attributes.position.count);
        for (const {start, end} of selected) {
          for (let corner = start * 3; corner < end * 3; corner++) {
            mask[geometry.index ? geometry.index.getX(corner) : corner] = 1;
          }
        }
        geometry.setAttribute('solContact', new T.BufferAttribute(mask, 1));
        return coat(object, 'masked-stone');
      }
      for (let owner = object.parent; owner; owner = owner.parent) {
        if (stoneOwners.has(owner)) return coat(object, 'stone');
      }
    });
  }

  function set(enabled) {
    vegetation.visible = enabled;
    for (const old of legacy) old.visible = !enabled;
    for (const [mesh, {original, coating}] of receivers) mesh.material = enabled ? coating : original;
  }
  function syncMaterials() {
    for (const [original, options] of variants) {
      for (const coating of options.values()) {
        coating.copy(original);
        coating.needsUpdate = true;
      }
    }
  }
  return {
    set, bindReceivers, syncMaterials,
    originalMaterial(mesh) { return receivers.get(mesh)?.original ?? mesh.material; },
    update(time) { windTime.value = time; },
    rust(enabled) { enableRust.value = enabled ? 1 : 0; },
    audit(phases) {
      const fixed = zones.flatMap(z => z.mounts ?? []).map(m => ({point:m.point,radius:.028}));
      return auditSolCollisions(T, root, vegetation, [...fixed, ...growthMounts], phases);
    },
    probe() {
      return {zones, sources, fitReceipt, receivers: receivers.size, factors: sampled, motionSamples, level,
        enabled: vegetation.visible, triangles: vegetation.children.reduce((n, o) => n + o.geometry.index.count / 3, 0)};
    }
  };
}
