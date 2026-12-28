// Read the actual pre-batch triangles near a plant, including the cable fittings.
export function makeSolContactFit(T, root, excluded) {
  const solids = [];
  root.updateMatrixWorld(true);
  root.traverseVisible(mesh => {
    if (!mesh.isMesh || mesh.isInstancedMesh || mesh.userData.flexible ||
        mesh.material?.transparent || mesh.material?.isShaderMaterial ||
        excluded.has(mesh) || excluded.has(mesh.parent)) return;
    const bounds = new T.Box3().setFromObject(mesh);
    if (!bounds.isEmpty()) solids.push({mesh, bounds});
  });
  const ray = new T.Ray();
  const direction = new T.Vector3();
  const intersection = new T.Vector3();

  function triangleEdges(a, b) {
    for (let i = 0; i < 3; i++) {
      const origin = a[i];
      const length = direction.subVectors(a[(i + 1) % 3], origin).length();
      if (length < 1e-8) continue;
      ray.set(origin, direction.divideScalar(length));
      if (ray.intersectTriangle(...b, false, intersection) &&
          origin.distanceToSquared(intersection) <= (length + 1e-7) ** 2) return true;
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
          p.x += w * (.019 * Math.sin(time * 1.17 + phase) + .009 * Math.sin(time * 2.03 + phase * 1.7));
          p.z += w * .014 * Math.sin(time * .93 + phase + 1.1);
        }
        for (let face = 0; face < ix.count; face += 3) {
          const points = [vertices[ix.getX(face)], vertices[ix.getX(face + 1)], vertices[ix.getX(face + 2)]];
          box.setFromPoints(points);
          for (const solid of nearby) {
            if (!box.intersectsBox(solid.box)) continue;
            if (!triangleEdges(points, solid.vertices) && !triangleEdges(solid.vertices, points)) continue;
            if (solid.mesh === host && intersection.distanceToSquared(anchor) <= anchorRadius ** 2) continue;
            if (++conflicts >= limit) return conflicts;
          }
        }
      }
      return conflicts;
    };
  }
  return prepare;
}
