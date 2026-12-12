// Browser-side diagnostic, not a shader adapter or an acceptance verdict.
export function installCharacterDrawProbe(targetKind = 'shader') {
  if (!['shader', 'hero'].includes(targetKind)) throw Error('Unknown draw probe target');
  const entries = [], hooks = [], stack = [];
  const gl = window.__isle.renderer.getContext();
  let active = null;
  const programs = new Map();
  function currentProgram() {
    const program = gl.getParameter(gl.CURRENT_PROGRAM);
    if (!program) return null;
    if (!programs.has(program)) {
      const shaders = gl.getAttachedShaders(program) || [];
      const sources = shaders.map(shader => ({type: gl.getShaderParameter(shader, gl.SHADER_TYPE), source: gl.getShaderSource(shader) || ''}));
      const fragment = sources.find(shader => shader.type === gl.FRAGMENT_SHADER)?.source || '';
      const location = gl.getUniformLocation(program, 'raCharacter');
      programs.set(program, {id: programs.size + 1, glyphAtlas: fragment.includes('raAtlas'),
        characterProfileAtFirstDraw: location === null ? null : gl.getUniform(program, location),
        fragmentBytes: fragment.length});
    }
    return programs.get(program);
  }
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    if (typeof gl[name] !== 'function') continue;
    const original = gl[name];
    const wrapper = function(...args) {
      const result = original.apply(this, args);
      if (active) {
        active.entry.gpuCalls[active.mode]++;
        const program = currentProgram();
        if (program) active.entry.gpuPrograms[active.mode + '/' + program.id] = program;
        const key = active.mode + '/' + name;
        active.entry.drawMethods[key] = (active.entry.drawMethods[key] || 0) + 1;
      }
      return result;
    };
    gl[name] = wrapper;
    hooks.push({name, original, wrapper});
  }
  window.__isle.scene.traverse(object => {
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    const targets = materials.filter(material => targetKind === 'hero'
      ? object.geometry === window.__isle.heroGeo && material?.map === window.__isle.heroTex
      : material?.isShaderMaterial
      && material.vertexShader.includes('vC=aCol; vE=aEm; vA=aAo; gl_Position=projectionMatrix*viewMatrix*wp;')
      && material.fragmentShader.includes('gl_FragColor=vec4(applyFog(lit,em,vW),1.);'));
    if (!object.isMesh || !targets.length) return;
    const original = object.onBeforeRender, after = object.onAfterRender;
    const entry = {object, original, id: object.uuid, name: object.name, targetMaterials: targets.map(m => m.uuid),
      calls: {ascii: 0, original: 0}, gpuCalls: {ascii: 0, original: 0}, drawMethods: {}, gpuPrograms: {}, renderedMaterials: {}};
    const wrapper = function(...args) {
      const material = args[4];
      const mode = document.querySelector('[data-real-ascii-toggle]').getAttribute('aria-pressed') === 'true' ? 'ascii' : 'original';
      entry.calls[mode]++;
      const key = mode + '/' + material.uuid + '/' + material.type;
      entry.renderedMaterials[key] = (entry.renderedMaterials[key] || 0) + 1;
      const result = original.apply(this, args);
      stack.push(active); active = {entry, mode};
      return result;
    };
    const afterWrapper = function(...args) {
      active = stack.pop() ?? null;
      return after.apply(this, args);
    };
    object.onAfterRender = afterWrapper;
    object.onBeforeRender = wrapper;
    entries.push({...entry, wrapper, after, afterWrapper});
  });
  // GPU counters observe GL draw entry points between object before/after hooks.
  // They do not prove visible pixels, correct glyphs, animation or shader adaptation.
  return {
    snapshot: () => entries.map(({id,name,targetMaterials,calls,renderedMaterials,gpuCalls,drawMethods,gpuPrograms}) => ({id,name,targetMaterials,calls:{...calls},gpuCalls:{...gpuCalls},drawMethods:{...drawMethods},gpuPrograms:{...gpuPrograms},renderedMaterials:{...renderedMaterials}})),
    restore() {
      for (const {object,original,wrapper,after,afterWrapper} of entries) {
        if (object.onBeforeRender !== wrapper || object.onAfterRender !== afterWrapper) throw Error('Character render hook changed during observation');
        object.onBeforeRender = original; object.onAfterRender = after;
      }
      for (const {name,original,wrapper} of hooks) {
        if (gl[name] !== wrapper) throw Error('GL draw hook changed during observation');
        gl[name] = original;
      }
      active = null; stack.length = 0;
    }
  };
}
