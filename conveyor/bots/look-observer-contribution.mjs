// A counterfactual GPU contribution probe, NOT a depth/ID visibility verdict.
// It keeps the source shaders (including vertex displacement and discard).
export function measureObserverContribution({candidates, viewport}) {
  const game = window.__isle, T = game.THREE, renderer = game.renderer;
  const toggle = document.querySelector('[data-real-ascii-toggle]');
  const ascii = toggle.getAttribute('aria-pressed') === 'true';
  const previousTarget = renderer.getRenderTarget(), previousAutoClear = renderer.autoClear;
  const size = renderer.getDrawingBufferSize(new T.Vector2());
  const target = new T.WebGLRenderTarget(size.x, size.y, {depthBuffer: true, stencilBuffer: false});
  const terrain = new Set(game.terrainMeshes), objects = {hero: [], water: [], stone: []};
  game.scene.traverse(object => {
    const material = object.material;
    if (object.geometry === game.heroGeo && material?.map === game.heroTex) objects.hero.push(object);
    if (material?.uniforms?.uSea?.value === game.SEA && material.uniforms.uRipples && material.uniforms.uHeight) objects.water.push(object);
    if (terrain.has(object)) objects.stone.push(object);
  });
  const sample = () => {
    renderer.setRenderTarget(target);
    renderer.clear(); renderer.render(game.scene, game.camera);
    const rgba = new Uint8Array(size.x * size.y * 4);
    renderer.readRenderTargetPixels(target, 0, 0, size.x, size.y, rgba);
    return Object.fromEntries(Object.entries(candidates.regions).map(([region, probes]) => [region, probes.map(probe => {
      const x = Math.min(size.x - 1, Math.max(0, Math.floor(probe.screen[0] / viewport.width * size.x)));
      const y = size.y - 1 - Math.min(size.y - 1, Math.max(0, Math.floor(probe.screen[1] / viewport.height * size.y)));
      return Array.from(rgba.subarray(4 * (y * size.x + x), 4 * (y * size.x + x) + 4));
    })]));
  };
  try {
    if (ascii) toggle.click();
    renderer.autoClear = true;
    const baseline = sample(), repeated = sample();
    if (JSON.stringify(baseline) !== JSON.stringify(repeated)) {
      return {status: 'INCOMPLETE', reason: 'Unstable source GPU samples', gpuVisible: null};
    }
    const regions = {};
    for (const [region, members] of Object.entries(objects)) {
      const visibility = members.map(object => [object, object.visible]);
      let hidden;
      try { for (const object of members) object.visible = false; hidden = sample(); }
      finally { for (const [object, visible] of visibility) object.visible = visible; }
      regions[region] = candidates.regions[region].map((probe, index) => ({screen: probe.screen,
        sourceRGBA: baseline[region][index], withoutRegionRGBA: hidden[region][index],
        contributionChanged: baseline[region][index].some((channel, i) => channel !== hidden[region][index][i]),
        gpuVisible: null}));
    }
    return {status: 'DIAGNOSTIC_ONLY', sampling: 'frozen-source-shaders-counterfactual',
      stable: true, regions, gpuVisible: null,
      pending: ['direct scene, not final compositor pixels', 'GPU world position/depth and object ID',
        'terrain removal covers every tile, not stone alone', 'contribution may include indirect lighting']};
  } finally {
    renderer.setRenderTarget(previousTarget); renderer.autoClear = previousAutoClear;
    if (ascii !== (toggle.getAttribute('aria-pressed') === 'true')) toggle.click();
    target.dispose();
  }
}
