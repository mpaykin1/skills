// Browser-side CPU candidates only. No point is a verified visible GPU pixel.
export function collectObserverCandidates({width, height}) {
  const game = window.__isle;
  if (!game?.THREE || !game.heroGeo || !game.heroTex || !Array.isArray(game.terrainMeshes)) {
    throw Error('Missing pinned Observer bindings');
  }
  const terrain = new Set(game.terrainMeshes), regions = {hero: [], water: [], stone: []};
  const ray = new game.THREE.Raycaster(), pointer = new game.THREE.Vector2();
  game.scene.updateMatrixWorld(true);
  const unknownForeground = {};
  let rays = 0;
  for (let y = 160; y < Math.min(height * .55, height - 120); y += 8) {
    for (let x = 12; x < width - 12; x += 8) {
      if (document.elementFromPoint(x, y)?.closest('button,details,nav,dialog')) continue;
      rays++;
      ray.setFromCamera(pointer.set(x / width * 2 - 1, 1 - y / height * 2), game.camera);
      const foreground = [];
      for (const hit of ray.intersectObject(game.scene, true)) {
        const object = hit.object;
        let visible = true;
        for (let parent = object; parent; parent = parent.parent) visible &&= parent.visible;
        const material = Array.isArray(object.material) ? object.material[hit.face?.materialIndex || 0] : object.material;
        if (!visible || !material?.visible) continue;
        let region = null;
        if (object.geometry === game.heroGeo && material.map === game.heroTex) region = 'hero';
        else if (material.uniforms?.uSea?.value === game.SEA && material.uniforms?.uRipples && material.uniforms?.uHeight) region = 'water';
        else if (terrain.has(object) && hit.uv) {
          const tile = Math.floor((1 - hit.uv.y) * 3) * 4 + Math.floor(hit.uv.x * 4);
          if (tile === 2 || tile === 11) region = 'stone';
        }
        if (region) {
          regions[region].push({screen: [x, y], world: hit.point.toArray(),
            object: object.uuid, distance: hit.distance, uv: hit.uv?.toArray() || null,
            foreground: [...foreground], gpuVisible: null});
        }
        // Keep every preceding surface, including known ones: alpha/discard and
        // GPU displacement have not been evaluated. Never skip transparency.
        const key = [object.type, material.type, material.transparent ? 'transparent' : 'opaque'].join('/');
        foreground.push({object: object.uuid, kind: key, distance: hit.distance});
        if (!region) unknownForeground[key] = (unknownForeground[key] || 0) + 1;
      }
    }
  }
  // The first 64 hits can all lie near the top of the scan. Retain a spread
  // across the complete ordered candidate set without preferring visible hits.
  const candidateCounts = Object.fromEntries(Object.entries(regions).map(([region, probes]) => [region, probes.length]));
  const sampled = Object.fromEntries(Object.entries(regions).map(([region, probes]) => [region,
    probes.length <= 64 ? probes : Array.from({length: 64}, (_, i) => probes[Math.floor((i + .5) * probes.length / 64)])]));
  return {schema: 'observer-semantic-candidates/1', status: 'INCOMPLETE',
    visibility: 'GPU_UNVERIFIED', rays, regions: sampled, candidateCounts, unknownForeground,
    pending: ['GPU alpha/discard/depth at the same frozen frame', 'hero alpha test', 'water vertex displacement']};
}
