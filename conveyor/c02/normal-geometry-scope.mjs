// Opt-in diagnostic geometry preparation. Originals are restored after each
// ASCII render; no source attribute or game-mode geometry is modified.
export function createNormalGeometryScope() {
  const cache = new Map();
  let active = false;
  function prepared(source) {
    let record = cache.get(source);
    let count = 0, fresh = Boolean(record);
    for (const name in source.attributes) {
      count++;
      const attribute = source.attributes[name];
      if (record?.attributes[name]?.value !== attribute || record.attributes[name]?.version !== attribute.version) fresh = false;
    }
    if (record && (count !== record.count || source.index !== record.index || source.index?.version !== record.indexVersion)) fresh = false;
    if (!fresh) {
      const geometry = source.clone();
      try { geometry.computeVertexNormals(); }
      catch (error) { geometry.dispose(); throw error; }
      if (!geometry.attributes.normal) { geometry.dispose(); throw Error('Cannot prepare normal geometry'); }
      const attributes = {};
      for (const name in source.attributes) attributes[name] = {value: source.attributes[name], version: source.attributes[name].version};
      record?.geometry.dispose();
      record = {geometry, attributes, count, index: source.index, indexVersion: source.index?.version};
      cache.set(source, record);
    }
    record.geometry.groups = source.groups;
    record.geometry.setDrawRange(source.drawRange.start, source.drawRange.count);
    return record.geometry;
  }
  return {
    render(scene, callback, enabled = true) {
      if (!enabled || active || !scene?.isScene) return callback();
      active = true;
      const changed = [];
      const seen = new Set();
      try {
        scene.traverse(object => {
          const source = object.geometry;
          if (!object.isMesh || !source?.attributes?.position || source.attributes.normal ||
              Object.keys(source.morphAttributes || {}).length) return;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          if (!materials.some(material => material && !material.wireframe &&
              (material.isMeshStandardMaterial || material.isMeshPhysicalMaterial || material.isMeshPhongMaterial ||
               material.isMeshLambertMaterial || material.isMeshBasicMaterial || material.isMeshToonMaterial))) return;
          const geometry = prepared(source);
          seen.add(source);
          changed.push({object, source, geometry});
          object.geometry = geometry;
        });
        return callback();
      } finally {
        for (const {object, source, geometry} of changed) if (object.geometry === geometry) object.geometry = source;
        for (const [source, record] of cache) if (!seen.has(source)) {
          record.geometry.dispose(); cache.delete(source);
        }
        active = false;
      }
    },
    dispose() {
      if (active) throw Error('Cannot dispose geometry during a scoped render');
      for (const record of cache.values()) record.geometry.dispose();
      cache.clear();
    },
  };
}
