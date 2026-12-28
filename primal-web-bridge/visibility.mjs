// Original Three.js-compatible adapter, no native Primal code copied.
export function updateVisibility(entries, camera, frustum, viewportHeight) {
  const p = camera.projectionMatrix.elements;
  const v = camera.matrixWorldInverse.elements;
  for (const e of entries) {
    const s = e.worldSphere;
    const c = s.center;
    const depth = -(v[2]*c.x+v[6]*c.y+v[10]*c.z+v[14]);
    const visible = frustum.intersectsSphere(s);
    const pixels = camera.isOrthographicCamera
      ? s.radius * Math.abs(p[5]) * viewportHeight
      : s.radius * Math.abs(p[5]) * viewportHeight / Math.max(camera.near,depth-s.radius);
    let level = Math.min(e.level ?? 0,e.meshes.length-1);
    if (visible) {
      while(level < e.meshes.length-1 && pixels < e.thresholds[level]*0.85) level++;
      while(level > 0 && pixels > e.thresholds[level-1]*1.15) level--;
    }
    e.level = level;
    e.meshes.forEach((m,i)=>{m.visible=visible && i===level;});
  }
}
// Caller supplies current world-space bounding spheres and camera frustum.
// Thresholds are descending projected diameters in physical pixels.
