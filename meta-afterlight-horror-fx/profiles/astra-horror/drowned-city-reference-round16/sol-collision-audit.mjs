import { applySolWind, isSolPhysicalMesh } from './sol-contact-fit.mjs';

// Check rendered triangles. Only a part's own seating point or named joint can
// account for a crossing, and only within its physical attachment radius.
export function auditSolCollisions(T, root, vegetation, phases, waterLevel) {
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
        applySolWind(out,weight,phase,time);
      }
      return out.applyMatrix4(o.matrixWorld);
    };
    const vertices = Array.from({length: position.count}, (_, i) => vertex(i));
    const result = [];
    const sections = o.userData.solSections ?? [];
    let sectionIndex = 0;
    for (let i = 0; i < (index?.count ?? position.count); i += 3) {
      const ids = [i, i + 1, i + 2].map(j => index ? index.getX(j) : j);
      const p = ids.map(j => vertices[j]);
      const box = new T.Box3().setFromPoints(p);
      if (!box.intersectsBox(query)) continue;
      const face = i / 3;
      while (sectionIndex < sections.length - 1 && sections[sectionIndex].end <= face) sectionIndex++;
      result.push({ids, p, box, o, face, part:sections[sectionIndex]});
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
  const normalA = point();
  const normalB = point();
  const scratch = point();
  function coplanarArea(a,b,allowed) {
    normalA.subVectors(a[1],a[0]).cross(scratch.subVectors(a[2],a[0]));
    normalB.subVectors(b[1],b[0]).cross(scratch.subVectors(b[2],b[0]));
    if (normalA.lengthSq() < 1e-18 || normalB.lengthSq() < 1e-18) return false;
    normalA.normalize();
    normalB.normalize();
    if (Math.abs(normalA.dot(normalB)) < 1 - 1e-7 ||
        b.some(p => Math.abs(normalA.dot(scratch.subVectors(p,a[0]))) > 1e-7)) return false;
    let drop = 'x';
    if (Math.abs(normalA.y) > Math.abs(normalA[drop])) drop = 'y';
    if (Math.abs(normalA.z) > Math.abs(normalA[drop])) drop = 'z';
    const [x,y] = ['x','y','z'].filter(axis => axis !== drop);
    const orient = (p,q,r) => (q[x]-p[x])*(r[y]-p[y]) - (q[y]-p[y])*(r[x]-p[x]);
    const winding = Math.sign(orient(...b));
    let polygon = a;
    for (let i = 0; i < 3; i++) {
      const next = [];
      const u = b[i];
      const v = b[(i+1)%3];
      for (let j = 0; j < polygon.length; j++) {
        const p = polygon[j];
        const q = polygon[(j+1)%polygon.length];
        const dp = orient(u,v,p) * winding;
        const dq = orient(u,v,q) * winding;
        if (dp >= 0) next.push(p);
        if ((dp < 0) !== (dq < 0)) next.push(p.clone().lerp(q,dp/(dp-dq)));
      }
      polygon = next;
      if (polygon.length < 3) return false;
    }
    let area = 0;
    for (let i = 1; i+1 < polygon.length; i++) area += Math.abs(orient(polygon[0],polygon[i],polygon[i+1]))*.5;
    if (area <= 1e-12) return false;
    const outside = allowed ? polygon.find(p => !allowed(p)) : polygon[0];
    if (!outside) return false;
    hit.copy(outside);
    return true;
  }
  function crossing(a,b,allowed) {
    for (const [from,to] of [[a,b],[b,a]]) {
      for (let i = 0; i < 3; i++) {
        const start = from[i];
        const length = dir.subVectors(from[(i + 1) % 3], start).length();
        if (length < 1e-8) continue;
        ray.set(start, dir.divideScalar(length));
        if (ray.intersectTriangle(...to, false, hit) && start.distanceToSquared(hit) <= (length + 1e-7) ** 2 &&
            (!allowed || !allowed(hit))) return true;
      }
    }
    return coplanarArea(a,b,allowed);
  }
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!isSolPhysicalMesh(o) || o.parent === vegetation || !visible(o) || !meshBox(o).intersectsBox(query)) return;
    solids.push(...triangles(o, 0));
  });
  const staticTree = makeTree(solids);
  return {staticTriangles:solids.length, phases:phases.map(time => {
    const moving = parts.flatMap(o => triangles(o, time));
    const organics = makeTree(moving.slice());
    // The R16 water vertex shader's five wave amplitudes bound its vertical displacement.
    const waveEnvelopeM = .0039 + .0027 + .0019 + .0012 + .0008 * .70;
    const submerged = {minY:Infinity, entirelyBelow:0, shoreBand:0};
    const report = {time, organicTriangles:moving.length, testedPairs:0, nearGrowthAnchor:0,
      otherSolidCrossings:0, distinctOrganicCrossings:0, deliberateJointPairs:0, rawOrganicPairs:0, bySolid:{}, byOrganic:{}, organicExamples:[], examples:[]};
    for (const triangle of moving) {
      submerged.minY = Math.min(submerged.minY,triangle.box.min.y);
      if (triangle.box.max.y < waterLevel - waveEnvelopeM) submerged.entirelyBelow++;
      else if (triangle.box.min.y <= waterLevel + waveEnvelopeM) submerged.shoreBand++;
      const mount = triangle.part?.mount;
      const anchor = mount ? point().fromArray(mount.point) : null;
      visit(staticTree, triangle.box, solid => {
        report.testedPairs++;
        if (!crossing(triangle.p, solid.p)) return;
        if (mount && !crossing(triangle.p,solid.p,p => anchor.distanceToSquared(p) <= mount.radius ** 2)) {
          report.nearGrowthAnchor++;
          return;
        }
        report.otherSolidCrossings++;
        const label = triangle.o.name + ' / ' + solid.o.name;
        report.bySolid[label] = (report.bySolid[label] || 0) + 1;
        if (report.examples.length < 32) report.examples.push({
          kind:'solid', part:triangle.o.name, other:solid.o.name, point:hit.toArray(),partId:triangle.part?.id,mount:triangle.part?.mount,fitCrossings:triangle.part?.fitCrossings
        });
      });
      visit(organics, triangle.box, other => {
        if (other.o.id < triangle.o.id || (other.o === triangle.o &&
            (other.face <= triangle.face || other.ids.some(id => triangle.ids.includes(id))))) return;
        report.testedPairs++;
        if (!crossing(triangle.p,other.p)) return;
        report.rawOrganicPairs++;
        const a = triangle.part?.joint;
        const b = other.part?.joint;
        const joint = a && a.parent === other.part?.id ? a : b && b.parent === triangle.part?.id ? b : null;
        if (joint) {
          const attachment = applySolWind(point().fromArray(joint.point),joint.weight,joint.phase,time);
          if (!crossing(triangle.p,other.p,p => attachment.distanceToSquared(p) <= joint.radius ** 2)) {
            report.deliberateJointPairs++;
            return;
          }
        }
        report.distinctOrganicCrossings++;
        const label = triangle.o.name + ' / ' + other.o.name;
        report.byOrganic[label] = (report.byOrganic[label] || 0) + 1;
        if (report.organicExamples.length < 36) report.organicExamples.push({
          point:hit.toArray(),part:triangle.part,other:other.part,firstFace:triangle.face,secondFace:other.face
        });
      });
    }
    report.waterContact = {level:waterLevel,waveEnvelopeM,...submerged};
    return report;
  }), limitations:['Discrete and intermediate sampled phases', 'Uncrossed triangles entirely inside closed solids are not measured',
    'Instanced or flexible assets are outside the solid BVH; water is reported as a wave-height envelope',
    'Seating on one of several surfaces near a mounting point requires manual confirmation']};
}
