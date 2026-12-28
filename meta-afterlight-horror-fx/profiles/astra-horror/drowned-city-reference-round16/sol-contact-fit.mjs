export function isSolPhysicalMesh(mesh) {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  return mesh.isMesh && !mesh.isInstancedMesh && !mesh.userData.flexible && materials.some(material =>
    material && !material.isShaderMaterial &&
    (!material.transparent || /glass|glazing|glazed pane/i.test(material.name)));
}

// Read the actual pre-batch triangles near a plant, including glass and the cable fittings.
export function makeSolContactFit(T, root, excluded) {
  const solids = [];
  root.updateMatrixWorld(true);
  root.traverseVisible(mesh => {
    if (!isSolPhysicalMesh(mesh) || excluded.has(mesh) || excluded.has(mesh.parent)) return;
    const bounds = new T.Box3().setFromObject(mesh);
    if (!bounds.isEmpty()) solids.push({mesh, bounds});
  });
  const ray = new T.Ray();
  const direction = new T.Vector3();
  const intersection = new T.Vector3();

  function triangleEdges(a, b, anchor, allowedRadius) {
    for (let i = 0; i < 3; i++) {
      const origin = a[i];
      const length = direction.subVectors(a[(i + 1) % 3], origin).length();
      if (length < 1e-8) continue;
      ray.set(origin, direction.divideScalar(length));
      if (ray.intersectTriangle(...b, false, intersection) &&
          origin.distanceToSquared(intersection) <= (length + 1e-7) ** 2 &&
          (!anchor || anchor.distanceToSquared(intersection) > allowedRadius ** 2)) return true;
    }
    return false;
  }

  function prepare(box) {
    const nearby = [];
    for (const {mesh, bounds} of solids) {
      if (!bounds.intersectsBox(box)) continue;
      const {position} = mesh.geometry.attributes;
      const ix = mesh.geometry.index;
      const a = new T.Vector3();
      const b = new T.Vector3();
      const c = new T.Vector3();
      for (let i = 0; i + 2 < (ix?.count ?? position.count); i += 3) {
        a.fromBufferAttribute(position, ix ? ix.getX(i) : i).applyMatrix4(mesh.matrixWorld);
        b.fromBufferAttribute(position, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(mesh.matrixWorld);
        c.fromBufferAttribute(position, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(mesh.matrixWorld);
        const triangleBox = new T.Box3().setFromPoints([a,b,c]);
        if (triangleBox.intersectsBox(box)) {
          nearby.push({mesh, vertices:[a.clone(),b.clone(),c.clone()], box:triangleBox});
        }
      }
    }

    return function count(geometry, transform, host, anchor, anchorRadius, times = [0], limit = Infinity) {
      const {position,solWind} = geometry.attributes;
      const ix = geometry.index;
      const box = new T.Box3();
      const vertices = Array.from({length:position.count}, () => new T.Vector3());
      let conflicts = 0;
      for (const time of times) {
        for (let i = 0; i < vertices.length; i++) {
          const p = vertices[i].fromBufferAttribute(position, i);
          transform(p);
          const w = solWind.getX(i);
          const phase = solWind.getY(i);
          applySolWind(p, w, phase, time);
        }
        for (let face = 0; face < ix.count; face += 3) {
          const points = [vertices[ix.getX(face)], vertices[ix.getX(face + 1)], vertices[ix.getX(face + 2)]];
          box.setFromPoints(points);
          for (const solid of nearby) {
            if (!box.intersectsBox(solid.box)) continue;
            const seat = solid.mesh === host ? anchor : null;
            if (!triangleEdges(points, solid.vertices, seat, anchorRadius) &&
                !triangleEdges(solid.vertices, points, seat, anchorRadius)) continue;
            if (++conflicts >= limit) return conflicts;
          }
        }
      }
      return conflicts;
    };
  }
  return prepare;
}

// Track the occupied volume of each plant part as it is fitted. The cell index
// keeps the many small static moss blades out of unrelated vine queries.
export function makeSolOrganicFit(T) {
  const cells = new Map();
  const cellSize = .18;
  const ray = new T.Ray();
  const hit = new T.Vector3();
  const direction = new T.Vector3();

  function visitCells(box, visit) {
    const min = box.min.clone().divideScalar(cellSize).floor();
    const max = box.max.clone().divideScalar(cellSize).floor();
    for (let x = min.x; x <= max.x; x++) {
      for (let y = min.y; y <= max.y; y++) {
        for (let z = min.z; z <= max.z; z++) visit(x + ',' + y + ',' + z);
      }
    }
  }

  function edges(from, to, joint, radius) {
    for (let i = 0; i < 3; i++) {
      const start = from[i];
      const length = direction.subVectors(from[(i + 1) % 3], start).length();
      if (length < 1e-8) continue;
      ray.set(start, direction.divideScalar(length));
      if (ray.intersectTriangle(...to, false, hit) && start.distanceToSquared(hit) <= (length + 1e-7) ** 2 &&
          (!joint || joint.distanceToSquared(hit) > radius * radius)) return true;
    }
    return false;
  }

  function positions(geometry, transform, time, output) {
    const {position, solWind} = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const p = (output[i] ??= new T.Vector3()).fromBufferAttribute(position, i);
      transform(p);
      applySolWind(p, solWind.getX(i), solWind.getY(i), time);
    }
    return output;
  }

  const identity = p => p;
  const indices = geometry => Array.from(geometry.index.array);

  function register(geometry) {
    geometry.computeBoundingBox();
    const wind = geometry.attributes.solWind;
    let maxWeight = 0;
    for (let i = 0; i < wind.count; i++) maxWeight = Math.max(maxWeight, Math.abs(wind.getX(i)));
    const box = geometry.boundingBox.clone().expandByScalar(maxWeight * .032);
    const record = {geometry, box, index:indices(geometry), vertices:new Map(), moving:maxWeight > 0};
    visitCells(box, key => {
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(record);
    });
  }

  function prepare(box) {
    const selected = new Set();
    visitCells(box, key => {
      for (const record of cells.get(key) ?? []) if (box.intersectsBox(record.box)) selected.add(record);
    });
    const nearby = [...selected];
    const a = [];
    const boundsA = new T.Box3();
    const boundsB = new T.Box3();
    const joint = new T.Vector3();
    const vertices = [];
    return function count(geometry, transform, times, limit = Infinity, attachment = null) {
      if (!nearby.length) return 0;
      let crossings = 0;
      const index = geometry.index.array;
      for (const time of times) {
        positions(geometry, transform, time, vertices);
        for (let i = 0; i < index.length; i += 3) {
          for (let j = 0; j < 3; j++) a[j] = vertices[index[i + j]];
          boundsA.setFromPoints(a);
          for (const record of nearby) {
            if (!record.box.intersectsBox(boundsA)) continue;
            const key = record.moving ? time : 0;
            if (!record.vertices.has(key)) record.vertices.set(key, positions(record.geometry, identity, key, []));
            const other = record.vertices.get(key);
            const isJoint = attachment?.parent === record.geometry;
            if (isJoint) {
              joint.copy(attachment.point);
              applySolWind(joint, attachment.weight, attachment.phase, time);
            }
            for (let j = 0; j < record.index.length; j += 3) {
              const b = [other[record.index[j]], other[record.index[j+1]], other[record.index[j+2]]];
              if (!boundsB.setFromPoints(b).intersectsBox(boundsA)) continue;
              if (!edges(a,b,isJoint ? joint : null,attachment?.radius) &&
                  !edges(b,a,isJoint ? joint : null,attachment?.radius)) continue;
              if (++crossings >= limit) return crossings;
            }
          }
        }
      }
      return crossings;
    };
  }

  return {register,prepare};
}

export function applySolWind(point, weight, phase, time) {
  point.x += weight * (.019 * Math.sin(time * 1.17 + phase) + .009 * Math.sin(time * 2.03 + phase * 1.7));
  point.z += weight * .014 * Math.sin(time * .93 + phase + 1.1);
  return point;
}
