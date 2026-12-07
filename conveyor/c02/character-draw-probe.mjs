// Browser-side diagnostic, not a shader adapter or an acceptance verdict.
export function installCharacterDrawProbe() {
  const entries = [];
  window.__isle.scene.traverse(object => {
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    const targets = materials.filter(material => material?.isShaderMaterial
      && material.vertexShader.includes('vC=aCol; vE=aEm; vA=aAo; gl_Position=projectionMatrix*viewMatrix*wp;')
      && material.fragmentShader.includes('gl_FragColor=vec4(applyFog(lit,em,vW),1.);'));
    if (!object.isMesh || !targets.length) return;
    const original = object.onBeforeRender;
    const entry = {object, original, id: object.uuid, name: object.name, targetMaterials: targets.map(m => m.uuid),
      calls: {ascii: 0, original: 0}, renderedMaterials: {}};
    const wrapper = function(...args) {
      const material = args[4];
      const mode = document.querySelector('[data-real-ascii-toggle]').getAttribute('aria-pressed') === 'true' ? 'ascii' : 'original';
      entry.calls[mode]++;
      const key = mode + '/' + material.uuid + '/' + material.type;
      entry.renderedMaterials[key] = (entry.renderedMaterials[key] || 0) + 1;
      return original.apply(this, args);
    };
    object.onBeforeRender = wrapper;
    entries.push({...entry, wrapper});
  });
  // Counters are evidence that a specific object reached render submission,
  // not proof of visible pixels, correct glyphs, animation or target shader use.
  return {
    snapshot: () => entries.map(({id,name,targetMaterials,calls,renderedMaterials}) => ({id,name,targetMaterials,calls:{...calls},renderedMaterials:{...renderedMaterials}})),
    restore() {
      for (const {object,original,wrapper} of entries) {
        if (object.onBeforeRender !== wrapper) throw Error('Character render hook changed during observation');
        object.onBeforeRender = original;
      }
    }
  };
}
