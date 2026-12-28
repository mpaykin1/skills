// Discrete, two-sided triangle crossings. Contact labels are evidence, not exemptions.
export function auditSolCollisions(T, root, vegetation, anchors, phases) {
  const point = () => new T.Vector3();
  const meshBox = o => new T.Box3().setFromObject(o);
  const query = meshBox(vegetation).expandByScalar(.18);
  const solids = [];
  const parts = vegetation.children;
  function visible(o) {
    for (let p = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  }
  function triangles(o, time) {
    const {position, solWind} = o.geometry.attributes;
    const index = o.geometry.index;
    const vertex = i => {
      const out = point().fromBufferAttribute(position, i);
      if (solWind) {
        const weight = solWind.getX(i);
        const phase = solWind.getY(i);
        out.x += weight * (.019 * Math.sin(time * 1.17 + phase) + .009 * Math.sin(time * 2.03 + phase * 1.7));
        out.z += weight * .014 * Math.sin(time * .93 + phase + 1.1);
      }
      return out.applyMatrix4(o.matrixWorld);
    };
    const vertices = Array.from({length: position.count}, (_, i) => vertex(i));
    const result = [];
    for (let i = 0; i < (index?.count ?? position.count); i += 3) {
      const ids = [i, i + 1, i + 2].map(j => index ? index.getX(j) : j);
      const p = ids.map(j => vertices[j]);
      const box = new T.Box3().setFromPoints(p);
      if (box.intersectsBox(query)) result.push({ids, p, box, o, face:i / 3});
    }
    return result;
  }
  function makeTree(items) {
    if (!items.length) return null;
    const box = new T.Box3();
    for (const item of items) box.union(item.box);
    if (items.length < 12) return {box,items};
    const size = box.getSize(point());
    const axis = size.x >= size.y && size.x >= size.z ? 'x' : size.y >= size.z ? 'y' : 'z';
    items.sort((a,b) => a.box.min[axis] + a.box.max[axis] - b.box.min[axis] - b.box.max[axis]);
    const mid = items.length >> 1;
    return {box, left:makeTree(items.slice(0,mid)), right:makeTree(items.slice(mid))};
  }
  function visit(node, box, callback) {
    if (!node || !node.box.intersectsBox(box)) return;
    if (node.items) {
      for (const item of node.items) if (item.box.intersectsBox(box)) callback(item);
      return;
    }
    visit(node.left, box, callback);
    visit(node.right, box, callback);
  }
  const ray = new T.Ray();
  const dir = point();
  const hit = point();
  function crossing(a,b) {
    for (const [from,to] of [[a,b],[b,a]]) {
      for (let i = 0; i < 3; i++) {
        const start = from[i];
        const length = dir.subVectors(from[(i + 1) % 3], start).length();
        if (length < 1e-8) continue;
        ray.set(start, dir.divideScalar(length));
        if (ray.intersectTriangle(...to, false, hit) && start.distanceToSquared(hit) <= (length + 1e-7) ** 2) return true;
      }
    }
    return false;
  }
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.parent === vegetation || !visible(o) ||
        o.material?.transparent || o.material?.isShaderMaterial || o.userData.flexible ||
        !meshBox(o).intersectsBox(query)) return;
    solids.push(...triangles(o, 0));
  });
  const staticTree = makeTree(solids);
  const contacts = anchors.map(entry => ({...entry, position:point().fromArray(entry.point)}));
  return {staticTriangles:solids.length, phases:phases.map(time => {
    const moving = parts.flatMap(o => triangles(o, time));
    const organics = makeTree(moving.slice());
    const report = {time, organicTriangles:moving.length, testedPairs:0, nearGrowthAnchor:0,
      otherSolidCrossings:0, distinctOrganicCrossings:0, examples:[]};
    for (const triangle of moving) {
      visit(staticTree, triangle.box, solid => {
        report.testedPairs++;
        if (!crossing(triangle.p, solid.p)) return;
        const permitted = contacts.some(a => a.position.distanceToSquared(hit) < a.radius ** 2);
        if (permitted) report.nearGrowthAnchor++;
        else {
          report.otherSolidCrossings++;
          if (report.examples.length < 24) report.examples.push({
            kind:'solid', part:triangle.o.name, other:solid.o.name, point:hit.toArray()
          });
        }
      });
      visit(organics, triangle.box, other => {
        if (other.o.id < triangle.o.id || (other.o === triangle.o &&
            (other.face <= triangle.face || other.ids.some(id => triangle.ids.includes(id))))) return;
        report.testedPairs++;
        if (crossing(triangle.p, other.p)) report.distinctOrganicCrossings++;
      });
    }
    return report;
  }), limitations:['Discrete phases', 'Coplanar overlap and enclosed triangles are not measured',
    'Organic crossings include plant and moss joints', 'Instancing, flexible assets and water omitted',
    'Growth proximity alone does not establish an intentional attachment']};
}
